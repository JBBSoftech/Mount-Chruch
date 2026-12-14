const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { protect } = require("../middleware/auth.middleware");

const crypto = require("crypto");

const toNullableString = (v) => {
  if (v === undefined || v === null) return null;
  if (typeof v !== "string") return String(v);
  const s = v.trim();
  return s === "" ? null : s;
};

const truncateNullable = (v, maxLen) => {
  const s = toNullableString(v);
  if (s === null) return null;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
};

const genId20 = () => crypto.randomBytes(16).toString("base64url").slice(0, 20);

const sanitizeMainMinister = (body, { withId } = { withId: false }) => {
  const data = {
    isMember: body.isMember === undefined ? undefined : Boolean(body.isMember),
    memberId: truncateNullable(body.memberId, 20),
    ministerName: truncateNullable(body.ministerName, 100),
    designation: truncateNullable(body.designation, 100),
    phone: truncateNullable(body.phone, 20),
    email: truncateNullable(body.email, 50),
    isActive: body.isActive === undefined ? undefined : Boolean(body.isActive),
    churchId: truncateNullable(body.churchId, 20),
    // Non-member fields
    firstName: truncateNullable(body.firstName, 100),
    lastName: truncateNullable(body.lastName, 100),
    gender: truncateNullable(body.gender, 20),
    birthdayDate: body.birthdayDate ? new Date(body.birthdayDate) : null,
    weddingDate: body.weddingDate ? new Date(body.weddingDate) : null,
    baptismDate: body.baptismDate ? new Date(body.baptismDate) : null,
    address: truncateNullable(body.address, 255),
    contactNo: truncateNullable(body.contactNo, 20),
  };

  if (withId) data.id = genId20();

  // Remove undefined keys so Prisma uses defaults when appropriate
  Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
  return data;
};

const sanitizePrayerRoomMinister = (body, { withId } = { withId: false }) => {
  const data = {
    isMember: body.isMember === undefined ? undefined : Boolean(body.isMember),
    memberId: truncateNullable(body.memberId, 50),
    ministerName: truncateNullable(body.ministerName, 100),
    designation: truncateNullable(body.designation, 100),
    phone: truncateNullable(body.phone, 10),
    email: truncateNullable(body.email, 50),
    isActive: body.isActive === undefined ? undefined : Boolean(body.isActive),
    churchId: truncateNullable(body.churchId, 20),
    // Non-member fields
    firstName: truncateNullable(body.firstName, 100),
    lastName: truncateNullable(body.lastName, 100),
    gender: truncateNullable(body.gender, 20),
    birthdayDate: body.birthdayDate ? new Date(body.birthdayDate) : null,
    age: body.age ? Number(body.age) : null,
    weddingDate: body.weddingDate ? new Date(body.weddingDate) : null,
    marriedYears: body.marriedYears ? Number(body.marriedYears) : null,
    baptismDate: body.baptismDate ? new Date(body.baptismDate) : null,
    baptizedYears: body.baptizedYears ? Number(body.baptizedYears) : null,
    address: truncateNullable(body.address, 255),
    contactNo: truncateNullable(body.contactNo, 20),
  };

  if (withId) data.id = genId20();
  Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
  return data;
};

