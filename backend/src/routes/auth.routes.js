const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const prisma = require("../config/db");
const { protect } = require("../middleware/auth.middleware");
const {
  uploadToS3,
  deleteFromS3,
  getPresignedUrl,
} = require("../utils/s3Upload");
const { cacheGet, cacheSet } = require("../config/redis");

const profilePhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    if (
      allowed.test(path.extname(file.originalname).toLowerCase()) ||
      file.mimetype?.startsWith("image/")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// ─── Cache Helpers ────────────────────────────────────────────────────────────

/**
 * Safe cache getter.
 * - Returns null on any Redis error (so the main request never fails)
 * - Converts the string "null" / "undefined" back to null
 * - Auto-parses JSON strings so callers always get objects / primitives
 */
async function safeGet(key) {
  try {
    const raw = await cacheGet(key);
    if (raw === null || raw === undefined) return null;
    if (raw === "null" || raw === "undefined") return null;
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    }
    return raw;
  } catch {
    return null;
  }
}

/**
 * Safe cache setter.
 * Silently ignores Redis errors so a cache failure never crashes the request.
 */
async function safeSet(key, value, ttl) {
  try {
    await cacheSet(key, value, ttl);
  } catch (err) {
    console.warn(`Cache set failed for key "${key}":`, err?.message);
  }
}

// ─── Auth Helpers ─────────────────────────────────────────────────────────────

/**
 * Resolves the list of allowed service keys for a given user.
 * Schema confirmed: model ChurchConfig { churchId String @unique }
 * Prisma client accessor: prisma.churchConfig (camelCase of model name)
 */
async function resolveAllowedServiceKeys(user) {
  if (user.role === "SYSTEM_ADMIN" || !user.churchId) return null;

  const cacheKey = `church_config:${user.churchId}`;
  let churchConfig = await safeGet(cacheKey);

  if (!churchConfig) {
    // ✅ Correct: prisma.churchConfig (camelCase) with churchId (@unique field)
    churchConfig = await prisma.churchConfig.findUnique({
      where: { churchId: user.churchId },
      select: { services: true },
    });
    await safeSet(cacheKey, churchConfig, 600);
  }

  const enabledKeys =
    churchConfig?.services && typeof churchConfig.services === "object"
      ? Object.entries(churchConfig.services)
          .filter(([, cfg]) => cfg?.enabled === true)
          .map(([k]) => k)
      : [];

  if (user.role === "SUPER_ADMIN") {
    return enabledKeys;
  }

  if (user.role === "ADMIN") {
    const raw = user?.enabledServices;
    // Schema: enabledServices String[] @default([])
    // So it's always an array from Prisma — but guard for safety
    const serviceArray = Array.isArray(raw)
      ? raw
      : raw && typeof raw === "object" && Array.isArray(raw.serviceKeys)
        ? raw.serviceKeys
        : null;

    if (Array.isArray(serviceArray)) {
      return serviceArray
        .filter(Boolean)
        .map((k) => (k === "PrayeRoomMinister" ? "PrayerRoomMinister" : k));
    }

    return [];
  }

  return null;
}

/**
 * Resolves the super admin email for a church.
 * Schema confirmed: model User { role UserRole, churchId String? }
 */
async function resolveSuperAdminEmail(churchId) {
  if (!churchId) return null;

  const cacheKey = `super_admin:${churchId}`;
  const cached = await safeGet(cacheKey);
  // safeGet already converts "null" → null, so a real cache hit returns the email string
  if (cached !== null) return cached;

  const superAdmin = await prisma.user.findFirst({
    where: { churchId, role: "SUPER_ADMIN" },
    select: { email: true },
  });

  const email = superAdmin?.email || null;
  await safeSet(cacheKey, email, 600);
  return email;
}

/**
 * Signs a JWT token.
 */
function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, churchId: user.churchId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
}

/**
 * Builds the standard auth response payload.
 */
function buildAuthUserPayload(user, extras = {}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    churchId: user.churchId,
    photo: user.photo || null,
    church: user.churches || null,
    ...extras,
  };
}

// ─── Shared select for user+church ───────────────────────────────────────────

const USER_WITH_CHURCH_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  churchId: true,
  photo: true,
  enabledServices: true,
  churches: { select: { id: true, name: true } },
};

// ─── Routes ──────────────────────────────────────────────────────────────────

