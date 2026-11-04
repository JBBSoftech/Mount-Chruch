const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { Prisma } = require("@prisma/client");
const { protect, churchAccess, withChurchFilter } = require("../middleware/auth.middleware");
const path = require("path");

// ─── Helpers ─────────────────────────────────────────────────────────────────
const toTitleCase = (value) => {
  if (typeof value !== "string") return value;

  return value
    .toLowerCase()
    .replace(/(^|[\s'-])(\p{L})/gu, (_, separator, letter) =>
      separator + letter.toUpperCase()
    );
};

const trimToMaxLength = (data, skipFields = []) => {
const maxLenByField = {
    name: 50,
    email: 100,
    phone: 20,
    address: 200,
    memberName: 100,
    village: 100,
    songAndWorship: 100,
    prayer: 100,
    bibleReading: 100,
    biblePortion: 100,
    offering: 100,
    message: 100,
    messageHeading: 100,
    PrayerLeadby: 100,
    song: 100,
    worship: 100,
    promiseWord: 500,
    babyName: 50,
    fatherName: 50,
    motherName: 50,
    givenBy: 50,
    churchPlace: 100,
    // Marriage Service fields
    groomName: 50,
    groomFatherName: 50,
    groomAddress: 200,
    groomEducation: 100,
    groomPhone: 20,
    groomWork: 100,
    groomWitnessName: 100,
    groomWitnessAddress: 200,
    brideName: 50,
    brideFatherName: 50,
    brideAddress: 200,
    brideEducation: 100,
    bridePhone: 20,
    brideWork: 100,
    brideWitnessName: 100,
    brideWitnessAddress: 200,
    whoConducuted: 50,
    marriagePlace: 200,
    groomAadhar: 255,
    brideAadhar: 255,
    groomRationCard: 255,
    brideRationCard: 255,
    groomWitnessAadhar: 255,
    brideWitnessAadhar: 255,
    // File upload fields - limit filename length
    groomBridePhoto: 255,
    groomTcXerox: 255,
    brideTcXerox: 255,
    groomBaptismCert: 255,
    brideBaptismCert: 255
  };
  Object.keys(data).forEach((key) => {
    if (skipFields.includes(key)) return;

    const val = data[key];
    if (typeof val !== "string") return;

    const maxLen = maxLenByField[key] ?? 100;

    if (val.length > maxLen) {
      console.log(`Trimming field "${key}" from ${val.length} to ${maxLen} chars`);
      data[key] = val.slice(0, maxLen);
    }
  });

  // Handle array fields like attachedFiles
  if (data.attachedFiles && Array.isArray(data.attachedFiles)) {
    data.attachedFiles = data.attachedFiles.map((file) => {
      if (typeof file === "string" && file.length > 255) {
        console.log(`Trimming attachedFiles item from ${file.length} to 255 chars`);
        return file.slice(0, 255);
      }

      return file;
    });
  }

  return data;
};

const generateShortId = () => {
  const a = Date.now().toString(36);
  const b = Math.random().toString(36).slice(2, 8);
  return (a + b).slice(0, 14);
};

// ─── Prisma Schema Field Sanitization ────────────────────────────────────────
const modelScalarFieldCache = new Map();

const toPrismaModelName = (clientModelKey) =>
  clientModelKey
    ? clientModelKey.charAt(0).toUpperCase() + clientModelKey.slice(1)
    : clientModelKey;

const getAllowedScalarFieldsForModel = (clientModelKey) => {
  const prismaModelName = toPrismaModelName(clientModelKey);
  if (modelScalarFieldCache.has(prismaModelName))
    return modelScalarFieldCache.get(prismaModelName);

  const modelDef = Prisma.dmmf.datamodel.models.find(
    (m) => m.name === prismaModelName
  );
  if (!modelDef) {
    const empty = new Set();
    modelScalarFieldCache.set(prismaModelName, empty);
    return empty;
  }

  const allowed = new Set(
    modelDef.fields.filter((f) => f.kind === "scalar").map((f) => f.name)
  );
  modelScalarFieldCache.set(prismaModelName, allowed);
  return allowed;
};

const sanitizeDataForModel = (clientModelKey, data) => {
  const allowed = getAllowedScalarFieldsForModel(clientModelKey);
  if (!allowed || allowed.size === 0) return data;
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => allowed.has(key))
  );
};

