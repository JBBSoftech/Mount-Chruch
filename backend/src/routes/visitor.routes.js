const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { protect } = require("../middleware/auth.middleware");

router.get("/", protect, async (req, res, next) => {
  try {
    const { search, from, to, followUpStatus } = req.query;
    const where = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { contactNo: { contains: search } },
      ];
    }

    if (followUpStatus) where.followUpStatus = followUpStatus;

    if (from || to) {
      where.visitedDate = {};
      if (from) where.visitedDate.gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setDate(end.getDate() + 1);
        where.visitedDate.lt = end;
      }
    }

    const visitors = await prisma.visitor.findMany({
      where,
      orderBy: { visitedDate: "desc" },
    });

    res.json(visitors);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", protect, async (req, res, next) => {
  try {
    const visitor = await prisma.visitor.findUnique({ where: { id: req.params.id } });
    if (!visitor) return res.status(404).json({ message: "Visitor not found" });
    res.json(visitor);
  } catch (err) {
    next(err);
  }
});

router.post("/", protect, async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (data.visitedDate) data.visitedDate = new Date(data.visitedDate);

    const visitor = await prisma.visitor.create({ data });
    res.status(201).json(visitor);
  } catch (err) {
    next(err);
  }
});

router.put("/:id", protect, async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (data.visitedDate) data.visitedDate = new Date(data.visitedDate);

    const visitor = await prisma.visitor.update({
      where: { id: req.params.id },
      data,
    });

    res.json(visitor);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", protect, async (req, res, next) => {
  try {
    await prisma.visitor.delete({ where: { id: req.params.id } });
    res.json({ message: "Visitor deleted" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
