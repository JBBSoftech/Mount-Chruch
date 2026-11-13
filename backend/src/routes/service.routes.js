// Service.route.js shorthand

const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { Prisma } = require("@prisma/client");
const { protect, churchAccess, withChurchFilter } = require("../middleware/auth.middleware");
const path = require("path");

// ─── Constants ───────────────────────────────────────────────────────────────
const MAX_LEN_BY_FIELD = {
  // people names
  name: 100, babyName: 80, fatherName: 80, motherName: 80, believerName: 80, patientName: 80, witness: 80,
  groomName: 80, groomFatherName: 80, groomWitnessName: 80,
  brideName: 80, brideFatherName: 80, brideWitnessName: 80,
  givenBy: 100, whoConducuted: 100, whoWent: 150, prayerLead: 100, sponsorBy: 100, sponsor: 100, memberName: 100,
  // places / addresses
  address: 300, groomAddress: 300, brideAddress: 300, groomWitnessAddress: 200, brideWitnessAddress: 200,
  village: 100, area: 100, whichArea: 100, churchPlace: 100, marriagePlace: 150, hospitalName: 150,
  // short text
  email: 100, phone: 10, groomPhone: 10, bridePhone: 10, aadharNumber: 12,
  groomEducation: 100, brideEducation: 100, groomWork: 100, brideWork: 100,
  meetingName: 100, event: 150, stockName: 150, vehicleName: 150, vehicleNo: 50, gensetName: 150, acName: 150,
  modelNo: 100, warranty: 200, snacks: 100, trackGiven: 100, offering: 100, offeringSong: 100, offeringSongs: 100,
  communionService: 100, closingPrayer: 100, customOfferingType: 100,
  memoryVerse: 200, messageHeading: 150, messageVerse: 150,
  // long text
  message: 1000, story: 1000, sharing: 800, meditation: 800, bibleMeditation: 800, notes: 500, problem: 500,
  remarks: 500, workDone: 500, promiseWord: 500, biblePortion: 500, prayer: 800, action: 800,
  // joined lists (several names in one string)
  song: 1000, worship: 1000, songAndWorship: 1000, bibleReading: 1000, points: 2000, assignee: 1000,
  leadBy: 1000, PrayerLeadby: 1000,
  // uploaded file URLs
  photo: 500, groomPhoto: 500, bridePhoto: 500, groomAadhar: 500, brideAadhar: 500, groomTcXerox: 500,
  brideTcXerox: 500, groomBaptismCert: 500, brideBaptismCert: 500, groomRationCard: 500, brideRationCard: 500,
  groomWitnessAadhar: 500, brideWitnessAadhar: 500,
};

const OPTIONAL_DATE_FIELDS = ["dob", "dateOfDeath", "groomDob", "brideDob", "dateOfMaintained", "dayOfEntry", "billDate"];
const NUMERIC_FIELDS = [
  "total", "totalMale", "totalFemale", "totalChildren", "nonMemberCount", "nonBelievers",
  "age", "yearsOfMinistry", "amount", "totalAmount",
];
const BOOLEAN_FIELDS = ["isMember", "groomIsMember", "brideIsMember", "fatherNameIsMember", "motherNameIsMember"];

// ─── Validation ──────────────────────────────────────────────────────────────
const REQUIRED_BY_MODEL = {
  sundayMountService: ["date", "serviceNumber"],
  villageSundaySchool: ["date", "village", "PrayerLeadby"],
  villagePrayerCell: ["date", "village"],
  villageService: ["date", "village"],
  Service: ["date", "village"],
  babyDedication: ["date", "babyName", "dob", "fatherName", "motherName"],
  marriageService: ["date", "groomName", "brideName"],
  specialMeeting: ["date", "meetingName"],
  funeralService: ["date", "name"],
  eventPreparation: ["date", "event"],
  careCell: ["date", "area"],
  stockDetails: ["stockName", "dayOfEntry"],
  vehicleMaintained: ["vehicleName", "vehicleNo", "dateOfMaintained"],
  gensetMaintained: ["gensetName", "dateOfMaintained"],
  ACMaintained: ["acName", "dateOfMaintained"],
};

const NUMBER_MAX = {
  total: 2000, totalMale: 500, totalFemale: 500, totalChildren: 500, nonBelievers: 500,
  ministerMale: 100, ministerFemale: 100, ministerChildren: 100, ministerTotal: 300, amount: 9999999,
};
const NUMBER_CHECK_FIELDS = [...NUMERIC_FIELDS, "ministerMale", "ministerFemale", "ministerChildren", "ministerTotal", "noOfStock", "billAmount"];

