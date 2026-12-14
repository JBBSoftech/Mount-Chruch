const express = require("express");
const enforceImageSizeLimit = require("../middleware/imageSize.middleware");
const router = express.Router();
const prisma = require("../config/db");
const {
  protect,
  churchAccess,
  withChurchFilter,
} = require("../middleware/auth.middleware");
const { randomUUID } = require("crypto");

// GET all families (public - for shared form link)
router.get("/public", async (req, res, next) => {
  try {
    const { churchId, familyId } = req.query;

    if (!churchId && !familyId)
      return res.status(400).json({ message: "churchId or familyId required" });
    const where = {};
    if (churchId) where.churchId = churchId;
    if (familyId) where.id = familyId;

    console.log(
      "Public families request - churchId:",
      churchId,
      "familyId:",
      familyId,
      "where:",
      where,
    );

    const families = await prisma.family.findMany({
      where,
      select: {
        id: true,
        familyIdNo: true,
        headName: true,
        headNamePrefix: true,
        churchId: true,
      },
      orderBy: { createdAt: "desc" },
    });

    console.log(
      "Families returned:",
      families.map((f) => ({
        id: f.id,
        familyIdNo: f.familyIdNo,
        headName: f.headName,
      })),
    );

    res.json(families);
  } catch (err) {
    next(err);
  }
});
router.use(enforceImageSizeLimit);

// GET all families
router.get(
  "/",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const families = await prisma.family.findMany({
        where: req.churchFilter,
        orderBy: { createdAt: "desc" },
      });

      const familyIds = (families || []).map((f) => f.id).filter(Boolean);

      const members = familyIds.length
        ? await prisma.member.findMany({
            where: {
              familyId: { in: familyIds },
            },
            select: {
              id: true,
              familyId: true,
              firstName: true,
              lastName: true,
              relationship: true,
              gender: true,
              status: true,
              contactNo: true,
              offeringsTotal: true,
              memberPhoto: true,
            },
            orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
          })
        : [];

      // Use Map for O(1) lookups instead of nested loops
      const byFamilyId = new Map();
      for (const m of members) {
        const key = m.familyId;
        if (!byFamilyId.has(key)) byFamilyId.set(key, []);
        byFamilyId.get(key).push(m);
      }

      res.json(
        (families || []).map((f) => ({
          ...f,
          Member: byFamilyId.get(f.id) || [],
        })),
      );
    } catch (err) {
      next(err);
    }
  },
);

// GET single family
router.get(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const family = await prisma.family.findFirst({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
      });
      if (!family) return res.status(404).json({ message: "Family not found" });
      res.json(family);
    } catch (err) {
      next(err);
    }
  },
);

