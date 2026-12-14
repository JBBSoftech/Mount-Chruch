const express = require("express");
const { randomBytes } = require("crypto");
const router = express.Router();
const prisma = require("../config/db");
const {
  protect,
  churchAccess,
  withChurchFilter,
} = require("../middleware/auth.middleware");

const generateId = () => randomBytes(10).toString("hex");

const truncateField = (value, maxLength) => {
  if (value === null || value === undefined) return value;
  const strValue = String(value);
  return strValue.length > maxLength ? strValue.slice(0, maxLength) : strValue;
};

const truncateNullable = (value, maxLength) => {
  if (!value) return value;
  return truncateField(value, maxLength);
};

const parseMissionaryPayload = (payload) => {
  const data = { ...payload };

  if (data.dob) data.dob = new Date(data.dob);
  if (data.spouseDob) data.spouseDob = new Date(data.spouseDob);
  if (data.reportMonth) data.reportMonth = new Date(data.reportMonth);
  if (data.receivedDate) {
    const date = new Date(data.receivedDate);
    data.receivedDate = isNaN(date.getTime()) ? null : date;
  }
  if (data.reportCreatedAt)
    data.reportCreatedAt = new Date(data.reportCreatedAt);
  if (data.reportUpdatedAt)
    data.reportUpdatedAt = new Date(data.reportUpdatedAt);

  // Handle children array dates
  if (Array.isArray(data.children)) {
    data.children = data.children.map((c) => ({
      ...c,
      dob: c?.dob ? new Date(c.dob) : undefined,
    }));
  }

  if (
    data.yearsOfMinistry !== undefined &&
    data.yearsOfMinistry !== null &&
    data.yearsOfMinistry !== ""
  ) {
    const n = Number.parseInt(String(data.yearsOfMinistry), 10);
    data.yearsOfMinistry = Number.isFinite(n) ? n : undefined;
  }

  return data;
};

const sanitizeSpouseForWrite = (spouse) => {
  // If no spouse data provided, return null values
  if (!spouse || typeof spouse !== "object") {
    return {
      spouseName: null,
      spouseDob: null,
    };
  }
  return {
    spouseName: spouse.spouseName || null,
    spouseDob: spouse.dob ? new Date(spouse.dob) : null,
  };
};

const sanitizeChildrenForWrite = (children) => {
  // If no children data provided, return null values
  if (!Array.isArray(children) || children.length === 0) {
    return {
      childName: null,
      childDob: null,
      children: null,
    };
  }

  // Process children array - take first child for direct fields
  const firstChild = children[0];
  if (!firstChild || typeof firstChild !== "object") {
    return {
      childName: null,
      childDob: null,
      children: null,
    };
  }

  return {
    childName: firstChild.childName || null,
    childDob: firstChild.dob ? new Date(firstChild.dob) : null,
    children: children.length > 0 ? children : null,
  };
};

const sanitizeMonthlyReportsForWrite = (reports) => {
  if (!Array.isArray(reports) || reports.length === 0) return {};

  // Take the first report for now since we have single table structure
  const report = reports[0];
  if (!report || typeof report !== "object") return {};

  return {
    reportMonth: report.reportMonth ? new Date(report.reportMonth) : undefined,
    reportFamilyPhoto: report.familyPhoto || undefined,
    sponsorName: report.sponsorName || undefined,
    sponsorIsMember:
      report.sponsorIsMember !== undefined ? report.sponsorIsMember : true,
    sponsorMemberId: report.sponsorMemberId || undefined,
    Amount: report.amount !== undefined ? report.amount : undefined,
    givenAmount:
      report.givenAmount !== undefined ? report.givenAmount : undefined,
    missionaryAcNo: report.missionaryAcNo || undefined,
    AcName: report.acName || undefined,
    ifscCode: report.ifscCode || undefined,
    upload: report.upload || undefined,
    reportFile: report.reportFile || undefined,
    reportReceived:
      report.reportReceived !== undefined ? report.reportReceived : false,
    receivedDate: report.receivedDate
      ? (() => {
          const date = new Date(report.receivedDate);
          return isNaN(date.getTime()) ? null : date;
        })()
      : null,
    notes: report.notes || undefined,
    reportCreatedAt: new Date(),
    reportUpdatedAt: new Date(),
  };
};

