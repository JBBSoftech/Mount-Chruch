// Service.route.js shorthand

const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { Prisma } = require("@prisma/client");
const {
  protect,
  churchAccess,
  withChurchFilter,
} = require("../middleware/auth.middleware");
const path = require("path");

// ─── Constants ───────────────────────────────────────────────────────────────
const MAX_LEN_BY_FIELD = {
  // people names
  name: 100,
  babyName: 80,
  fatherName: 80,
  motherName: 80,
  believerName: 80,
  patientName: 80,
  witness: 80,
  groomName: 80,
  groomFatherName: 80,
  groomWitnessName: 80,
  brideName: 80,
  brideFatherName: 80,
  brideWitnessName: 80,
  givenBy: 100,
  whoConducuted: 100,
  whoWent: 150,
  prayerLead: 100,
  sponsorBy: 100,
  sponsor: 100,
  memberName: 100,
  // places / addresses
  address: 300,
  groomAddress: 300,
  brideAddress: 300,
  groomWitnessAddress: 200,
  brideWitnessAddress: 200,
  village: 100,
  area: 100,
  whichArea: 100,
  churchPlace: 100,
  marriagePlace: 150,
  hospitalName: 150,
  // short text
  email: 100,
  phone: 10,
  groomPhone: 10,
  bridePhone: 10,
  aadharNumber: 12,
  groomEducation: 100,
  brideEducation: 100,
  groomWork: 100,
  brideWork: 100,
  meetingName: 100,
  event: 150,
  stockName: 150,
  vehicleName: 150,
  vehicleNo: 50,
  gensetName: 150,
  acName: 150,
  modelNo: 100,
  warranty: 200,
  snacks: 100,
  trackGiven: 100,
  offering: 100,
  offeringSong: 100,
  offeringSongs: 100,
  communionService: 100,
  closingPrayer: 100,
  customOfferingType: 100,
  memoryVerse: 200,
  messageHeading: 150,
  messageVerse: 150,
  // long text
  message: 1000,
  story: 1000,
  sharing: 800,
  meditation: 800,
  bibleMeditation: 800,
  notes: 500,
  problem: 500,
  remarks: 500,
  workDone: 500,
  promiseWord: 500,
  biblePortion: 500,
  prayer: 800,
  action: 800,
  // joined lists (several names in one string)
  song: 1000,
  worship: 1000,
  songAndWorship: 1000,
  bibleReading: 1000,
  points: 2000,
  assignee: 1000,
  leadBy: 1000,
  PrayerLeadby: 1000,
  // uploaded file URLs
  photo: 500,
  groomPhoto: 500,
  bridePhoto: 500,
  groomAadhar: 500,
  brideAadhar: 500,
  groomTcXerox: 500,
  brideTcXerox: 500,
  groomBaptismCert: 500,
  brideBaptismCert: 500,
  groomRationCard: 500,
  brideRationCard: 500,
  groomWitnessAadhar: 500,
  brideWitnessAadhar: 500,
};

const OPTIONAL_DATE_FIELDS = [
  "dob",
  "dateOfDeath",
  "groomDob",
  "brideDob",
  "dateOfMaintained",
  "dayOfEntry",
  "billDate",
];
const NUMERIC_FIELDS = [
  "total",
  "totalMale",
  "totalFemale",
  "totalChildren",
  "nonMemberCount",
  "age",
  "yearsOfMinistry",
  "amount",
  "totalAmount",
];
const BOOLEAN_FIELDS = [
  "isMember",
  "groomIsMember",
  "brideIsMember",
  "fatherNameIsMember",
  "motherNameIsMember",
];

// ─── Validation ──────────────────────────────────────────────────────────────
const REQUIRED_BY_MODEL = {
  sundayMountService: ["date", "serviceNumber"],
  villageSundaySchool: ["date", "village", "PrayerLeadby"],
  villagePrayerCell: ["date", "village"],
  villageService: ["date", "village"],
  service: ["date", "village"],
  babyDedication: ["date", "babyName", "dob", "fatherName", "motherName"],
  marriageService: ["date", "groomName", "brideName"],
  specialMeeting: ["date", "meetingName"],
  funeralService: ["date", "name"],
  eventPreparation: ["date", "event"],
  careCell: ["date", "area"],
  stockDetails: ["stockName", "dayOfEntry"],
  vehicleMaintained: ["vehicleName", "vehicleNo", "dateOfMaintained"],
  gensetMaintained: ["gensetName", "dateOfMaintained"],
  aCMaintained: ["acName", "dateOfMaintained"],
};

