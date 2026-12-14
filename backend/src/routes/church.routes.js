const express = require("express");
const router = express.Router();
const {
  protect,
  adminOnly,
  superAdminOnly,
  systemAdminOnly,
} = require("../middleware/auth.middleware");
const multer = require("multer");
const path = require("path");
const bcrypt = require("bcryptjs");
const {
  uploadToS3,
  deleteFromS3,
  getPresignedUrl,
} = require("../utils/s3Upload");
const prisma = require("../config/db"); // Shared Prisma instance (not a new PrismaClient per file)

// ─── Helpers ────────────────────────────────────────────────────────────────

async function generateNextChurchId(prismaTx) {
  const last = await prismaTx.churches.findFirst({
    where: { id: { startsWith: "ch_" } },
    orderBy: { id: "desc" },
    select: { id: true },
  });

  const lastNum = last?.id ? parseInt(last.id.replace("ch_", ""), 10) : 0;
  const nextNum = Number.isFinite(lastNum) ? lastNum + 1 : 1;
  const padded = String(nextNum).padStart(3, "0");
  return `ch_${padded}`;
}

// ─── Multer (Logo Uploads → S3) ─────────────────────────────────────────────

const logoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif/;
    if (allowed.test(path.extname(file.originalname).toLowerCase())) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Only image files (jpeg, jpg, png, gif) are allowed for logos",
        ),
      );
    }
  },
});

// ─── Role Middleware ─────────────────────────────────────────────────────────

const superOrSystemAdmin = (req, res, next) => {
  if (!["SUPER_ADMIN", "SYSTEM_ADMIN"].includes(req.user?.role)) {
    return res.status(403).json({
      message: "Super Admin or System Admin only",
    });
  }

  next();
};

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * GET /api/churches
 * List all churches — Super Admin or System Admin only
 */
router.get("/", protect, superOrSystemAdmin, async (req, res) => {
  try {
    const churches = await prisma.churches.findMany({
      orderBy: { createdAt: "desc" },
    });

    const signedChurches = await Promise.all(
      churches.map(async (church) => {
        if (church.logo && church.logo.includes("amazonaws.com")) {
          try {
            church.logo = await getPresignedUrl(church.logo);
          } catch (presignErr) {
            console.error("Logo presigning failed:", presignErr.message);
          }
        }
        return church;
      }),
    );

    res.json(signedChurches);
  } catch (error) {
    console.error("Churches retrieval failed:", error.message);
    res.status(500).json({ message: "Error fetching churches" });
  }
});

/**
 * GET /api/churches/my-church
 * Get the authenticated user's own church.
 * NOTE: Must be registered BEFORE /:id to avoid Express matching "my-church" as an :id param.
 */
router.get("/my-church", protect, async (req, res) => {
  try {
    if (!req.user.churchId) {
      return res
        .status(400)
        .json({ message: "User not assigned to any church" });
    }

    const church = await prisma.churches.findUnique({
      where: { id: req.user.churchId },
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        city: true,
        phone: true,
        email: true,
        website: true,
        logo: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!church) {
      return res.status(404).json({ message: "Church not found" });
    }

    if (church.logo && church.logo.includes("amazonaws.com")) {
      try {
        church.logo = await getPresignedUrl(church.logo);
      } catch (presignErr) {
        console.error("Logo presigning failed:", presignErr.message);
      }
    }

    res.json(church);
  } catch (error) {
    console.error("User church retrieval failed:", error.message);
    res.status(500).json({ message: "Error fetching church" });
  }
});

/**
 * GET /api/churches/:id
 * Get a single church by ID — accessible by Super/System Admin or same-church users
 */
router.get("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;

    const church = await prisma.churches.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        city: true,
        pincode: true,
        phone: true,
        email: true,
        website: true,
        logo: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!church) {
      console.warn("Church lookup failed:", id);
      return res.status(404).json({ message: "Church not found" });
    }

    console.log("Church record located:", { id: church.id, name: church.name });

    const hasAccess =
      req.user.role === "SYSTEM_ADMIN" || req.user.churchId === id;

    if (!hasAccess) {
      console.warn("Access denied:", { user: req.user.role, church: id });
      return res.status(403).json({ message: "Access denied" });
    }

    if (church.logo && church.logo.includes("amazonaws.com")) {
      try {
        church.logo = await getPresignedUrl(church.logo);
      } catch (presignErr) {
        console.error("Logo presigning failed:", presignErr.message);
      }
    }

    res.json(church);
  } catch (error) {
    console.error("Church retrieval failed:", error.message);
    res.status(500).json({ message: "Error fetching church" });
  }
});

/**
 * GET /api/churches/:id/logo-dataurl
 * Get church logo as a data URL (bypasses S3 CORS)
 */
