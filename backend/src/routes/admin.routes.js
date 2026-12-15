const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const prisma = require("../config/db");
const {
  protect,
  superAdminOnly,
  systemAdminOnly,
} = require("../middleware/auth.middleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const {
  uploadToS3,
  deleteFromS3,
  getPresignedUrl,
} = require("../utils/s3Upload");

const ADMIN_ROLES = ["SYSTEM_ADMIN", "SUPER_ADMIN", "ADMIN"];

/**
 * Core + sidebar keys allowed for church admins even if not toggled
 * in the church service catalog.
 */
const ADMIN_SERVICE_ALWAYS_VALID = [
  "dashboard",
  "families",
  "members",
  "attendance",
  "offerings",
  "classes",
  "audit",
  "sunday",
  "sunday-mount",
  "village",
  "village-service",
  "village-sunday-school",
  "new-believers",
  "MainChurchMinister",
  "PrayerRoomMinister",
  "missionary-monthly-report",
  "MainChurchMinisterAttendance",
  "PrayerRoomMinisterAttendance",
  "sundayAttendance",
  "mainChurchMinisterAttendance",
  "prayerRoomMinisterAttendance",
  "kids",
  "youth-boys",
  "youth-girls",
  "village-prayer-cell",
];

/** Canonicalize legacy typo in service key(s). Accepts an array, returns a cleaned array. */
function canonicalizeServiceKeys(keys) {
  return Array.isArray(keys)
    ? keys
        .filter(Boolean)
        .map((k) => (k === "PrayeRoomMinister" ? "PrayerRoomMinister" : k))
    : [];
}

/** Read enabledServices from User row (array or legacy { serviceKeys }). */
function parseAdminEnabledServiceKeys(enabledServices) {
  const raw = Array.isArray(enabledServices)
    ? enabledServices
    : enabledServices &&
        typeof enabledServices === "object" &&
        Array.isArray(enabledServices.serviceKeys)
      ? enabledServices.serviceKeys
      : [];
  return canonicalizeServiceKeys(raw);
}

// ---------------------------------------------------------------------------
// Multer – memory storage for church logo uploads (S3)
// ---------------------------------------------------------------------------
const logoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    if (
      allowed.test(path.extname(file.originalname).toLowerCase()) ||
      file.mimetype?.startsWith("image/")
    ) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Only image files (jpeg, jpg, png, gif, webp) are allowed for logos",
        ),
      );
    }
  },
});

// ---------------------------------------------------------------------------
// Helper – generate the next sequential church ID (ch_001, ch_002, …)
// ---------------------------------------------------------------------------
async function generateNextChurchId(prismaClient) {
  const last = await prismaClient.churches.findFirst({
    where: { id: { startsWith: "ch_" } },
    orderBy: { id: "desc" },
    select: { id: true },
  });

  const lastNum = last?.id ? parseInt(last.id.replace("ch_", ""), 10) : 0;
  const nextNum = Number.isFinite(lastNum) ? lastNum + 1 : 1;
  const padded = String(nextNum).padStart(3, "0");
  return `ch_${padded}`;
}