// POST create family
router.post(
  "/",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    const maxRetries = 5;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        attempt++;
        console.log(
          "[Family Create] Attempt:",
          attempt,
          "churchId:",
          req.churchId,
          "body:",
          req.body,
        );

        // Generate unique Family ID and create family in a single transaction
        const family = await prisma.$transaction(async (tx) => {
          const church = await tx.churches.findUnique({
            where: { id: req.churchId },
            select: { name: true },
          });

          if (!church) {
            throw new Error(`Church not found with ID: ${req.churchId}`);
          }

          const churchName = (church?.name || "").trim();
          const rawPrefix = churchName.replace(/\s+/g, "").toUpperCase();
          const prefixLetters = (rawPrefix.slice(0, 2) || "XX").padEnd(2, "X");
          const familyIdPrefix = `F${prefixLetters}`;

          // Get the highest existing family ID for this church (familyIdNo is unique per church)
          const lastFamily = await tx.family.findFirst({
            where: {
              ...req.churchFilter,
              familyIdNo: { startsWith: familyIdPrefix },
            },
            orderBy: { familyIdNo: "desc" },
            select: { familyIdNo: true },
          });

          let nextNumber = 1;

          if (lastFamily && lastFamily.familyIdNo) {
            const match = lastFamily.familyIdNo.match(
              new RegExp(`^${familyIdPrefix}(\\d+)$`),
            );
            if (match) {
              nextNumber = parseInt(match[1]) + 1;
            }
          }

          // Add offset for retries (handles collisions under concurrency)
          nextNumber = nextNumber + (attempt - 1);

          // Format as 3-digit number with leading zeros
          const familyIdNo = `${familyIdPrefix}${String(nextNumber).padStart(3, "0")}`;

          console.log(
            "[Family Create] Generated familyIdNo:",
            familyIdNo,
            "length:",
            familyIdNo.length,
          );

          // Create family with generated ID (ignore any familyIdNo, id, and churchId from request)
          const {
            familyIdNo: _,
            id: __,
            churchId: ___,
            ...createData
          } = req.body;

          createData.headName = String(createData.headName || "").trim();

          createData.headNamePrefix = createData.headNamePrefix?.trim() || null;

          if (!createData.headName) {
            throw new Error("Family head name is required");
          }
          // Validate field lengths before database operation
          if (createData.headName && createData.headName.length > 50) {
            throw new Error(
              `headName exceeds 50 characters (got ${createData.headName.length})`,
            );
          }
          if (
            createData.headNamePrefix &&
            createData.headNamePrefix.length > 10
          ) {
            throw new Error(
              `headNamePrefix exceeds 10 characters (got ${createData.headNamePrefix.length})`,
            );
          }
          if (familyIdNo.length > 20) {
            throw new Error(
              `familyIdNo exceeds 20 characters (got ${familyIdNo.length})`,
            );
          }
          // familyPhoto no longer has a length limit (removed VarChar(500) constraint)

          // Log the data being created to identify which field is too long
          const finalData = {
            id: randomUUID(),
            ...createData,
            familyIdNo, // Override with generated ID
            updatedAt: new Date(),
            updatedById: req.user?.id,
            ...req.churchFilter,
          };

          console.log(
            "[Family Create] Final data:",
            JSON.stringify(finalData, null, 2),
          );

          return await tx.family.create({
            data: finalData,
          });
        });

        console.log("[Family Create] Success:", family.id);
        res.status(201).json(family);
        return;
      } catch (err) {
        console.error("[Family Create] Error:", err);
        // If unique constraint violation, retry with different ID
        if (
          err.code === "P2002" &&
          err.meta?.target?.includes("familyIdNo") &&
          attempt < maxRetries
        ) {
          console.log(
            "[Family Create] Retrying due to unique constraint violation",
          );
          continue;
        }
        // If max retries reached or different error, handle normally
        if (attempt >= maxRetries) {
          console.error("[Family Create] Max retries reached");
          return res.status(409).json({
            message: "Unable to generate unique Family ID. Please try again.",
          });
        }
        next(err);
        return;
      }
    }
  },
);

// PUT update family
router.put(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      // Prevent users from changing the familyIdNo
      const { familyIdNo, ...updateData } = req.body;
      if (updateData.headName !== undefined) {
        updateData.headName = String(updateData.headName).trim();

        if (!updateData.headName || updateData.headName.length > 50) {
          return res.status(400).json({
            message: "Family head name must be between 1 and 50 characters",
          });
        }
      }

      if (updateData.headNamePrefix !== undefined) {
        updateData.headNamePrefix = updateData.headNamePrefix?.trim() || null;

        if (updateData.headNamePrefix?.length > 10) {
          return res.status(400).json({
            message: "Family prefix cannot exceed 10 characters",
          });
        }
      }

      const family = await prisma.family.updateMany({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
        data: {
          ...updateData,
          updatedAt: new Date(),
          updatedById: req.user?.id,
        },
      });
      if (family.count === 0)
        return res.status(404).json({ message: "Family not found" });
      res.json(family);
    } catch (err) {
      next(err);
    }
  },
);

// DELETE family
router.delete(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      // First, delete all members associated with this family
      await prisma.member.deleteMany({
        where: {
          familyId: req.params.id,
          ...req.churchFilter,
        },
      });

      // Then delete the family
      const result = await prisma.family.deleteMany({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
      });
      if (result.count === 0)
        return res.status(404).json({ message: "Family not found" });
      res.json({ message: "Family and all its members deleted successfully" });
    } catch (err) {
      next(err);
    }
  },
);

module.exports = router;