router.get("/:id/logo-dataurl", protect, async (req, res) => {
  try {
    const { id } = req.params;

    const church = await prisma.churches.findUnique({
      where: { id },
      select: { logo: true },
    });

    if (!church || !church.logo) {
      return res.status(404).json({ message: "Logo not found" });
    }

    const hasAccess =
      ["SUPER_ADMIN", "SYSTEM_ADMIN"].includes(req.user.role) ||
      req.user.churchId === id;

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Fetch the image from S3 (backend can do this without CORS)
    const response = await fetch(church.logo);
    if (!response.ok) {
      throw new Error(`Failed to fetch logo: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64 = buffer.toString("base64");
    const contentType = response.headers.get("content-type") || "image/jpeg";
    const dataUrl = `data:${contentType};base64,${base64}`;

    res.json({ dataUrl });
  } catch (error) {
    console.error("Logo data URL retrieval failed:", error.message);
    res.status(500).json({ message: "Error fetching logo" });
  }
});

/**
 * POST /api/churches
 * Create a new church — Super Admin or System Admin only
 */
router.post(
  "/",
  protect,
  superOrSystemAdmin,
  logoUpload.single("logo"),
  async (req, res) => {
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

      let logoUrl = null;
      if (req.file) {
        try {
          logoUrl = await uploadToS3(
            req.file,
            process.env.S3_FOLDER || "images",
          );
        } catch (uploadError) {
          console.error("Logo upload to S3 failed:", uploadError.message);
          return res
            .status(500)
            .json({ message: "Error uploading logo to S3" });
        }
      }

      const church = await prisma.$transaction(async (tx) => {
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const nextId = await generateNextChurchId(tx);
          try {
            return await tx.churches.create({
              data: {
                id: nextId,
                name,
                description,
                address,
                city:
                  city != null && String(city).trim() !== ""
                    ? String(city).trim()
                    : null,
                pincode:
                  pincode != null && String(pincode).trim() !== ""
                    ? String(pincode).trim()
                    : null,
                phone,
                email,
                website,
                logo: logoUrl,
                updatedAt: new Date(),
              },
            });
          } catch (e) {
            if (e?.code === "P2002") continue; // Unique constraint — retry
            throw e;
          }
        }
        throw new Error(
          "Failed to generate a unique church ID after 5 attempts",
        );
      });

      res.status(201).json(church);
    } catch (error) {
      console.error("Church creation failed:", error.message);
      res.status(500).json({ message: "Error creating church" });
    }
  },
);

/**
 * PUT /api/churches/:id
 * Update a church — Super/System Admin or Church Admin for their own church.
 * Accepts an optional logo file upload.
 */
router.put("/:id", protect, logoUpload.single("logo"), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      address,
      city,
      pincode,
      phone,
      email,
      website,
      isActive,
    } = req.body;

    const canUpdate =
      ["SUPER_ADMIN", "SYSTEM_ADMIN"].includes(req.user.role) ||
      req.user.churchId === id;
    if (!["SUPER_ADMIN", "SYSTEM_ADMIN"].includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (
      isActive !== undefined &&
      !["SUPER_ADMIN", "SYSTEM_ADMIN"].includes(req.user.role)
    ) {
      return res.status(403).json({
        message: "Only Super Admin or System Admin can change active status",
      });
    }

    const currentChurch = await prisma.churches.findUnique({
      where: { id },
      select: { logo: true },
    });

    if (!currentChurch) {
      return res.status(404).json({ message: "Church not found" });
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (address !== undefined) updateData.address = address;
    if (city !== undefined) {
      updateData.city =
        city === "" || city == null ? null : String(city).trim();
    }
    if (pincode !== undefined) {
      updateData.pincode =
        pincode === "" || pincode == null ? null : String(pincode).trim();
    }
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (website !== undefined) updateData.website = website;
    if (isActive !== undefined) updateData.isActive = isActive;
    updateData.updatedAt = new Date();

    if (req.file) {
      try {
        const s3Url = await uploadToS3(
          req.file,
          process.env.S3_FOLDER || "images",
        );
        updateData.logo = s3Url;

        if (
          currentChurch.logo &&
          currentChurch.logo.includes("amazonaws.com")
        ) {
          try {
            await deleteFromS3(currentChurch.logo);
          } catch (deleteError) {
            console.error("Old logo deletion failed:", deleteError.message);
            // Non-fatal — continue with update
          }
        }
      } catch (uploadError) {
        console.error("Logo upload to S3 failed:", uploadError.message);
        return res.status(500).json({ message: "Error uploading logo to S3" });
      }
    }

    const church = await prisma.churches.update({
      where: { id },
      data: updateData,
    });

    res.json(church);
  } catch (error) {
    console.error("Church update failed:", error.message);
    res.status(500).json({ message: "Error updating church" });
  }
});

/**
 * DELETE /api/churches/:id
 * Delete a church — Super Admin or System Admin only.
 * Cleans up the S3 logo if present.
 */
router.delete("/:id", protect, superOrSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (id === "default-church-id") {
      return res.status(400).json({ message: "Cannot delete default church" });
    }

    const church = await prisma.churches.findUnique({
      where: { id },
      select: { logo: true },
    });

    await prisma.churches.update({
      where: { id },
      data: { isActive: false, updatedAt: new Date() },
    });
    if (church?.logo && church.logo.includes("amazonaws.com")) {
      try {
        await deleteFromS3(church.logo);
      } catch (deleteError) {
        console.error("Logo deletion failed:", deleteError.message);
        // Church is already deleted — non-fatal
      }
    }

    res.json({ message: "Church deleted successfully" });
  } catch (error) {
    console.error("Church deletion failed:", error.message);
    res.status(500).json({ message: "Error deleting church" });
  }
});

/**
 * POST /api/churches/:id/users
 * Create a user for a specific church — Super Admin or System Admin only
 */
router.post("/:id/users", protect, superOrSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    if (!["SUPER_ADMIN", "ADMIN", "USER"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const church = await prisma.churches.findUnique({ where: { id } });
    if (!church) {
      return res.status(404).json({ message: "Church not found" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role, churchId: id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        churchId: true,
        createdAt: true,
      },
    });

    res.status(201).json(user);
  } catch (error) {
    console.error("Church user creation failed:", error.message);
    res.status(500).json({ message: "Error creating user" });
  }
});

module.exports = router;
