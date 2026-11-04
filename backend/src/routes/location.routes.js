const express = require('express');
const router = express.Router();
const prisma = require('../config/db');
const { protect } = require('../middleware/auth.middleware');

router.get('/', protect, async (req, res) => {
  try {
    const query = String(req.query.query || '').trim();
    const limit = Math.max(1, Math.min(parseInt(req.query.limit, 10) || 200, 500));

    const where = query
      ? {
          OR: [
            { city: { contains: query, mode: 'insensitive' } },
            { district: { contains: query, mode: 'insensitive' } },
            { state: { contains: query, mode: 'insensitive' } },
            { pincode: { contains: query } },
          ],
        }
      : {};

    const locations = await prisma.location.findMany({
      where,
      orderBy: [
        { city: 'asc' },
        { pincode: 'asc' },
      ],
      take: limit,
    });

    res.json(locations.map((location) => ({
      city: location.city,
      district: location.district,
      state: location.state,
      pincode: location.pincode,
    })));
  } catch (error) {
    console.error('Error fetching location records:', error);
    res.status(500).json({ message: 'Failed to fetch locations' });
  }
});

module.exports = router;
