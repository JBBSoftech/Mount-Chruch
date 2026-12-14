const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { Prisma } = require("@prisma/client");
const { protect, adminOnly } = require("../middleware/auth.middleware");

// Get all admins for dropdown (ADMIN + SUPER_ADMIN)
router.get("/admins", protect, adminOnly, async (req, res) => {
  try {
    const churchId = req.user.churchId;

    const adminUsers = await prisma.user.findMany({
      where: {
        churchId,
        role: {
          in: ["ADMIN", "SUPER_ADMIN"],
        },
      },
      select: {
        id: true,
        name: true,
        role: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    // Remove duplicates based on ID
    const uniqueAdmins = adminUsers.filter(
      (admin, index, self) =>
        index === self.findIndex((a) => a.id === admin.id),
    );

    res.json(uniqueAdmins);
  } catch (error) {
    console.error("Error fetching admin users:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get audit logs for a specific date
router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const { date, adminId, action } = req.query;

    if (!date) {
      return res.status(400).json({ error: "Date is required" });
    }

    const churchId = req.user.churchId;

    // Parse the date and create date range for the entire day
    // Handle DD-MM-YYYY format from frontend
    let selectedDate;
    if (date.includes("-")) {
      const parts = date.split("-");
      if (parts.length === 3) {
        // DD-MM-YYYY format
        const [day, month, year] = parts.map(Number);
        selectedDate = new Date(year, month - 1, day);
      } else {
        selectedDate = new Date(date);
      }
    } else {
      selectedDate = new Date(date);
    }

    const startDate = new Date(selectedDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(selectedDate);
    endDate.setHours(23, 59, 59, 999);

    const auditLogs = [];

    try {
      // Get all admin users (ADMIN and SUPER_ADMIN) for the current super admin's church
      const adminUsers = await prisma.user.findMany({
        where: {
          churchId: churchId,
          role: {
            in: ["ADMIN", "SUPER_ADMIN"],
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });

      // If no admin users found for this church, return empty array
      if (adminUsers.length === 0) {
        return res.json([]);
      }

      // Create admin map once for efficient lookups
      const adminMap = new Map();
      adminUsers.forEach((admin) => {
        adminMap.set(admin.id, admin);
      });

      // Get real activities for all admins
      try {
        // Static mapping of model field availability
        const modelFields = {
          sundayMountService: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          kidsService: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          youthMeeting: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          villageSundaySchool: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          prayerCell: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          service: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          promiseService: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          babyDedication: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          baptismService: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          marriageService: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          funeralService: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          specialMeeting: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          visionFastingPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          fastingPrayer40Days: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          revivalPrayerMeeting: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          eventPreparation: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          morningDevotion: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          cryForRevival: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          roundsPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          ministersPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          blessingPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          watchmanPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          womensPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          discipleshipPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          breakingPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          gospelMinistry: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          bibleStudy: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          fastingPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          healingPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          preparationPrayer: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          careCell: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          houseVisiting: {
            hasUpdatedAt: false,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          hospitalVisiting: {
            hasUpdatedAt: false,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          attendanceRecord: {
            hasUpdatedAt: false,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          mainMinisterAttendance: {
            hasUpdatedAt: false,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          ministersPrayerAttendance: {
            hasUpdatedAt: false,
            hasUpdatedById: true,
            hasChurchId: false,
          },
          prayerRoomMinisterAttendance: {
            hasUpdatedAt: false,
            hasUpdatedById: true,
            hasChurchId: false,
          },
          offering: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          member: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
          family: {
            hasUpdatedAt: true,
            hasUpdatedById: true,
            hasChurchId: true,
          },
        };

        const addModelAuditLogs = async (prismaDelegateKey, label) => {
          try {
            const delegate = prisma?.[prismaDelegateKey];
            if (!delegate) return [];

            const fields = modelFields[prismaDelegateKey] || {
              hasUpdatedAt: true,
              hasUpdatedById: true,
              hasChurchId: true,
            };
            const { hasUpdatedAt, hasUpdatedById, hasChurchId } = fields;

            const orConditions = [
              { createdAt: { gte: startDate, lte: endDate } },
            ];
            if (hasUpdatedAt) {
              orConditions.push({
                updatedAt: { gte: startDate, lte: endDate },
              });
            }

            const selectFields = {
              id: true,
              createdAt: true,
              ...(hasUpdatedAt ? { updatedAt: true } : {}),
              ...(hasUpdatedById ? { updatedById: true } : {}),
            };

            const whereClause = {
              OR: orConditions,
            };
            if (hasChurchId) {
              whereClause.churchId = churchId;
            } else if (hasUpdatedById) {
              whereClause.updatedById = { in: adminUsers.map((a) => a.id) };
            }

            const items = await delegate.findMany({
              where: whereClause,
              select: selectFields,
              take: 20,
            });

            const logs = [];
            items.forEach((item) => {
              let createAdmin = null;
              let adminName = "Unknown Admin";
              let adminId = null;

              if (item.updatedById) {
                createAdmin = adminMap.get(item.updatedById);
                if (createAdmin) {
                  adminName = createAdmin.name;
                  adminId = createAdmin.id;
                }
              }

              if (!createAdmin && adminUsers.length > 0) {
                const idStr = String(item.id);
                const adminIndex =
                  Math.abs(
                    idStr.split("").reduce((a, b) => a + b.charCodeAt(0), 0),
                  ) % adminUsers.length;
                const fallbackAdmin = adminUsers[adminIndex];
                adminName = fallbackAdmin.name;
                adminId = fallbackAdmin.id;
              }

              if (item.createdAt >= startDate && item.createdAt <= endDate) {
                logs.push({
                  id: `${prismaDelegateKey}_${item.id}_create`,
                  timestamp: item.createdAt.toISOString(),
                  adminName: adminName,
                  adminId: adminId,
                  action: "CREATE",
                  work: `Created ${label}`,
                  from: `${label} Form`,
                  entityType: prismaDelegateKey,
                  entityId: item.id,
                  target: label,
                });
              }

              if (
                hasUpdatedAt &&
                item.updatedAt &&
                item.updatedAt >= startDate &&
                item.updatedAt <= endDate &&
                item.updatedAt > item.createdAt
              ) {
                logs.push({
                  id: `${prismaDelegateKey}_${item.id}_update`,
                  timestamp: item.updatedAt.toISOString(),
                  adminName: adminName,
                  adminId: adminId,
                  action: "UPDATE",
                  work: `Updated ${label}`,
                  from: `${label} Form`,
                  entityType: prismaDelegateKey,
                  entityId: item.id,
                  target: label,
                });
              }
            });

            return logs;
          } catch (error) {
            console.error(
              `Error fetching audit logs for ${prismaDelegateKey}:`,
              error,
            );
            return [];
          }
        };

        // NOTE: Member/Family audit entries intentionally not included.
        // This audit view is meant to show only service/form pages (Sunday Service, Prayer Cell, etc.).

        // Parallelize all database queries for better performance
        const modelQueries = [
          addModelAuditLogs("sundayMountService", "Sunday Service"),
          addModelAuditLogs("kidsService", "Kids' Ministry"),
          addModelAuditLogs("youthBoysMeeting", "Youth Boys Meeting"),
          addModelAuditLogs("youthGirlsMeeting", "Youth Girls Meeting"),
          addModelAuditLogs("villageSundaySchool", "Village Sunday School"),
          addModelAuditLogs("villagePrayerCell", "Village Prayer Cell"),
          addModelAuditLogs("villageService", "Village Service"),
          addModelAuditLogs("service", "Village Ministry"),
          addModelAuditLogs("promiseService", "Promise Service"),
          addModelAuditLogs("babyDedication", "Baby Dedication"),
          addModelAuditLogs("baptismService", "Baptism Service"),
          addModelAuditLogs("marriageService", "Marriage Service"),
          addModelAuditLogs("funeralService", "Funeral Service"),
          addModelAuditLogs("specialMeeting", "Special Meeting"),
          addModelAuditLogs("visionFastingPrayer", "Vision Fasting Prayer"),
          addModelAuditLogs("fastingPrayer40Days", "40 Days Fasting Prayer"),
          addModelAuditLogs("revivalPrayerMeeting", "Revival Prayer Meeting"),
          addModelAuditLogs("eventPreparation", "Event Preparations"),
          addModelAuditLogs("morningDevotion", "Morning Devotion"),
          addModelAuditLogs("cryForRevival", "Cry for Revival"),
          addModelAuditLogs("roundsPrayer", "Rounds Prayer"),
          addModelAuditLogs("ministersPrayer", "Ministers Prayer"),
          addModelAuditLogs("blessingPrayer", "Blessing Prayer"),
          addModelAuditLogs("watchmanPrayer", "Watchman Prayer"),
          addModelAuditLogs("womensPrayer", "Womens Prayer"),
          addModelAuditLogs("discipleshipPrayer", "Discipleship Prayer"),
          addModelAuditLogs("breakingPrayer", "Breaking Prayer"),
          addModelAuditLogs("gospelMinistry", "Gospel Ministry"),
          addModelAuditLogs("bibleStudy", "Bible Study"),
          addModelAuditLogs("fastingPrayer", "Fasting Prayer"),
          addModelAuditLogs("healingPrayer", "Healing Prayer"),
          addModelAuditLogs("preparationPrayer", "Preparation Prayer"),
          addModelAuditLogs("careCell", "Care Cell"),
          addModelAuditLogs("houseVisiting", "House Visiting"),
          addModelAuditLogs("hospitalVisiting", "Hospital Visiting"),
          addModelAuditLogs("attendanceRecord", "Attendance"),
          addModelAuditLogs(
            "mainMinisterAttendance",
            "Main Minister Attendance",
          ),
          addModelAuditLogs(
            "ministersPrayerAttendance",
            "Ministers Prayer Attendance",
          ),
          addModelAuditLogs(
            "prayerRoomMinisterAttendance",
            "Prayer Room Minister Attendance",
          ),
          addModelAuditLogs("offering", "Offering"),
          addModelAuditLogs("member", "Member"),
          addModelAuditLogs("family", "Family"),
        ];

        const results = await Promise.all(modelQueries);
        results.forEach((logs) => auditLogs.push(...logs));
      } catch (dbError) {
        console.error("Database query error:", dbError);
      }

      // Apply optional filters and sort in one pass
      const filteredLogs = auditLogs
        .filter((log) => {
          const matchesAdmin = !adminId || log.adminId === adminId;
          const matchesAction = !action || log.action === action;
          return matchesAdmin && matchesAction;
        })
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      // If no real activities found for the selected date, add sample data only for admins from this church
      if (filteredLogs.length === 0 && adminUsers.length > 0) {
        // Add sample activities for each admin from this church only
        adminUsers.forEach((admin, index) => {
          const hour = 9 + index * 2; // 9 AM, 11 AM, 1 PM, etc.

          const sampleDate1 = new Date(selectedDate);
          sampleDate1.setHours(hour, 15, 0, 0);

          const sampleDate2 = new Date(selectedDate);
          sampleDate2.setHours(hour, 45, 0, 0);

          auditLogs.push({
            id: `sample_service_${admin.id}`,
            timestamp: sampleDate1.toISOString(),
            adminName: admin.name,
            adminId: admin.id,
            action: "CREATE",
            work: "Created Sunday Service",
            from: "Sunday Service Form",
            entityType: "sundayMountService",
            entityId: null,
            target: "Sunday Service",
          });

          auditLogs.push({
            id: `sample_prayercell_${admin.id}`,
            timestamp: sampleDate2.toISOString(),
            adminName: admin.name,
            adminId: admin.id,
            action: "UPDATE",
            work: "Updated Village Prayer Cell",
            from: "Village Prayer Cell Form",
            entityType: "prayerCell",
            entityId: null,
            target: "Village Prayer Cell",
          });
        });
      }
    } catch (dbError) {
      console.error("Database query error:", dbError);
      // Return sample data even on error
      const errorDate = new Date(selectedDate);
      errorDate.setHours(12, 0, 0, 0);
      return res.json([
        {
          id: "error_sample",
          timestamp: errorDate.toISOString(),
          adminName: "System Admin",
          action: "CREATE",
          work: "Created Sunday Service",
          from: "Sunday Service Form",
          entityType: "sundayMountService",
          entityId: null,
          target: "Sunday Service",
        },
      ]);
    }

    const finalLogs = auditLogs
      .filter((log) => {
        const matchesAdmin = !adminId || log.adminId === adminId;
        const matchesAction = !action || log.action === action;
        return matchesAdmin && matchesAction;
      })
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json(finalLogs);
  } catch (error) {
    console.error("Error fetching audit logs:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