const NUMBER_MAX = {
  total: 2000,
  totalMale: 500,
  totalFemale: 500,
  totalChildren: 500,
  ministerMale: 100,
  ministerFemale: 100,
  ministerChildren: 100,
  ministerTotal: 300,
  amount: 9999999,
};
const NUMBER_CHECK_FIELDS = [
  ...NUMERIC_FIELDS,
  "ministerMale",
  "ministerFemale",
  "ministerChildren",
  "ministerTotal",
  "noOfStock",
  "billAmount",
];

const humanizeKey = (k) =>
  String(k)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());

const ruleMessage = (label, e) => {
  switch (e.code) {
    case "required":
      return `${label} is required`;
    case "too_long":
      return `${label} must be at most ${e.max} characters`;
    case "letters_only":
      return `${label} cannot contain ${e.detail}`;
    case "phone":
      return `${label} must be exactly 10 digits`;
    case "aadhar":
      return `${label} must be exactly 12 digits`;
    case "not_number":
      return `${label} must be a number`;
    case "negative":
      return `${label} cannot be negative`;
    case "too_big":
      return `${label} must be at most ${e.max}`;
    case "bad_date":
      return `${label} is not a valid date`;
    default:
      return `${label} is invalid`;
  }
};

const fail = (field, code, extra = {}) => ({
  field,
  code,
  ...extra,
  message: ruleMessage(humanizeKey(field), { code, ...extra }),
});

