const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const prisma = require("../config/db");
const { protect, superAdminOnly } = require("../middleware/auth.middleware");

// Available service types with metadata
const AVAILABLE_SERVICES = [
  // Church Services
  {
    key: "sunday-mount",
    label: "Sunday Service",
    category: "church",
    icon: "SundayMountService",
  },
  {
    key: "kids",
    label: "Kids' Ministry",
    category: "ministries",
    icon: "KidsService",
  },
  {
    key: "youth-boys",
    label: "Youth Boys' Ministry",
    category: "ministries",
    icon: "YouthBoysMeeting",
  },
  {
    key: "youth-girls",
    label: "Youth Girls' Ministry",
    category: "ministries",
    icon: "YouthGirlsMeeting",
  },
  {
    key: "village-prayer-cell",
    label: "Village Prayer Cell",
    category: "prayers",
    icon: "VillagePrayerCell",
  },
  {
    key: "village-service",
    label: "Village Ministry Service",
    category: "church",
    icon: "VillageService",
  },
  { key: "service", label: "Service", category: "church", icon: "Service" },
  {
    key: "promise",
    label: "Promise Service",
    category: "church",
    icon: "PromiseService",
  },
  {
    key: "baby-dedication",
    label: "Baby Dedication",
    category: "church",
    icon: "BabyDedication",
  },
  {
    key: "baptism",
    label: "Baptism Service",
    category: "church",
    icon: "BaptismService",
  },
  {
    key: "marriage",
    label: "Marriage Service",
    category: "church",
    icon: "MarriageService",
  },
  {
    key: "funeral",
    label: "Funeral Service",
    category: "church",
    icon: "FuneralService",
  },
  {
    key: "special-meeting",
    label: "Special Meeting",
    category: "church",
    icon: "SpecialMeeting",
  },
  {
    key: "vision-fasting",
    label: "Vision Fasting Prayer",
    category: "church",
    icon: "VisionFastingPrayer",
  },
  {
    key: "fasting-40days",
    label: "40 Days Fasting Prayer",
    category: "church",
    icon: "FastingPrayer40Days",
  },
  {
    key: "revival-prayer",
    label: "Revival Prayer Meeting",
    category: "church",
    icon: "RevivalPrayerMeeting",
  },
  {
    key: "event-prep",
    label: "Event Preparations",
    category: "church",
    icon: "EventPreparation",
  },

  // Prayer Services
  {
    key: "morning-devotion",
    label: "Morning Devotion",
    category: "prayers",
    icon: "MorningDevotion",
  },
  {
    key: "cry-for-revival",
    label: "Cry for Revival",
    category: "prayers",
    icon: "CryForRevival",
  },
  {
    key: "rounds-prayer",
    label: "Rounds Prayer",
    category: "prayers",
    icon: "RoundsPrayer",
  },
  {
    key: "ministers-prayer",
    label: "Ministers Prayer",
    category: "prayers",
    icon: "MinistersPrayer",
  },
  {
    key: "blessing-prayer",
    label: "Blessing Prayer",
    category: "prayers",
    icon: "BlessingPrayer",
  },
  {
    key: "watchman-prayer",
    label: "Watchman Prayer",
    category: "prayers",
    icon: "WatchmanPrayer",
  },
  {
    key: "womens-prayer",
    label: "Womens Prayer",
    category: "prayers",
    icon: "WomensPrayer",
  },
  {
    key: "discipleship-prayer",
    label: "Discipleship Prayer",
    category: "prayers",
    icon: "DiscipleshipPrayer",
  },
  {
    key: "breaking-prayer",
    label: "Breaking Prayer",
    category: "prayers",
    icon: "BreakingPrayer",
  },
  {
    key: "gospel-ministry",
    label: "Gospel Ministry",
    category: "prayers",
    icon: "GospelMinistry",
  },
  {
    key: "bible-study",
    label: "Bible Study",
    category: "prayers",
    icon: "BibleStudy",
  },
  {
    key: "fasting-prayer",
    label: "Fasting Prayer",
    category: "prayers",
    icon: "FastingPrayer",
  },
  {
    key: "healing-prayer",
    label: "Healing Prayer",
    category: "prayers",
    icon: "HealingPrayer",
  },
  {
    key: "preparation-prayer",
    label: "Preparation Prayer",
    category: "prayers",
    icon: "PreparationPrayer",
  },

  // Attendance
  {
    key: "attendance",
    label: "Sunday Attendance",
    category: "attendance",
    icon: "Attendance",
  },
  {
    key: "MainChurchMinisterAttendance",
    label: "Main Church Minister Attendance",
    category: "attendance",
    icon: "MainChurchMinisterAttendance",
  },
  {
    key: "PrayerRoomMinisterAttendance",
    label: "Prayer Room Minister Attendance",
    category: "attendance",
    icon: "PrayerRoomMinisterAttendance",
  },

  // Management
  {
    key: "MainChurchMinister",
    label: "Main Church Minister",
    category: "ministries",
    icon: "MainChurchMinister",
  },
  {
    key: "PrayerRoomMinister",
    label: "Prayer Room Minister",
    category: "ministries",
    icon: "PrayerRoomMinister",
  },
  // Backward-compatible alias (old key stored in some DB rows)
  {
    key: "PrayeRoomMinister",
    label: "Prayer Room Minister",
    category: "ministries",
    icon: "PrayerRoomMinister",
  },
  {
    key: "missionary-monthly-report",
    label: "Missionary Monthly Report",
    category: "ministries",
    icon: "MissionaryMonthlyReport",
  },

  // Visiting in Believers
  {
    key: "care-cell",
    label: "Care Cell",
    category: "visiting",
    icon: "CareCell",
  },
  {
    key: "visitor",
    label: "Visitor Ministry",
    category: "visiting",
    icon: "Visitor",
  },
  {
    key: "house-visiting",
    label: "House Visiting",
    category: "visiting",
    icon: "HouseVisiting",
  },
  {
    key: "hospital-visiting",
    label: "Hospital Visiting",
    category: "visiting",
    icon: "HospitalVisiting",
  },

  // Village Ministry
  {
    key: "village-sunday-school",
    label: "Village Sunday School",
    category: "church",
    icon: "VillageSundaySchool",
  },

  // Core Features
  {
    key: "new-believers",
    label: "New Believers",
    category: "core",
    icon: "NewBelievers",
  },

  // Stocks - Direct menu items (no category grouping)
  {
    key: "stock-details",
    label: "Stock Details",
    category: "stocks",
    icon: "StockDetails",
  },
  {
    key: "vehicle-maintained",
    label: "Vehicle Maintained",
    category: "stocks",
    icon: "VehicleMaintained",
  },
  {
    key: "genset-maintained",
    label: "Genset Maintained",
    category: "stocks",
    icon: "GensetMaintained",
  },
  {
    key: "ac-maintained",
    label: "AC Maintained",
    category: "stocks",
    icon: "ACMaintained",
  },
];