// POST /api/auth/register
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, role, churchId } = req.body;

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return res.status(400).json({ message: "Email already registered" });
    }

    if (role !== "SUPER_ADMIN" && !churchId) {
      return res
        .status(400)
        .json({ message: "Church ID is required for this role" });
    }

    if (role === "SUPER_ADMIN" && !churchId) {
      return res
        .status(400)
        .json({ message: "Church ID is required for Super Admin users" });
    }

    if (churchId) {
      const church = await prisma.churches.findUnique({
        where: { id: churchId },
      });
      if (!church) {
        return res.status(400).json({ message: "Church not found" });
      }

      if (role === "SUPER_ADMIN") {
        const existingSuperAdmin = await prisma.user.findFirst({
          where: { churchId, role: "SUPER_ADMIN" },
        });
        if (existingSuperAdmin) {
          return res.status(400).json({
            message:
              "This church already has a super admin. Each church can only have one super admin.",
          });
        }
      }
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        role: role || "USER",
        churchId: churchId || null,
      },
      select: { id: true, name: true, email: true, role: true, churchId: true },
    });

    const token = signToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const { password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        isActive: true,
        churchId: true,
        photo: true,
        enabledServices: true,
      },
    });

    if (!user) {
      console.warn("Login failed: user not found:", email);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      console.warn("Login failed: invalid credentials for:", email);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: "Account is disabled" });
    }

    const [allowedServiceKeys, userWithChurch, superAdminEmail] =
      await Promise.all([
        resolveAllowedServiceKeys(user),
        user.role !== "SYSTEM_ADMIN" && user.churchId
          ? prisma.user.findUnique({
              where: { id: user.id },
              select: USER_WITH_CHURCH_SELECT,
            })
          : Promise.resolve({
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
              isActive: user.isActive,
              churchId: user.churchId,
              photo: user.photo,
              enabledServices: user.enabledServices,
              churches: null,
            }),
        resolveSuperAdminEmail(user.churchId),
      ]);

    const token = signToken(user);
    console.log("Login successful:", email);
    res.json({
      user: buildAuthUserPayload(userWithChurch, {
        superAdminEmail,
        allowedServiceKeys,
      }),
      token,
    });
  } catch (err) {
    console.error("Login process failed:", err.message);
    next(err);
  }
});

// POST /api/auth/secure-login
router.post("/secure-login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        isActive: true,
        churchId: true,
        photo: true,
        enabledServices: true,
      },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: "Account is disabled" });
    }

    const [allowedServiceKeys, userWithChurch, superAdminEmail] =
      await Promise.all([
        resolveAllowedServiceKeys(user),
        user.role !== "SYSTEM_ADMIN" && user.churchId
          ? prisma.user.findUnique({
              where: { id: user.id }, // ✅ FIXED: was `{ email }` — use id always
              select: USER_WITH_CHURCH_SELECT,
            })
          : Promise.resolve({
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
              isActive: user.isActive,
              churchId: user.churchId,
              photo: user.photo,
              enabledServices: user.enabledServices,
              churches: null,
            }),
        resolveSuperAdminEmail(user.churchId),
      ]);

    const token = signToken(user);
    res.json({
      user: buildAuthUserPayload(userWithChurch, {
        superAdminEmail,
        allowedServiceKeys,
      }),
      token,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get("/me", protect, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: USER_WITH_CHURCH_SELECT,
    });

    if (!user) return res.status(401).json({ message: "Not authorized" });
    if (user.isActive === false)
      return res.status(403).json({ message: "Account is disabled" });

    const [allowedServiceKeys, token, superAdminEmail] = await Promise.all([
      resolveAllowedServiceKeys(user),
      Promise.resolve(signToken(user)),
      resolveSuperAdminEmail(user.churchId),
    ]);

    res.json({
      user: buildAuthUserPayload(user, { superAdminEmail, allowedServiceKeys }),
      token,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/profile-photo
router.post(
  "/profile-photo",
  protect,
  profilePhotoUpload.single("photo"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No photo uploaded" });
      }

      const existing = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          churchId: true,
          photo: true,
        },
      });

      if (!existing) {
        return res.status(404).json({ message: "User not found" });
      }

      const folder = process.env.S3_PROFILE_FOLDER || "profile-photos";
      const photoUrl = await uploadToS3(req.file, folder);

      const updated = await prisma.user.update({
        where: { id: req.user.id },
        data: { photo: photoUrl, updatedAt: new Date() },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          churchId: true,
          photo: true,
          churches: { select: { id: true, name: true } },
        },
      });

      if (
        existing.photo &&
        existing.photo.includes("amazonaws.com") &&
        existing.photo !== photoUrl
      ) {
        try {
          await deleteFromS3(existing.photo);
        } catch (deleteErr) {
          console.error(
            "Old profile photo deletion failed:",
            deleteErr.message,
          );
        }
      }

      let photoDisplayUrl = photoUrl;
      if (photoUrl.includes("amazonaws.com")) {
        try {
          photoDisplayUrl = await getPresignedUrl(photoUrl);
        } catch (presignErr) {
          console.error("Profile photo presigning failed:", presignErr.message);
        }
      }

      res.json({
        message: "Profile photo updated",
        user: { ...buildAuthUserPayload(updated), photoDisplayUrl },
      });
    } catch (err) {
      if (err.message === "Only image files are allowed") {
        return res.status(400).json({ message: err.message });
      }
      next(err);
    }
  },
);

module.exports = router;