// ---------------------------------------------------------------------------
// POST /api/admin/create-admin
// SUPER_ADMIN → creates ADMIN users for their own church
// SYSTEM_ADMIN → creates SUPER_ADMIN users for any church
// ---------------------------------------------------------------------------
router.post("/create-admin", protect, async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      responsibility,
      churchId,
      serviceKeys,
    } = req.body;

    if (!email || !password) {
      console.warn("Admin creation validation failed: missing required fields");
      return res.status(400).json({ message: "Email and password required" });
    }

    // Normalize email for consistent uniqueness checks
    const normalizedEmail = email.trim().toLowerCase();

    // Generate a default display name when not supplied
    const adminName =
      name ||
      normalizedEmail.split("@")[0].charAt(0).toUpperCase() +
        normalizedEmail.split("@")[0].slice(1);

    // Permission checks
    if (role === "SUPER_ADMIN") {
      if (req.user?.role !== "SYSTEM_ADMIN") {
        return res
          .status(403)
          .json({ message: "Only System Admin can create Super Admin users" });
      }
      if (!churchId) {
        return res
          .status(400)
          .json({ message: "Church ID is required for Super Admin creation" });
      }
    } else if (role === "ADMIN") {
      if (req.user?.role !== "SUPER_ADMIN") {
        return res
          .status(403)
          .json({ message: "Only Super Admin can create regular Admin users" });
      }
    } else {
      return res.status(400).json({ message: "Invalid role specified" });
    }

    const exists = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (exists)
      return res.status(400).json({ message: "Email already registered" });

    let targetChurchId;

    if (role === "SUPER_ADMIN") {
      targetChurchId = churchId;

      const existingSuperAdmin = await prisma.user.findFirst({
        where: { churchId: targetChurchId, role: "SUPER_ADMIN" },
      });
      if (existingSuperAdmin) {
        return res.status(400).json({
          message:
            "This church already has a super admin. Each church can only have one super admin.",
        });
      }
    } else if (role === "ADMIN") {
      const currentUser = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { churchId: true },
      });
      if (!currentUser.churchId) {
        return res
          .status(400)
          .json({ message: "Super Admin must be associated with a church" });
      }
      targetChurchId = currentUser.churchId;
    }

    // SUPER_ADMIN can only ever produce ADMIN accounts
    const finalRole = req.user?.role === "SUPER_ADMIN" ? "ADMIN" : role;

    // Canonicalize legacy typo in service key
    const keys = canonicalizeServiceKeys(serviceKeys);

    // Merge explicit serviceKeys with any coreFeatures flags
    const coreFeatures = req.body.coreFeatures || {};
    const coreFeatureKeys = Object.keys(coreFeatures).filter(
      (key) => coreFeatures[key] === true,
    );

    const selectedKeys = [...new Set([...keys, ...coreFeatureKeys])];

    // Validate before automatically adding Village permission
    if (finalRole === "ADMIN" && selectedKeys.length === 0) {
      return res.status(400).json({
        message: "At least one service must be selected to create an admin",
      });
    }

    const allKeys = [...new Set([...selectedKeys, "village-sunday-school"])];

    // Validate selected services against the church's enabled service catalog
    if (finalRole === "ADMIN" && req.user?.role === "SUPER_ADMIN") {
      const churchConfig = await prisma.churchConfig.findUnique({
        where: { churchId: targetChurchId },
        select: { services: true },
      });

      const enabled = churchConfig?.services
        ? Object.entries(churchConfig.services)
            .filter(([, cfg]) => cfg?.enabled === true)
            .map(([k]) => k)
        : [];

      const invalid = allKeys.filter(
        (k) => !enabled.includes(k) && !ADMIN_SERVICE_ALWAYS_VALID.includes(k),
      );
      if (invalid.length) {
        return res.status(400).json({
          message: `Invalid services selected: ${invalid.join(", ")}`,
        });
      }
    }

    const hashed = await bcrypt.hash(password, 10);
    const admin = await prisma.user.create({
      data: {
        id: crypto.randomBytes(16).toString("base64url").slice(0, 20),
        name: adminName,
        email: normalizedEmail,
        password: hashed,
        role: finalRole || "ADMIN",
        responsibility: responsibility || null,
        churchId: targetChurchId,
        enabledServices: finalRole === "ADMIN" ? allKeys : undefined,
        createdById: req.user?.role === "SUPER_ADMIN" ? req.user.id : null,
        isActive: true,
        updatedAt: new Date(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    res.status(201).json({ message: "Admin created", user: admin });
    console.log("Admin account created successfully:", {
      id: admin.id,
      email: admin.email,
      role: admin.role,
    });
  } catch (err) {
    console.error("Admin creation failed:", {
      message: err.message,
      code: err.code,
    });
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/admin/system-dashboard/stats — SYSTEM_ADMIN only
// ---------------------------------------------------------------------------
router.get(
  "/system-dashboard/stats",
  protect,
  systemAdminOnly,
  async (req, res, next) => {
    try {
      const now = new Date();
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      const [
        totalChurches,
        totalLocations,
        superAdmins,
        admins,
        newChurchesThisMonth,
      ] = await Promise.all([
        prisma.churches.count(),
        // Count churches that have a non-empty city value
        prisma.churches.count({
          where: {
            city: { not: null },
            NOT: { city: "" },
          },
        }),
        prisma.user.count({
          where: { role: "SUPER_ADMIN" },
        }),
        prisma.user.count({
          where: { role: "ADMIN" },
        }),
        prisma.churches.count({
          where: {
            createdAt: { gte: currentMonthStart },
          },
        }),
      ]);

      res.json({
        totalChurches,
        totalLocations,
        superAdmins,
        admins,
        newChurchesThisMonth,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/admin/system-dashboard/charts — SYSTEM_ADMIN only
// ---------------------------------------------------------------------------
router.get(
  "/system-dashboard/charts",
  protect,
  systemAdminOnly,
  async (req, res, next) => {
    try {
      const year = new Date().getFullYear();
      const yearStart = new Date(year, 0, 1);
      const yearEnd = new Date(year + 1, 0, 1);

      const members = await prisma.member.findMany({
        where: { createdAt: { gte: yearStart, lt: yearEnd } },
        select: { createdAt: true, churchId: true },
      });

      const monthlyFormSubmissions = Array(12).fill(0);
      for (const m of members) {
        monthlyFormSubmissions[m.createdAt.getMonth()] += 1;
      }

      const now = new Date();
      const curMonth = now.getMonth();
      const prevMonth = curMonth === 0 ? 11 : curMonth - 1;
      const cur = monthlyFormSubmissions[curMonth];
      const prev = monthlyFormSubmissions[prevMonth];
      const registrationTrendPct =
        prev === 0
          ? cur > 0
            ? 100
            : 0
          : Math.round(((cur - prev) / prev) * 100);

      const normalizeCity = (city) => {
        const s = city != null ? String(city).trim() : "";
        return s || "Unspecified";
      };

      const [churches, memberGroups] = await Promise.all([
        prisma.churches.findMany({ select: { id: true, city: true } }),
        prisma.member.groupBy({
          by: ["churchId"],
          _count: { id: true },
          where: { isDeceased: false },
        }),
      ]);

      const membersByChurchId = Object.fromEntries(
        memberGroups.map((g) => [g.churchId, g._count.id]),
      );
      const churchIds = new Set(churches.map((c) => c.id));

      const cityMap = {};
      for (const church of churches) {
        const city = normalizeCity(church.city);
        if (!cityMap[city]) cityMap[city] = { churchCount: 0, memberCount: 0 };
        cityMap[city].churchCount += 1;
        cityMap[city].memberCount += membersByChurchId[church.id] || 0;
      }

      for (const group of memberGroups) {
        if (!churchIds.has(group.churchId)) {
          if (!cityMap.Unspecified)
            cityMap.Unspecified = { churchCount: 0, memberCount: 0 };
          cityMap.Unspecified.memberCount += group._count.id;
        }
      }

      const membersByLocation = Object.entries(cityMap)
        .map(([label, data]) => ({
          label,
          count: data.churchCount,
          memberCount: data.memberCount,
        }))
        .filter((row) => row.count > 0)
        .sort((a, b) => b.count - a.count || b.memberCount - a.memberCount);

      res.json({
        year,
        monthlyFormSubmissions,
        registrationTrendPct,
        membersByLocation,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/admin/list-admins
// SYSTEM_ADMIN → lists all SUPER_ADMINs with full church details
// SUPER_ADMIN  → lists all ADMINs in their church
// ---------------------------------------------------------------------------
router.get("/list-admins", protect, async (req, res, next) => {
  try {
    let admins;

    if (req.user?.role === "SYSTEM_ADMIN") {
      // Doc 1: return full church details (id, name, address, city, phone, email)
      admins = await prisma.user.findMany({
        where: { role: "SUPER_ADMIN" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          responsibility: true,
          isActive: true,
          createdAt: true,
          churchId: true,
          churches: {
            select: {
              id: true,
              name: true,
              address: true,
              city: true,
              phone: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      // Flatten the church relation into a single `church` field
      admins = admins.map((a) => ({
        ...a,
        church: a.churches
          ? {
              id: a.churches.id,
              name: a.churches.name,
              address: a.churches.address,
              city: a.churches.city,
              phone: a.churches.phone,
              email: a.churches.email,
            }
          : null,
        churches: undefined,
      }));
    } else if (req.user?.role === "SUPER_ADMIN") {
      const currentUser = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { churchId: true },
      });
      if (!currentUser.churchId) {
        return res
          .status(400)
          .json({ message: "User must be associated with a church" });
      }
      admins = await prisma.user.findMany({
        where: { churchId: currentUser.churchId, role: "ADMIN" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          responsibility: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json(admins);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/admin/count
// SUPER_ADMIN → count of ADMINs created by that SUPER_ADMIN
// SYSTEM_ADMIN → count of all admin users (SUPER_ADMIN + ADMIN)
// ---------------------------------------------------------------------------
router.get("/count", protect, async (req, res, next) => {
  try {
    let count;

    if (req.user?.role === "SYSTEM_ADMIN") {
      count = await prisma.user.count({
        where: { role: { in: ADMIN_ROLES } },
      });
    } else if (req.user?.role === "SUPER_ADMIN") {
      count = await prisma.user.count({
        where: { createdById: req.user.id, role: "ADMIN" },
      });
    } else {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json({ count });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// PUT /api/admin/super-admin/status
// SYSTEM_ADMIN → enable / disable a super admin and all admins under their church
// ---------------------------------------------------------------------------
router.put(
  "/super-admin/status",
  protect,
  systemAdminOnly,
  async (req, res, next) => {
    try {
      const { superAdminId, isActive } = req.body;

      if (!superAdminId || typeof isActive !== "boolean") {
        return res
          .status(400)
          .json({ message: "superAdminId and isActive(boolean) are required" });
      }

      const superAdmin = await prisma.user.findUnique({
        where: { id: superAdminId },
        select: { id: true, role: true, churchId: true, isActive: true },
      });

      if (!superAdmin)
        return res.status(404).json({ message: "Super admin not found" });
      if (superAdmin.role !== "SUPER_ADMIN")
        return res
          .status(400)
          .json({ message: "Target user is not a super admin" });
      if (!superAdmin.churchId)
        return res
          .status(400)
          .json({ message: "Super admin must be associated with a church" });

      const result = await prisma.$transaction(async (tx) => {
        const updatedSuperAdmin = await tx.user.update({
          where: { id: superAdminId },
          data: { isActive },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
            churchId: true,
          },
        });

        const updatedAdmins = await tx.user.updateMany({
          where: { churchId: superAdmin.churchId, role: "ADMIN" },
          data: { isActive },
        });

        return { updatedSuperAdmin, updatedAdminsCount: updatedAdmins.count };
      });

      res.json({
        message: `Super admin ${isActive ? "enabled" : "disabled"} and ${result.updatedAdminsCount} admins updated`,
        superAdmin: result.updatedSuperAdmin,
        adminsUpdated: result.updatedAdminsCount,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/admin/churches — SYSTEM_ADMIN only
// ---------------------------------------------------------------------------
router.get("/churches", protect, systemAdminOnly, async (req, res, next) => {
  try {
    const churches = await prisma.churches.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            User: { where: { role: { in: ["SUPER_ADMIN", "ADMIN"] } } },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    res.json(churches);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /api/admin/create-church-with-logo — SYSTEM_ADMIN only
// Accepts an optional `logo` file (multipart/form-data) and uploads to S3.
// Returns the church with a presigned logo URL when available.
// ---------------------------------------------------------------------------
router.post(
  "/create-church-with-logo",
  protect,
  systemAdminOnly,
  logoUpload.single("logo"),
  async (req, res, next) => {
    let uploadedLogoUrl = null;
    try {
      const {
        name,
        description,
        address,
        city,
        pincode,
        phone,
        email,
        website,
      } = req.body;

      if (!name) {
        return res.status(400).json({ message: "Church name is required" });
      }

      const existingChurch = await prisma.churches.findFirst({
        where: { name: name.trim() },
      });
      if (existingChurch) {
        return res
          .status(400)
          .json({ message: "A church with this name already exists" });
      }

      const churchData = {
        name: name.trim(),
        description: description?.trim() || null,
        address: address?.trim() || null,
        city:
          city != null && String(city).trim() !== ""
            ? String(city).trim()
            : null,
        pincode:
          pincode != null && String(pincode).trim() !== ""
            ? String(pincode).trim()
            : null,
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        website: website?.trim() || null,
        updatedAt: new Date(),
      };

      // Upload logo to S3 if a file was provided
      if (req.file) {
        try {
          const s3Url = await uploadToS3(
            req.file,
            process.env.S3_FOLDER || "images",
          );
          churchData.logo = s3Url;
          uploadedLogoUrl = s3Url;
        } catch (uploadError) {
          console.error("Logo upload to S3 failed:", uploadError.message);
          return res
            .status(500)
            .json({ message: "Error uploading logo to S3" });
        }
      }

      const nextId = await generateNextChurchId(prisma);

      let church;
      try {
        church = await prisma.$transaction(async (tx) => {
          return await tx.churches.create({
            data: { id: nextId, ...churchData },
          });
        });
      } catch (createErr) {
        // Clean up orphaned S3 upload if the DB write failed
        if (uploadedLogoUrl) {
          try {
            await deleteFromS3(uploadedLogoUrl);
          } catch (cleanupErr) {
            console.error("Orphaned logo cleanup failed:", cleanupErr.message);
          }
        }
        throw createErr;
      }

      // Return a short-lived presigned URL so the client can display the logo
      let signedLogo = church.logo || null;
      if (church.logo && church.logo.includes("amazonaws.com")) {
        try {
          signedLogo = await getPresignedUrl(church.logo);
        } catch (presignErr) {
          console.error("Logo presigning failed:", presignErr.message);
        }
      }

      res.status(201).json({
        message: "Church created successfully",
        church: { ...church, logo: signedLogo },
      });
    } catch (err) {
      console.error("Error creating church:", err);
      if (err.code === "P2002") {
        return res
          .status(400)
          .json({ message: "A church with this name already exists" });
      }
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// PUT /api/admin/change-super-admin-password — SYSTEM_ADMIN only
// ---------------------------------------------------------------------------
router.put(
  "/change-super-admin-password",
  protect,
  systemAdminOnly,
  async (req, res, next) => {
    try {
      const { superAdminId, newPassword } = req.body;

      if (!superAdminId || !newPassword) {
        return res.status(400).json({
          message: "Super admin ID and new password are required",
        });
      }
      if (newPassword.length < 6) {
        return res
          .status(400)
          .json({ message: "Password must be at least 6 characters long" });
      }

      const superAdmin = await prisma.user.findUnique({
        where: { id: superAdminId },
        select: { id: true, name: true, email: true, role: true },
      });
      if (!superAdmin)
        return res.status(404).json({ message: "Super admin not found" });
      if (superAdmin.role !== "SUPER_ADMIN")
        return res
          .status(400)
          .json({ message: "Target user is not a super admin" });

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const updatedUser = await prisma.user.update({
        where: { id: superAdminId },
        data: { password: hashedPassword },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          updatedAt: true,
        },
      });

      res.json({
        message: "Super admin password changed successfully",
        user: updatedUser,
      });
    } catch (err) {
      console.error("Super admin password change failed:", err.message);
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// PUT /api/admin/change-admin-password — SUPER_ADMIN only
// ---------------------------------------------------------------------------
router.put(
  "/change-admin-password",
  protect,
  superAdminOnly,
  async (req, res, next) => {
    try {
      const { adminId, newPassword } = req.body;

      if (!adminId || !newPassword) {
        return res
          .status(400)
          .json({ message: "Admin ID and new password are required" });
      }
      if (newPassword.length < 6) {
        return res
          .status(400)
          .json({ message: "Password must be at least 6 characters long" });
      }

      const currentSuperAdmin = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { churchId: true },
      });
      if (!currentSuperAdmin.churchId) {
        return res
          .status(400)
          .json({ message: "Super admin must be associated with a church" });
      }

      const targetAdmin = await prisma.user.findUnique({
        where: { id: adminId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          churchId: true,
        },
      });
      if (!targetAdmin)
        return res.status(404).json({ message: "Admin not found" });
      if (targetAdmin.role !== "ADMIN")
        return res.status(400).json({ message: "Target user is not an admin" });
      if (targetAdmin.churchId !== currentSuperAdmin.churchId) {
        return res.status(403).json({
          message: "You can only change passwords for admins in your church",
        });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const updatedUser = await prisma.user.update({
        where: { id: adminId },
        data: { password: hashedPassword },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          updatedAt: true,
        },
      });

      res.json({
        message: "Admin password changed successfully",
        user: updatedUser,
      });
    } catch (err) {
      console.error("Admin password change failed:", err.message);
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// PUT /api/admin/admin-status — SUPER_ADMIN only
// ---------------------------------------------------------------------------
router.put("/admin-status", protect, superAdminOnly, async (req, res, next) => {
  try {
    const { adminId, isActive } = req.body;

    if (!adminId || typeof isActive !== "boolean") {
      return res
        .status(400)
        .json({ message: "Admin ID and isActive(boolean) are required" });
    }

    const currentSuperAdmin = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { churchId: true },
    });
    if (!currentSuperAdmin.churchId) {
      return res
        .status(400)
        .json({ message: "Super admin must be associated with a church" });
    }

    const targetAdmin = await prisma.user.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        churchId: true,
        isActive: true,
      },
    });
    if (!targetAdmin)
      return res.status(404).json({ message: "Admin not found" });
    if (targetAdmin.role !== "ADMIN")
      return res.status(400).json({ message: "Target user is not an admin" });
    if (targetAdmin.churchId !== currentSuperAdmin.churchId) {
      return res.status(403).json({
        message: "You can only change status for admins in your church",
      });
    }

    const updatedAdmin = await prisma.user.update({
      where: { id: adminId },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        churchId: true,
      },
    });

    res.json({
      message: `Admin ${isActive ? "enabled" : "disabled"} successfully`,
      admin: updatedAdmin,
    });
  } catch (err) {
    console.error("Admin status change failed:", err.message);
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/admin/admin-services — SUPER_ADMIN only
// Bulk-fetch enabled services for every admin in the super-admin's church.
// ---------------------------------------------------------------------------
router.get(
  "/admin-services",
  protect,
  superAdminOnly,
  async (req, res, next) => {
    try {
      const currentSuperAdmin = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { churchId: true },
      });
      if (!currentSuperAdmin?.churchId) {
        return res
          .status(400)
          .json({ message: "Super admin must be associated with a church" });
      }

      const admins = await prisma.user.findMany({
        where: { churchId: currentSuperAdmin.churchId, role: "ADMIN" },
        select: { id: true, enabledServices: true },
      });

      const byAdminId = {};
      for (const a of admins) {
        byAdminId[a.id] = parseAdminEnabledServiceKeys(a.enabledServices);
      }

      res.json({ byAdminId });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/admin/:adminId/services — SUPER_ADMIN only
// ---------------------------------------------------------------------------
router.get(
  "/:adminId/services",
  protect,
  superAdminOnly,
  async (req, res, next) => {
    try {
      const { adminId } = req.params;

      const currentSuperAdmin = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { churchId: true },
      });
      if (!currentSuperAdmin?.churchId) {
        return res
          .status(400)
          .json({ message: "Super admin must be associated with a church" });
      }

      const targetAdmin = await prisma.user.findUnique({
        where: { id: adminId },
        select: { id: true, role: true, churchId: true },
      });
      if (!targetAdmin)
        return res.status(404).json({ message: "Admin not found" });
      if (targetAdmin.role !== "ADMIN")
        return res.status(400).json({ message: "Target user is not an admin" });
      if (targetAdmin.churchId !== currentSuperAdmin.churchId) {
        return res
          .status(403)
          .json({ message: "You can only access admins in your church" });
      }

      const adminUser = await prisma.user.findUnique({
        where: { id: adminId },
        select: { enabledServices: true },
      });

      const serviceKeys = parseAdminEnabledServiceKeys(
        adminUser?.enabledServices,
      );

      res.json({ adminId, serviceKeys });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// PUT /api/admin/:adminId/services — SUPER_ADMIN only
// ---------------------------------------------------------------------------
router.put(
  "/:adminId/services",
  protect,
  superAdminOnly,
  async (req, res, next) => {
    try {
      const { adminId } = req.params;
      const { serviceKeys, name, responsibility, password } = req.body;

      const keys = canonicalizeServiceKeys(serviceKeys);

      const currentSuperAdmin = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { churchId: true },
      });
      if (!currentSuperAdmin?.churchId) {
        return res
          .status(400)
          .json({ message: "Super admin must be associated with a church" });
      }

      const targetAdmin = await prisma.user.findUnique({
        where: { id: adminId },
        select: { id: true, role: true, churchId: true, enabledServices: true },
      });
      if (!targetAdmin)
        return res.status(404).json({ message: "Admin not found" });
      if (targetAdmin.role !== "ADMIN")
        return res.status(400).json({ message: "Target user is not an admin" });
      if (targetAdmin.churchId !== currentSuperAdmin.churchId) {
        return res
          .status(403)
          .json({ message: "You can only update admins in your church" });
      }

      // Validate services if serviceKeys are being updated
      if (keys.length > 0) {
        const churchConfig = await prisma.churchConfig.findUnique({
          where: { churchId: currentSuperAdmin.churchId },
          select: { services: true },
        });

        const enabled = churchConfig?.services
          ? Object.entries(churchConfig.services)
              .filter(([, cfg]) => cfg?.enabled === true)
              .map(([k]) => k)
          : [];

        const invalid = keys.filter(
          (k) =>
            !enabled.includes(k) && !ADMIN_SERVICE_ALWAYS_VALID.includes(k),
        );
        if (invalid.length) {
          return res.status(400).json({
            message: `Invalid services selected: ${invalid.join(", ")}`,
          });
        }
      }

      // Build update data object
      const updateData = {};
      if (keys.length > 0) {
        updateData.enabledServices = keys;
      }
      if (name !== undefined && name !== null && name !== "") {
        updateData.name = name;
      }
      if (
        responsibility !== undefined &&
        responsibility !== null &&
        responsibility !== ""
      ) {
        updateData.responsibility = responsibility;
      }
      // Handle password update - only if provided and not empty
      if (password && password.trim() !== "") {
        if (password.length < 6) {
          return res
            .status(400)
            .json({ message: "Password must be at least 6 characters" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        updateData.password = hashedPassword;
      }

      await prisma.user.update({
        where: { id: adminId },
        data: updateData,
        select: { id: true },
      });

      res.json({
        message: "Admin updated successfully",
        adminId,
        serviceKeys: keys.length > 0 ? keys : targetAdmin.enabledServices,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// PUT /api/admin/super-admin/:superAdminId — SYSTEM_ADMIN only
// Update super admin email and password (church fields use PUT /api/churches/:id).
// ---------------------------------------------------------------------------
router.put(
  "/super-admin/:superAdminId",
  protect,
  systemAdminOnly,
  async (req, res, next) => {
    try {
      const { superAdminId } = req.params;
      const { email, password } = req.body;

      if (!email || typeof email !== "string") {
        return res.status(400).json({ message: "Email is required" });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const superAdmin = await prisma.user.findUnique({
        where: { id: superAdminId },
        select: { id: true, role: true, email: true },
      });

      if (!superAdmin) {
        return res.status(404).json({ message: "Super admin not found" });
      }
      if (superAdmin.role !== "SUPER_ADMIN") {
        return res
          .status(400)
          .json({ message: "Target user is not a super admin" });
      }

      const duplicate = await prisma.user.findFirst({
        where: {
          email: normalizedEmail,
          id: { not: superAdminId },
        },
        select: { id: true },
      });
      if (duplicate) {
        return res.status(400).json({ message: "Email is already in use" });
      }

      // Build update data - only hash password if provided
      const updateData = { email: normalizedEmail, updatedAt: new Date() };
      if (password && password.trim()) {
        updateData.password = await bcrypt.hash(password.trim(), 10);
      }

      const updated = await prisma.user.update({
        where: { id: superAdminId },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          churchId: true,
        },
      });

      console.log("Super admin updated successfully:", updated.email);
      res.json({ message: "Super admin updated successfully", user: updated });
    } catch (err) {
      console.error("Super admin update failed:", err.message);
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /api/admin/super-admin/:superAdminId — SYSTEM_ADMIN only
// Deletes the super admin, all admins under their church, the church config,
// and the church itself.  Attempts to remove the church logo from S3.
// ---------------------------------------------------------------------------
router.delete(
  "/super-admin/:superAdminId",
  protect,
  systemAdminOnly,
  async (req, res, next) => {
    try {
      const { superAdminId } = req.params;

      const superAdmin = await prisma.user.findUnique({
        where: { id: superAdminId },
        select: { id: true, role: true, churchId: true },
      });
      if (!superAdmin)
        return res.status(404).json({ message: "Super admin not found" });
      if (superAdmin.role !== "SUPER_ADMIN")
        return res
          .status(400)
          .json({ message: "Target user is not a super admin" });
      if (!superAdmin.churchId)
        return res
          .status(400)
          .json({ message: "Super admin must be associated with a church" });

      const churchId = superAdmin.churchId;

      const church = await prisma.churches.findUnique({
        where: { id: churchId },
        select: { id: true, logo: true },
      });
      if (!church) return res.status(404).json({ message: "Church not found" });
      if (churchId === "default-church-id") {
        return res
          .status(400)
          .json({ message: "Cannot delete default church" });
      }

      await prisma.$transaction(async (tx) => {
        await tx.user.updateMany({
          where: { churchId },
          data: { isActive: false },
        });
        await tx.churches.update({
          where: { id: churchId },
          data: { isActive: false, updatedAt: new Date() },
        });
      });

      // Best-effort logo cleanup – don't fail the response if S3 errors
      if (church.logo && church.logo.includes("amazonaws.com")) {
        try {
          await deleteFromS3(church.logo);
        } catch (deleteError) {
          console.error("Logo deletion from S3 failed:", deleteError.message);
        }
      }

      res.json({
        message: "Super admin and church deleted successfully",
        superAdminId,
        churchId,
      });
    } catch (err) {
      if (err?.code === "P2003") {
        return res.status(409).json({
          message:
            "Cannot delete this church because it still has members or service records. " +
            "Remove that data first, or disable the super admin instead.",
        });
      }
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /api/admin/:adminId — SUPER_ADMIN only
// Hard-deletes the admin; falls back to disabling when FK constraints exist.
// ---------------------------------------------------------------------------
router.delete("/:adminId", protect, superAdminOnly, async (req, res, next) => {
  try {
    const { adminId } = req.params;

    const currentSuperAdmin = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { churchId: true },
    });
    if (!currentSuperAdmin?.churchId) {
      return res
        .status(400)
        .json({ message: "Super admin must be associated with a church" });
    }

    const targetAdmin = await prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true, role: true, churchId: true },
    });
    if (!targetAdmin)
      return res.status(404).json({ message: "Admin not found" });
    if (targetAdmin.role !== "ADMIN")
      return res.status(400).json({ message: "Target user is not an admin" });
    if (targetAdmin.churchId !== currentSuperAdmin.churchId) {
      return res
        .status(403)
        .json({ message: "You can only delete admins in your church" });
    }

    try {
      await prisma.user.delete({
        where: { id: adminId },
        select: { id: true },
      });
      return res.json({ message: "Admin deleted successfully", adminId });
    } catch (deleteErr) {
      if (deleteErr?.code === "P2003") {
        const updated = await prisma.user.update({
          where: { id: adminId },
          data: { isActive: false },
          select: { id: true, isActive: true },
        });
        return res.status(200).json({
          message:
            "Admin has related records, so it was disabled instead of deleted",
          adminId,
          admin: updated,
        });
      }
      throw deleteErr;
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;
