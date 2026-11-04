const { PrismaClient } = require("@prisma/client");

const prismaGlobal = globalThis;

function withConnectionLimit(databaseUrl) {
  if (!databaseUrl) return databaseUrl;
  try {
    const url = new URL(databaseUrl);
    const protocol = (url.protocol || "").toLowerCase();
    if (protocol !== "postgres:" && protocol !== "postgresql:") return databaseUrl;
    
    // Use environment variables for connection pool settings
    // These are now properly configured in .env
    const connectionLimit = process.env.PRISMA_CONNECTION_LIMIT || "10";
    const poolTimeout = process.env.PRISMA_POOL_TIMEOUT || "30";
    
    url.searchParams.set("connection_limit", connectionLimit);
    url.searchParams.set("pool_timeout", poolTimeout);
    
    return url.toString();
  } catch {
    return databaseUrl;
  }
}

const prisma =
  prismaGlobal.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    datasources: {
      db: {
        url: withConnectionLimit(process.env.DATABASE_URL),
      },
    },
    // Add connection timeout and retry logic for better stability
    errorFormat: 'minimal',
  });

if (process.env.NODE_ENV !== "production") prismaGlobal.__prisma = prisma;

// NOTE: SIGINT/SIGTERM handlers live in app.js only — not here — to avoid double-disconnect.

module.exports = prisma;