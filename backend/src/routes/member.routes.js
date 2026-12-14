const express = require("express");
const router = express.Router();
const enforceImageSizeLimit = require("../middleware/imageSize.middleware");
const prisma = require("../config/db");
const {
  protect,
  churchAccess,
  withChurchFilter,
} = require("../middleware/auth.middleware");

// ────────────────────────────────────────────────────────────
// UTILITY FUNCTIONS
// ────────────────────────────────────────────────────────────

const safeJsonArray = (v) => (Array.isArray(v) ? v : []);
const safeJsonObject = (v) =>
  v && typeof v === "object" && !Array.isArray(v) ? v : {};

let memberColumnsCache = null;
let memberColumnsCacheAt = 0;
const MEMBER_COLUMNS_CACHE_TTL_MS = 0;

const getMemberColumns = async () => {
  const now = Date.now();
  if (
    false &&
    memberColumnsCache &&
    now - memberColumnsCacheAt < MEMBER_COLUMNS_CACHE_TTL_MS
  ) {
    return memberColumnsCache;
  }

  const rows = await prisma.$queryRaw`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'Member'
  `;

  const cols = new Set((rows || []).map((r) => r.column_name));
  memberColumnsCache = cols;
  memberColumnsCacheAt = now;
  return cols;
};

const filterMemberDataToExistingColumns = async (data) => {
  const cols = await getMemberColumns();
  const filtered = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (cols.has(k)) filtered[k] = v;
  }
  return filtered;
};

const addYears = (date, years) => {
  const d = new Date(date);
  d.setFullYear(d.getFullYear() + years);
  return d;
};

const addMonths = (date, months) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
};

const toDateOnlyISO = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
};

const parseDateDDMMYYYY = (dateStr) => {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return dateStr;

  if (typeof dateStr === "string" && dateStr.match(/^\d{2}-\d{2}-\d{4}$/)) {
    const parts = dateStr.split("-");
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    const date = new Date(year, month, day);
    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  const date = new Date(dateStr);
  return Number.isNaN(date.getTime()) ? null : date;
};

const hasNotificationForMilestone = (notifications, milestoneId) =>
  safeJsonArray(notifications).some(
    (n) => n && n.milestoneId === milestoneId && n.status === "pending",
  );

const upsertPendingNotification = ({ notifications, memberId, milestone }) => {
  const next = safeJsonArray(notifications);
  if (hasNotificationForMilestone(next, milestone.id)) return next;

  next.push({
    id: `edu-notif-${milestone.id}`,
    memberId,
    milestoneId: milestone.id,
    message: milestone.message,
    milestone: milestone.label,
    date: milestone.date,
    status: "pending",
    actionRequired: milestone.actionRequired,
    actionOptions: milestone.actionOptions || [],
    createdAt: new Date().toISOString(),
  });
  return next;
};

const parseSchoolLevelNumber = (v) => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s) return null;
  const m = s.match(/(\d{1,2})/);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;
  if (n < 1 || n > 12) return null;
  return n;
};

const normalizeSchoolLevel = (n) => {
  if (!Number.isFinite(n)) return null;
  const clamped = Math.max(1, Math.min(12, Math.trunc(n)));
  return String(clamped);
};

const isJune = (d) => d && d.getMonth && d.getMonth() === 5;

const upsertMilestone = (milestones, m) => {
  const next = safeJsonArray(milestones);
  const idx = next.findIndex((x) => x && x.id === m.id);
  if (idx >= 0) next[idx] = { ...next[idx], ...m };
  else next.push(m);
  return next;
};

const getNowInIST = () => {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(new Date());
  const byType = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const y = Number(byType.year);
  const m = Number(byType.month);
  const d = Number(byType.day);
  const hh = Number(byType.hour);
  const mm = Number(byType.minute);
  const ss = Number(byType.second);
  return {
    year: Number.isFinite(y) ? y : null,
    month: Number.isFinite(m) ? m : null,
    day: Number.isFinite(d) ? d : null,
    iso: new Date().toISOString(),
    hh: Number.isFinite(hh) ? hh : 0,
    mm: Number.isFinite(mm) ? mm : 0,
    ss: Number.isFinite(ss) ? ss : 0,
  };
};

const isAug1IST = (ist) => ist && ist.month === 8 && ist.day === 1;

const isJune1 = (d) =>
  d && d.getMonth && d.getMonth() === 5 && d.getDate() === 1;

const wasMemberCreatedBeforeDate = (createdAt, year, month, day) => {
  if (!createdAt) return false;
  const createdDate = new Date(createdAt);
  const checkDate = new Date(year, month - 1, day);
  return createdDate <= checkDate;
};

// ────────────────────────────────────────────────────────────
// EDUCATION TRACKING
// ────────────────────────────────────────────────────────────

