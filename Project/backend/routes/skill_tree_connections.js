const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { skillTreeId, sourceNodeId, targetNodeId, pathPoints } = req.body;
    if (!skillTreeId || !sourceNodeId || !targetNodeId) return res.status(400).json({ success: false, message: 'skillTreeId, sourceNodeId and targetNodeId are required' });
    if (sourceNodeId === targetNodeId) return res.status(400).json({ success: false, message: 'A node cannot connect to itself' });
    const [source, target] = await Promise.all([
      prisma.skillTreeNode.findUnique({ where: { id: sourceNodeId } }),
      prisma.skillTreeNode.findUnique({ where: { id: targetNodeId } }),
    ]);
    if (!source || !target || source.skillTreeId !== skillTreeId || target.skillTreeId !== skillTreeId) return res.status(400).json({ success: false, message: 'Both nodes must belong to this skill tree' });
    const connection = await prisma.skillTreeConnection.create({ data: { skillTreeId, sourceNodeId, targetNodeId, pathPoints: Array.isArray(pathPoints) ? pathPoints : [] } });
    res.status(201).json({ success: true, data: connection });
  } catch (error) { next(error); }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    if (!Array.isArray(req.body.pathPoints)) return res.status(400).json({ success: false, message: 'pathPoints must be an array' });
    const connection = await prisma.skillTreeConnection.update({ where: { id: req.params.id }, data: { pathPoints: req.body.pathPoints } });
    res.json({ success: true, data: connection });
  } catch (error) { next(error); }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    await prisma.skillTreeConnection.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;