/**
 * Helper function for church config access control
 * - SYSTEM_ADMIN: Can access any church config
 * - SUPER_ADMIN: Can only access their own church config
 */
const canAccessChurchConfig = async (userId, churchId) => {
  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { churchId: true, role: true },
  });

  if (!currentUser)
    return { ok: false, status: 401, message: "Not authorized" };

  if (currentUser.role === "SYSTEM_ADMIN") return { ok: true, currentUser };
  if (
    ["SUPER_ADMIN", "ADMIN"].includes(currentUser.role) &&
    currentUser.churchId === churchId
  )
    return { ok: true, currentUser };

  return { ok: false, status: 403, message: "Access denied" };
};

/**
 * GET /api/church-config/available - Get all available services (system-wide)
 * Only accessible by system/super admins
 */
router.get("/available", protect, superAdminOnly, async (req, res) => {
  try {
    res.json(AVAILABLE_SERVICES);
  } catch (err) {
    res.status(500).json({ message: "Failed to retrieve available services" });
  }
});

/**
 * GET /api/church-config/:churchId - Get church configuration
 * Returns full config with available services merged with church-specific settings
 */
router.get("/:churchId", protect, async (req, res, next) => {
  try {
    const { churchId } = req.params;

    const check = await canAccessChurchConfig(req.user.id, churchId);
    if (!check.ok)
      return res.status(check.status).json({ message: check.message });

    // Get church config
    let churchConfig = await prisma.churchConfig.findUnique({
      where: { churchId },
      select: { services: true, settings: true },
    });

    // If no config exists, create default with all services OFF and coreFeatures OFF
    if (!churchConfig) {
      const defaultServices = {};
      AVAILABLE_SERVICES.forEach((service) => {
        defaultServices[service.key] = {
          enabled: false,
          frequency: null, // weekly, monthly, custom
          customSettings: {},
        };
      });

      churchConfig = await prisma.churchConfig.create({
        data: {
          id: crypto.randomBytes(16).toString("base64url").slice(0, 36),
          churchId,
          services: defaultServices,
          settings: {
            theme: "default",
            timezone: "UTC",
            language: "en",
            coreFeatures: {
              dashboard: false,
              families: false,
              members: false,
              attendance: false,
              offerings: false,
              audit: false,
              newBelievers: false,
            },
          },
          updatedAt: new Date(),
        },
        select: { services: true, settings: true },
      });
    }

    // Merge with available services
    const services = AVAILABLE_SERVICES.map((service) => ({
      ...service,
      ...churchConfig.services[service.key],
    }));

    res.json({
      services,
      settings: churchConfig.settings,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/church-config/:churchId - Update church configuration
 * Allows updating services and settings for a specific church
 */
router.put("/:churchId", protect, async (req, res, next) => {
  try {
    const { churchId } = req.params;
    const { services, settings } = req.body;

    const check = await canAccessChurchConfig(req.user.id, churchId);
    if (!check.ok)
      return res.status(check.status).json({ message: check.message });
    if (check.currentUser.role === "ADMIN")
      return res
        .status(403)
        .json({ message: "Only Super Admin can change configuration" });

    // Update or create config
    const churchConfig = await prisma.churchConfig.upsert({
      where: { churchId },
      update: {
        services: services || {},
        settings: settings || {},
        updatedAt: new Date(),
      },
      create: {
        id: crypto.randomBytes(16).toString("base64url").slice(0, 36),
        churchId,
        services: services || {},
        settings: settings || {
          theme: "default",
          timezone: "UTC",
          language: "en",
          coreFeatures: {
            dashboard: false,
            families: false,
            members: false,
            attendance: false,
            offerings: false,
            audit: false,
            newBelievers: false,
          },
        },
        updatedAt: new Date(),
      },
      select: { id: true, churchId: true, services: true, settings: true },
    });

    res.json({
      message: "Church configuration updated successfully",
      config: churchConfig,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/church-config/:churchId/enabled - Get enabled services for admins
 * Returns full service list with enabled flags including core features
 */
router.get("/:churchId/enabled", protect, async (req, res, next) => {
  try {
    const { churchId } = req.params;

    const check = await canAccessChurchConfig(req.user.id, churchId);
    if (!check.ok)
      return res.status(check.status).json({ message: check.message });

    // Get church config
    const churchConfig = await prisma.churchConfig.findUnique({
      where: { churchId },
      select: { services: true, settings: true },
    });

    let services;

    if (!churchConfig) {
      // Return default service states if no config exists (all OFF)
      services = AVAILABLE_SERVICES.map((service) => ({
        ...service,
        enabled: false,
      }));
    } else {
      // Return all services with church-specific enabled/required flags
      services = AVAILABLE_SERVICES.map((service) => ({
        ...service,
        ...churchConfig.services?.[service.key],
      }));
    }

    res.json(services);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/church-config/:churchId/services/:serviceType - Update single service config
 * Allows updating a specific service's configuration
 */
router.post(
  "/:churchId/services/:serviceType",
  protect,
  async (req, res, next) => {
    try {
      const { churchId, serviceType } = req.params;
      const { enabled, frequency, customSettings } = req.body;

      const check = await canAccessChurchConfig(req.user.id, churchId);
      if (!check.ok)
        return res.status(check.status).json({ message: check.message });
      if (check.currentUser.role === "ADMIN")
        return res
          .status(403)
          .json({ message: "Only Super Admin can change configuration" });

      // Validate service type
      if (!AVAILABLE_SERVICES.find((s) => s.key === serviceType)) {
        return res.status(400).json({ message: "Invalid service type" });
      }

      // Get current config
      const churchConfig = await prisma.churchConfig.findUnique({
        where: { churchId },
        select: { services: true },
      });

      const currentServices = churchConfig?.services || {};

      // Update specific service
      const updatedServices = {
        ...currentServices,
        [serviceType]: {
          enabled:
            enabled !== undefined
              ? enabled
              : currentServices[serviceType]?.enabled !== true,
          frequency:
            frequency || currentServices[serviceType]?.frequency || null,
          customSettings:
            customSettings ||
            currentServices[serviceType]?.customSettings ||
            {},
        },
      };

      // Save updated config
      await prisma.churchConfig.upsert({
        where: { churchId },
        update: { services: updatedServices },
        create: {
          churchId,
          services: updatedServices,
          settings: {
            theme: "default",
            timezone: "UTC",
            language: "en",
          },
        },
        select: { id: true },
      });

      res.json({ message: "Service configuration updated successfully" });
    } catch (err) {
      next(err);
    }
  },
);

module.exports = router;