const buildEducationTracking = (data, existingMember) => {
  const now = new Date();
  const istNow = getNowInIST();
  const educationType =
    data.educationType ?? existingMember?.educationType ?? null;
  const currentLevel =
    data.currentLevel ?? existingMember?.currentLevel ?? null;
  const educationYearLevel =
    data.educationYearLevel !== undefined
      ? data.educationYearLevel
      : existingMember?.educationYearLevel;
  const courseDuration =
    data.courseDuration !== undefined
      ? data.courseDuration
      : existingMember?.courseDuration;

  const prevMilestones = safeJsonArray(existingMember?.milestones);
  const prevNotifications = safeJsonArray(existingMember?.notifications);
  const prevEducationData = safeJsonObject(existingMember?.educationData);

  let milestones = [...prevMilestones];
  let notifications = [...prevNotifications];
  let educationData = { ...prevEducationData };

  if (!educationType) {
    return { milestones, notifications, educationData };
  }

  const educationStatus =
    data.educationStatus ?? existingMember?.educationStatus ?? null;
  if (educationStatus && String(educationStatus).toLowerCase() === "fail") {
    return { milestones, notifications, educationData };
  }

  // ── School Education ──
  if (educationType === "School") {
    const schoolData = { ...(educationData.school || {}) };
    const lastPromotionYear = Number(schoolData.lastPromotionYear) || null;
    const levelNum = parseSchoolLevelNumber(currentLevel);
    const yearNow = now.getFullYear();
    const canPromoteThisJune = isJune(now) && lastPromotionYear !== yearNow;
    const memberExistedBeforeJune1 = wasMemberCreatedBeforeDate(
      existingMember?.createdAt,
      yearNow,
      6,
      1,
    );

    schoolData.currentLevel = currentLevel;

    if (canPromoteThisJune && levelNum && memberExistedBeforeJune1) {
      if (levelNum >= 1 && levelNum <= 11) {
        const newLevel = levelNum + 1;
        schoolData.currentLevel = normalizeSchoolLevel(newLevel);
        schoolData.lastPromotionYear = yearNow;

        if (levelNum === 10 && newLevel === 11) {
          const tenthMilestoneId = `school-10th-${existingMember?.id || "new"}`;
          const existingTenth = safeJsonArray(milestones).find(
            (m) => m && m.id === tenthMilestoneId,
          );
          const status = existingTenth?.status || "pending";
          if (status === "pending") {
            const tenthMilestone = {
              id: tenthMilestoneId,
              type: "SCHOOL",
              label: "10th Standard",
              date: now.toISOString(),
              status: "pending",
              message: "Have you completed 10th standard?",
              actionRequired: "PassFail",
              actionOptions: ["Pass", "Fail"],
            };
            milestones = upsertMilestone(milestones, tenthMilestone);
            notifications = upsertPendingNotification({
              notifications,
              memberId: existingMember?.id,
              milestone: tenthMilestone,
            });
          }
        }
      } else if (levelNum === 12) {
        schoolData.lastPromotionYear = yearNow;

        const twelfthMilestoneId = `school-12th-${existingMember?.id || "new"}`;
        const existingTwelfth = safeJsonArray(milestones).find(
          (m) => m && m.id === twelfthMilestoneId,
        );
        const status = existingTwelfth?.status || "pending";
        if (status === "pending") {
          const twelfthMilestone = {
            id: twelfthMilestoneId,
            type: "SCHOOL",
            label: "12th Standard",
            date: now.toISOString(),
            status: "pending",
            message: "Have you completed 12th standard?",
            actionRequired: "PassFail",
            actionOptions: ["Pass", "Fail"],
          };
          milestones = upsertMilestone(milestones, twelfthMilestone);
          notifications = upsertPendingNotification({
            notifications,
            memberId: existingMember?.id,
            milestone: twelfthMilestone,
          });
        }
      }
    }

    educationData.school = schoolData;
  }

  // ── Diploma Education ──
  if (educationType === "Diploma") {
    const diplomaData = { ...(educationData.diploma || {}) };
    const lastAugPromotionYear =
      Number(diplomaData.lastAugPromotionYear) || null;
    const duration =
      courseDuration !== null && courseDuration !== undefined
        ? Number(courseDuration)
        : null;
    const yearLevelNum =
      educationYearLevel !== null && educationYearLevel !== undefined
        ? Number(educationYearLevel)
        : null;

    diplomaData.courseName = currentLevel;
    diplomaData.durationYears = Number.isFinite(duration) ? duration : null;
    diplomaData.currentYearLevel = Number.isFinite(yearLevelNum)
      ? yearLevelNum
      : null;

    const memberExistedBeforeAug1 = wasMemberCreatedBeforeDate(
      existingMember?.createdAt,
      istNow.year,
      8,
      1,
    );

    if (
      isAug1IST(istNow) &&
      istNow.year &&
      lastAugPromotionYear !== istNow.year &&
      memberExistedBeforeAug1
    ) {
      if (
        Number.isFinite(duration) &&
        duration > 0 &&
        Number.isFinite(yearLevelNum)
      ) {
        if (yearLevelNum < duration) {
          diplomaData.currentYearLevel = yearLevelNum + 1;
          diplomaData.lastAugPromotionYear = istNow.year;
        } else if (yearLevelNum === duration) {
          diplomaData.lastAugPromotionYear = istNow.year;
          const diplomaMilestoneId = `diploma-complete-${existingMember?.id || "new"}`;
          const existing = safeJsonArray(milestones).find(
            (m) => m && m.id === diplomaMilestoneId,
          );
          const status = existing?.status || "pending";
          if (status === "pending") {
            const diplomaMilestone = {
              id: diplomaMilestoneId,
              type: "DIPLOMA",
              label: "Diploma Completion",
              date: now.toISOString(),
              status: "pending",
              message: `Are you completed Diploma '${String(currentLevel || "").trim()}'?`,
              actionRequired: "PassFail",
              actionOptions: ["Pass", "Fail"],
            };
            milestones = upsertMilestone(milestones, diplomaMilestone);
            notifications = upsertPendingNotification({
              notifications,
              memberId: existingMember?.id,
              milestone: diplomaMilestone,
            });
          }
        }
      }
    }

    educationData.diploma = {
      ...(educationData.diploma || {}),
      ...diplomaData,
    };
  }

  // ── College Education ──
  if (educationType === "College") {
    const collegeData = { ...(educationData.college || {}) };
    const lastAugPromotionYear =
      Number(collegeData.lastAugPromotionYear) || null;
    const duration =
      courseDuration !== null && courseDuration !== undefined
        ? Number(courseDuration)
        : null;
    const yearLevelNum =
      educationYearLevel !== null && educationYearLevel !== undefined
        ? Number(educationYearLevel)
        : null;

    collegeData.degreeName = currentLevel;
    collegeData.durationYears = Number.isFinite(duration) ? duration : null;
    collegeData.currentYearLevel = Number.isFinite(yearLevelNum)
      ? yearLevelNum
      : null;

    const memberExistedBeforeAug1 = wasMemberCreatedBeforeDate(
      existingMember?.createdAt,
      istNow.year,
      8,
      1,
    );

    if (
      isAug1IST(istNow) &&
      istNow.year &&
      lastAugPromotionYear !== istNow.year &&
      memberExistedBeforeAug1
    ) {
      if (
        Number.isFinite(duration) &&
        duration > 0 &&
        Number.isFinite(yearLevelNum)
      ) {
        if (yearLevelNum < duration) {
          collegeData.currentYearLevel = yearLevelNum + 1;
          collegeData.lastAugPromotionYear = istNow.year;
        } else if (yearLevelNum === duration) {
          collegeData.lastAugPromotionYear = istNow.year;
          const collegeMilestoneId = `college-complete-${existingMember?.id || "new"}`;
          const existing = safeJsonArray(milestones).find(
            (m) => m && m.id === collegeMilestoneId,
          );
          const status = existing?.status || "pending";
          if (status === "pending") {
            const collegeMilestone = {
              id: collegeMilestoneId,
              type: "COLLEGE",
              label: "College Completion",
              date: now.toISOString(),
              status: "pending",
              message: `Are you completed College '${String(currentLevel || "").trim()}'?`,
              actionRequired: "PassFail",
              actionOptions: ["Pass", "Fail"],
            };
            milestones = upsertMilestone(milestones, collegeMilestone);
            notifications = upsertPendingNotification({
              notifications,
              memberId: existingMember?.id,
              milestone: collegeMilestone,
            });
          }
        }
      }
    }

    educationData.college = {
      ...(educationData.college || {}),
      ...collegeData,
    };
  }

  // Clean up notifications
  notifications = safeJsonArray(notifications).filter((n) => {
    if (!n || typeof n !== "object") return false;
    if (n.status !== "pending") return false;

    const milestone = milestones.find((m) => m && m.id === n.milestoneId);
    if (!milestone) return false;
    if (milestone.status !== "pending") return false;

    const milestoneDate = new Date(milestone.date);
    const daysPast = Math.ceil(
      (now.getTime() - milestoneDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (daysPast > 30) return false;

    return true;
  });

  notifications = notifications.filter((n) => n && typeof n === "object");
  milestones = safeJsonArray(milestones).filter(
    (m) => m && typeof m === "object",
  );

  return {
    milestones,
    notifications,
    educationData,
  };
};

const hydrateEducationNotifications = async ({ churchFilter }) => {
  const members = await prisma.member.findMany({
    where: { ...churchFilter },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      occupation: true,
      educationType: true,
      currentLevel: true,
      educationYearLevel: true,
      courseDuration: true,
      educationStatus: true,
      nextStep: true,
      educationData: true,
      milestones: true,
      notifications: true,
      updatedAt: true,
      createdAt: true,
    },
  });

  const updates = [];
  for (const m of members) {
    if (String(m.occupation || "").toUpperCase() !== "STUDENT") continue;

    const built = buildEducationTracking(
      {
        educationType: m.educationType,
        currentLevel: m.currentLevel,
        educationYearLevel: m.educationYearLevel,
        courseDuration: m.courseDuration,
        educationStatus: m.educationStatus,
        nextStep: m.nextStep,
      },
      m,
    );

    const nextNotifications = safeJsonArray(built.notifications);
    const prevNotifications = safeJsonArray(m.notifications);
    const nextSchoolLevel = built.educationData?.school?.currentLevel;
    const nextCurrentLevel =
      m.educationType === "School" && nextSchoolLevel
        ? String(nextSchoolLevel)
        : m.currentLevel;

    const nextDiplomaYearLevel = built.educationData?.diploma?.currentYearLevel;
    const nextCollegeYearLevel = built.educationData?.college?.currentYearLevel;
    const nextEducationYearLevel =
      m.educationType === "Diploma" &&
      Number.isFinite(Number(nextDiplomaYearLevel))
        ? Number(nextDiplomaYearLevel)
        : m.educationType === "College" &&
            Number.isFinite(Number(nextCollegeYearLevel))
          ? Number(nextCollegeYearLevel)
          : m.educationYearLevel;

    const notificationsChanged =
      JSON.stringify(nextNotifications) !== JSON.stringify(prevNotifications);
    const milestonesChanged =
      JSON.stringify(safeJsonArray(built.milestones)) !==
      JSON.stringify(safeJsonArray(m.milestones));
    const educationDataChanged =
      JSON.stringify(safeJsonObject(built.educationData)) !==
      JSON.stringify(safeJsonObject(m.educationData));
    const levelChanged =
      String(nextCurrentLevel || "") !== String(m.currentLevel || "");
    const eduYearLevelChanged =
      String(nextEducationYearLevel || "") !==
      String(m.educationYearLevel || "");
    const changed =
      notificationsChanged ||
      milestonesChanged ||
      educationDataChanged ||
      levelChanged ||
      eduYearLevelChanged;

    if (changed) {
      updates.push(
        prisma.member.update({
          where: { id: m.id },
          data: {
            notifications: nextNotifications,
            milestones: built.milestones,
            educationData: built.educationData,
            currentLevel: nextCurrentLevel,
            educationYearLevel: nextEducationYearLevel,
            lastUpdated: new Date(),
          },
        }),
      );
    }
  }

  if (updates.length) await Promise.all(updates);
};

// ────────────────────────────────────────────────────────────
// EDUCATION NOTIFICATION ROUTES
// ────────────────────────────────────────────────────────────
router.use(enforceImageSizeLimit);

// GET pending education notifications (for dashboard bell)
router.get(
  "/education/notifications",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      await hydrateEducationNotifications({ churchFilter: req.churchFilter });

      const members = await prisma.member.findMany({
        where: { ...req.churchFilter },
        select: {
          id: true,
          memberId: true,
          firstName: true,
          lastName: true,
          occupation: true,
          notifications: true,
        },
      });

      const all = [];
      for (const m of members) {
        if (String(m.occupation || "").toUpperCase() !== "STUDENT") continue;
        const name = `${m.firstName || ""} ${m.lastName || ""}`.trim();
        for (const n of safeJsonArray(m.notifications)) {
          if (n && n.status === "pending") {
            all.push({
              ...n,
              memberId: m.memberId || m.id,
              memberDbId: m.id,
              memberName: name,
            });
          }
        }
      }

      all.sort((a, b) => {
        const da = new Date(a.date || 0).getTime();
        const db = new Date(b.date || 0).getTime();
        return db - da;
      });

      res.json(all);
    } catch (err) {
      next(err);
    }
  },
);

