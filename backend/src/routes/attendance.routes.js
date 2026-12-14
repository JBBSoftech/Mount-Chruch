const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { protect } = require("../middleware/auth.middleware");

const generateAttendanceId = () => {
  const prefix = "att";
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).slice(2, 8);
  return `${prefix}${timestamp}${randomStr}`.slice(0, 20);
};

// Mark attendance (bulk)
router.post("/bulk", protect, async (req, res, next) => {
  try {
    const { records } = req.body;

    // 1. Validate records
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        errorType: "VALIDATION_ERROR",
        message: "No attendance records provided",
      });
    }

    // 2. Validate church context
    const churchId = req.user?.churchId;

    if (!churchId) {
      return res.status(400).json({
        message: "Church context required",
      });
    }

    // 3. Validate individual records
    const seenMemberIds = new Set();

    for (const r of records) {
      if (!r.memberId || typeof r.memberId !== "string") {
        return res.status(400).json({
          message: "Each attendance record must have a valid memberId",
        });
      }

      if (typeof r.present !== "boolean") {
        return res.status(400).json({
          message: `Invalid attendance status for ${r.memberId}`,
        });
      }

      if (!r.date || Number.isNaN(new Date(r.date).getTime())) {
        return res.status(400).json({
          message: `Invalid attendance date for ${r.memberId}`,
        });
      }

      if (seenMemberIds.has(r.memberId)) {
        return res.status(400).json({
          message: `Duplicate attendance record for ${r.memberId}`,
        });
      }

      seenMemberIds.add(r.memberId);
    }

    // 4. Ensure all records belong to the same attendance date
    const attendanceDate = new Date(records[0].date);
    const dateKey = attendanceDate.toISOString().slice(0, 10);

    const differentDate = records.some(
      (r) => new Date(r.date).toISOString().slice(0, 10) !== dateKey,
    );

    if (differentDate) {
      return res.status(400).json({
        message: "All attendance records must have the same date",
      });
    }

    const dayStart = new Date(`${dateKey}T00:00:00.000Z`);
    const dayEnd = new Date(`${dateKey}T23:59:59.999Z`);

    const memberIds = records.map((r) => r.memberId);

    // 5. Delete existing records and create replacements atomically
    await prisma.$transaction([
      prisma.attendanceRecord.deleteMany({
        where: {
          memberId: { in: memberIds },
          date: {
            gte: dayStart,
            lte: dayEnd,
          },
          churchId,
        },
      }),

      prisma.attendanceRecord.createMany({
        data: records.map((r) => ({
          id: generateAttendanceId(),
          memberId: r.memberId,
          present: r.present,
          date: new Date(r.date),
          churchId,
          updatedById: req.user.id,
          absentReason: r.present
            ? null
            : String(r.reason || r.absentReason || "").slice(0, 255) || null,
        })),
      }),
    ]);

    return res.json({
      message: "Attendance saved",
      count: records.length,
    });
  } catch (error) {
    next(error);
  }
});

// GET attendance for a service date/type - Allow past dates for viewing
router.get("/", protect, async (req, res, next) => {
  try {
    const { date } = req.query;
    const where = {
      churchId: req.user.churchId || req.user?.churchId || "default-church",
    };
    if (date) {
      const d = new Date(date);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      where.date = { gte: d, lt: next };
    }
    const records = await prisma.attendanceRecord.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    console.log("Attendance records retrieved:", records.length);

    // If no records found, return empty array
    if (!records || records.length === 0) {
      console.warn("No attendance records found for specified date");
      return res.json([]);
    }

    res.json(records);
  } catch (err) {
    console.error("Attendance fetch failed:", err.message);
    res.status(500).json({ error: "Failed to fetch attendance" });
  }
});

// Test endpoint for mock data
router.get("/test", protect, async (req, res) => {
  console.log("Mock attendance data request received");

  // Get families to find a real family head pattern
  const families = await prisma.family.findMany({
    where: { churchId: req.user.churchId || "default-church" },
    take: 1,
  });

  // Get the first member from that family
  const members = await prisma.member.findMany({
    where: {
      familyId: families[0]?.id,
      churchId: req.user.churchId || "default-church",
    },
    take: 1,
  });

  const mockData = [];
  if (members.length > 0) {
    mockData.push({
      id: "test-1",
      memberId: members[0].id, // Use real member ID
      churchId: req.user.churchId || "default-church",
      present: true,
      date: new Date(),
      createdAt: new Date(),
    });
  }

  console.log("Mock data generated:", mockData.length);
  res.json(mockData);
});

// Get attendance for a date range (for monthly Excel export - Sundays only)
router.get("/range", protect, async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "startDate and endDate are required" });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Include the entire end date

    const where = {
      churchId: req.user.churchId || req.user?.churchId || "default-church",
      date: {
        gte: start,
        lte: end,
      },
    };

    const records = await prisma.attendanceRecord.findMany({
      where,
      orderBy: { date: "desc" },
    });

    console.log("Attendance records retrieved:", records.length);

    // Filter to only include Sundays
    const sundayRecords = records.filter((record) => {
      const recordDate = new Date(record.date);
      const dayOfWeek = recordDate.getDay(); // 0 = Sunday
      return dayOfWeek === 0;
    });

    console.log("Sunday attendance records filtered:", sundayRecords.length);

    res.json(sundayRecords);
  } catch (err) {
    console.error("Attendance range fetch failed:", err.message);
    res.status(500).json({ error: "Failed to fetch attendance range" });
  }
});

module.exports = router;
