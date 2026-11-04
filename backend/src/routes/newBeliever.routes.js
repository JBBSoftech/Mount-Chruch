const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { protect } = require("../middleware/auth.middleware");
const crypto = require("crypto");

// Helper function to parse dd-MM-yyyy format
function parseDmy(dateString) {
  if (!dateString) return null;
  const [day, month, year] = dateString.split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Helper function to generate the next sequential ID (nb_001, nb_002, …)
async function generateNextNewBelieverId(prismaClient) {
  const last = await prismaClient.newBeliever.findFirst({
    where: { id: { startsWith: "nb_" } },
    orderBy: { id: "desc" },
    select: { id: true },
  });

  const lastNum = last?.id ? parseInt(last.id.replace("nb_", ""), 10) : 0;
  const nextNum = Number.isFinite(lastNum) ? lastNum + 1 : 1;
  const padded = String(nextNum).padStart(3, "0");
  return `nb_${padded}`;
}

// POST /api/new-believers - Create a new believer
router.post("/", protect, async (req, res, next) => {
  try {
    const {
      name,
      namePrefix,
      dob,
      gender,
      age,
      phone,
      address,
      maritalStatus,
      whoBroughtToChurch,
      canContactPhoneLetter,
      canVisitHome,
      memberOfOtherChurch,
      otherChurchName,
      prayerNeeds,
      date,
    } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Name is required" });
    }

    // Get user's churchId
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { churchId: true },
    });

    if (!user.churchId) {
      return res.status(400).json({ message: "User must be associated with a church" });
    }

    const nextId = await generateNextNewBelieverId(prisma);

    const newBeliever = await prisma.newBeliever.create({
      data: {
        id: nextId,
        name,
        namePrefix,
        dob: parseDmy(dob),
        gender,
        age: age ? parseInt(age) : null,
        phone,
        address,
        maritalStatus,
        whoBroughtToChurch,
        canContactPhoneLetter: canContactPhoneLetter === true || canContactPhoneLetter === "true",
        canVisitHome: canVisitHome === true || canVisitHome === "true",
        memberOfOtherChurch: memberOfOtherChurch === true || memberOfOtherChurch === "true",
        otherChurchName: memberOfOtherChurch ? otherChurchName : null,
        prayerNeeds,
        date: parseDmy(date) || new Date(),
        churchId: user.churchId,
        updatedById: req.user.id,
        updatedAt: new Date(),
      },
    });

    res.status(201).json({ message: "New believer created successfully", newBeliever });
  } catch (err) {
    console.error("Error creating new believer:", err);
    next(err);
  }
});

// GET /api/new-believers - Get all new believers for the user's church
router.get("/", protect, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { churchId: true },
    });

    if (!user.churchId) {
      return res.status(400).json({ message: "User must be associated with a church" });
    }

    const newBelievers = await prisma.newBeliever.findMany({
      where: { churchId: user.churchId },
      orderBy: { createdAt: "desc" },
    });

    res.json(newBelievers);
  } catch (err) {
    console.error("Error fetching new believers:", err);
    next(err);
  }
});

// GET /api/new-believers/:id - Get a specific new believer
router.get("/:id", protect, async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { churchId: true },
    });

    if (!user.churchId) {
      return res.status(400).json({ message: "User must be associated with a church" });
    }

    const newBeliever = await prisma.newBeliever.findFirst({
      where: { id, churchId: user.churchId },
    });

    if (!newBeliever) {
      return res.status(404).json({ message: "New believer not found" });
    }

    res.json(newBeliever);
  } catch (err) {
    console.error("Error fetching new believer:", err);
    next(err);
  }
});

// PUT /api/new-believers/:id - Update a new believer
router.put("/:id", protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      namePrefix,
      dob,
      gender,
      age,
      phone,
      address,
      maritalStatus,
      whoBroughtToChurch,
      canContactPhoneLetter,
      canVisitHome,
      memberOfOtherChurch,
      otherChurchName,
      prayerNeeds,
      date,
    } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { churchId: true },
    });

    if (!user.churchId) {
      return res.status(400).json({ message: "User must be associated with a church" });
    }

    const existing = await prisma.newBeliever.findFirst({
      where: { id, churchId: user.churchId },
    });

    if (!existing) {
      return res.status(404).json({ message: "New believer not found" });
    }

    const updatedBeliever = await prisma.newBeliever.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existing.name,
        namePrefix: namePrefix !== undefined ? namePrefix : existing.namePrefix,
        dob: dob !== undefined ? parseDmy(dob) : existing.dob,
        gender: gender !== undefined ? gender : existing.gender,
        age: age !== undefined ? parseInt(age) : existing.age,
        phone: phone !== undefined ? phone : existing.phone,
        address: address !== undefined ? address : existing.address,
        maritalStatus: maritalStatus !== undefined ? maritalStatus : existing.maritalStatus,
        whoBroughtToChurch: whoBroughtToChurch !== undefined ? whoBroughtToChurch : existing.whoBroughtToChurch,
        canContactPhoneLetter: canContactPhoneLetter !== undefined ? (canContactPhoneLetter === true || canContactPhoneLetter === "true") : existing.canContactPhoneLetter,
        canVisitHome: canVisitHome !== undefined ? (canVisitHome === true || canVisitHome === "true") : existing.canVisitHome,
        memberOfOtherChurch: memberOfOtherChurch !== undefined ? (memberOfOtherChurch === true || memberOfOtherChurch === "true") : existing.memberOfOtherChurch,
        otherChurchName: memberOfOtherChurch ? otherChurchName : null,
        prayerNeeds: prayerNeeds !== undefined ? prayerNeeds : existing.prayerNeeds,
        date: date !== undefined ? parseDmy(date) : existing.date,
        updatedAt: new Date(),
        updatedById: req.user.id,
      },
    });

    res.json({ message: "New believer updated successfully", newBeliever: updatedBeliever });
  } catch (err) {
    console.error("Error updating new believer:", err);
    next(err);
  }
});

// DELETE /api/new-believers/:id - Delete a new believer
router.delete("/:id", protect, async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { churchId: true },
    });

    if (!user.churchId) {
      return res.status(400).json({ message: "User must be associated with a church" });
    }

    const existing = await prisma.newBeliever.findFirst({
      where: { id, churchId: user.churchId },
    });

    if (!existing) {
      return res.status(404).json({ message: "New believer not found" });
    }

    await prisma.newBeliever.delete({
      where: { id },
    });

    res.json({ message: "New believer deleted successfully" });
  } catch (err) {
    console.error("Error deleting new believer:", err);
    next(err);
  }
});

module.exports = router;