// ─── Date & Numeric Field Conversion ─────────────────────────────────────────
const parseDateValue = (value) => {
  if (value === undefined || value === null || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  const dmyMatch = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const date = new Date(`${y}-${m}-${d}`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const date = new Date(`${y}-${m}-${d}`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date;
};

const convertDateAndNumericFields = (data, isCreate = false) => {
  // Date fields
  if (data.date) {
    data.date = parseDateValue(data.date);
  } else if (isCreate) {
    data.date = new Date();
  }

  if (data.time && data.time.trim && data.time.trim() !== "") {
    const timeDate = new Date(`1970-01-01T${data.time}`);
    data.time = isNaN(timeDate.getTime()) ? null : timeDate;
  } else {
    if (isCreate) delete data.time;
  }

  const optionalDates = ["dob", "dateOfDeath", "groomDob", "brideDob", "dateOfMaintained", "dayOfEntry", "billDate"];
  optionalDates.forEach((field) => {
    if (data[field] !== undefined && data[field] !== null && data[field] !== "") {
      data[field] = parseDateValue(data[field]);
    } else if (Object.prototype.hasOwnProperty.call(data, field)) {
      data[field] = null;
    }
  });

  // Numeric fields
  const numericFields = [
    "total", "totalMale", "totalFemale", "totalChildren",
    "nonMemberCount", "nonBelievers", "age", "yearsOfMinistry",
    "amount", "totalAmount"
  ];

  numericFields.forEach((field) => {
    if (data[field] === undefined) return;

    if (data[field] === "" || data[field] === null) {
      data[field] = 0;
      return;
    }

    // Financial amounts should preserve decimals
    if (field === "amount" || field === "totalAmount") {
      const n = parseFloat(data[field]);
      data[field] = Number.isFinite(n) ? n : 0;
      return;
    }

    data[field] = parseInt(data[field], 10) || 0;
  });

  // Boolean fields
  const booleanFields = ["isMember", "groomIsMember", "brideIsMember"];
  booleanFields.forEach((field) => {
    if (data[field] === undefined) return;
    
    if (data[field] === "" || data[field] === null || data[field] === false) {
      data[field] = false;
    } else if (data[field] === true || data[field] === "true" || data[field] === "on" || data[field] === 1) {
      data[field] = true;
    } else {
      data[field] = false;
    }
  });

  return data;
};

// ─── Router Builder ───────────────────────────────────────────────────────────
const buildRouter = (model) => {
  const r = express.Router();

  // GET all
  r.get("/", protect, churchAccess, withChurchFilter, async (req, res, next) => {
    try {
      let whereClause = { ...req.churchFilter };

      // Models that don't have a 'date' field - use createdAt for ordering
      const modelsWithoutDate = [
        "stockDetails", "vehicleMaintained", "gensetMaintained", "ACMaintained",
        "classGrade", "missionaryChild", "missionarySpouse", "churches",
        "mainMinister", "prayerRoomMinister", "location", "family", "member",
        "missionary", "pendingMember"
      ];

      // For stock/maintenance models, use their specific date fields if available
      let orderByField = "date";
      if (model === "stockDetails") {
        orderByField = "dayOfEntry";
      } else if (model === "vehicleMaintained" || model === "gensetMaintained" || model === "ACMaintained") {
        orderByField = "dateOfMaintained";
      } else if (modelsWithoutDate.includes(model)) {
        orderByField = "createdAt";
      }

      const items = await prisma[model].findMany({
        where: whereClause,
        orderBy: { [orderByField]: "desc" }
      });
      res.json(items);
    } catch (err) {
      next(err);
    }
  });

  // GET by ID
  r.get("/:id", protect, churchAccess, withChurchFilter, async (req, res, next) => {
    try {
      const item = await prisma[model].findFirst({
        where: { id: req.params.id, ...req.churchFilter }
      });
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (err) {
      next(err);
    }
  });

  // POST (create)
  r.post("/", protect, churchAccess, withChurchFilter, async (req, res, next) => {
    try {
      let data = { ...req.body, ...req.churchFilter };

      // Set updatedById from authenticated user
      if (req.user?.id) {
        data.updatedById = req.user.id;
      }

      // Generate base ID
      if (!data.id) {
        const modelsRequiringShortId = [
          "cryForRevival", "blessingPrayer", "discipleshipPrayer",
          "bibleStudy", "careCell"
        ];
        const modelsRequiringPrefixId = [
          "villagePrayerCell", "villageService", "youthBoysMeeting",
          "youthGirlsMeeting", "classGrade", "missionaryChild",
          "missionaryMonthlyReport", "missionarySpouse", "visitor"
        ];

        if (modelsRequiringShortId.includes(model)) {
          const prefix = model.slice(0, 3).toLowerCase();
          const timestamp = Date.now().toString(36);
          const randomStr = Math.random().toString(36).substring(2, 4);
          data.id = `${prefix}${timestamp}${randomStr}`.slice(0, 20);
        } else if (modelsRequiringPrefixId.includes(model)) {
          const prefix = model.replace(/([A-Z])/g, "$1").toLowerCase();
          const timestamp = Date.now().toString(36);
          const randomStr = Math.random().toString(36).substring(2, 5);
          data.id = `${prefix}_${timestamp}_${randomStr}`;
          // FIX: always set updatedAt for all prefix-ID models
          data.updatedAt = new Date();
        } else {
          data.id = generateShortId();
        }
      }

      // FIX: ensure updatedAt is always set on create for any model that has it
      data.updatedAt = new Date();

      // Model-specific field cleanup
      if (model === "cryForRevival") {
        const { prayerLeadBy, messageHeading, message, ...filteredData } = data;
        data = filteredData;
      }

      // if (model === "visionFastingPrayer") {
      //   const { prayerLeadBy, ...filteredData } = data;
      //   data = filteredData;
      // }

      if (model === "hospitalVisiting") {
        const { name, hospital, ...rest } = data;
        data = { patientName: name, hospitalName: hospital, ...rest };
      }

      // Convert multi-input arrays to strings for watchman-prayer
      if (model === "watchmanPrayer") {
        if (Array.isArray(data.prayer)) {
          data.prayer = data.prayer.filter(Boolean).join(', ');
        }
        if (Array.isArray(data.points)) {
          data.points = data.points.filter(Boolean).join(', ');
        }
      }

      // Convert leadBy arrays with memberOrNot to JSON string
      //  Create Vision Fasting Prayer: convert structured role entries to JSON strings
if (model === "visionFastingPrayer") {
  ["song", "worship", "prayer", "leadBy"].forEach((field) => {
    if (Array.isArray(data[field])) {
      data[field] = data[field]
        .map((item) => {
          const name =
            typeof item === "string" ? item : item?.name;

          return typeof name === "string"
            ? toTitleCase(name.trim())
            : "";
        })
        .filter(Boolean)
        .join(", ");
    }
  });
}
      if (data.leadBy && Array.isArray(data.leadBy)) {
        data.leadBy = JSON.stringify(data.leadBy);
      }
      // Convert PrayerLeadby arrays with memberOrNot to JSON string
      if (data.PrayerLeadby && Array.isArray(data.PrayerLeadby)) {
        data.PrayerLeadby = JSON.stringify(data.PrayerLeadby);
      }

      // Convert dates and numeric fields
      data = convertDateAndNumericFields(data, true);

      // Offering-specific computed fields
      if (model === "offering") {
        // Ensure month is stored as YYYY-MM
        if (!data.month && data.date) {
          const d = new Date(data.date);
          const mm = String(d.getMonth() + 1).padStart(2, "0");
          data.month = `${d.getFullYear()}-${mm}`;
        }

        // Persist totalAmount in DB but don't require UI input
        if (data.amount !== undefined) {
          const n = parseFloat(data.amount);
          data.totalAmount = Number.isFinite(n) ? n : 0;
        }
      }

      // Trim field lengths
data = trimToMaxLength(
  data,
  model === "visionFastingPrayer"
    ? ["song", "worship", "prayer"]
    : []
);
      // Sanitize to only schema-allowed scalar fields
      // (this will automatically drop updatedAt for models that don't have it)
      data = sanitizeDataForModel(model, data);

      const item = await prisma[model].create({ data });
      res.status(201).json(item);
    } catch (err) {
      next(err);
    }
  });

  // PUT (update)
  r.put("/:id", protect, churchAccess, withChurchFilter, async (req, res, next) => {
    try {
      let data = { ...req.body };

      // Set updatedById from authenticated user
      if (req.user?.id) {
        data.updatedById = req.user.id;
      }

      // FIX: always set updatedAt on update for any model that has it
      data.updatedAt = new Date();

      // Model-specific field cleanup
      if (model === "cryForRevival") {
        const { prayerLeadBy, messageHeading, message, ...filteredData } = data;
        data = filteredData;
      }

      if (model === "hospitalVisiting") {
        const { name, hospital, ...rest } = data;
        data = { patientName: name, hospitalName: hospital, ...rest };
      }

      // Convert multi-input arrays to strings for watchman-prayer
      if (model === "watchmanPrayer") {
        if (Array.isArray(data.prayer)) {
          data.prayer = data.prayer.filter(Boolean).join(', ');
        }
        if (Array.isArray(data.points)) {
          data.points = data.points.filter(Boolean).join(', ');
        }
      }

      // Convert leadBy arrays with memberOrNot to JSON string
      // Vision Fasting Prayer: convert structured role entries to JSON strings

if (model === "visionFastingPrayer") {
  ["song", "worship", "prayer", "leadBy"].forEach((field) => {
    if (Array.isArray(data[field])) {
      data[field] = data[field]
        .map((item) => {
          const name =
            typeof item === "string" ? item : item?.name;

          return typeof name === "string"
            ? toTitleCase(name.trim())
            : "";
        })
        .filter(Boolean)
        .join(", ");
    }
  });
}
      if (data.leadBy && Array.isArray(data.leadBy)) {
        data.leadBy = JSON.stringify(data.leadBy);
      }
      // Convert PrayerLeadby arrays with memberOrNot to JSON string
      if (data.PrayerLeadby && Array.isArray(data.PrayerLeadby)) {
        data.PrayerLeadby = JSON.stringify(data.PrayerLeadby);
      }

      // Convert dates and numeric fields
      data = convertDateAndNumericFields(data, false);

      // Offering-specific computed fields
      if (model === "offering") {
        if (!data.month) {
          // If month isn't provided on update, derive it from date when date is present
          if (data.date) {
            const d = new Date(data.date);
            const mm = String(d.getMonth() + 1).padStart(2, "0");
            data.month = `${d.getFullYear()}-${mm}`;
          }
        }
        if (data.amount !== undefined) {
          const n = parseFloat(data.amount);
          data.totalAmount = Number.isFinite(n) ? n : 0;
        }
      }

      // Trim field lengths
data = trimToMaxLength(
  data,
  model === "visionFastingPrayer"
    ? ["song", "worship", "prayer"]
    : []
);
      // Sanitize to only schema-allowed scalar fields
      // (this will automatically drop updatedAt for models that don't have it)
      data = sanitizeDataForModel(model, data);

      const item = await prisma[model].updateMany({
        where: { id: req.params.id, ...req.churchFilter },
        data
      });
      if (item.count === 0) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (err) {
      next(err);
    }
  });

  // DELETE
  r.delete("/:id", protect, churchAccess, withChurchFilter, async (req, res, next) => {
    try {
      const result = await prisma[model].deleteMany({
        where: { id: req.params.id, ...req.churchFilter }
      });
      if (result.count === 0) return res.status(404).json({ message: "Not found" });
      res.json({ message: "Deleted" });
    } catch (err) {
      next(err);
    }
  });

  return r;
};

// ─── Route Registrations ──────────────────────────────────────────────────────

// Services
router.use("/sunday-mount",          buildRouter("sundayMountService"));
router.use("/kids",                  buildRouter("kidsService"));
router.use("/youth-boys",            buildRouter("youthBoysMeeting"));
router.use("/youth-girls",           buildRouter("youthGirlsMeeting"));
router.use("/village-sunday-school", buildRouter("villageSundaySchool"));
router.use("/village-prayer-cell",   buildRouter("villagePrayerCell"));
router.use("/village-service",       buildRouter("villageService"));
router.use("/service",               buildRouter("Service"));
router.use("/promise",               buildRouter("promiseService"));
router.use("/baby-dedication",       buildRouter("babyDedication"));
router.use("/baptism",               buildRouter("baptismService"));
router.use("/marriage",              buildRouter("marriageService"));
router.use("/special-meeting",       buildRouter("specialMeeting"));
router.use("/vision-fasting",        buildRouter("visionFastingPrayer"));
router.use("/revival-prayer",        buildRouter("revivalPrayerMeeting"));
router.use("/fasting-40days",        buildRouter("fastingPrayer40Days"));
router.use("/funeral",               buildRouter("funeralService"));
router.use("/event-prep",            buildRouter("eventPreparation"));

// Prayer & Ministry
router.use("/morning-devotion",      buildRouter("morningDevotion"));
router.use("/cry-for-revival",       buildRouter("cryForRevival"));
router.use("/rounds-prayer",         buildRouter("roundsPrayer"));
router.use("/ministers-prayer",      buildRouter("ministersPrayer"));
router.use("/blessing-prayer",       buildRouter("blessingPrayer"));
router.use("/watchman-prayer",       buildRouter("watchmanPrayer"));
router.use("/womens-prayer",         buildRouter("womensPrayer"));
router.use("/discipleship-prayer",   buildRouter("discipleshipPrayer"));
router.use("/breaking-prayer",       buildRouter("breakingPrayer"));
router.use("/gospel-ministry",       buildRouter("gospelMinistry"));
router.use("/bible-study",           buildRouter("bibleStudy"));
router.use("/fasting-prayer",        buildRouter("fastingPrayer"));
router.use("/healing-prayer",        buildRouter("healingPrayer"));
router.use("/preparation-prayer",    buildRouter("preparationPrayer"));

// Pastoral Care
router.use("/care-cell",             buildRouter("careCell"));
router.use("/house-visiting",        buildRouter("houseVisiting"));
router.use("/hospital-visiting",     buildRouter("hospitalVisiting"));

// Stocks
router.use("/stock-details",         buildRouter("stockDetails"));
router.use("/vehicle-maintained",    buildRouter("vehicleMaintained"));
router.use("/genset-maintained",     buildRouter("gensetMaintained"));
router.use("/ac-maintained",         buildRouter("ACMaintained"));

// Offerings
router.use("/offerings",             buildRouter("offering"));

// Serve uploaded files statically
router.use("/uploads", express.static(path.join(__dirname, "../../uploads")));

module.exports = router;