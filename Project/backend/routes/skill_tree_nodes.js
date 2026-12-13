const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/:treeId/nodes', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const tree = await prisma.skillTree.findUnique({ where: { id: req.params.treeId } });
    if (!tree) return res.status(404).json({ success: false, message: 'Skill tree not found' });
    if (!req.body?.skillId) return res.status(400).json({ success: false, message: 'skillId is required' });
    let positionX = Number.isFinite(Number(req.body.positionX)) ? Number(req.body.positionX) : 0;
    let positionY = Number.isFinite(Number(req.body.positionY)) ? Number(req.body.positionY) : 0;
    for (let ring = 0; ring < 100; ring += 1) {
      const occupied = await prisma.skillTreeNode.findFirst({ where: { skillTreeId: tree.id, positionX, positionY } });
      if (!occupied) break;
      positionX += 250;
      if ((ring + 1) % 6 === 0) {
        positionX = -100;
        positionY += 180;
      }
    }
    const node = await prisma.skillTreeNode.create({ data: { skillTreeId: tree.id, skillId: req.body.skillId, title: req.body.title?.trim() || null, positionX, positionY, parentNodeId: req.body.parentNodeId || null } });
    res.status(201).json({ success: true, data: node });
  } catch (error) { next(error); }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.skillTreeNode.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Node not found' });
    const positionX = req.body.positionX === undefined ? existing.positionX : Number(req.body.positionX);
    const positionY = req.body.positionY === undefined ? existing.positionY : Number(req.body.positionY);
    if (!Number.isFinite(positionX) || !Number.isFinite(positionY)) return res.status(400).json({ success: false, message: 'Invalid coordinates' });
    const occupied = await prisma.skillTreeNode.findFirst({ where: { skillTreeId: existing.skillTreeId, positionX, positionY, id: { not: existing.id } } });
    if (occupied) return res.status(409).json({ success: false, message: 'A node already occupies these coordinates' });
    const node = await prisma.skillTreeNode.update({ where: { id: existing.id }, data: {
      ...(req.body.skillId ? { skillId: req.body.skillId } : {}),
      ...(typeof req.body.title === 'string' ? { title: req.body.title.trim() || null } : {}),
      positionX,
      positionY,
      ...(req.body.parentNodeId !== undefined ? { parentNodeId: req.body.parentNodeId || null } : {}),
    }, include: { skill: true, contents: true } });

    if (Array.isArray(req.body.contents)) {
      await prisma.skillTreeNodeContent.deleteMany({ where: { nodeId: existing.id } });
      const values = req.body.contents.filter(item => (item.contentType === 'post' || item.contentType === 'test') && item.contentId);
      for (let index = 0; index < values.length; index += 1) {
        await prisma.skillTreeNodeContent.upsert({
          where: { nodeId_contentType_contentId: { nodeId: existing.id, contentType: values[index].contentType, contentId: values[index].contentId } },
          update: { position: index },
          create: { nodeId: existing.id, contentType: values[index].contentType, contentId: values[index].contentId, position: index },
        });
      }
    }
    const saved = await prisma.skillTreeNode.findUnique({ where: { id: existing.id }, include: { skill: true, contents: true } });
    res.json({ success: true, data: saved });
  } catch (error) { next(error); }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    await prisma.skillTreeNode.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;