const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');
const optionalAuthenticate = require('../middleware/optionalAuth');
const { recalculateTreeProgress } = require('../lib/skill_progress');

const router = express.Router();

function detailInclude() {
  return {
    skills: { include: { skill: true } },
    nodes: { include: { skill: true, contents: true }, orderBy: [{ positionY: 'asc' }, { positionX: 'asc' }] },
    connections: { orderBy: { createdAt: 'asc' } },
  };
}

async function enrichProgress(tree, userId) {
  if (!userId) return null;
  await recalculateTreeProgress(userId, tree.id);
  const skillIds = [...new Set([...tree.skills.map(item => item.skillId), ...tree.nodes.map(node => node.skillId)])];
  const [nodeRows, skillRows] = await Promise.all([
    prisma.userSkillTreeNodeProgress.findMany({ where: { userId, nodeId: { in: tree.nodes.map(node => node.id) } } }),
    prisma.userSkillProgress.findMany({ where: { userId, skillId: { in: skillIds } } }),
  ]);
  const nodeProgress = new Map(nodeRows.map(row => [row.nodeId, row]));
  const skillProgress = new Map(skillRows.map(row => [row.skillId, row.progress]));
  const total = tree.nodes.length ? Math.round(tree.nodes.reduce((sum, node) => sum + (nodeProgress.get(node.id)?.progress || 0), 0) / tree.nodes.length) : 0;
  return {
    completionPercentage: total,
    completed: tree.nodes.length > 0 && tree.nodes.every(node => nodeProgress.get(node.id)?.completed),
    nodeProgress: Object.fromEntries(nodeProgress),
    skillProgress: Object.fromEntries(skillProgress),
  };
}

router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const offset = Math.max(0, Number(req.query.offset || 0));
    const rows = await prisma.skillTree.findMany({ take: limit, skip: offset, orderBy: { title: 'asc' }, include: detailInclude() });
    res.json({ success: true, data: rows, pagination: { limit, offset } });
  } catch (error) { next(error); }
});

router.get('/:id', optionalAuthenticate, async (req, res, next) => {
  try {
    const tree = await prisma.skillTree.findUnique({ where: { id: req.params.id }, include: detailInclude() });
    if (!tree) return res.status(404).json({ success: false, message: 'Skill tree not found' });

    const postIds = [...new Set(tree.nodes.flatMap(node => node.contents.filter(item => item.contentType === 'post').map(item => item.contentId)))];
    const testIds = [...new Set(tree.nodes.flatMap(node => node.contents.filter(item => item.contentType === 'test').map(item => item.contentId)))];
    const [posts, tests] = await Promise.all([
      postIds.length ? prisma.post.findMany({ where: { id: { in: postIds } }, select: { id: true, title: true, slug: true } }) : [],
      testIds.length ? prisma.test.findMany({ where: { id: { in: testIds } }, select: { id: true, title: true, description: true, passingScore: true } }) : [],
    ]);
    const postMap = new Map(posts.map(post => [post.id, post]));
    const testMap = new Map(tests.map(test => [test.id, test]));
    const data = {
      ...tree,
      nodes: tree.nodes.map(node => ({
        ...node,
        title: node.title || node.skill.name,
        skillName: node.skill.name,
        contents: node.contents.sort((a, b) => a.position - b.position).map(item => ({
          ...item,
          content: item.contentType === 'post' ? postMap.get(item.contentId) || null : testMap.get(item.contentId) || null,
        })),
      })),
      progress: await enrichProgress(tree, req.user?.sub),
    };
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    if (!req.body?.title?.trim()) return res.status(400).json({ success: false, message: 'Title is required' });
    const tree = await prisma.skillTree.create({ data: { title: req.body.title.trim(), description: req.body.description || '' } });
    if (Array.isArray(req.body.skillIds)) {
      for (const skillId of [...new Set(req.body.skillIds)]) {
        await prisma.skillTreeSkill.create({ data: { skillTreeId: tree.id, skillId } }).catch(error => {
          if (error.code !== 'P2002') throw error;
        });
      }
    }
    const saved = await prisma.skillTree.findUnique({ where: { id: tree.id }, include: detailInclude() });
    res.status(201).json({ success: true, data: saved });
  } catch (error) { next(error); }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.skillTree.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Skill tree not found' });
    await prisma.skillTree.update({ where: { id: existing.id }, data: { ...(req.body.title?.trim() ? { title: req.body.title.trim() } : {}), ...(typeof req.body.description === 'string' ? { description: req.body.description } : {}) } });
    if (Array.isArray(req.body.skillIds)) {
      await prisma.skillTreeSkill.deleteMany({ where: { skillTreeId: existing.id } });
      for (const skillId of [...new Set(req.body.skillIds)]) {
        await prisma.skillTreeSkill.create({ data: { skillTreeId: existing.id, skillId } }).catch(error => {
          if (error.code !== 'P2002') throw error;
        });
      }
    }
    const saved = await prisma.skillTree.findUnique({ where: { id: existing.id }, include: detailInclude() });
    res.json({ success: true, data: saved });
  } catch (error) { next(error); }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    await prisma.skillTree.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;