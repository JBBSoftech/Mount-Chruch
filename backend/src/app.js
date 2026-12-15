require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const prisma = require("./config/db");
const {
  connectRedis,
  disconnectRedis,
  getRedisClient,
} = require("./config/redis");

// Run migration on startup
async function runMigration() {
  try {
    await prisma.$executeRaw`
      ALTER TABLE "MarriageService" 
      ALTER COLUMN "groomRationCard" TYPE TEXT,
      ALTER COLUMN "brideRationCard" TYPE TEXT
    `;
    console.log(
      "✓ Migration completed: groomRationCard and brideRationCard fields are now TEXT type",
    );
  } catch (error) {
    // Ignore if columns are already TEXT or other expected errors
    if (
      !error.message.includes("already exists") &&
      !error.message.includes("type text")
    ) {
      console.log("Migration note:", error.message);
    }
  }
}

const authRoutes = require("./routes/auth.routes");
const churchRoutes = require("./routes/church.routes");
const adminRoutes = require("./routes/admin.routes");
const churchConfigRoutes = require("./routes/church-config.routes");
const memberRoutes = require("./routes/member.routes");
const familyRoutes = require("./routes/family.routes");
const serviceRoutes = require("./routes/service.routes");
const attendanceRoutes = require("./routes/attendance.routes");
const visitorRoutes = require("./routes/visitor.routes");
const missionaryRoutes = require("./routes/missionary.routes");
const managementRoutes = require("./routes/management.routes");
const uploadRoutes = require("./routes/upload.routes");
const reportsRoutes = require("./routes/reports.routes");
const auditRoutes = require("./routes/audit.routes");
const locationRoutes = require("./routes/location.routes");
const newBelieverRoutes = require("./routes/newBeliever.routes");
const { errorHandler } = require("./middleware/error.middleware");
const {
  generalLimiter,
  authLimiter,
  formLimiter,
  readLimiter,
  uploadLimiter,
} = require("./middleware/rateLimit.middleware");
const {
  requestLogger,
  errorLogger,
} = require("./middleware/logger.middleware");

const app = express();
app.use(
  require("helmet")({ crossOriginResourcePolicy: { policy: "cross-origin" } }),
);
// ── Trust proxy ─────────────────────────────────────────────────────────────
// REQUIRED in production whenever this app sits behind a reverse proxy / load
// balancer (Nginx, AWS ALB, Cloudflare, devtunnels, etc.) — which it does here
// (your CORS list already includes an EC2 IP and a devtunnels.ms host).
// Without this, express-rate-limit (and req.ip generally) will key off the
// proxy's IP instead of the real client IP: every visitor can share one
// bucket (mass lockouts) or X-Forwarded-For gets trusted blindly (spoofable).
//
// Set this to the NUMBER OF PROXY HOPS in front of your Node process:
//   - Single Nginx / single ALB in front of Node directly       -> 1
//   - Cloudflare -> ALB -> Node (two hops)                       -> 2
//   - Local dev / no proxy in front of Node                      -> false (default)
// If unsure, start with 1 and verify req.ip matches the real client IP for a
// request coming through your actual production proxy.
const trustProxy = Number(process.env.TRUST_PROXY || 0);
app.set("trust proxy", trustProxy > 0 ? trustProxy : false);

const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:3000",

  // Local development
  "http://localhost:3000",
  "http://127.0.0.1:3000",

  // LAN access
  "http://192.168.1.10:3000",

  // EC2
  "http://13.235.68.182",
  "http://13.204.122.28",
  "http://13.204.122.28:3000",

  // Production
  "https://cms.mountchurch.in",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /\.devtunnels\.ms$/.test(origin) ||
        /\.trycloudflare\.com$/.test(origin)
      ) {
        return callback(null, true);
      }

      console.error("Blocked CORS Origin:", origin);
      return callback(new Error("Not allowed by CORS"));
    },

    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use("/api/members/public", express.json({ limit: "10mb" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(
  "/uploads",
  express.static(path.join(__dirname, "../uploads"), {
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  }),
);
app.use(requestLogger);

app.use("/api/auth", authLimiter, authRoutes);

app.use("/api/churches", readLimiter, generalLimiter, churchRoutes);
app.use("/api/admin", readLimiter, generalLimiter, adminRoutes);
app.use("/api/church-config", readLimiter, generalLimiter, churchConfigRoutes);

app.use("/api/members", readLimiter, formLimiter, memberRoutes);
app.use("/api/families", readLimiter, formLimiter, familyRoutes);
app.use("/api/services", readLimiter, formLimiter, serviceRoutes);
app.use("/api/attendance", readLimiter, formLimiter, attendanceRoutes);
app.use("/api/visitors", readLimiter, formLimiter, visitorRoutes);

app.use("/api/missionaries", readLimiter, generalLimiter, missionaryRoutes);
app.use("/api/management", readLimiter, generalLimiter, managementRoutes);
app.use("/api/reports", readLimiter, generalLimiter, reportsRoutes);
app.use("/api/locations", readLimiter, generalLimiter, locationRoutes);
app.use("/api/audit", readLimiter, generalLimiter, auditRoutes);
app.use("/api/upload", uploadLimiter, uploadRoutes);

app.use("/api/new-believers", readLimiter, formLimiter, newBelieverRoutes);

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", time: new Date() }),
);

// Error logging — must be AFTER routes, BEFORE error handler
app.use(errorLogger);

// Global error handler — always logs the real stack, sends clean JSON
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") {
    err.status = 413;
    err.message = "Request too large. Please use a smaller image (under 5 MB).";
  } else if (err.code === "LIMIT_FILE_SIZE") {
    err.status = 413;
    err.message = "File too large. Maximum is 10 MB per file.";
  } else if (err.code === "LIMIT_FILE_COUNT") {
    err.status = 400;
    err.message = "Too many files. Maximum is 10 files.";
  }

  const status = err.status || err.statusCode || 500;
  console.error(`Request error: ${req.method} ${req.path} - ${err.message}`);
  if (process.env.NODE_ENV === "development") console.error(err.stack);

  if (typeof errorHandler === "function") {
    return errorHandler(err, req, res, next);
  }

  res.status(status).json({
    message: err.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Test database connection before starting server
    console.log("Testing database connection...");
    try {
      await prisma.$connect();
      console.log("Database connection successful");
      // Run migration after successful connection
      if (process.env.RUN_DB_MIGRATIONS === "true") {
        console.log("Database migrations enabled");
        await runMigration();
      } else {
        console.log("Database migrations skipped");
      }
    } catch (dbError) {
      console.error("Database connection failed:", dbError.message);
      console.error("Server will continue but database operations may fail");
    }

    await connectRedis();

    if (process.env.NODE_ENV === "production" && !getRedisClient()?.isReady) {
      console.error(
        "Redis is required in production for rate limiting. Exiting.",
      );
      process.exit(1);
    }

    console.log("Server initialization started");

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("API server ready");
    });

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} already in use. Stop the existing server first.`,
        );
        process.exit(1);
      }
      console.error("Server error:", err.message);
      process.exit(1);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

// ── Graceful shutdown — single place, db.js does NOT register these ───────────
const shutdown = async (signal) => {
  try {
    console.log(`${signal} received - initiating graceful shutdown`);
    await prisma.$disconnect();
    await disconnectRedis();
  } catch (e) {
    console.error("Shutdown error:", e?.message || e);
  } finally {
    process.exit(0);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();

module.exports = app;