router.use(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const m = await prisma.missionary.findFirst({
        where: { id: req.params.id, ...req.churchFilter },
        select: { id: true },
      });
      if (!m) return res.status(404).json({ message: "Missionary not found" });
      next();
    } catch (e) {
      next(e);
    }
  },
);
router.get(
  "/",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const { search, isActive } = req.query;
      const where = { ...req.churchFilter };

      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { phone: { contains: search } },
          { whatsapp: { contains: search } },
        ];
      }

      if (isActive !== undefined) where.isActive = String(isActive) === "true";

      const missionaries = await prisma.missionary.findMany({
        where,
        orderBy: { createdAt: "desc" },
      });

      res.json(missionaries);
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const missionary = await prisma.missionary.findFirst({
        where: { id: req.params.id, ...req.churchFilter },
      });

      if (!missionary)
        return res.status(404).json({ message: "Missionary not found" });

      res.json(missionary);
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  "/",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const parsed = parseMissionaryPayload(req.body);

      const spouseForWrite = sanitizeSpouseForWrite(parsed.spouse);
      const childrenForWrite = sanitizeChildrenForWrite(parsed.children);
      const reportsForWrite = sanitizeMonthlyReportsForWrite(
        parsed.monthlyReports,
      );

      // Process the report data directly (no array mapping needed)
      const processedReport =
        reportsForWrite && Object.keys(reportsForWrite).length > 0
          ? { ...reportsForWrite }
          : {};

      // Apply the same transformations
      if (
        processedReport.Amount !== undefined &&
        processedReport.givenAmount === undefined
      )
        processedReport.givenAmount = processedReport.Amount;
      if (processedReport.upload && !processedReport.reportFile)
        processedReport.reportFile = processedReport.upload;
      if (processedReport.reportFile && !processedReport.upload)
        processedReport.upload = processedReport.reportFile;

      if (
        processedReport.Amount !== undefined &&
        processedReport.Amount !== ""
      ) {
        const n = Number.parseInt(String(processedReport.Amount), 10);
        if (Number.isFinite(n)) processedReport.Amount = n;
      }

      if (
        processedReport.givenAmount !== undefined &&
        processedReport.givenAmount !== ""
      ) {
        const n = Number.parseFloat(String(processedReport.givenAmount));
        if (Number.isFinite(n)) processedReport.givenAmount = n;
      }

      const data = {
        id: generateId(),
        ...parsed,
        churchId: req.churchId,
        updatedAt: new Date(),
        updatedById: req.user?.id,
        month: processedReport.reportMonth || parsed.dob || new Date(),
        ...spouseForWrite,
        childName: childrenForWrite.childName,
        childDob: childrenForWrite.childDob,
        children: childrenForWrite.children,
        ...processedReport,
      };

      // Apply field length limits based on schema
      data.id = truncateField(data.id, 50);
      data.state = truncateNullable(data.state, 50);
      data.field = truncateNullable(data.field, 50);
      data.name = truncateField(data.name, 100);
      data.fatherName = truncateNullable(data.fatherName, 100);
      data.address = truncateNullable(data.address, 255);
      data.city = truncateNullable(data.city, 100);
      data.pincode = truncateNullable(data.pincode, 20);
      data.phone = truncateNullable(data.phone, 20);
      data.whatsapp = truncateNullable(data.whatsapp, 20);
      data.email = truncateNullable(data.email, 100);
      data.panNo = truncateNullable(data.panNo, 50);
      data.aadharNo = truncateNullable(data.aadharNo, 20);
      data.spouseName = truncateNullable(data.spouseName, 100);
      data.childName = truncateNullable(data.childName, 100);
      data.AcName = truncateNullable(data.AcName, 100);
      data.missionaryAcNo = truncateNullable(data.missionaryAcNo, 50);
      data.ifscCode = truncateNullable(data.ifscCode, 50);

      // Remove old nested objects that are no longer valid
      delete data.spouse;
      delete data.monthlyReports;

      const missionary = await prisma.missionary.create({
        data,
      });

      res.status(201).json(missionary);
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const parsed = parseMissionaryPayload(req.body);

      const spouseForWrite = sanitizeSpouseForWrite(parsed.spouse);
      const childrenForWrite = sanitizeChildrenForWrite(parsed.children);
      const reportsForWrite = sanitizeMonthlyReportsForWrite(
        parsed.monthlyReports,
      );

      // Process the report data directly (no array mapping needed)
      const processedReport =
        reportsForWrite && Object.keys(reportsForWrite).length > 0
          ? { ...reportsForWrite }
          : {};

      // Apply the same transformations
      if (
        processedReport.Amount !== undefined &&
        processedReport.givenAmount === undefined
      )
        processedReport.givenAmount = processedReport.Amount;
      if (processedReport.upload && !processedReport.reportFile)
        processedReport.reportFile = processedReport.upload;
      if (processedReport.reportFile && !processedReport.upload)
        processedReport.upload = processedReport.reportFile;

      if (
        processedReport.Amount !== undefined &&
        processedReport.Amount !== ""
      ) {
        const n = Number.parseInt(String(processedReport.Amount), 10);
        if (Number.isFinite(n)) processedReport.Amount = n;
      }

      if (
        processedReport.givenAmount !== undefined &&
        processedReport.givenAmount !== ""
      ) {
        const n = Number.parseFloat(String(processedReport.givenAmount));
        if (Number.isFinite(n)) processedReport.givenAmount = n;
      }

      const data = {
        ...parsed,
        churchId: req.churchId,
        updatedAt: new Date(),
        updatedById: req.user?.id,
        month: processedReport.reportMonth || parsed.dob || new Date(),
        ...spouseForWrite,
        childName: childrenForWrite.childName,
        childDob: childrenForWrite.childDob,
        children: childrenForWrite.children,
        ...processedReport,
        reportUpdatedAt: new Date(),
      };

      // Apply field length limits based on schema
      data.state = truncateNullable(data.state, 50);
      data.field = truncateNullable(data.field, 50);
      data.name = truncateField(data.name, 100);
      data.fatherName = truncateNullable(data.fatherName, 100);
      data.address = truncateNullable(data.address, 255);
      data.city = truncateNullable(data.city, 100);
      data.pincode = truncateNullable(data.pincode, 20);
      data.phone = truncateNullable(data.phone, 20);
      data.whatsapp = truncateNullable(data.whatsapp, 20);
      data.email = truncateNullable(data.email, 100);
      data.panNo = truncateNullable(data.panNo, 50);
      data.aadharNo = truncateNullable(data.aadharNo, 20);
      data.spouseName = truncateNullable(data.spouseName, 100);
      data.childName = truncateNullable(data.childName, 100);
      data.AcName = truncateNullable(data.AcName, 100);
      data.missionaryAcNo = truncateNullable(data.missionaryAcNo, 50);
      data.ifscCode = truncateNullable(data.ifscCode, 50);

      // Remove old nested objects that are no longer valid
      delete data.spouse;
      delete data.monthlyReports;

      const updateResult = await prisma.missionary.updateMany({
        where: { id: req.params.id, churchId: req.churchId },
        data,
      });

      if (updateResult.count === 0) {
        return res.status(404).json({ message: "Missionary not found" });
      }

      const missionary = await prisma.missionary.findUnique({
        where: { id: req.params.id },
      });
      res.json(missionary);
    } catch (err) {
      next(err);
    }
  },
);

