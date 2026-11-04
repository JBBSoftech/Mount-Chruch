const express = require("express");
const router = express.Router();
const prisma = require("../config/db");
const { protect, churchAccess, withChurchFilter } = require("../middleware/auth.middleware");

// ─── Helpers ─────────────────────────────────────────────────────────────────
const trimToMaxLength = (data) => {
  const maxLenByField = {
    stockName: 150,
    warranty: 200,
    sponsor: 100,
    remarks: 500,
    vehicleName: 150,
    vehicleNo: 50,
    workDone: 500,
    gensetName: 150,
    modelNo: 100,
    acName: 150,
  };

  const trimmed = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== null && value !== undefined && maxLenByField[key]) {
      trimmed[key] = String(value).substring(0, maxLenByField[key]);
    } else {
      trimmed[key] = value;
    }
  }
  return trimmed;
};

// ─── Stock Details Routes ─────────────────────────────────────────────────────

router.get("/stock-details", protect, withChurchFilter, async (req, res) => {
  try {
    const { churchId } = req;
    const stockDetails = await prisma.stockDetails.findMany({
      where: { churchId },
      orderBy: { createdAt: "desc" },
    });
    res.json(stockDetails);
  } catch (error) {
    console.error("Stock details retrieval failed:", error.message);
    res.status(500).json({ error: "Failed to fetch stock details" });
  }
});

router.post("/stock-details", protect, churchAccess, async (req, res) => {
  try {
    const { churchId, userId } = req;
    const data = trimToMaxLength(req.body);
    
    const stockDetail = await prisma.stockDetails.create({
      data: {
        ...data,
        id: `SD_${Date.now()}`,
        churchId,
        updatedById: userId,
      },
    });
    res.status(201).json(stockDetail);
  } catch (error) {
    console.error("Stock detail creation failed:", error.message);
    res.status(500).json({ error: "Failed to create stock detail" });
  }
});

router.put("/stock-details/:id", protect, churchAccess, async (req, res) => {
  try {
    const { userId } = req;
    const data = trimToMaxLength(req.body);
    
    const stockDetail = await prisma.stockDetails.update({
      where: { id: req.params.id },
      data: {
        ...data,
        updatedById: userId,
      },
    });
    res.json(stockDetail);
  } catch (error) {
    console.error("Stock detail update failed:", error.message);
    res.status(500).json({ error: "Failed to update stock detail" });
  }
});

router.delete("/stock-details/:id", protect, churchAccess, async (req, res) => {
  try {
    await prisma.stockDetails.delete({
      where: { id: req.params.id },
    });
    res.json({ message: "Stock detail deleted successfully" });
  } catch (error) {
    console.error("Stock detail deletion failed:", error.message);
    res.status(500).json({ error: "Failed to delete stock detail" });
  }
});

// ─── Vehicle Maintained Routes ───────────────────────────────────────────────

router.get("/vehicle-maintained", protect, withChurchFilter, async (req, res) => {
  try {
    const { churchId } = req;
    const vehicles = await prisma.vehicleMaintained.findMany({
      where: { churchId },
      orderBy: { createdAt: "desc" },
    });
    res.json(vehicles);
  } catch (error) {
    console.error("Vehicle maintenance records retrieval failed:", error.message);
    res.status(500).json({ error: "Failed to fetch vehicle maintained" });
  }
});

router.post("/vehicle-maintained", protect, churchAccess, async (req, res) => {
  try {
    const { churchId, userId } = req;
    const data = trimToMaxLength(req.body);
    
    const vehicle = await prisma.vehicleMaintained.create({
      data: {
        ...data,
        id: `VM_${Date.now()}`,
        churchId,
        updatedById: userId,
      },
    });
    res.status(201).json(vehicle);
  } catch (error) {
    console.error("Vehicle maintenance record creation failed:", error.message);
    res.status(500).json({ error: "Failed to create vehicle maintained" });
  }
});

router.put("/vehicle-maintained/:id", protect, churchAccess, async (req, res) => {
  try {
    const { userId } = req;
    const data = trimToMaxLength(req.body);
    
    const vehicle = await prisma.vehicleMaintained.update({
      where: { id: req.params.id },
      data: {
        ...data,
        updatedById: userId,
      },
    });
    res.json(vehicle);
  } catch (error) {
    console.error("Vehicle maintenance record update failed:", error.message);
    res.status(500).json({ error: "Failed to update vehicle maintained" });
  }
});

