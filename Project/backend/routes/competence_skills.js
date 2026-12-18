const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');
const optionalAuthenticate = require('../middleware/optionalAuth');

const router = express.Router();

async function getSkillProgress(userId, skillIds) {
  if (!userId || !skillIds.length) return new Map();
  const rows = await prisma.userSkillProgress.findMany({
    where: { userId, skillId: { in: skillIds } },
    select: { skillId: true, progress: true },
  });
  return new Map(rows.map(row => [row.skillId, row.progress]));
}

router.get('/sectors', optionalAuthenticate, async (req, res, next) => {
  try {
    const sectors = await prisma.skill.findMany({
      where: { sector: { not: null }, parent: { is: { parentId: null } } },
      orderBy: { position: 'asc' },
      include: { children: { orderBy: { position: 'asc' } } },
    });
    const skillIds = sectors.flatMap(skill => [skill.id, ...skill.children.map(child => child.id)]);
    const progress = await getSkillProgress(req.user?.sub, skillIds);
    const data = sectors.map(skill => {
      const children = skill.children.map(child => ({
        ...child,
        mastery: req.user ? progress.get(child.id) ?? null : null,
        assessmentRequired: Boolean(req.user) && (progress.get(child.id) === undefined || progress.get(child.id) <= 0),
      }));
      const mastery = req.user
        ? children.length && children.some(child => child.mastery !== null)
          ? Math.round((children.reduce((sum, child) => sum + (child.mastery ?? 0), 0) / children.length) * 10) / 10
          : progress.get(skill.id) ?? 0
        : null;
      return { ...skill, mastery, assessmentRequired: Boolean(req.user) && children.some(child => child.assessmentRequired), children };
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const limit = req.query.limit === undefined ? 100 : Number(req.query.limit);
    const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
    if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0) {
      return res.status(400).json({ success: false, message: 'limit must be from 1 to 100 and offset must be non-negative' });
    }
    const [data, total] = await Promise.all([
      prisma.skill.findMany({ take: limit, skip: offset, orderBy: [{ position: 'asc' }, { name: 'asc' }], include: { children: true } }),
      prisma.skill.count(),
    ]);
    res.json({ success: true, data, pagination: { limit, offset, total } });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', optionalAuthenticate, async (req, res, next) => {
  try {
    const skill = await prisma.skill.findUnique({
      where: { id: req.params.id },
      include: { parent: true, children: { orderBy: { position: 'asc' } } },
    });
    if (!skill) return res.status(404).json({ success: false, message: 'Skill not found' });
    const relatedNodes = await prisma.skillTreeNode.findMany({
      where: { skillId: skill.id },
      include: {
        contents: { orderBy: { position: 'asc' } },
        targetCourse: { select: { id: true, title: true, slug: true, description: true } },
        targetSeries: { select: { id: true, title: true, slug: true, description: true } },
        targetPost: { select: { id: true, title: true, slug: true } },
      },
    });
    const contentIds = { post: new Set(), test: new Set() };
    relatedNodes.forEach(node => node.contents.forEach(content => contentIds[content.contentType]?.add(content.contentId)));
    const [posts, tests] = await Promise.all([
      contentIds.post.size ? prisma.post.findMany({ where: { id: { in: [...contentIds.post] }, visibility: { not: 'course' } }, select: { id: true, title: true, slug: true } }) : [],
      contentIds.test.size ? prisma.test.findMany({ where: { id: { in: [...contentIds.test] } }, select: { id: true, title: true, description: true } }) : [],
    ]);
    const relatedContent = [
      ...posts.map(item => ({ ...item, type: 'post' })),
      ...tests.map(item => ({ ...item, type: 'test' })),
      ...relatedNodes.flatMap(node => [
        node.targetCourse && { ...node.targetCourse, type: 'course' },
        node.targetSeries && { ...node.targetSeries, type: 'series' },
        node.targetPost && { ...node.targetPost, type: 'post' },
      ].filter(Boolean)),
    ].filter((item, index, list) => list.findIndex(other => other.type === item.type && other.id === item.id) === index);
    const skillIds = [skill.id, ...skill.children.map(child => child.id), ...(skill.parent ? [skill.parent.id] : [])];
    const progress = await getSkillProgress(req.user?.sub, skillIds);
    const children = skill.children.map(child => ({
      ...child,
      mastery: req.user ? progress.get(child.id) ?? null : null,
      assessmentRequired: Boolean(req.user) && (progress.get(child.id) === undefined || progress.get(child.id) <= 0),
    }));
    const mastery = req.user
      ? children.length && children.some(child => child.mastery !== null)
        ? Math.round((children.reduce((sum, child) => sum + (child.mastery ?? 0), 0) / children.length) * 10) / 10
        : progress.get(skill.id) ?? 0
      : null;
    const parent = skill.parent
      ? { ...skill.parent, mastery: req.user ? progress.get(skill.parent.id) ?? null : null }
      : null;
    res.json({ success: true, data: { ...skill, parent, children, mastery, assessmentRequired: Boolean(req.user) && (children.some(child => child.assessmentRequired) || mastery === null || mastery <= 0), relatedContent } });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { code, name, description, sector, position, parentId, iconUrl } = req.body;
    if (!code?.trim() || !name?.trim()) return res.status(400).json({ success: false, message: 'code and name are required' });
    const allowedSectors = ['info', 'communication', 'content', 'safety', 'problem_solving', 'ai'];
    if (sector && !allowedSectors.includes(sector)) return res.status(400).json({ success: false, message: 'Invalid competence sector' });
    if (position !== undefined && (!Number.isInteger(Number(position)) || Number(position) < 0)) {
      return res.status(400).json({ success: false, message: 'position must be a non-negative integer' });
    }
    const data = { code: code.trim(), name: name.trim(), description: description || null, sector: sector || null, position: position === undefined ? 0 : Number(position), parentId: parentId || null, iconUrl: iconUrl || null };
    const skill = await prisma.skill.create({ data });
    res.status(201).json({ success: true, data: skill });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    if (!req.body || !Object.keys(req.body).length) return res.status(400).json({ success: false, message: 'Skill data is required' });
    const allowed = ['code', 'name', 'description', 'sector', 'position', 'parentId', 'iconUrl'];
    const data = {};
    for (const key of allowed) if (Object.hasOwn(req.body, key)) data[key] = req.body[key];
    if (Object.hasOwn(data, 'position')) {
      data.position = Number(data.position);
      if (!Number.isInteger(data.position) || data.position < 0) return res.status(400).json({ success: false, message: 'position must be a non-negative integer' });
    }
    if (Object.hasOwn(data, 'sector')) {
      const allowedSectors = ['info', 'communication', 'content', 'safety', 'problem_solving', 'ai'];
      if (data.sector && !allowedSectors.includes(data.sector)) return res.status(400).json({ success: false, message: 'Invalid competence sector' });
    }
    const skill = await prisma.skill.update({ where: { id: req.params.id }, data });
    res.json({ success: true, data: skill });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ success: false, message: 'Skill not found' });
    next(error);
  }
});

module.exports = router;
