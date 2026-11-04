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
    const { records } = req.body; // [{ memberId, familyId, present, date, reason }]

    if (!records || records.length === 0) {
      return res.status(400).json({ errorType: 'VALIDATION_ERROR', message: 'No attendance records provided' });
    }

    // Get the attendance date from first record
    const attendanceDate = new Date(records[0]?.date);

    // All records now use familyId as memberId - no processing needed
    const validRecords = records;

    if (validRecords.length === 0) {
      return res.status(400).json({ errorType: 'VALIDATION_ERROR', message: 'No attendance records provided' });
    }

    // Delete existing attendance for this date, then create new records
    const memberIds = validRecords.map(r => r.memberId);
    
    // Delete all existing attendance for this date and members
    await prisma.attendanceRecord.deleteMany({
      where: {
        memberId: { in: memberIds },
        date: {
          gte: new Date(attendanceDate.setHours(0, 0, 0, 0)),
          lt: new Date(attendanceDate.setHours(23, 59, 59, 999)),
        },
        churchId: req.user.churchId || req.user?.churchId || "default-church",
      },
    });
    
    await prisma.$transaction(async (tx) => {
      // Create new attendance records
      const createOps = validRecords.map((r) => {
        const data = {
          id: generateAttendanceId(),
          memberId: r.memberId,
          present: r.present,
          date: new Date(r.date),
          churchId: req.user.churchId || req.user?.churchId || "default-church",
          updatedById: req.user.id,
        };

        // Handle both 'reason' and 'absentReason' field names
        const reason = r.reason || r.absentReason;
        if (!r.present) {
          data.absentReason = reason ? reason.slice(0, 255) : null;
        }

        return tx.attendanceRecord.create({
          data,
        });
      });

      await Promise.all(createOps);
    });

    res.json({ message: "Attendance saved" });
  } catch (err) {
    // Identify specific error types
    let errorType = 'UNKNOWN_ERROR';
    let errorMessage = err.message;

    if (err.code === 'P2002') {
      errorType = 'DATABASE_CONSTRAINT_ERROR';
      errorMessage = 'Duplicate record - this attendance already exists';
    } else if (err.code === 'P2025') {
      errorType = 'RECORD_NOT_FOUND';
      errorMessage = 'Required record not found in database';
    } else if (err.message.includes('column') && err.message.includes('does not exist')) {
      errorType = 'DATABASE_FIELD_ERROR';
      errorMessage = 'Database field missing - check schema';
    } else if (err.message.includes('foreign key constraint')) {
      errorType = 'FOREIGN_KEY_ERROR';
      errorMessage = 'Invalid reference - related record not found';
    } else if (err.message.includes('ENOTFOUND') || err.message.includes('ECONNREFUSED')) {
      errorType = 'CONNECTION_ERROR';
      errorMessage = 'Database connection failed';
    } else if (!req.user) {
      errorType = 'AUTHENTICATION_ERROR';
      errorMessage = 'User not authenticated';
    } else if (!req.user.churchId) {
      errorType = 'AUTHORIZATION_ERROR';
      errorMessage = 'User church context missing';
    }

    console.error('Attendance error detected:', {
      errorType,
      message: errorMessage,
      originalError: err.message,
      stack: err.stack,
      requestBody: req.body,
      userInfo: {
        userId: req.user?.id,
        userEmail: req.user?.email,
        churchId: req.user?.churchId,
        role: req.user?.role
      },
      timestamp: new Date().toISOString()
    });

    // Send detailed error to frontend
    res.status(500).json({
      errorType,
      message: errorMessage,
      details: process.env.NODE_ENV === 'development' ? {
        originalError: err.message,
        stack: err.stack
      } : undefined
    });
  }
});

// GET attendance for a service date/type - Allow past dates for viewing
router.get("/", protect, async (req, res, next) => {
  try {
    const { date } = req.query;
    const where = {
      churchId: req.user.churchId || req.user?.churchId || "default-church"
    };
    if (date) {
      const d = new Date(date);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      where.date = { gte: d, lt: next };
    }
    const records = await prisma.attendanceRecord.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    console.log('Attendance records retrieved:', records.length);
    
    // If no records found, return empty array
    if (!records || records.length === 0) {
      console.warn('No attendance records found for specified date');
      return res.json([]);
    }
    
    res.json(records);
  } catch (err) { 
    console.error('Attendance fetch failed:', err.message);
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
});

// Test endpoint for mock data
router.get("/test", protect, async (req, res) => {
  console.log('Mock attendance data request received');
  
  // Get families to find a real family head pattern
  const families = await prisma.family.findMany({
    where: { churchId: req.user.churchId || "default-church" },
    take: 1
  });
  
  // Get the first member from that family
  const members = await prisma.member.findMany({
    where: { 
      familyId: families[0]?.id,
      churchId: req.user.churchId || "default-church"
    },
    take: 1
  });
  
  const mockData = [];
  if (members.length > 0) {
    mockData.push({
      id: "test-1",
      memberId: members[0].id, // Use real member ID
      churchId: req.user.churchId || "default-church",
      present: true,
      date: new Date(),
      createdAt: new Date()
    });
  }
  
  console.log('Mock data generated:', mockData.length);
  res.json(mockData);
});

// Get attendance for a date range (for monthly Excel export - Sundays only)
router.get("/range", protect, async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ message: "startDate and endDate are required" });
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Include the entire end date
    
    const where = {
      churchId: req.user.churchId || req.user?.churchId || "default-church",
      date: {
        gte: start,
        lte: end
      }
    };
    
    const records = await prisma.attendanceRecord.findMany({
      where,
      orderBy: { date: 'desc' }
    });
    
    console.log('Attendance records retrieved:', records.length);
    
    // Filter to only include Sundays
    const sundayRecords = records.filter(record => {
      const recordDate = new Date(record.date);
      const dayOfWeek = recordDate.getDay(); // 0 = Sunday
      return dayOfWeek === 0;
    });
    
    console.log('Sunday attendance records filtered:', sundayRecords.length);
    
    res.json(sundayRecords);
  } catch (err) { 
    console.error('Attendance range fetch failed:', err.message);
    res.status(500).json({ error: 'Failed to fetch attendance range' });
  }
});

module.exports = router;