router.delete("/vehicle-maintained/:id", protect, churchAccess, async (req, res) => {
  try {
    await prisma.vehicleMaintained.delete({
      where: { id: req.params.id },
    });
    res.json({ message: "Vehicle maintained deleted successfully" });
  } catch (error) {
    console.error("Vehicle maintenance record deletion failed:", error.message);
    res.status(500).json({ error: "Failed to delete vehicle maintained" });
  }
});

// ─── Genset Maintained Routes ────────────────────────────────────────────────

router.get("/genset-maintained", protect, withChurchFilter, async (req, res) => {
  try {
    const { churchId } = req;
    const gensets = await prisma.gensetMaintained.findMany({
      where: { churchId },
      orderBy: { createdAt: "desc" },
    });
    res.json(gensets);
  } catch (error) {
    console.error("Genset maintenance records retrieval failed:", error.message);
    res.status(500).json({ error: "Failed to fetch genset maintained" });
  }
});

router.post("/genset-maintained", protect, churchAccess, async (req, res) => {
  try {
    const { churchId, userId } = req;
    const data = trimToMaxLength(req.body);
    
    const genset = await prisma.gensetMaintained.create({
      data: {
        ...data,
        id: `GM_${Date.now()}`,
        churchId,
        updatedById: userId,
      },
    });
    res.status(201).json(genset);
  } catch (error) {
    console.error("Genset maintenance record creation failed:", error.message);
    res.status(500).json({ error: "Failed to create genset maintained" });
  }
});

router.put("/genset-maintained/:id", protect, churchAccess, async (req, res) => {
  try {
    const { userId } = req;
    const data = trimToMaxLength(req.body);
    
    const genset = await prisma.gensetMaintained.update({
      where: { id: req.params.id },
      data: {
        ...data,
        updatedById: userId,
      },
    });
    res.json(genset);
  } catch (error) {
    console.error("Genset maintenance record update failed:", error.message);
    res.status(500).json({ error: "Failed to update genset maintained" });
  }
});

router.delete("/genset-maintained/:id", protect, churchAccess, async (req, res) => {
  try {
    await prisma.gensetMaintained.delete({
      where: { id: req.params.id },
    });
    res.json({ message: "Genset maintained deleted successfully" });
  } catch (error) {
    console.error("Genset maintenance record deletion failed:", error.message);
    res.status(500).json({ error: "Failed to delete genset maintained" });
  }
});

// ─── AC Maintained Routes ────────────────────────────────────────────────────

router.get("/ac-maintained", protect, withChurchFilter, async (req, res) => {
  try {
    const { churchId } = req;
    const acs = await prisma.aCMaintained.findMany({
      where: { churchId },
      orderBy: { createdAt: "desc" },
    });
    res.json(acs);
  } catch (error) {
    console.error("AC maintenance records retrieval failed:", error.message);
    res.status(500).json({ error: "Failed to fetch AC maintained" });
  }
});

router.post("/ac-maintained", protect, churchAccess, async (req, res) => {
  try {
    const { churchId, userId } = req;
    const data = trimToMaxLength(req.body);
    
    const ac = await prisma.aCMaintained.create({
      data: {
        ...data,
        id: `AC_${Date.now()}`,
        churchId,
        updatedById: userId,
      },
    });
    res.status(201).json(ac);
  } catch (error) {
    console.error("AC maintenance record creation failed:", error.message);
    res.status(500).json({ error: "Failed to create AC maintained" });
  }
});

router.put("/ac-maintained/:id", protect, churchAccess, async (req, res) => {
  try {
    const { userId } = req;
    const data = trimToMaxLength(req.body);
    
    const ac = await prisma.aCMaintained.update({
      where: { id: req.params.id },
      data: {
        ...data,
        updatedById: userId,
      },
    });
    res.json(ac);
  } catch (error) {
    console.error("AC maintenance record update failed:", error.message);
    res.status(500).json({ error: "Failed to update AC maintained" });
  }
});

router.delete("/ac-maintained/:id", protect, churchAccess, async (req, res) => {
  try {
    await prisma.aCMaintained.delete({
      where: { id: req.params.id },
    });
    res.json({ message: "AC maintained deleted successfully" });
  } catch (error) {
    console.error("AC maintenance record deletion failed:", error.message);
    res.status(500).json({ error: "Failed to delete AC maintained" });
  }
});

module.exports = router;