router.delete("/:id", protect, async (req, res, next) => {
  try {
    await prisma.missionary.delete({ where: { id: req.params.id } });
    res.json({ message: "Missionary deleted" });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/reports", protect, async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (data.amount !== undefined) {
      if (data.givenAmount === undefined) data.givenAmount = data.amount;
      if (data.Amount === undefined) data.Amount = data.amount;
    }
    if (data.upload && !data.reportFile) data.reportFile = data.upload;
    if (data.givenAmount !== undefined && data.givenAmount !== "") {
      const n = Number.parseFloat(String(data.givenAmount));
      if (Number.isFinite(n)) data.givenAmount = n;
    }
    if (data.Amount !== undefined && data.Amount !== "") {
      const n = Number.parseInt(String(data.Amount), 10);
      if (Number.isFinite(n)) data.Amount = n;
    }
    if (data.reportMonth) data.reportMonth = new Date(data.reportMonth);
    if (data.receivedDate) {
      const date = new Date(data.receivedDate);
      data.receivedDate = isNaN(date.getTime()) ? null : date;
    }

    // Update missionary with new report data
    const reportData = {
      reportMonth: data.reportMonth,
      reportFamilyPhoto: data.familyPhoto,
      sponsorName: data.sponsorName,
      sponsorIsMember:
        data.sponsorIsMember !== undefined ? data.sponsorIsMember : true,
      sponsorMemberId: data.sponsorMemberId,
      Amount: data.Amount !== undefined ? data.Amount : undefined,
      givenAmount: data.givenAmount,
      missionaryAcNo: data.missionaryAcNo,
      AcName: data.acName,
      ifscCode: data.ifscCode,
      upload: data.upload,
      reportFile: data.reportFile,
      reportReceived:
        data.reportReceived !== undefined ? data.reportReceived : false,
      receivedDate: data.receivedDate,
      notes: data.notes,
      reportCreatedAt: new Date(),
      reportUpdatedAt: new Date(),
    };

    const missionary = await prisma.missionary.update({
      where: { id: req.params.id },
      data: reportData,
    });

    res.status(201).json(missionary);
  } catch (err) {
    next(err);
  }
});