const sendError = (err, res, next) => {
  if (err.code === "P2000") return res.status(400).json({ message: "A value is too long for its field" });
  next(err);
};

const isBlank = (v) => {
  if (v === undefined || v === null) return true;
  if (typeof v === "string") return !v.trim();
  if (Array.isArray(v)) return v.every((i) => isBlank(typeof i === "object" && i !== null ? i.name : i));
  return false;
};

const validateBody = (model, body) => {
  const errors = [];

  (REQUIRED_BY_MODEL[model] || ["date"]).forEach((f) => {
    if (isBlank(body[f])) errors.push(`${f} is required`);
  });

  Object.entries(body).forEach(([key, val]) => {
    const max = MAX_LEN_BY_FIELD[key];
    if (max && typeof val === "string" && val.length > max) errors.push(`${key} must be at most ${max} characters`);
  });

  ["phone", "groomPhone", "bridePhone"].forEach((f) => {
    if (body[f] && !/^[0-9]{10}$/.test(String(body[f]))) errors.push(`${f} must be exactly 10 digits`);
  });
  if (body.aadharNumber && !/^[0-9]{12}$/.test(String(body.aadharNumber))) errors.push("aadharNumber must be exactly 12 digits");

  NUMBER_CHECK_FIELDS.forEach((f) => {
    const v = body[f];
    if (v === undefined || v === null || v === "") return;
    const n = Number(v);
    if (!Number.isFinite(n)) errors.push(`${f} must be a number`);
    else if (n < 0) errors.push(`${f} cannot be negative`);
    else if (NUMBER_MAX[f] !== undefined && n > NUMBER_MAX[f]) errors.push(`${f} must be at most ${NUMBER_MAX[f]}`);
  });

  ["date", ...OPTIONAL_DATE_FIELDS].forEach((f) => {
    const v = body[f];
    if (v !== undefined && v !== null && v !== "" && !parseDateValue(v)) errors.push(`${f} is not a valid date`);
  });

  return errors;
};

const SHORT_ID_MODELS = ["cryForRevival", "blessingPrayer", "discipleshipPrayer", "bibleStudy", "careCell"];
const PREFIX_ID_MODELS = [
  "villagePrayerCell", "villageService", "youthBoysMeeting", "youthGirlsMeeting", "classGrade",
  "missionaryChild", "missionaryMonthlyReport", "missionarySpouse", "visitor",
];