// POST update milestone status / next step from a notification action
router.post(
  "/:id/education/milestone/:milestoneId",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const { action, nextStep, extra } = req.body || {};

      const member = await prisma.member.findFirst({
        where: { id: req.params.id, ...req.churchFilter },
        select: {
          id: true,
          occupation: true,
          educationType: true,
          currentLevel: true,
          educationYearLevel: true,
          courseDuration: true,
          educationStatus: true,
          nextStep: true,
          educationData: true,
          milestones: true,
          notifications: true,
        },
      });

      if (!member) {
        return res.status(404).json({ message: "Member not found" });
      }

      if (String(member.occupation || "").toUpperCase() !== "STUDENT") {
        return res.status(400).json({
          message:
            "Education functionality is available only for Student occupation",
        });
      }

      const { milestones, notifications, educationData } = member;
      const milestoneIndex = milestones.findIndex(
        (m) => m && m.id === req.params.milestoneId,
      );
      if (milestoneIndex < 0) {
        return res.status(404).json({ message: "Milestone not found" });
      }

      const milestone = { ...milestones[milestoneIndex] };
      const notifIndex = notifications.findIndex(
        (n) =>
          n &&
          n.milestoneId === req.params.milestoneId &&
          n.status === "pending",
      );
      const notif = notifIndex >= 0 ? { ...notifications[notifIndex] } : null;

      // Handle Fail action
      if (action === "Fail") {
        milestone.status = "failed";
        if (notif) notif.status = "completed";

        const updated = await prisma.member.update({
          where: { id: member.id },
          data: {
            milestones: milestones.map((m, idx) =>
              idx === milestoneIndex ? milestone : m,
            ),
            notifications: notif
              ? notifications.map((n, idx) => (idx === notifIndex ? notif : n))
              : notifications,
            educationStatus: "Fail",
            lastUpdated: new Date(),
          },
        });
        return res.json(updated);
      }

      // Handle Pass action
      if (action === "Pass") {
        milestone.status = "passed";
        if (notif) notif.status = "completed";

        let computedNextStep = nextStep || member.nextStep || null;
        if (milestone.id.startsWith("school-10th") && !computedNextStep) {
          computedNextStep = "PENDING_NEXT_STEP";
        }
        if (milestone.id.startsWith("school-12th") && !computedNextStep) {
          computedNextStep = "PENDING_NEXT_STEP";
        }

        let nextEducationData = { ...educationData };
        if (extra && typeof extra === "object") {
          nextEducationData = {
            ...nextEducationData,
            career: { ...(nextEducationData.career || {}), ...extra },
          };
        }

        const built = buildEducationTracking(
          {
            educationType: member.educationType,
            currentLevel: member.currentLevel,
            educationYearLevel: member.educationYearLevel,
            courseDuration: member.courseDuration,
            educationStatus: member.educationStatus,
            nextStep: computedNextStep,
          },
          {
            ...member,
            milestones: milestones.map((m, idx) =>
              idx === milestoneIndex ? milestone : m,
            ),
            notifications: notif
              ? notifications.map((n, idx) => (idx === notifIndex ? notif : n))
              : notifications,
            educationData: nextEducationData,
            nextStep: computedNextStep,
          },
        );

        const updated = await prisma.member.update({
          where: { id: member.id },
          data: {
            milestones: built.milestones,
            notifications: built.notifications,
            educationData: built.educationData,
            nextStep: computedNextStep,
            lastUpdated: new Date(),
          },
        });

        let responseData = updated;
        if (
          milestone.id.startsWith("school-10th") ||
          milestone.id.startsWith("school-12th") ||
          milestone.id.startsWith("diploma-complete-") ||
          milestone.id.startsWith("college-complete-")
        ) {
          responseData = {
            ...updated,
            navigateTo: {
              page: "edit-member",
              tab: "education",
              memberId: member.id,
            },
          };
        }

        return res.json(responseData);
      }

      // Handle NextStep action
      if (action === "NextStep") {
        const built = buildEducationTracking(
          {
            educationType: member.educationType,
            currentLevel: member.currentLevel,
            educationYearLevel: member.educationYearLevel,
            courseDuration: member.courseDuration,
            educationStatus: member.educationStatus,
            nextStep: nextStep || null,
          },
          member,
        );

        if (notifIndex >= 0) {
          notifications[notifIndex] = {
            ...notifications[notifIndex],
            status: "completed",
          };
        }

        const updated = await prisma.member.update({
          where: { id: member.id },
          data: {
            milestones: built.milestones,
            notifications:
              notifIndex >= 0 ? notifications : built.notifications,
            educationData:
              extra && typeof extra === "object"
                ? {
                    ...built.educationData,
                    career: { ...(built.educationData.career || {}), ...extra },
                  }
                : built.educationData,
            nextStep: nextStep || null,
            lastUpdated: new Date(),
          },
        });
        return res.json(updated);
      }

      return res.status(400).json({ message: "Invalid action" });
    } catch (err) {
      next(err);
    }
  },
);

