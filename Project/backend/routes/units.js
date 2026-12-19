const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const VECTOR_SIZE = 24;

router.get('/', async (_req, res, next) => {
  try {
    const units = await prisma.unit.findMany({
      select: { id: true, code: true, name: true, biasVector: true },
      orderBy: { id: 'asc' },
    });
    res.json({ success: true, data: units });
  } catch (error) { next(error); }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const vector = req.body?.biasVector;
    if (!Array.isArray(vector) || vector.length !== VECTOR_SIZE || vector.some(value => typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1)) {
      return res.status(400).json({ success: false, message: 'biasVector must contain exactly 24 numbers in the range 0..1' });
    }
    const unit = await prisma.unit.update({
      where: { id: req.params.id },
      data: { biasVector: vector },
      select: { id: true, code: true, name: true, biasVector: true },
    });
    res.json({ success: true, data: unit });
  } catch (error) { next(error); }
});

module.exports = router;