router.put("/:id/reports/:reportId", protect, async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (data.amount !== undefined) {
      if (data.givenAmount === undefined) data.givenAmount = data.amount;
      if (data.Amount === undefined) data.Amount = data.amount;
    }
    if (data.upload && !data.reportFile) data.reportFile = data.upload;
    if (data.givenAmount !== undefined && data.givenAmount !== "") {
      const n = Number.parseFloat(String(data.givenAmount));
      if (Number.isFinite(n)) data.givenAmount = n;
    }
    if (data.Amount !== undefined && data.Amount !== "") {
      const n = Number.parseInt(String(data.Amount), 10);
      if (Number.isFinite(n)) data.Amount = n;
    }
    if (data.reportMonth) data.reportMonth = new Date(data.reportMonth);
    if (data.receivedDate) {
      const date = new Date(data.receivedDate);
      data.receivedDate = isNaN(date.getTime()) ? null : date;
    }

    // Update missionary report data
    const reportData = {
      reportMonth: data.reportMonth,
      reportFamilyPhoto: data.familyPhoto,
      sponsorName: data.sponsorName,
      sponsorIsMember:
        data.sponsorIsMember !== undefined ? data.sponsorIsMember : true,
      sponsorMemberId: data.sponsorMemberId,
      Amount: data.Amount !== undefined ? data.Amount : undefined,
      givenAmount: data.givenAmount,
      missionaryAcNo: data.missionaryAcNo,
      AcName: data.acName,
      ifscCode: data.ifscCode,
      upload: data.upload,
      reportFile: data.reportFile,
      reportReceived:
        data.reportReceived !== undefined ? data.reportReceived : false,
      receivedDate: data.receivedDate,
      notes: data.notes,
      reportUpdatedAt: new Date(),
    };

    const missionary = await prisma.missionary.update({
      where: { id: req.params.id },
      data: reportData,
    });

    res.json(missionary);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id/reports", protect, async (req, res, next) => {
  try {
    // Clear report data from missionary
    await prisma.missionary.update({
      where: { id: req.params.id },
      data: {
        reportMonth: null,
        reportFamilyPhoto: null,
        sponsorName: null,
        sponsorIsMember: true,
        sponsorMemberId: null,
        Amount: null,
        givenAmount: null,
        missionaryAcNo: null,
        AcName: null,
        ifscCode: null,
        upload: null,
        reportFile: null,
        reportReceived: false,
        receivedDate: null,
        notes: null,
        reportCreatedAt: null,
        reportUpdatedAt: null,
      },
    });
    res.json({ message: "Report deleted" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