// ────────────────────────────────────────────────────────────
// MEMBER CRUD ROUTES
// ────────────────────────────────────────────────────────────

// GET all members (with family)
router.get(
  "/",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const { search, familyId, status, memberType } = req.query;
      const where = { ...req.churchFilter };

      if (search) {
        where.OR = [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { contactNo: { contains: search } },
        ];
      }
      if (familyId) where.familyId = familyId;
      if (status) where.status = status;
      if (memberType) where.memberType = memberType;

      const members = await prisma.member.findMany({
        where,
        select: {
          id: true,
          memberId: true,
          familyId: true,
          churchId: true,
          memberType: true,
          firstName: true,
          firstNamePrefix: true,
          lastName: true,
          offeringsTotal: true,
          relationship: true,
          gender: true,
          status: true,
          dob: true,
          dateOfWedding: true,
          dateOfBaptism: true,
          contactNo: true,
          whatsappNo: true,
          doorNoBuilding: true,
          street: true,
          area: true,
          areaCode: true,
          taluk: true,
          pincode: true,
          educationType: true,
          currentLevel: true,
          educationYearLevel: true,
          courseDuration: true,
          educationDetail: true,
          stdDegree: true,
          passYear: true,
          occupation: true,
          businessProfession: true,
          jobTitle: true,
          companyName: true,
          officeAddress: true,
          workStatus: true,
          memberPhoto: true,
          aadharNo: true,
          panNo: true,
          family: {
            select: {
              id: true,
              familyIdNo: true,
              headName: true,
              familyPhoto: true,
            },
          },
          isDeceased: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: "desc" },
      });

      const memberIdsForOfferings = Array.from(
        new Set((members || []).map((m) => m.id).filter(Boolean)),
      );
      const familyIds = Array.from(
        new Set((members || []).map((m) => m.familyId).filter(Boolean)),
      );

      // Parallelize the two independent queries
      const [latestOfferingRows, families] = await Promise.all([
        memberIdsForOfferings.length
          ? prisma.$queryRaw`
              SELECT DISTINCT ON ("memberId")
                "memberId",
                "offeringType"
              FROM "Offering"
              WHERE "isMember" = true
                AND "memberId" = ANY(${memberIdsForOfferings}::text[])
                AND "churchId" = ${req.churchFilter.churchId}
                AND "offeringType" IS NOT NULL
              ORDER BY "memberId", "date" DESC, "createdAt" DESC
            `
          : [],
        familyIds.length
          ? prisma.family.findMany({
              where: {
                ...req.churchFilter,
                id: { in: familyIds },
              },
              select: {
                id: true,
                familyIdNo: true,
                headName: true,
                offeringsTotal: true,
                familyPhoto: true,
              },
            })
          : [],
      ]);

      const latestOfferingTypeByMemberId = new Map(
        (latestOfferingRows || []).map((o) => [o.memberId, o.offeringType]),
      );

      const familyById = new Map((families || []).map((f) => [f.id, f]));

      res.json(
        (members || []).map((m) => ({
          ...m,
          lastOfferingType: latestOfferingTypeByMemberId.get(m.id) || null,
          family: familyById.get(m.familyId) || null,
        })),
      );
    } catch (err) {
      next(err);
    }
  },
);

