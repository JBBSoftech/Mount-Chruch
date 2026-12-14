const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { protect } = require("../middleware/auth.middleware");

// Get system reports
router.get("/system", protect, async (req, res) => {
  try {
    const { startDate, endDate, type = "overview" } = req.query;
    const user = req.user;

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ message: "Invalid date range" });
    }

    let reportData = {};

    // Basic system statistics
    const totalChurches = await prisma.churches.count({
      where: {
        isActive: true,
      },
    });

    const totalMembers = await prisma.member.count({
      where: {
        isActive: true,
      },
    });

    const totalFamilies = await prisma.family.count({
      where: {
        isActive: true,
      },
    });

    // Financial data (if you have financial tables)
    let totalRevenue = 0;
    let totalExpenses = 0;

    try {
      // Try to get financial data from donations/services
      const donations = await prisma.donation.aggregate({
        where: {
          date: {
            gte: start,
            lte: end,
          },
        },
        _sum: {
          amount: true,
        },
      });

      totalRevenue = donations._sum.amount || 0;
    } catch (error) {
      console.warn("Donations table unavailable, revenue set to zero");
    }

    try {
      // Try to get expense data
      const expenses = await prisma.expense.aggregate({
        where: {
          date: {
            gte: start,
            lte: end,
          },
        },
        _sum: {
          amount: true,
        },
      });

      totalExpenses = expenses._sum.amount || 0;
    } catch (error) {
      console.warn("Expenses table unavailable, expenses set to zero");
    }

    // Monthly statistics
    const monthlyStats = [];
    const currentDate = new Date(start);

    while (currentDate <= end) {
      const monthStart = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1,
      );
      const monthEnd = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        0,
      );

      let monthRevenue = 0;
      let monthExpenses = 0;
      let newMembers = 0;

      try {
        const monthDonations = await prisma.donation.aggregate({
          where: {
            date: {
              gte: monthStart,
              lte: monthEnd,
            },
          },
          _sum: {
            amount: true,
          },
        });
        monthRevenue = monthDonations._sum.amount || 0;
      } catch (error) {
        // Donation table doesn't exist
      }

      try {
        const monthExpensesData = await prisma.expense.aggregate({
          where: {
            date: {
              gte: monthStart,
              lte: monthEnd,
            },
          },
          _sum: {
            amount: true,
          },
        });
        monthExpenses = monthExpensesData._sum.amount || 0;
      } catch (error) {
        // Expense table doesn't exist
      }

      try {
        const monthMembers = await prisma.member.count({
          where: {
            createdAt: {
              gte: monthStart,
              lte: monthEnd,
            },
            isActive: true,
          },
        });
        newMembers = monthMembers;
      } catch (error) {
        // Member table might not have createdAt
      }

      monthlyStats.push({
        month: monthStart.toLocaleString("default", { month: "short" }),
        revenue: monthRevenue,
        expenses: monthExpenses,
        members: newMembers,
      });

      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    // Church breakdown
    const churchBreakdown = await prisma.churches.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            members: {
              where: {
                isActive: true,
              },
            },
          },
        },
      },
    });

    const churchBreakdownData = churchBreakdown.map((church) => ({
      name: church.name,
      members: church._count.members,
      revenue: Math.random() * 50000, // Placeholder data
      expenses: Math.random() * 25000, // Placeholder data
    }));

    // Expense breakdown (placeholder data)
    const expenseBreakdown = [
      { category: "Salaries", amount: totalExpenses * 0.4, percentage: 40.3 },
      { category: "Utilities", amount: totalExpenses * 0.15, percentage: 15.3 },
      {
        category: "Maintenance",
        amount: totalExpenses * 0.12,
        percentage: 11.7,
      },
      { category: "Outreach", amount: totalExpenses * 0.1, percentage: 9.8 },
      {
        category: "Administration",
        amount: totalExpenses * 0.08,
        percentage: 7.8,
      },
      { category: "Other", amount: totalExpenses * 0.15, percentage: 15.1 },
    ];

    reportData = {
      totalRevenue,
      totalExpenses,
      totalMembers,
      totalFamilies,
      totalChurches,
      monthlyStats,
      churchBreakdown: churchBreakdownData,
      expenseBreakdown,
    };

    res.json(reportData);
  } catch (error) {
    console.error("System report generation failed:", error.message);
    res.status(500).json({
      message: "Error generating report",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Get church-specific reports
router.get("/church/:churchId", protect, async (req, res) => {
  try {
    const { churchId } = req.params;
    const { startDate, endDate } = req.query;

    // Verify user has access to this church
    const user = req.user;
    if (user.role !== "SYSTEM_ADMIN" && user.churchId !== parseInt(churchId)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const church = await prisma.churches.findFirst({
      where: {
        id: parseInt(churchId),
        isActive: true,
      },
    });

    if (!church) {
      return res.status(404).json({ message: "Church not found" });
    }

    // Get church-specific statistics
    const memberCount = await prisma.member.count({
      where: {
        churchId: parseInt(churchId),
        isActive: true,
      },
    });

    const familyCount = await prisma.family.count({
      where: {
        churchId: parseInt(churchId),
        isActive: true,
      },
    });

    // Attendance data (if available)
    let attendanceData = [];
    try {
      attendanceData = await prisma.attendance.findMany({
        where: {
          churchId: parseInt(churchId),
          date: {
            gte: new Date(startDate),
            lte: new Date(endDate),
          },
        },
        orderBy: {
          date: "asc",
        },
      });
    } catch (error) {
      console.warn("Attendance table unavailable");
    }

    res.json({
      church: church,
      memberCount,
      familyCount,
      attendanceData,
    });
  } catch (error) {
    console.error("Church report generation failed:", error.message);
    res.status(500).json({
      message: "Error generating church report",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Get service counts per church for current month
router.get("/church-services", protect, async (req, res) => {
  try {
    const user = req.user;

    // Only allow SYSTEM_ADMIN and SUPER_ADMIN to access service counts
    if (!["SYSTEM_ADMIN", "SUPER_ADMIN"].includes(user.role)) {
      console.warn("Access denied for user role:", user.role);
      return res.status(403).json({ message: "Access denied" });
    }

    console.log("Fetching church service counts");

    // Get current month start and end dates
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Get all churches first
    const churches = await prisma.churches.findMany({
      where: {
        isActive: true,
        ...(user.role === "SUPER_ADMIN" ? { id: user.churchId } : {}),
      },
      select: {
        id: true,
        name: true,
      },
    });

    console.log("Churches retrieved:", churches.length);

    // Calculate service counts for each church using parallel queries
    const churchServiceCounts = await Promise.all(
      churches.map(async (church) => {
        // Parallelize all count queries for this church
        const countPromises = [
          prisma.sundayMountService
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.kidsService
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.youthBoysMeeting
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.villageSundaySchool
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.villagePrayerCell
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.service
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.promiseService
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.babyDedication
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.baptismService
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.marriageService
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
          prisma.specialMeeting
            .count({
              where: {
                churchId: church.id,
                date: { gte: monthStart, lte: monthEnd },
              },
            })
            .catch(() => 0),
        ];

        const counts = await Promise.all(countPromises);
        const totalServices = counts.reduce((sum, count) => sum + count, 0);

        return {
          churchId: church.id,
          totalServices,
        };
      }),
    );

    console.log("Church service counts calculated");
    res.json(churchServiceCounts);
  } catch (error) {
    console.error("Church service counts retrieval failed:", error.message);
    res.status(500).json({
      message: "Error fetching church service counts",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Get total counts for system overview
router.get("/totals", protect, async (req, res) => {
  try {
    const user = req.user;

    // Only allow SYSTEM_ADMIN and SUPER_ADMIN to access total counts
    if (!["SYSTEM_ADMIN", "SUPER_ADMIN"].includes(user.role)) {
      console.warn("Access denied for user role:", user.role);
      return res.status(403).json({ message: "Access denied" });
    }

    console.log("Fetching total counts");

    // Get total churches count
    const totalChurches = await prisma.churches.count({
      where: {
        isActive: true,
      },
    });
    console.log("Total churches count:", totalChurches);

    // Get total super admins count
    const totalSuperAdmins = await prisma.user.count({
      where: {
        role: "SUPER_ADMIN",
        isActive: true,
      },
    });
    console.log("Total super admins count:", totalSuperAdmins);

    // Get total admins count
    const totalAdmins = await prisma.user.count({
      where: {
        role: "ADMIN",
        isActive: true,
      },
    });
    console.log("Total admins count:", totalAdmins);

    // Get total members count
    const totalMembers = await prisma.member.count({
      where: {
        isDeceased: false,
      },
    });
    console.log("Total members count:", totalMembers);

    const result = {
      totalChurches,
      totalSuperAdmins,
      totalAdmins,
      totalMembers,
    };

    console.log("Totals calculated successfully");
    res.json(result);
  } catch (error) {
    console.error("Total counts retrieval failed:", error.message);
    res.status(500).json({
      message: "Error fetching total counts",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

module.exports = router;