const buildCrud = (model, options = {}) => {
  const r = express.Router();

  r.get("/", protect, async (req, res, next) => {
    try {
      const where = {};
      if (req.user?.role !== "SYSTEM_ADMIN" && req.user?.churchId) {
        where.churchId = req.user.churchId;
      }
      const items = await prisma[model].findMany({
        where,
        include: options.include,
        orderBy: options.orderBy || { createdAt: "desc" },
      });
      res.json(items);
    } catch (err) {
      next(err);
    }
  });

  r.get("/:id", protect, async (req, res, next) => {
    try {
      const where = { id: req.params.id };
      if (req.user?.role !== "SYSTEM_ADMIN" && req.user?.churchId) {
        where.churchId = req.user.churchId;
      }

      const item = await prisma[model].findFirst({
        where,
        include: options.include,
      });
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (err) {
      next(err);
    }
  });

  r.post("/", protect, async (req, res, next) => {
    try {
      let data = req.body;
      if (model === "mainMinister")
        data = sanitizeMainMinister(req.body, { withId: true });
      if (model === "prayerRoomMinister")
        data = sanitizePrayerRoomMinister(req.body, { withId: true });

      if (req.user?.role !== "SYSTEM_ADMIN" && req.user?.churchId) {
        data.churchId = req.user.churchId;
      }

      // Add updatedAt timestamp for models that require it
      if (model === "mainMinister" || model === "prayerRoomMinister") {
        data.updatedAt = new Date();
        // Add updatedById to track who created/updated the record
        data.updatedById = req.user?.id;
      }

      // Debug: Log the data being sent to database
      console.log(`Creating ${model} with data:`, data);
      console.log("Field lengths:", {
        id: data.id?.length || 0,
        memberId: data.memberId?.length || 0,
        churchId: data.churchId?.length || 0,
        ministerName: data.ministerName?.length || 0,
        designation: data.designation?.length || 0,
        phone: data.phone?.length || 0,
        email: data.email?.length || 0,
        updatedById: data.updatedById?.length || 0,
      });

      const item = await prisma[model].create({
        data: data,
        include: options.include,
      });
      res.status(201).json(item);
    } catch (err) {
      console.error(`Error creating ${model}:`, err);
      console.error("Request body:", req.body);
      next(err);
    }
  });

  r.put("/:id", protect, async (req, res, next) => {
    try {
      let data = req.body;
      if (model === "mainMinister")
        data = sanitizeMainMinister(req.body, { withId: false });
      if (model === "prayerRoomMinister")
        data = sanitizePrayerRoomMinister(req.body, { withId: false });

      if (req.user?.role !== "SYSTEM_ADMIN") {
        delete data.churchId;
      }

      // Add updatedAt and updatedById for models that require it
      if (model === "mainMinister" || model === "prayerRoomMinister") {
        data.updatedAt = new Date();
        // Add updatedById to track who updated the record
        data.updatedById = req.user?.id;
      }

      const where = { id: req.params.id };
      if (req.user?.role !== "SYSTEM_ADMIN" && req.user?.churchId) {
        where.churchId = req.user.churchId;
      }

      const item = await prisma[model].update({
        where,
        data: data,
        include: options.include,
      });
      res.json(item);
    } catch (err) {
      next(err);
    }
  });

  r.delete("/:id", protect, async (req, res, next) => {
    try {
      const where = { id: req.params.id };
      if (req.user?.role !== "SYSTEM_ADMIN" && req.user?.churchId) {
        where.churchId = req.user.churchId;
      }

      await prisma[model].delete({ where });
      res.json({ message: "Deleted" });
    } catch (err) {
      next(err);
    }
  });

  return r;
};
const scopeWhere = (req, id) => {
  const where = { id };
  if (req.user?.role === "SYSTEM_ADMIN") return where;
  if (model === "mainMinisterAttendance") where.churchId = req.user.churchId;
  else where.PrayerRoomMinister = { churchId: req.user.churchId };
  return where;
};

const buildAttendanceCrud = (model) => {
  const r = express.Router();

  r.get("/", protect, async (req, res, next) => {
    try {
      const { ministerId, date } = req.query;
      const where = {};

      // Only add churchId filter for models that support it
      if (req.user?.role !== "SYSTEM_ADMIN" && req.user?.churchId) {
        if (model === "mainMinisterAttendance")
          where.churchId = req.user.churchId;
        else where.PrayerRoomMinister = { churchId: req.user.churchId };
      }

      if (ministerId) where.ministerId = ministerId;
      if (date) {
        // Handle DD-MM-YYYY format from frontend
        let d;
        if (typeof date === "string" && date.includes("-")) {
          const parts = date.split("-");
          if (parts.length === 3) {
            // Check if it's DD-MM-YYYY format (day first)
            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10);
            const year = parseInt(parts[2], 10);
            if (day <= 31 && month <= 12 && year >= 1000) {
              // It's DD-MM-YYYY format, convert to Date
              d = new Date(year, month - 1, day);
            } else {
              d = new Date(date);
            }
          } else {
            d = new Date(date);
          }
        } else {
          d = new Date(date);
        }

        if (isNaN(d.getTime())) {
          return res.status(400).json({ message: "Invalid date format" });
        }

        const next = new Date(d);
        next.setDate(next.getDate() + 1);
        where.date = { gte: d, lt: next };
      }

      const items = await prisma[model].findMany({
        where,
        orderBy: { date: "desc" },
      });
      res.json(items);
    } catch (err) {
      next(err);
    }
  });

  r.post("/", protect, async (req, res, next) => {
    try {
      const data = { ...req.body };
      if (data.date) data.date = new Date(data.date);

      const isMainMinisterModel = model === "mainMinisterAttendance";

      // Only add churchId if the model supports it (mainMinisterAttendance)
      if (
        isMainMinisterModel &&
        req.user?.churchId &&
        data.churchId === undefined
      ) {
        data.churchId = req.user.churchId;
      }

      // Add ID for models that require it (PrayerRoomMinisterAttendance)
      if (model === "prayerRoomMinisterAttendance" && !data.id) {
        data.id = crypto.randomBytes(16).toString("base64url").slice(0, 20);
      }

      // Add updatedById to track who created the record
      data.updatedById = req.user?.id;
      const item = await prisma[model].create({ data });
      res.status(201).json(item);
    } catch (err) {
      next(err);
    }
  });

  r.post("/bulk", protect, async (req, res, next) => {
    try {
      const { records } = req.body;
      if (!Array.isArray(records) || records.length === 0) {
        return res.status(400).json({ message: "Records array is required" });
      }

      const processedRecords = records.map((record) => {
        const data = { ...record };
        if (data.date) {
          // Convert to date only (YYYY-MM-DD) to match @db.Date schema
          // Handle DD-MM-YYYY format from frontend
          let dateObj;
          if (typeof data.date === "string" && data.date.includes("-")) {
            const parts = data.date.split("-");
            if (parts.length === 3) {
              // Check if it's DD-MM-YYYY format (day first)
              const day = parseInt(parts[0], 10);
              const month = parseInt(parts[1], 10);
              const year = parseInt(parts[2], 10);
              if (day <= 31 && month <= 12 && year >= 1000) {
                // It's DD-MM-YYYY format, convert to YYYY-MM-DD
                dateObj = new Date(year, month - 1, day);
              } else {
                // Try standard parsing
                dateObj = new Date(data.date);
              }
            } else {
              dateObj = new Date(data.date);
            }
          } else {
            dateObj = new Date(data.date);
          }

          if (isNaN(dateObj.getTime())) {
            throw new Error(`Invalid date format: ${data.date}`);
          }

          data.date = dateObj.toISOString().split("T")[0];
        }
        if (req.user?.churchId && data.churchId === undefined) {
          data.churchId = req.user.churchId;
        }
        // Generate ID and truncate fields to match database constraints
        data.id = genId20();
        data.ministerId = truncateNullable(data.ministerId, 20);
        data.churchId = truncateNullable(data.churchId, 20);
        data.absentReason = truncateNullable(data.absentReason, 100);
        // Add updatedById only for models that support it (mainMinisterAttendance has this field)
        if (model === "mainMinisterAttendance") {
          data.updatedById = req.user?.id;
        }

        // Debug logging to identify issue
        console.log("Processing attendance record:", {
          id: data.id,
          idLength: data.id?.length || 0,
          ministerId: data.ministerId,
          ministerIdLength: data.ministerId?.length || 0,
          absentReason: data.absentReason,
          absentReasonLength: data.absentReason?.length || 0,
          date: data.date,
          dateType: typeof data.date,
          updatedById: data.updatedById?.length || 0,
        });

        return data;
      });

      // Use upsert to handle duplicates gracefully
      const results = [];
      for (const record of processedRecords) {
        try {
          console.log("Attempting save for record:", record);
          const attendanceDate = new Date(record.date);
          const isMainMinisterModel = model === "mainMinisterAttendance";

          // Build where clause based on model type
          const findWhereClause = isMainMinisterModel
            ? {
                ministerId: record.ministerId,
                date: attendanceDate,
                churchId: record.churchId,
              }
            : {
                ministerId: record.ministerId,
                date: attendanceDate,
              };

          const existing = await prisma[model].findFirst({
            where: findWhereClause,
          });

          let result;
          if (existing) {
            const updateData = {
              present: record.present,
              absentReason: record.absentReason,
            };

            // Only add updatedById for models that support it (mainMinisterAttendance)
            if (isMainMinisterModel && record.updatedById) {
              updateData.updatedById = record.updatedById;
            }

            result = await prisma[model].update({
              where: { id: existing.id },
              data: updateData,
            });
          } else {
            const createData = {
              id: record.id,
              ministerId: record.ministerId,
              date: attendanceDate,
              present: record.present,
              absentReason: record.absentReason,
            };

            // Only add churchId if the model supports it (mainMinisterAttendance)
            if (isMainMinisterModel && record.churchId) {
              createData.churchId = record.churchId;
            }

            // Only add updatedById for models that support it (mainMinisterAttendance)
            if (isMainMinisterModel && record.updatedById) {
              createData.updatedById = record.updatedById;
            }

            result = await prisma[model].create({ data: createData });
          }
          results.push(result);
        } catch (err) {
          console.error("Error in upsert for record:", record);
          console.error("Field lengths:", {
            id: `${record.id} (${record.id?.length || 0})`,
            ministerId: `${record.ministerId} (${record.ministerId?.length || 0})`,
            absentReason: `${record.absentReason} (${record.absentReason?.length || 0})`,
          });
          throw err;
        }
      }

      res.status(201).json({
        message: "Attendance saved successfully",
        count: results.length,
      });
    } catch (err) {
      console.error("Bulk attendance error:", err);
      next(err);
    }
  });

  r.put("/:id", protect, async (req, res, next) => {
    try {
      const data = { ...req.body };
      if (data.date) data.date = new Date(data.date);
      // Add updatedById to track who updated the record
      data.updatedById = req.user?.id;
      delete data.id;
      delete data.churchId;
      const result = await prisma[model].updateMany({
        where: scopeWhere(req, req.params.id),
        data,
      });
      if (!result.count) return res.status(404).json({ message: "Not found" });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  r.delete("/:id", protect, async (req, res, next) => {
    try {
      const result = await prisma[model].deleteMany({
        where: scopeWhere(req, req.params.id),
      });
      if (!result.count) return res.status(404).json({ message: "Not found" });
      res.json({ message: "Deleted" });
    } catch (err) {
      next(err);
    }
  });

  return r;
};

router.use(
  "/main-ministers",
  buildCrud("mainMinister", { orderBy: { ministerName: "asc" } }),
);
router.use(
  "/main-minister-attendance",
  buildAttendanceCrud("mainMinisterAttendance"),
);
router.use(
  "/main-ministers/attendance",
  buildAttendanceCrud("mainMinisterAttendance"),
);

router.use(
  "/prayer-room-ministers",
  buildCrud("prayerRoomMinister", {
    include: { PrayerRoomMinisterAttendance: true },
    orderBy: { ministerName: "asc" },
  }),
);
router.use(
  "/prayer-room-minister-attendance",
  buildAttendanceCrud("prayerRoomMinisterAttendance"),
);
router.use(
  "/prayer-room-ministers/attendance",
  buildAttendanceCrud("prayerRoomMinisterAttendance"),
);

// Add date range endpoint for attendance exports
router.get(
  "/prayer-room-minister-attendance/range",
  protect,
  async (req, res, next) => {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res
          .status(400)
          .json({ message: "startDate and endDate are required" });
      }

      const where = {
        date: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      };

      if (req.user?.role !== "SYSTEM_ADMIN" && req.user?.churchId) {
        where.PrayerRoomMinister = {
          churchId: req.user.churchId,
        };
      }

      const items = await prisma.prayerRoomMinisterAttendance.findMany({
        where,
        orderBy: { date: "desc" },
      });

      res.json(items);
    } catch (err) {
      next(err);
    }
  },
);

// Add date range endpoint for main minister attendance exports
router.get(
  "/main-minister-attendance/range",
  protect,
  async (req, res, next) => {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res
          .status(400)
          .json({ message: "startDate and endDate are required" });
      }

      const where = {
        date: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      };

      if (req.user?.role !== "SYSTEM_ADMIN" && req.user?.churchId) {
        where.churchId = req.user.churchId;
      }

      const items = await prisma.mainMinisterAttendance.findMany({
        where,
        orderBy: { date: "desc" },
      });

      res.json(items);
    } catch (err) {
      next(err);
    }
  },
);

module.exports = router;
