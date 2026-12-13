const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

async function saveQuestions(testId, questions) {
  const ids = questions.map(question => question.id).filter(Boolean);
  await prisma.question.deleteMany({ where: { testId, id: { notIn: ids } } });
  for (let index = 0; index < questions.length; index += 1) {
    const item = questions[index];
    if (!item.questionText?.trim()) continue;
    const questionType = item.questionType === 'multiple_choice' ? 'multiple_choice' : 'single_choice';
    const points = Math.max(0, Number(item.points || 1));
    const question = item.id
      ? await prisma.question.update({ where: { id: item.id }, data: { testId, questionText: item.questionText, questionType, position: index, points } })
      : await prisma.question.create({ data: { testId, questionText: item.questionText, questionType, position: index, points } });
    const options = Array.isArray(item.options) ? item.options : [];
    const optionIds = options.map(option => option.id).filter(Boolean);
    await prisma.option.deleteMany({ where: { questionId: question.id, id: { notIn: optionIds } } });
    for (let optionIndex = 0; optionIndex < options.length; optionIndex += 1) {
      const option = options[optionIndex];
      if (!option.optionText?.trim()) continue;
      const data = { questionId: question.id, optionText: option.optionText, isCorrect: Boolean(option.isCorrect), position: optionIndex };
      if (option.id) await prisma.option.update({ where: { id: option.id }, data });
      else await prisma.option.create({ data });
    }
  }
}

router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const offset = Math.max(0, Number(req.query.offset || 0));
    const rows = await prisma.test.findMany({ take: limit, skip: offset, orderBy: { createdAt: 'desc' }, include: { courseLinks: { include: { course: true } }, questions: { include: { options: { orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } } } });
    res.json({ success: true, data: rows, pagination: { limit, offset } });
  } catch (error) { next(error); }
});

router.get('/:id/attempts', authenticate, async (req, res, next) => {
  try {
    const attempts = await prisma.testAttempt.findMany({ where: { testId: req.params.id, userId: req.user.sub }, orderBy: { attemptNumber: 'desc' } });
    res.json({ success: true, data: attempts });
  } catch (error) { next(error); }
});