// GET member suggestions for typeahead
router.get(
  "/search",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const q = String(req.query.q || "").trim();
      const take = Math.min(
        Math.max(Number.parseInt(String(req.query.take || "10"), 10) || 10, 1),
        25,
      );

      const where = {
        ...req.churchFilter,
      };

      if (q) {
        where.OR = [
          { firstName: { contains: q, mode: "insensitive" } },
          { lastName: { contains: q, mode: "insensitive" } },
          { memberId: { contains: q, mode: "insensitive" } },
          { contactNo: { contains: q } },
        ];
      }

      const members = await prisma.member.findMany({
        where,
        select: {
          id: true,
          memberId: true,
          firstName: true,
          firstNamePrefix: true,
          lastName: true,
          dob: true,
          contactNo: true,
          educationDetail: true,
          occupation: true,
          doorNoBuilding: true,
          street: true,
          area: true,
          taluk: true,
          pincode: true,
          family: {
            select: {
              headName: true,
            },
          },
        },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
        take,
      });

      res.json(
        (members || []).map((m) => ({
          id: m.id,
          memberId: m.memberId,
          name: `${m.firstName || ""} ${m.lastName || ""}`.trim(),
          firstNamePrefix: m.firstNamePrefix,
          dob: m.dob,
          contactNo: m.contactNo,
          educationDetail: m.educationDetail,
          occupation: m.occupation,
          doorNoBuilding: m.doorNoBuilding,
          street: m.street,
          area: m.area,
          taluk: m.taluk,
          pincode: m.pincode,
          family: m.family,
        })),
      );
    } catch (err) {
      next(err);
    }
  },
);

// GET birthday count for current month
router.get(
  "/birthdays/count",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const now = new Date();
      const currentMonth = now.getMonth() + 1;

      const members = await prisma.member.findMany({
        where: {
          ...req.churchFilter,
          isDeceased: false,
        },
        select: {
          id: true,
          dob: true,
          firstName: true,
          lastName: true,
        },
      });

      const birthdayMembers = members.filter((member) => {
        if (!member.dob) return false;
        const dob = new Date(member.dob);
        return dob.getMonth() + 1 === currentMonth;
      });

      res.json({ count: birthdayMembers.length });
    } catch (err) {
      next(err);
    }
  },
);

// GET wedding anniversary count for current month
router.get(
  "/anniversaries/count",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const now = new Date();
      const currentMonth = now.getMonth() + 1;

      const members = await prisma.member.findMany({
        where: {
          ...req.churchFilter,
          isDeceased: false,
        },
        select: {
          id: true,
          dateOfWedding: true,
          firstName: true,
          lastName: true,
        },
      });

      const anniversaryMembers = members.filter((member) => {
        if (!member.dateOfWedding) return false;
        const weddingDate = new Date(member.dateOfWedding);
        return weddingDate.getMonth() + 1 === currentMonth;
      });

      let marriageServicesThisMonth = 0;
      try {
        const marriageServices = await prisma.marriageService.findMany({
          where: { churchId: req.churchId },
          select: { id: true, date: true },
        });

        marriageServicesThisMonth = marriageServices.filter((service) => {
          if (!service.date) return false;
          const serviceDate = new Date(service.date);
          return serviceDate.getMonth() + 1 === currentMonth;
        }).length;
      } catch (error) {
        console.error("Service data retrieval failed:", error.message);
      }

      res.json({
        count: anniversaryMembers.length + marriageServicesThisMonth,
      });
    } catch (err) {
      next(err);
    }
  },
);

// GET detailed birthday list for current month
router.get(
  "/birthdays",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      const members = await prisma.member.findMany({
        where: {
          ...req.churchFilter,
          isDeceased: false,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          dob: true,
          memberId: true,
        },
        orderBy: { dob: "asc" },
      });

      const birthdayMembers = members
        .filter((member) => {
          if (!member.dob) return false;
          const dob = new Date(member.dob);
          return dob.getMonth() + 1 === currentMonth;
        })
        .map((member) => {
          const dob = new Date(member.dob);
          const age = currentYear - dob.getFullYear();
          const birthDate = `${String(dob.getDate()).padStart(2, "0")}-${String(
            dob.getMonth() + 1,
          ).padStart(2, "0")}-${dob.getFullYear()}`;

          return {
            id: member.id,
            memberId: member.memberId,
            name: `${member.firstName || ""} ${member.lastName || ""}`.trim(),
            date: birthDate,
            age: age,
            fullDate: member.dob,
          };
        })
        .sort((a, b) => {
          const dateA = parseInt(a.date.split("-")[0]);
          const dateB = parseInt(b.date.split("-")[0]);
          return dateA - dateB;
        });

      res.json(birthdayMembers);
    } catch (err) {
      next(err);
    }
  },
);

