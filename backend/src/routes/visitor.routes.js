const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const {
  protect,
  churchAccess,
  withChurchFilter,
} = require("../middleware/auth.middleware");

const guards = [protect, churchAccess, withChurchFilter];
const pick = (b) => ({
  name: String(b.name || "")
    .trim()
    .slice(0, 100),
  contactNo: b.contactNo ? String(b.contactNo).slice(0, 20) : null,
  address: b.address ? String(b.address).slice(0, 300) : null,
  visitPurpose: b.visitPurpose ? String(b.visitPurpose).slice(0, 300) : null,
  invitedBy: b.invitedBy ? String(b.invitedBy).slice(0, 100) : null,
  ...(b.visitedDate ? { visitedDate: new Date(b.visitedDate) } : {}),
  ...(b.followUpStatus ? { followUpStatus: b.followUpStatus } : {}),
});

router.get("/", ...guards, async (req, res, next) => {
  try {
    const { search, from, to, followUpStatus } = req.query;
    const where = { ...req.churchFilter };
    if (search)
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { contactNo: { contains: search } },
      ];
    if (followUpStatus) where.followUpStatus = followUpStatus;
    if (from || to) {
      where.visitedDate = {};
      if (from) where.visitedDate.gte = new Date(from);
      if (to) {
        const e = new Date(to);
        e.setDate(e.getDate() + 1);
        where.visitedDate.lt = e;
      }
    }
    res.json(
      await prisma.visitor.findMany({
        where,
        orderBy: { visitedDate: "desc" },
      }),
    );
  } catch (err) {
    next(err);
  }
});

router.get("/:id", ...guards, async (req, res, next) => {
  try {
    const v = await prisma.visitor.findFirst({
      where: { id: req.params.id, ...req.churchFilter },
    });
    if (!v) return res.status(404).json({ message: "Visitor not found" });
    res.json(v);
  } catch (err) {
    next(err);
  }
});

router.post("/", ...guards, async (req, res, next) => {
  try {
    const data = pick(req.body);
    if (!data.name)
      return res.status(400).json({ message: "Name is required" });
    const id = `visitor_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    res.status(201).json(
      await prisma.visitor.create({
        data: { id, ...data, ...req.churchFilter, updatedById: req.user.id },
      }),
    );
  } catch (err) {
    next(err);
  }
});

router.put("/:id", ...guards, async (req, res, next) => {
  try {
    const r = await prisma.visitor.updateMany({
      where: { id: req.params.id, ...req.churchFilter },
      data: { ...pick(req.body), updatedById: req.user.id },
    });
    if (!r.count) return res.status(404).json({ message: "Visitor not found" });
    res.json(
      await prisma.visitor.findFirst({
        where: { id: req.params.id, ...req.churchFilter },
      }),
    );
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", ...guards, async (req, res, next) => {
  try {
    const r = await prisma.visitor.deleteMany({
      where: { id: req.params.id, ...req.churchFilter },
    });
    if (!r.count) return res.status(404).json({ message: "Visitor not found" });
    res.json({ message: "Visitor deleted" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
