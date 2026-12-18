const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { createController } = require('../controllers/controller_factory');

const router = express.Router();
const controller = createController('userCourseProgress', {
  orderFields: ['id', 'courseId', 'status', 'completionPercentage', 'updatedAt'],
  defaultOrder: { updatedAt: 'desc' },
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
    if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0) {
      return res.status(400).json({ success: false, message: 'limit must be from 1 to 100 and offset must be non-negative' });
    }

    const [courses, steps, completed] = await Promise.all([
      prisma.course.findMany({ where: { status: 'published' }, select: { id: true } }),
      prisma.courseStep.findMany({
        where: { course: { status: 'published' } },
        select: { id: true, courseId: true },
      }),
      prisma.userStepProgress.findMany({
        where: {
          userId: req.user.sub,
          status: 'completed',
          courseStep: { course: { status: 'published' } },
        },
        select: { courseStepId: true },
      }),
    ]);
    const completedIds = new Set(completed.map(row => row.courseStepId));
    const courseProgress = new Map(courses.map(course => [course.id, { total: 0, completed: 0 }]));

    for (const step of steps) {
      const summary = courseProgress.get(step.courseId) || { total: 0, completed: 0 };
      summary.total += 1;
      if (completedIds.has(step.id)) summary.completed += 1;
      courseProgress.set(step.courseId, summary);
    }

    const data = [...courseProgress].map(([courseId, summary]) => {
      const completionPercentage = summary.total ? Math.round(summary.completed * 100 / summary.total) : 0;
      return {
        courseId,
        completionPercentage,
        status: completionPercentage === 100 ? 'completed' : summary.completed ? 'in_progress' : 'not_started',
      };
    });
    res.json({ success: true, data: data.slice(offset, offset + limit), pagination: { limit, offset, total: data.length } });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const row = await prisma.userCourseProgress.findUnique({ where: { id: req.params.id } });
    if (!row || (row.userId !== req.user.sub && req.user.role !== 'admin')) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }
    res.json({ success: true, data: row });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticate, requireAdmin, controller.create);
router.put('/:id', authenticate, requireAdmin, controller.update);
router.patch('/:id', authenticate, requireAdmin, controller.update);
router.delete('/:id', authenticate, requireAdmin, controller.remove);

module.exports = router;