// GET detailed anniversary list for current month
router.get(
  "/anniversaries",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      const members = await prisma.member.findMany({
        where: {
          ...req.churchFilter,
          isDeceased: false,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          dateOfWedding: true,
          memberId: true,
        },
        orderBy: { dateOfWedding: "asc" },
      });

      const anniversaryMembers = members
        .filter((member) => {
          if (!member.dateOfWedding) return false;
          const weddingDate = new Date(member.dateOfWedding);
          return weddingDate.getMonth() + 1 === currentMonth;
        })
        .map((member) => {
          const weddingDate = new Date(member.dateOfWedding);
          const years = currentYear - weddingDate.getFullYear();
          const anniversaryDate = `${String(weddingDate.getDate()).padStart(2, "0")}-${String(
            weddingDate.getMonth() + 1,
          ).padStart(2, "0")}-${weddingDate.getFullYear()}`;

          return {
            id: member.id,
            memberId: member.memberId,
            name: `${member.firstName || ""} ${member.lastName || ""}`.trim(),
            date: anniversaryDate,
            years: years,
            fullDate: member.dateOfWedding,
            type: "anniversary",
          };
        });

      let marriageServicesThisMonth = [];
      try {
        const marriageServices = await prisma.marriageService.findMany({
          where: { churchId: req.churchId },
          select: {
            id: true,
            date: true,
            groomName: true,
            brideName: true,
          },
          orderBy: { date: "asc" },
        });

        marriageServicesThisMonth = marriageServices
          .filter((service) => {
            if (!service.date) return false;
            const serviceDate = new Date(service.date);
            return serviceDate.getMonth() + 1 === currentMonth;
          })
          .map((service) => {
            const serviceDate = new Date(service.date);
            const person = (p) => {
              const o = Array.isArray(p) ? p[0] : p;
              return [o?.prefix, o?.name].filter(Boolean).join(" ");
            };
            const displayName =
              `${person(service.groomName)} & ${person(service.brideName)}`.trim();
            const serviceDateFormatted = `${String(serviceDate.getDate()).padStart(2, "0")}-${String(
              serviceDate.getMonth() + 1,
            ).padStart(2, "0")}-${serviceDate.getFullYear()}`;

            return {
              id: service.id,
              memberId: "MS-" + service.id,
              name: displayName,
              date: serviceDateFormatted,
              years: 0,
              fullDate: service.date,
              type: "marriage_service",
            };
          });
      } catch (error) {
        console.error("Service data retrieval failed:", error.message);
      }

      const allWeddings = [
        ...anniversaryMembers,
        ...marriageServicesThisMonth,
      ].sort((a, b) => {
        const dateA = parseInt(a.date.split("-")[0]);
        const dateB = parseInt(b.date.split("-")[0]);
        return dateA - dateB;
      });

      res.json(allWeddings);
    } catch (err) {
      next(err);
    }
  },
);

// GET single member
router.get(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const member = await prisma.member.findFirst({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
        select: {
          id: true,
          memberId: true,
          familyId: true,
          churchId: true,
          memberType: true,
          firstName: true,
          lastName: true,
          relationship: true,
          gender: true,
          status: true,
          dob: true,
          dateOfWedding: true,
          dateOfBaptism: true,
          contactNo: true,
          whatsappNo: true,
          doorNoBuilding: true,
          street: true,
          area: true,
          areaCode: true,
          taluk: true,
          pincode: true,
          educationType: true,
          currentLevel: true,
          educationYearLevel: true,
          courseDuration: true,
          educationDetail: true,
          stdDegree: true,
          passYear: true,
          occupation: true,
          businessProfession: true,
          jobTitle: true,
          companyName: true,
          officeAddress: true,
          workStatus: true,
          memberPhoto: true,
          aadharNo: true,
          panNo: true,
          isDeceased: true,
          offeringsTotal: true,
          educationDetail: true,
          stdDegree: true,
          passYear: true,
          createdAt: true,
          updatedAt: true,
          family: {
            select: {
              id: true,
              familyIdNo: true,
              headName: true,
              gender: true,
              familyPhoto: true,
            },
          },
          updatedById: true,
        },
      });

      if (!member) {
        return res
          .status(404)
          .json({ type: "error", message: "Member not found" });
      }

      let updatedBy = null;
      if (member.updatedById) {
        updatedBy = await prisma.user.findUnique({
          where: { id: member.updatedById },
          select: {
            id: true,
            name: true,
            email: true,
            photo: true,
          },
        });
      }

      res.json({ ...member, updatedBy });
    } catch (err) {
      next(err);
    }
  },
);

// POST create member (public - for shared form link)
router.post("/public", async (req, res, next) => {
  try {
    const data = req.body;
    console.log("Public form submission received:", {
      familyId: data.familyId,
      firstName: data.firstName,
      lastName: data.lastName,
    });

    if (data.dob) data.dob = new Date(data.dob);
    if (data.dateOfWedding) data.dateOfWedding = new Date(data.dateOfWedding);
    if (data.dateOfBaptism) data.dateOfBaptism = new Date(data.dateOfBaptism);

    if (data.courseDuration !== undefined) {
      if (data.courseDuration === null || data.courseDuration === "") {
        data.courseDuration = null;
      } else {
        const n = Number(data.courseDuration);
        data.courseDuration = Number.isFinite(n) ? n : null;
      }
    }

    if (data.educationYearLevel !== undefined) {
      if (data.educationYearLevel === null || data.educationYearLevel === "") {
        data.educationYearLevel = null;
      } else {
        const n = Number(data.educationYearLevel);
        data.educationYearLevel = Number.isFinite(n) ? Math.trunc(n) : null;
      }
    }

    if (data.educationData === undefined) data.educationData = {};

    if (String(data.occupation || "").toUpperCase() === "STUDENT") {
      const built = buildEducationTracking(data, { id: null, ...data });
      data.educationData = built.educationData;
    }
    data.updatedAt = new Date();

    const pendingMember = await prisma.$transaction(async (tx) => {
      const family = await tx.family.findFirst({
        where: { id: data.familyId },
        select: { churchId: true },
      });

      if (!family) {
        console.warn("Family validation failed for ID:", data.familyId);
        const err = new Error("Family not found");
        err.statusCode = 404;
        throw err;
      }

      console.log("Family validated successfully:", family.churchId);
      data.churchId = family.churchId;

      const internalId = require("crypto").randomUUID();
      const dataWithId = { ...data, id: internalId };

      const allowedFields = [
        "id",
        "familyId",
        "churchId",
        "memberType",
        "firstName",
        "firstNamePrefix",
        "lastName",
        "lastNamePrefix",
        "relationship",
        "gender",
        "status",
        "dob",
        "dateOfWedding",
        "dateOfBaptism",
        "contactNo",
        "whatsappNo",
        "street",
        "area",
        "areaCode",
        "taluk",
        "pincode",
        "educationDetail",
        "stdDegree",
        "passYear",
        "occupation",
        "businessProfession",
        "jobTitle",
        "companyName",
        "officeAddress",
        "workStatus",
        "memberPhoto",
        "aadharNo",
        "panNo",
        "age",
        "baptizedYears",
        "courseDuration",
        "currentLevel",
        "educationYearLevel",
        "doorNoBuilding",
        "educationData",
        "educationStatus",
        "educationType",
        "marriedYears",
        "updatedAt",
      ];

      const filteredData = {};
      for (const field of allowedFields) {
        if (field in dataWithId) {
          filteredData[field] = dataWithId[field];
        }
      }

      console.log("Creating pending member record:", {
        id: filteredData.id,
        firstName: filteredData.firstName,
        churchId: filteredData.churchId,
      });

      const result = await tx.pendingMember.create({
        data: filteredData,
        select: { id: true, firstName: true, lastName: true },
      });

      console.log("Pending member record created:", result.id);
      return result;
    });

    res.status(201).json({
      message: "Form submitted successfully. Awaiting admin approval.",
      pendingMemberId: pendingMember.id,
    });
  } catch (err) {
    console.error("Form submission processing failed:", err.message);
    next(err);
  }
});