router.post('/:id/start', authenticate, async (req, res, next) => {
  try {
    const test = await prisma.test.findUnique({
      where: { id: req.params.id },
      include: { questions: { orderBy: { position: 'asc' } }, courseLinks: true },
    });
    if (!test) return res.status(404).json({ success: false, message: 'Test not found' });

    const courseId = req.body?.courseId;
    if (courseId) {
      const course = await prisma.course.findUnique({ where: { id: courseId } });
      if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
      if (course.status !== 'published' && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Course is not published' });
      }
      const ownsTest = await prisma.courseTest.findUnique({
        where: { courseId_testId: { courseId, testId: test.id } },
      });
      if (!ownsTest) return res.status(403).json({ success: false, message: 'Test does not belong to this course' });
      const step = await prisma.courseStep.findFirst({ where: { courseId, testId: test.id } });
      if (!step) return res.status(403).json({ success: false, message: 'Test is not in this course structure' });
      if (course.accessMode === 'sequential') {
        const items = await prisma.courseStep.findMany({ where: { courseId }, orderBy: { stepNumber: 'asc' } });
        const completed = await prisma.userStepProgress.findMany({
          where: { userId: req.user.sub, courseStep: { courseId }, status: 'completed' },
        });
        const done = new Set(completed.map(row => row.courseStepId));
        for (const candidate of items) {
          if (candidate.id === step.id) break;
          if (!done.has(candidate.id)) {
            return res.status(403).json({ success: false, message: 'This test is locked' });
          }
        }
      }
    }

    const randomizedIds = test.questions.map(question => question.id);
    if (test.randomizeQuestions) {
      for (let i = randomizedIds.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [randomizedIds[i], randomizedIds[j]] = [randomizedIds[j], randomizedIds[i]];
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.testAttempt.findFirst({
        where: { testId: test.id, userId: req.user.sub, status: 'in_progress' },
        orderBy: { startedAt: 'desc' },
      });
      if (existing) {
        return { attempt: existing, resumed: true, blocked: null };
      }

      if (test.retakePolicy === 'one_attempt') {
        const prior = await tx.testAttempt.findFirst({
          where: { testId: test.id, userId: req.user.sub, status: 'submitted' },
        });
        if (prior) {
          return {
            blocked: { status: 403, body: { success: false, message: 'This test allows only one attempt' } },
          };
        }
      }

      if (test.retakePolicy === 'cooldown') {
        const latest = await tx.testAttempt.findFirst({
          where: { testId: test.id, userId: req.user.sub, status: 'submitted' },
          orderBy: { submittedAt: 'desc' },
        });
        if (latest?.submittedAt) {
          const availableAt = new Date(latest.submittedAt.getTime() + test.cooldownMinutes * 60 * 1000);
          if (Date.now() < availableAt.getTime()) {
            return {
              blocked: {
                status: 429,
                body: {
                  success: false,
                  message: `Retake available at ${availableAt.toISOString()}`,
                  availableAt,
                },
              },
            };
          }
        }
      }

      const aggregate = await tx.testAttempt.aggregate({
        where: { testId: test.id, userId: req.user.sub },
        _max: { attemptNumber: true },
      });

      const created = await tx.testAttempt.create({
        data: {
          testId: test.id,
          userId: req.user.sub,
          attemptNumber: (aggregate._max.attemptNumber ?? 0) + 1,
          status: 'in_progress',
          randomizedQuestionIds: randomizedIds,
        },
      });

      return { attempt: created, resumed: false, blocked: null };
    });

    if (result.blocked) {
      return res.status(result.blocked.status).json(result.blocked.body);
    }

    if (result.resumed) {
      return res.json({ success: true, data: result.attempt, resumed: true });
    }

    return res.status(201).json({ success: true, data: result.attempt });
  } catch (error) {
    if (error?.code === 'P2002') {
      const existing = await prisma.testAttempt.findFirst({
        where: { testId: req.params.id, userId: req.user.sub, status: 'in_progress' },
        orderBy: { startedAt: 'desc' },
      });
      if (existing) {
        return res.json({ success: true, data: existing, resumed: true });
      }
    }
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const test = await prisma.test.findUnique({ where: { id: req.params.id }, include: { courseLinks: { include: { course: true } }, questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' } } } } } });
    if (!test) return res.status(404).json({ success: false, message: 'Test not found' });
    res.json({ success: true, data: test });
  } catch (error) { next(error); }
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.title?.trim()) return res.status(400).json({ success: false, message: 'Title is required' });
    const test = await prisma.test.create({ data: { title: body.title.trim(), description: body.description || '', passingScore: Number.isFinite(Number(body.passingScore)) ? Number(body.passingScore) : 70, randomizeQuestions: Boolean(body.randomizeQuestions), retakePolicy: ['unlimited', 'cooldown', 'one_attempt'].includes(body.retakePolicy) ? body.retakePolicy : 'unlimited', cooldownMinutes: Math.max(0, Number(body.cooldownMinutes || 0)) } });
    await saveQuestions(test.id, Array.isArray(body.questions) ? body.questions : []);
    const saved = await prisma.test.findUnique({ where: { id: test.id }, include: { questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' } } } } } });
    res.status(201).json({ success: true, data: saved });
  } catch (error) { next(error); }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.test.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Test not found' });
    const body = req.body || {};
    await prisma.test.update({ where: { id: existing.id }, data: { ...(body.title?.trim() ? { title: body.title.trim() } : {}), description: body.description ?? existing.description, ...(Number.isFinite(Number(body.passingScore)) ? { passingScore: Number(body.passingScore) } : {}), ...(typeof body.randomizeQuestions === 'boolean' ? { randomizeQuestions: body.randomizeQuestions } : {}), ...(['unlimited', 'cooldown', 'one_attempt'].includes(body.retakePolicy) ? { retakePolicy: body.retakePolicy } : {}), ...(Number.isFinite(Number(body.cooldownMinutes)) ? { cooldownMinutes: Math.max(0, Number(body.cooldownMinutes)) } : {}) } });
    if (Array.isArray(body.questions)) await saveQuestions(existing.id, body.questions);
    const saved = await prisma.test.findUnique({ where: { id: existing.id }, include: { courseLinks: true, questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' } } } } } });
    res.json({ success: true, data: saved });
  } catch (error) { next(error); }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const deleted = await prisma.test.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: deleted });
  } catch (error) { next(error); }
});

module.exports = router;