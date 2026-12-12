const express = require('express');
const prisma = require('../lib/prisma');
const optionalAuthenticate = require('../middleware/optionalAuth');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/:id', optionalAuthenticate, async (req, res, next) => {
  try {
    const identifier = req.params.id;
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const course = UUID_RE.test(identifier)
      ? await prisma.course.findUnique({
          where: { id: identifier },
          include: {
            steps: {
              orderBy: { stepNumber: 'asc' },
              include: { post: true, series: true, test: { include: { questions: { include: { options: true } } } } },
            },
          },
        })
      : await prisma.course.findUnique({
          where: { slug: identifier },
          include: {
            steps: {
              orderBy: { stepNumber: 'asc' },
              include: { post: true, series: true, test: { include: { questions: { include: { options: true } } } } },
            },
          },
        });

    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    const resolvedSteps = course.steps.map(step => {
      const resource = step.post || step.series || step.test;
      return {
        id: step.id,
        courseId: step.courseId,
        stepNumber: step.stepNumber,
        stepType: step.stepType,
        postId: step.postId,
        seriesId: step.seriesId,
        testId: step.testId,
        title: resource?.title || (step.stepType === 'post' ? 'Bài học' : step.stepType === 'series' ? 'Chuỗi bài học' : 'Bài kiểm tra'),
      };
    });

    const postIds = course.steps.map(step => step.postId).filter(Boolean);
    const seriesIds = course.steps.map(step => step.seriesId).filter(Boolean);

    const skillNodes = await prisma.skillTreeNode.findMany({
      where: {
        OR: [
          { targetCourseId: course.id },
          ...(postIds.length ? [{ targetPostId: { in: postIds } }] : []),
          ...(seriesIds.length ? [{ targetSeriesId: { in: seriesIds } }] : []),
        ],
      },
      include: { skill: true, skillTree: true },
      orderBy: { positionY: 'asc' },
    });

    let skillTree = null;
    if (skillNodes.length > 0) {
      const tree = skillNodes[0].skillTree;
      skillTree = {
        id: tree.id,
        title: tree.title,
        description: tree.description,
        nodes: skillNodes.map(node => ({
          id: node.id,
          skillTreeId: node.skillTreeId,
          skillId: node.skillId,
          skillName: node.skill.name,
          parentNodeId: node.parentNodeId,
          positionX: node.positionX,
          positionY: node.positionY,
          targetCourseId: node.targetCourseId,
          targetSeriesId: node.targetSeriesId,
          targetPostId: node.targetPostId,
        })),
      };
    }

    let progress = null;
    if (req.user?.sub) {
      progress = await prisma.userCourseProgress.findUnique({
        where: { userId_courseId: { userId: req.user.sub, courseId: course.id } },
      });
    }

    res.json({ success: true, data: { ...course, steps: resolvedSteps, skillTree, progress } });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const limit = Number(req.query.limit || 20);
    const offset = Number(req.query.offset || 0);
    const courses = await prisma.course.findMany({ take: limit, skip: offset, orderBy: { createdAt: 'desc' } });
    res.json({ success: true, data: courses, pagination: { limit, offset } });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const course = await prisma.course.create({ data: req.body });
    res.status(201).json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const course = await prisma.course.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const course = await prisma.course.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const course = await prisma.course.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
});

module.exports = router;