// Models without a 'date' column order by createdAt (or a model-specific date column)
const ORDER_BY_FIELD = {
  stockDetails: "dayOfEntry",
  vehicleMaintained: "dateOfMaintained",
  gensetMaintained: "dateOfMaintained",
  ACMaintained: "dateOfMaintained",
  classGrade: "createdAt", missionaryChild: "createdAt", missionarySpouse: "createdAt",
  churches: "createdAt", mainMinister: "createdAt", prayerRoomMinister: "createdAt",
  location: "createdAt", family: "createdAt", member: "createdAt", missionary: "createdAt",
  pendingMember: "createdAt",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const toTitleCase = (value) => {
  if (typeof value !== "string") return value;
  return value
    .toLowerCase()
    .replace(/(^|[\s'-])(\p{L})/gu, (_, separator, letter) => separator + letter.toUpperCase());
};

const trimToMaxLength = (data, skipFields = []) => {
  Object.keys(data).forEach((key) => {
    if (skipFields.includes(key)) return;
    const val = data[key];
    if (typeof val !== "string") return;
    const maxLen = MAX_LEN_BY_FIELD[key] ?? 100;
    if (val.length > maxLen) {
      console.log(`Trimming field "${key}" from ${val.length} to ${maxLen} chars`);
      data[key] = val.slice(0, maxLen);
    }
  });

  if (Array.isArray(data.attachedFiles)) {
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

const generateId = (model) => {
  const timestamp = Date.now().toString(36);
  if (SHORT_ID_MODELS.includes(model)) {
    const randomStr = Math.random().toString(36).substring(2, 4);
    return `${model.slice(0, 3).toLowerCase()}${timestamp}${randomStr}`.slice(0, 20);
  }
  if (PREFIX_ID_MODELS.includes(model)) {
    const randomStr = Math.random().toString(36).substring(2, 5);
    return `${model.toLowerCase()}_${timestamp}_${randomStr}`;
  }
  return generateShortId();
};

// ─── Prisma Schema Field Sanitization ────────────────────────────────────────
const modelScalarFieldCache = new Map();

const getAllowedScalarFieldsForModel = (clientModelKey) => {
  const prismaModelName = clientModelKey ? clientModelKey.charAt(0).toUpperCase() + clientModelKey.slice(1) : clientModelKey;
  if (!modelScalarFieldCache.has(prismaModelName)) {
    const modelDef = Prisma.dmmf.datamodel.models.find((m) => m.name === prismaModelName);
    modelScalarFieldCache.set(
      prismaModelName,
      new Set(modelDef ? modelDef.fields.filter((f) => f.kind === "scalar").map((f) => f.name) : [])
    );
  }
  return modelScalarFieldCache.get(prismaModelName);
};

const sanitizeDataForModel = (model, data) => {
  const allowed = getAllowedScalarFieldsForModel(model);
  if (!allowed || allowed.size === 0) return data;
  return Object.fromEntries(Object.entries(data).filter(([key]) => allowed.has(key)));
};

// ─── Date, Numeric & Boolean Conversion ──────────────────────────────────────
const parseDateValue = (value) => {
  if (value === undefined || value === null || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  const dmy = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const str = dmy ? `${dmy[3]}-${dmy[2]}-${dmy[1]}` : iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : trimmed;
  const date = new Date(str);
  return Number.isNaN(date.getTime()) ? null : date;
};

const convertDateAndNumericFields = (data, isCreate = false) => {
  // Main date
  if (data.date) data.date = parseDateValue(data.date);
  else if (isCreate) data.date = new Date();

  // Time
  if (data.time && data.time.trim && data.time.trim() !== "") {
    const timeDate = new Date(`1970-01-01T${data.time}`);
    data.time = isNaN(timeDate.getTime()) ? null : timeDate;
  } else if (isCreate) {
    delete data.time;
  }

  // Optional dates
  OPTIONAL_DATE_FIELDS.forEach((field) => {
    if (data[field] !== undefined && data[field] !== null && data[field] !== "") {
      data[field] = parseDateValue(data[field]);
    } else if (Object.prototype.hasOwnProperty.call(data, field)) {
      data[field] = null;
    }
  });

  // Numbers (amounts keep decimals)
  NUMERIC_FIELDS.forEach((field) => {
    if (data[field] === undefined) return;
    if (data[field] === "" || data[field] === null) { data[field] = 0; return; }
    if (field === "amount" || field === "totalAmount") {
      const n = parseFloat(data[field]);
      data[field] = Number.isFinite(n) ? n : 0;
    } else {
      data[field] = parseInt(data[field], 10) || 0;
    }
  });

  // Booleans
  BOOLEAN_FIELDS.forEach((field) => {
    if (data[field] === undefined) return;
    data[field] = [true, "true", "on", 1].includes(data[field]);
  });

  return data;
};

// ─── Shared create/update data preparation ───────────────────────────────────
const prepareData = (model, data, req, isCreate) => {
  if (req.user?.id) data.updatedById = req.user.id;
  data.updatedAt = new Date();

  // Model-specific cleanup
  if (model === "cryForRevival") {
    const { prayerLeadBy, messageHeading, message, ...rest } = data;
    data = rest;
  }
  if (model === "hospitalVisiting") {
    const { name, hospital, ...rest } = data;
    data = { patientName: name, hospitalName: hospital, ...rest };
  }

  // Vision Fasting Prayer: structured role entries -> comma-separated title-cased names
  if (model === "visionFastingPrayer") {
    ["song", "worship", "prayer", "leadBy"].forEach((field) => {
      if (!Array.isArray(data[field])) return;
      data[field] = data[field]
        .map((item) => {
          const name = typeof item === "string" ? item : item?.name;
          return typeof name === "string" ? toTitleCase(name.trim()) : "";
        })
        .filter(Boolean)
        .join(", ");
    });
  }

  const flattenNames = (v) =>
  v.map((i) => (typeof i === "string" ? i : i?.name)).map((s) => String(s || "").trim()).filter(Boolean).join(", ");

["song", "worship", "prayer", "bibleReading", "songAndWorship", "points"].forEach((f) => {
  if (Array.isArray(data[f])) data[f] = flattenNames(data[f]);
});

  // Remaining leadBy / PrayerLeadby arrays (memberOrNot) -> JSON string
  ["leadBy", "PrayerLeadby"].forEach((f) => {
    if (data[f] && Array.isArray(data[f])) data[f] = JSON.stringify(data[f]);
  });

  data = convertDateAndNumericFields(data, isCreate);

  // Offering computed fields
  if (model === "offering") {
    if (!data.month && data.date) {
      const d = new Date(data.date);
      data.month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    }
    if (data.amount !== undefined) {
      const n = parseFloat(data.amount);
      data.totalAmount = Number.isFinite(n) ? n : 0;
    }
  }

  // Drop anything the Prisma model doesn't define (also drops updatedAt where absent)
  return sanitizeDataForModel(model, data);
};

// ─── Router Builder ───────────────────────────────────────────────────────────
const buildRouter = (model) => {
  const r = express.Router();
  const guards = [protect, churchAccess, withChurchFilter];

  // GET all
  r.get("/", ...guards, async (req, res, next) => {
    try {
      const items = await prisma[model].findMany({
        where: { ...req.churchFilter },
        orderBy: { [ORDER_BY_FIELD[model] || "date"]: "desc" },
      });
      res.json(items);
    } catch (err) {
      next(err);
    }
  });

  // GET by ID
  r.get("/:id", ...guards, async (req, res, next) => {
    try {
      const item = await prisma[model].findFirst({ where: { id: req.params.id, ...req.churchFilter } });
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (err) {
      next(err);
    }
  });

  // POST (create)
r.post("/", ...guards, async (req, res, next) => {
  try {
    const errors = validateBody(model, req.body);
    if (errors.length) return res.status(400).json({ message: errors[0], errors });
    const raw = { ...req.body, ...req.churchFilter };
      if (!raw.id) raw.id = generateId(model);
      const item = await prisma[model].create({ data: prepareData(model, raw, req, true) });
      res.status(201).json(item);
    } catch (err) {
      next(err);
    }
  });

  // PUT (update)
r.put("/:id", ...guards, async (req, res, next) => {
  try {
    const errors = validateBody(model, req.body);
    if (errors.length) return res.status(400).json({ message: errors[0], errors });
    const data = prepareData(model, { ...req.body }, req, false);
      const item = await prisma[model].updateMany({ where: { id: req.params.id, ...req.churchFilter }, data });
      if (item.count === 0) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (err) {
      next(err);
    }
  });

  // DELETE
  r.delete("/:id", ...guards, async (req, res, next) => {
    try {
      const result = await prisma[model].deleteMany({ where: { id: req.params.id, ...req.churchFilter } });
      if (result.count === 0) return res.status(404).json({ message: "Not found" });
      res.json({ message: "Deleted" });
    } catch (err) {
      next(err);
    }
  });

  return r;
};

// ─── Route Registrations ──────────────────────────────────────────────────────
const ROUTES = {
  // Services
  "sunday-mount": "sundayMountService",
  kids: "kidsService",
  "youth-boys": "youthBoysMeeting",
  "youth-girls": "youthGirlsMeeting",
  "village-sunday-school": "villageSundaySchool",
  "village-prayer-cell": "villagePrayerCell",
  "village-service": "villageService",
  service: "Service",
  promise: "promiseService",
  "baby-dedication": "babyDedication",
  baptism: "baptismService",
  marriage: "marriageService",
  "special-meeting": "specialMeeting",
  "vision-fasting": "visionFastingPrayer",
  "revival-prayer": "revivalPrayerMeeting",
  "fasting-40days": "fastingPrayer40Days",
  funeral: "funeralService",
  "event-prep": "eventPreparation",
  // Prayer & Ministry
  "morning-devotion": "morningDevotion",
  "cry-for-revival": "cryForRevival",
  "rounds-prayer": "roundsPrayer",
  "ministers-prayer": "ministersPrayer",
  "blessing-prayer": "blessingPrayer",
  "watchman-prayer": "watchmanPrayer",
  "womens-prayer": "womensPrayer",
  "discipleship-prayer": "discipleshipPrayer",
  "breaking-prayer": "breakingPrayer",
  "gospel-ministry": "gospelMinistry",
  "bible-study": "bibleStudy",
  "fasting-prayer": "fastingPrayer",
  "healing-prayer": "healingPrayer",
  "preparation-prayer": "preparationPrayer",
  // Pastoral Care
  "care-cell": "careCell",
  "house-visiting": "houseVisiting",
  "hospital-visiting": "hospitalVisiting",
  // Stocks
  "stock-details": "stockDetails",
  "vehicle-maintained": "vehicleMaintained",
  "genset-maintained": "gensetMaintained",
  "ac-maintained": "ACMaintained",
  // Offerings
  offerings: "offering",
};

Object.entries(ROUTES).forEach(([route, model]) => router.use(`/${route}`, buildRouter(model)));

// Serve uploaded files statically
router.use("/uploads", express.static(path.join(__dirname, "../../uploads")));

module.exports = router;