// POST create member
router.post(
  "/",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const data = { ...req.body, ...req.churchFilter };

      if (data.dob) data.dob = parseDateDDMMYYYY(data.dob);
      if (data.dateOfWedding)
        data.dateOfWedding = parseDateDDMMYYYY(data.dateOfWedding);
      if (data.dateOfBaptism)
        data.dateOfBaptism = parseDateDDMMYYYY(data.dateOfBaptism);

      if (data.courseDuration !== undefined) {
        if (data.courseDuration === null || data.courseDuration === "") {
          data.courseDuration = null;
        } else {
          const n = Number(data.courseDuration);
          data.courseDuration = Number.isFinite(n) ? n : null;
        }
      }

      if (data.educationYearLevel !== undefined) {
        if (
          data.educationYearLevel === null ||
          data.educationYearLevel === ""
        ) {
          data.educationYearLevel = null;
        } else {
          const n = Number(data.educationYearLevel);
          data.educationYearLevel = Number.isFinite(n) ? Math.trunc(n) : null;
        }
      }

      if (data.educationData === undefined) data.educationData = {};
      if (data.milestones === undefined) data.milestones = [];
      if (data.notifications === undefined) data.notifications = [];

      if (String(data.occupation || "").toUpperCase() === "STUDENT") {
        const built = buildEducationTracking(data, { id: null, ...data });
        data.educationData = built.educationData;
        data.milestones = built.milestones;
        data.notifications = built.notifications;
      }
      data.lastUpdated = new Date();
      data.updatedById = req.user.id;

      const member = await prisma.$transaction(async (tx) => {
        const family = await tx.family.findFirst({
          where: { id: data.familyId, ...req.churchFilter },
          select: { familyIdNo: true },
        });

        if (!family?.familyIdNo) {
          const err = new Error("Family not found");
          err.statusCode = 404;
          throw err;
        }

        const prefix = `${family.familyIdNo}`;
        const last = await tx.member.findFirst({
          where: {
            ...req.churchFilter,
            familyId: data.familyId,
            memberId: { startsWith: prefix },
          },
          orderBy: { memberId: "desc" },
          select: { memberId: true },
        });

        let nextNumber = 1;
        if (last?.memberId) {
          const suffix = last.memberId.slice(prefix.length);
          const n = parseInt(suffix, 10);
          if (Number.isFinite(n)) nextNumber = n + 1;
        }

        const memberId = `${prefix}${String(nextNumber).padStart(3, "0")}`;
        const internalId = require("crypto").randomUUID();
        const dataWithId = {
          ...data,
          id: internalId,
          memberId: memberId,
          updatedAt: new Date(),
        };
        const filteredData =
          await filterMemberDataToExistingColumns(dataWithId);
        filteredData.memberId = dataWithId.memberId;

        return await tx.member.create({
          data: filteredData,
          select: { id: true, memberId: true },
        });
      });

      res.status(201).json(member);
    } catch (err) {
      next(err);
    }
  },
);

// PUT update member
router.put(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const data = { ...req.body };

      if (data.dob) data.dob = parseDateDDMMYYYY(data.dob);
      if (data.dateOfWedding)
        data.dateOfWedding = parseDateDDMMYYYY(data.dateOfWedding);
      if (data.dateOfBaptism)
        data.dateOfBaptism = parseDateDDMMYYYY(data.dateOfBaptism);

      if (data.courseDuration !== undefined) {
        if (data.courseDuration === null || data.courseDuration === "") {
          data.courseDuration = null;
        } else {
          const n = Number(data.courseDuration);
          data.courseDuration = Number.isFinite(n) ? n : null;
        }
      }

      if (data.educationYearLevel !== undefined) {
        if (
          data.educationYearLevel === null ||
          data.educationYearLevel === ""
        ) {
          data.educationYearLevel = null;
        } else {
          const n = Number(data.educationYearLevel);
          data.educationYearLevel = Number.isFinite(n) ? Math.trunc(n) : null;
        }
      }

      const existingMember = await prisma.member.findFirst({
        where: { id: req.params.id, ...req.churchFilter },
        select: {
          id: true,
          occupation: true,
          educationType: true,
          currentLevel: true,
          educationYearLevel: true,
          courseDuration: true,
          educationData: true,
          milestones: true,
          notifications: true,
          educationStatus: true,
        },
      });

      if (!existingMember) {
        return res.status(404).json({ message: "Member not found" });
      }

      const nextOccupation =
        data.occupation !== undefined
          ? data.occupation
          : existingMember.occupation;
      if (String(nextOccupation || "").toUpperCase() === "STUDENT") {
        const built = buildEducationTracking(data, existingMember);
        data.educationData = built.educationData;
        data.milestones = built.milestones;
        data.notifications = built.notifications;
      }
      ["id", "churchId", "memberId", "createdAt", "offeringsTotal"].forEach(
        (k) => delete data[k],
      );
      data.lastUpdated = new Date();
      data.updatedById = req.user.id;

      const filteredData = await filterMemberDataToExistingColumns(data);

      const member = await prisma.member.updateMany({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
        data: filteredData,
      });

      if (member.count === 0) {
        return res.status(404).json({ message: "Member not found" });
      }
      res.json(member);
    } catch (err) {
      next(err);
    }
  },
);

// DELETE member
router.delete(
  "/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const result = await prisma.member.deleteMany({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
      });

      if (result.count === 0) {
        return res.status(404).json({ message: "Member not found" });
      }
      res.json({ message: "Member deleted" });
    } catch (err) {
      next(err);
    }
  },
);

// ────────────────────────────────────────────────────────────
// MEMBER ATTENDANCE & OFFERINGS
// ────────────────────────────────────────────────────────────

// GET member attendance summary
router.get(
  "/:id/attendance",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const records = await prisma.attendanceRecord.findMany({
        where: {
          memberId: req.params.id,
          ...req.churchFilter,
        },
        orderBy: { date: "desc" },
      });
      res.json(records);
    } catch (err) {
      next(err);
    }
  },
);

// GET offering totals by offeringType for a member
router.get(
  "/:id/offerings/by-type",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const rows = await prisma.offering.groupBy({
        by: ["offeringType"],
        where: {
          ...req.churchFilter,
          isMember: true,
          memberId: req.params.id,
          offeringType: { not: null },
        },
        _sum: { totalAmount: true },
        orderBy: { offeringType: "asc" },
      });

      res.json(
        (rows || []).map((r) => ({
          offeringType: r.offeringType,
          totalAmount: r._sum?.totalAmount || 0,
        })),
      );
    } catch (err) {
      next(err);
    }
  },
);