const badNameChars = (text) => {
  const bad = String(text || "").replace(/[\p{L}\p{M}\s.'-]/gu, "");
  if (!bad) return "";
  return [/\d/.test(bad) && "numbers", /\D/.test(bad) && "special characters"]
    .filter(Boolean)
    .join(" or ");
};

const PLAIN_NAME_FIELDS = [
  "name",
  "patientName",
  "memberName",
  "whoWent",
  "groomFatherName",
  "groomWitnessName",
  "brideFatherName",
  "brideWitnessName",
];

const personTexts = (v) => {
  if (v === null || v === undefined) return [];
  if (typeof v === "string") {
    const t = v.trim();
    try {
      return personTexts(JSON.parse(t));
    } catch {
      return t.split(",");
    }
  }
  return (Array.isArray(v) ? v : [v]).flatMap((i) =>
    i && typeof i === "object" ? [i.name] : [i],
  );
};

const sendError = (err, res, next) => {
  console.error("[services] Full database error:", {
    name: err.name,
    code: err.code,
    message: err.message,
    meta: err.meta,
    stack: err.stack,
  });
  if (err.type === "entity.too.large")
    return res.status(413).json({
      message:
        "The data you sent is too large. Please shorten it and try again.",
    });

  switch (err.code) {
    case "P2000": {
      const col = String(err.meta?.column_name || "")
        .split(".")
        .pop();
      const msg = col
        ? `${humanizeKey(col)} is too long. Please shorten it.`
        : "A value is too long.";
      return res.status(400).json({
        message: msg,
        errors: col ? [{ field: col, code: "db_too_long", message: msg }] : [],
      });
    }
    case "P2002":
      return res.status(409).json({ message: "This record already exists." });
    case "P2003":
      return res
        .status(400)
        .json({ message: "A related record was not found." });
    case "P2025":
      return res.status(404).json({ message: "Record not found." });
  }

  if (err.name === "PrismaClientValidationError")
    return res.status(400).json({
      message: "Some values are invalid. Please check the form and try again.",
    });

  return next(err);
};

const isBlank = (v) => {
  if (v === undefined || v === null) return true;
  if (typeof v === "string") return !v.trim();
  if (Array.isArray(v)) return v.every((i) => isBlank(i));
  if (typeof v === "object") return isBlank(v.name);
  return false;
};

const validateBody = (model, body) => {
  const errors = [];

  (REQUIRED_BY_MODEL[model] || ["date"]).forEach((f) => {
    if (isBlank(body[f])) errors.push(fail(f, "required"));
  });

  Object.entries(body).forEach(([key, val]) => {
    const max = MAX_LEN_BY_FIELD[key];
    if (max && typeof val === "string" && val.length > max)
      errors.push(fail(key, "too_long", { max }));
  });

  // Names must not contain numbers or special characters
  const jsonFields = new Set(getJsonFields(model));
  jsonFields.forEach((key) => {
    if (body[key] === undefined) return;
    for (const t of personTexts(body[key])) {
      const detail = t ? badNameChars(t) : "";
      if (detail) {
        errors.push(fail(key, "letters_only", { detail }));
        break;
      }
    }
  });
  PLAIN_NAME_FIELDS.forEach((key) => {
    if (jsonFields.has(key) || typeof body[key] !== "string") return;
    const detail = badNameChars(body[key]);
    if (detail) errors.push(fail(key, "letters_only", { detail }));
  });

  ["phone", "groomPhone", "bridePhone"].forEach((f) => {
    if (body[f] && !/^[0-9]{10}$/.test(String(body[f])))
      errors.push(fail(f, "phone"));
  });
  if (body.aadharNumber && !/^[0-9]{12}$/.test(String(body.aadharNumber)))
    errors.push(fail("aadharNumber", "aadhar"));

  NUMBER_CHECK_FIELDS.forEach((f) => {
    const v = body[f];
    if (v === undefined || v === null || v === "") return;
    const n = Number(v);
    if (!Number.isFinite(n)) errors.push(fail(f, "not_number"));
    else if (n < 0) errors.push(fail(f, "negative"));
    else if (NUMBER_MAX[f] !== undefined && n > NUMBER_MAX[f])
      errors.push(fail(f, "too_big", { max: NUMBER_MAX[f] }));
  });

  ["date", ...OPTIONAL_DATE_FIELDS].forEach((f) => {
    const v = body[f];
    if (v !== undefined && v !== null && v !== "" && !parseDateValue(v))
      errors.push(fail(f, "bad_date"));
  });

  return errors;
};

const SHORT_ID_MODELS = [
  "cryForRevival",
  "blessingPrayer",
  "discipleshipPrayer",
  "bibleStudy",
  "careCell",
];
const PREFIX_ID_MODELS = [
  "villagePrayerCell",
  "villageService",
  "youthBoysMeeting",
  "youthGirlsMeeting",
  "classGrade",
  "missionaryChild",
  "missionaryMonthlyReport",
  "missionarySpouse",
  "visitor",
];

// Models without a 'date' column order by createdAt (or a model-specific date column)
const ORDER_BY_FIELD = {
  stockDetails: "dayOfEntry",
  vehicleMaintained: "dateOfMaintained",
  gensetMaintained: "dateOfMaintained",
  aCMaintained: "dateOfMaintained",
  classGrade: "createdAt",
  missionaryChild: "createdAt",
  missionarySpouse: "createdAt",
  churches: "createdAt",
  mainMinister: "createdAt",
  prayerRoomMinister: "createdAt",
  location: "createdAt",
  family: "createdAt",
  member: "createdAt",
  missionary: "createdAt",
  pendingMember: "createdAt",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const toTitleCase = (value) => {
  if (typeof value !== "string") return value;
  return value
    .toLowerCase()
    .replace(
      /(^|[\s'-])(\p{L})/gu,
      (_, separator, letter) => separator + letter.toUpperCase(),
    );
};

const trimToMaxLength = (data, skipFields = []) => {
  Object.keys(data).forEach((key) => {
    if (skipFields.includes(key)) return;
    const val = data[key];
    if (typeof val !== "string") return;
    const maxLen = MAX_LEN_BY_FIELD[key] ?? 100;
    if (val.length > maxLen) {
      console.log(
        `Trimming field "${key}" from ${val.length} to ${maxLen} chars`,
      );
      data[key] = val.slice(0, maxLen);
    }
  });

  if (Array.isArray(data.attachedFiles)) {
    data.attachedFiles = data.attachedFiles.map((file) => {
      if (typeof file === "string" && file.length > 255) {
        console.log(
          `Trimming attachedFiles item from ${file.length} to 255 chars`,
        );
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
    return `${model.slice(0, 3).toLowerCase()}${timestamp}${randomStr}`.slice(
      0,
      20,
    );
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
  const prismaModelName = clientModelKey
    ? clientModelKey.charAt(0).toUpperCase() + clientModelKey.slice(1)
    : clientModelKey;
  if (!modelScalarFieldCache.has(prismaModelName)) {
    const modelDef = Prisma.dmmf.datamodel.models.find(
      (m) => m.name === prismaModelName,
    );
    modelScalarFieldCache.set(
      prismaModelName,
      new Set(
        modelDef
          ? modelDef.fields
              .filter((f) => f.kind === "scalar")
              .map((f) => f.name)
          : [],
      ),
    );
  }
  return modelScalarFieldCache.get(prismaModelName);
};

const sanitizeDataForModel = (model, data) => {
  const allowed = getAllowedScalarFieldsForModel(model);
  if (!allowed || allowed.size === 0) return data;
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => allowed.has(key)),
  );
};

// ─── Date, Numeric & Boolean Conversion ──────────────────────────────────────
const parseDateValue = (value) => {
  if (value === undefined || value === null || value === "") return null;
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  const dmy = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const str = dmy
    ? `${dmy[3]}-${dmy[2]}-${dmy[1]}`
    : iso
      ? `${iso[1]}-${iso[2]}-${iso[3]}`
      : trimmed;
  const date = new Date(str);
  return Number.isNaN(date.getTime()) ? null : date;
};

const convertDateAndNumericFields = (data, isCreate = false) => {
  // Main date
  if (data.date) data.date = parseDateValue(data.date);
  else if (isCreate) data.date = new Date();

  // Time
  if (data.time && data.time.trim && data.time.trim() !== "") {
    const timeDate = new Date(
      `1970-01-01T${data.time}:00Z`.replace(":00:00Z", ":00Z"),
    );
    data.time = isNaN(timeDate.getTime()) ? null : timeDate;
  } else if (isCreate) {
    delete data.time;
  } else if ("time" in data) {
    data.time = null;
  }

  // Optional dates
  OPTIONAL_DATE_FIELDS.forEach((field) => {
    if (
      data[field] !== undefined &&
      data[field] !== null &&
      data[field] !== ""
    ) {
      data[field] = parseDateValue(data[field]);
    } else if (Object.prototype.hasOwnProperty.call(data, field)) {
      data[field] = null;
    }
  });

  // Numbers (amounts keep decimals)
  NUMERIC_FIELDS.forEach((field) => {
    if (data[field] === undefined) return;
    if (data[field] === "" || data[field] === null) {
      data[field] = 0;
      return;
    }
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
// ─── Person JSON normalizer ──────────────────────────────────────────────────
// One-person fields are saved as an object, everything else as an array of objects.
const SINGLE_PERSON_FIELDS = new Set([
  "babyName",
  "fatherName",
  "motherName",
  "givenBy",
  "name",
  "witness",
  "groomName",
  "brideName",
  "whoConducuted",
  "believerName",
]);
const PREFIX_RE = /^(Mr|Mrs|Ms)\.?\s+(.+)$/i;

const jsonFieldCache = new Map();
const getJsonFields = (model) => {
  const prismaName = model.charAt(0).toUpperCase() + model.slice(1);
  if (!jsonFieldCache.has(prismaName)) {
    const def = Prisma.dmmf.datamodel.models.find((m) => m.name === prismaName);
    jsonFieldCache.set(
      prismaName,
      def ? def.fields.filter((f) => f.type === "Json").map((f) => f.name) : [],
    );
  }
  return jsonFieldCache.get(prismaName);
};

const toPerson = (item) => {
  if (item === null || item === undefined) return null;
  const obj = typeof item === "object" ? item : { name: item };
  let name = String(obj.name ?? "").trim();
  let prefix = String(obj.prefix ?? "").trim();
  if (!prefix) {
    const m = PREFIX_RE.exec(name); // old data like "Mr John"
    if (m) {
      prefix = m[1];
      name = m[2].trim();
    }
  }
  if (!name) return null;
  const isMember = obj.isMember === true || obj.isMember === "true";
  return {
    isMember,
    prefix,
    name,
    memberId: isMember && obj.memberId ? String(obj.memberId) : null,
  };
};

const normalizePersonJson = (value, single) => {
  let v = value;
  if (typeof v === "string") {
    const t = v.trim();
    try {
      v = JSON.parse(t);
    } catch {
      v = t ? t.split(",") : [];
    }
  }
  const list = (Array.isArray(v) ? v : v ? [v] : [])
    .map(toPerson)
    .filter(Boolean);
  // Prisma rejects plain null on Json columns, so an empty single value uses DbNull
  return single ? (list[0] ?? Prisma.DbNull) : list;
};
// ─── Shared create/update data preparation ───────────────────────────────────
const prepareData = (model, data, req, isCreate) => {
  if (req.user?.id) data.updatedById = req.user.id;
  data.updatedAt = new Date();
  if (!isCreate) ["id", "churchId", "createdAt"].forEach((k) => delete data[k]);

  // Model-specific cleanup
  if (model === "cryForRevival") {
    const { prayerLeadBy, messageHeading, message, ...rest } = data;
    data = rest;
  }
  if (model === "hospitalVisiting") {
    const { name, hospital, ...rest } = data;
    data = { patientName: name, hospitalName: hospital, ...rest };
  }
  if (Array.isArray(data.points))
    data.points = data.points
      .map((s) => String(s || "").trim())
      .filter(Boolean)
      .join(", ");
  getJsonFields(model).forEach((f) => {
    if (data[f] === undefined) return;
    data[f] = normalizePersonJson(data[f], SINGLE_PERSON_FIELDS.has(f));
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
const requireService = (routeKey) => (req, res, next) => {
  if (req.user?.role !== "ADMIN") return next();
  if (!(req.user.enabledServices || []).includes(routeKey))
    return res
      .status(403)
      .json({ message: "Service not enabled for this user" });
  next();
};
const buildRouter = (model, routeKey) => {
  const r = express.Router();
  const guards = [
    protect,
    churchAccess,
    withChurchFilter,
    requireService(routeKey),
  ];

  // GET all
  r.get("/", ...guards, async (req, res, next) => {
    try {
      const items = await prisma[model].findMany({
        where: { ...req.churchFilter },
        orderBy: { [ORDER_BY_FIELD[model] || "date"]: "desc" },
      });
      res.json(items);
    } catch (err) {
      sendError(err, res, next);
    }
  });

  // GET by ID
  r.get("/:id", ...guards, async (req, res, next) => {
    try {
      const item = await prisma[model].findFirst({
        where: { id: req.params.id, ...req.churchFilter },
      });
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (err) {
      sendError(err, res, next);
    }
  });

  // POST (create)
  r.post("/", ...guards, async (req, res, next) => {
    try {
      const errors = validateBody(model, req.body);
      if (errors.length)
        return res.status(400).json({ message: errors[0].message, errors });
      const raw = { ...req.body, ...req.churchFilter };
      if (!raw.id) raw.id = generateId(model);
      const item = await prisma[model].create({
        data: prepareData(model, raw, req, true),
      });
      res.status(201).json(item);
    } catch (err) {
      sendError(err, res, next);
    }
  });

  // PUT (update)
  r.put("/:id", ...guards, async (req, res, next) => {
    try {
      const errors = validateBody(model, req.body);
      if (errors.length)
        return res.status(400).json({ message: errors[0].message, errors });
      const data = prepareData(model, { ...req.body }, req, false);
      const item = await prisma[model].updateMany({
        where: { id: req.params.id, ...req.churchFilter },
        data,
      });
      if (item.count === 0)
        return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (err) {
      sendError(err, res, next);
    }
  });

  // DELETE
  r.delete("/:id", ...guards, async (req, res, next) => {
    try {
      const result = await prisma[model].deleteMany({
        where: { id: req.params.id, ...req.churchFilter },
      });
      if (result.count === 0)
        return res.status(404).json({ message: "Not found" });
      res.json({ message: "Deleted" });
    } catch (err) {
      sendError(err, res, next);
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
  service: "service",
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
  "ac-maintained": "aCMaintained",
  // Offerings
  offerings: "offering",
};

Object.entries(ROUTES).forEach(([route, model]) =>
  router.use(`/${route}`, buildRouter(model, route)),
);

// Serve uploaded files statically
router.use("/uploads", express.static(path.join(__dirname, "../../uploads")));

module.exports = router;