// ────────────────────────────────────────────────────────────
// PENDING MEMBER ENDPOINTS (ViaLink Approvals)
// ────────────────────────────────────────────────────────────

// GET all pending members for a church
router.get(
  "/pending-members/list",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      console.log("Fetching pending members with church filter");

      const pendingMembers = await prisma.pendingMember.findMany({
        where: { ...req.churchFilter },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          familyId: true,
          relationship: true,
          dob: true,
          submittedAt: true,
        },
        orderBy: { submittedAt: "desc" },
      });

      console.log("Pending members retrieved:", pendingMembers.length);

      res.json({
        count: pendingMembers.length,
        members: pendingMembers,
      });
    } catch (err) {
      console.error("Pending members retrieval failed:", err.message);
      next(err);
    }
  },
);

// GET specific pending member (Preview)
router.get(
  "/pending-members/:id",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      const pendingMember = await prisma.pendingMember.findFirst({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
      });

      if (!pendingMember) {
        const err = new Error("Pending member not found");
        err.statusCode = 404;
        throw err;
      }

      res.json(pendingMember);
    } catch (err) {
      next(err);
    }
  },
);

// POST approve pending member (move to Member table)
router.post(
  "/pending-members/:id/approve",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      console.log("Initiating pending member approval:", req.params.id);

      const pendingMember = await prisma.pendingMember.findFirst({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
      });

      if (!pendingMember) {
        console.warn("Pending member not found:", req.params.id);
        const err = new Error("Pending member not found");
        err.statusCode = 404;
        throw err;
      }

      console.log("Pending member validated:", {
        id: pendingMember.id,
        firstName: pendingMember.firstName,
        familyId: pendingMember.familyId,
      });

      const member = await prisma.$transaction(async (tx) => {
        const family = await tx.family.findFirst({
          where: { id: pendingMember.familyId },
          select: { familyIdNo: true },
        });

        if (!family?.familyIdNo) {
          console.warn(
            "Family validation failed during approval:",
            pendingMember.familyId,
          );
          const err = new Error("Family not found");
          err.statusCode = 404;
          throw err;
        }

        console.log("Family validated for member creation:", family.familyIdNo);

        const prefix = `${family.familyIdNo}`;
        const last = await tx.member.findFirst({
          where: {
            familyId: pendingMember.familyId,
            memberId: { startsWith: prefix },
          },
          orderBy: { memberId: "desc" },
          select: { memberId: true },
        });

        let nextNumber = 1;
        if (last?.memberId) {
          const suffix = last.memberId.slice(prefix.length);
          const n = parseInt(suffix, 10);
          if (Number.isFinite(n)) nextNumber = n + 1;
        }

        const memberId = `${prefix}${String(nextNumber).padStart(3, "0")}`;
        console.log("Member ID generated:", memberId);

        const internalId = require("crypto").randomUUID();
        const memberData = {
          id: internalId,
          ...pendingMember,
          memberId: memberId,
          createdAt: new Date(),
          updatedAt: new Date(),
          updatedById: req.user?.id || null,
        };

        delete memberData.submittedAt;

        const allowedMemberFields = [
          "id",
          "familyId",
          "memberType",
          "firstName",
          "firstNamePrefix",
          "lastName",
          "fatherName",
          "relationship",
          "gender",
          "status",
          "dob",
          "dateOfWedding",
          "dateOfBaptism",
          "contactNo",
          "whatsappNo",
          "street",
          "area",
          "areaCode",
          "taluk",
          "pincode",
          "educationDetail",
          "stdDegree",
          "passYear",
          "occupation",
          "businessProfession",
          "jobTitle",
          "companyName",
          "officeAddress",
          "workStatus",
          "memberPhoto",
          "aadharNo",
          "panNo",
          "createdAt",
          "updatedAt",
          "churchId",
          "age",
          "baptizedYears",
          "courseDuration",
          "currentLevel",
          "educationYearLevel",
          "doorNoBuilding",
          "educationData",
          "educationStatus",
          "educationType",
          "isDeceased",
          "lastUpdated",
          "marriedYears",
          "memberId",
          "milestones",
          "nextStep",
          "notifications",
          "offeringsTotal",
          "updatedById",
        ];

        const filteredMemberData = {};
        for (const field of allowedMemberFields) {
          if (field in memberData) {
            filteredMemberData[field] = memberData[field];
          }
        }

        console.log("Creating member record:", {
          memberId: filteredMemberData.memberId,
          firstName: filteredMemberData.firstName,
          churchId: filteredMemberData.churchId,
        });

        const newMember = await tx.member.create({
          data: filteredMemberData,
          select: { id: true, memberId: true, firstName: true, lastName: true },
        });

        console.log("Member record created:", newMember.memberId);

        await tx.pendingMember.delete({
          where: { id: pendingMember.id },
        });

        console.log("Pending member record removed");

        return newMember;
      });

      console.log("Member approval process completed");
      res.status(200).json({
        message: "Member approved and added successfully",
        member: member,
      });
    } catch (err) {
      console.error("========== MEMBER APPROVAL ERROR ==========");
      console.error(err);
      console.error("Error name:", err.name);
      console.error("Error code:", err.code);
      console.error("Error meta:", err.meta);
      console.error("Error message:", err.message);
      console.error("============================================");

      next(err);
    }
  },
);

// POST decline pending member (delete)
router.post(
  "/pending-members/:id/decline",
  protect,
  churchAccess,
  withChurchFilter,
  async (req, res, next) => {
    try {
      console.log("Initiating pending member decline:", req.params.id);

      const pendingMember = await prisma.pendingMember.findFirst({
        where: {
          id: req.params.id,
          ...req.churchFilter,
        },
      });

      if (!pendingMember) {
        console.warn("Pending member not found:", req.params.id);
        const err = new Error("Pending member not found");
        err.statusCode = 404;
        throw err;
      }

      console.log("Pending member validated for decline:", {
        id: pendingMember.id,
        firstName: pendingMember.firstName,
      });

      await prisma.pendingMember.delete({
        where: { id: pendingMember.id },
      });

      console.log("Pending member record deleted");

      res.status(200).json({
        message: "Pending member declined and deleted",
      });
    } catch (err) {
      console.error("Pending member decline failed:", err.message);
      next(err);
    }
  },
);

module.exports = router;
