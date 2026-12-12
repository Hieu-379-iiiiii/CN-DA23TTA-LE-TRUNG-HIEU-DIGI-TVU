const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const offset = Math.max(0, Number(req.query.offset || 0));
    const rows = await prisma.test.findMany({
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      include: { course: true, questions: { include: { options: { orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } } },
    });
    res.json({ success: true, data: rows, pagination: { limit, offset } });
  } catch (error) { next(error); }
});

router.get('/:id/attempts', authenticate, async (req, res, next) => {
  try {
    const attempts = await prisma.testAttempt.findMany({
      where: { testId: req.params.id, userId: req.user.sub },
      orderBy: { attemptNumber: 'desc' },
    });
    res.json({ success: true, data: attempts });
  } catch (error) { next(error); }
});

router.post('/:id/start', authenticate, async (req, res, next) => {
  try {
    const test = await prisma.test.findUnique({ where: { id: req.params.id }, include: { questions: { orderBy: { position: 'asc' } } } });
    if (!test) return res.status(404).json({ success: false, message: 'Test not found' });

    const existing = await prisma.testAttempt.findFirst({
      where: { testId: test.id, userId: req.user.sub, status: 'in_progress' },
      orderBy: { startedAt: 'desc' },
    });
    if (existing) {
      return res.json({ success: true, data: existing, resumed: true });
    }

    if (test.retakePolicy === 'one_attempt') {
      const prior = await prisma.testAttempt.findFirst({ where: { testId: test.id, userId: req.user.sub, status: 'submitted' } });
      if (prior) return res.status(403).json({ success: false, message: 'This test allows only one attempt' });
    }

    if (test.retakePolicy === 'cooldown') {
      const latest = await prisma.testAttempt.findFirst({
        where: { testId: test.id, userId: req.user.sub, status: 'submitted' },
        orderBy: { submittedAt: 'desc' },
      });
      if (latest?.submittedAt) {
        const availableAt = new Date(latest.submittedAt.getTime() + test.cooldownMinutes * 60 * 1000);
        if (Date.now() < availableAt.getTime()) {
          return res.status(429).json({ success: false, message: `Retake available at ${availableAt.toISOString()}`, availableAt });
        }
      }
    }

    let attempt = null;
    for (let retry = 0; retry < 5 && !attempt; retry += 1) {
      const running = await prisma.testAttempt.findFirst({
        where: { testId: test.id, userId: req.user.sub, status: 'in_progress' },
        orderBy: { startedAt: 'desc' },
      });
      if (running) {
        return res.json({ success: true, data: running, resumed: true });
      }

      const aggregate = await prisma.testAttempt.aggregate({
        where: { testId: test.id, userId: req.user.sub },
        _max: { attemptNumber: true },
      });
      const attemptNumber = (aggregate._max.attemptNumber || 0) + 1;
      let randomizedIds = test.questions.map(question => question.id);
      if (test.randomizeQuestions) {
        for (let i = randomizedIds.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [randomizedIds[i], randomizedIds[j]] = [randomizedIds[j], randomizedIds[i]];
        }
      }

      try {
        attempt = await prisma.testAttempt.create({
          data: { testId: test.id, userId: req.user.sub, attemptNumber, randomizedQuestionIds: randomizedIds },
        });
      } catch (error) {
        if (error.code !== 'P2002') throw error;
      }
    }

    if (!attempt) {
      const running = await prisma.testAttempt.findFirst({
        where: { testId: test.id, userId: req.user.sub, status: 'in_progress' },
        orderBy: { startedAt: 'desc' },
      });
      if (running) return res.json({ success: true, data: running, resumed: true });
      return res.status(409).json({ success: false, message: 'Unable to start a test attempt' });
    }

    res.status(201).json({ success: true, data: attempt });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const test = await prisma.test.findUnique({
      where: { id: req.params.id },
      include: { course: true, questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' } } } } },
    });
    if (!test) return res.status(404).json({ success: false, message: 'Test not found' });
    res.json({ success: true, data: test });
  } catch (error) { next(error); }
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { title, description, courseId, passingScore, randomizeQuestions, retakePolicy, cooldownMinutes, questions } = req.body;
    if (!title?.trim() || !courseId) return res.status(400).json({ success: false, message: 'Title and courseId are required' });

    const test = await prisma.test.create({
      data: {
        title: title.trim(),
        description: description || '',
        courseId,
        passingScore: Number.isFinite(Number(passingScore)) ? Number(passingScore) : 70,
        randomizeQuestions: Boolean(randomizeQuestions),
        retakePolicy: ['unlimited', 'cooldown', 'one_attempt'].includes(retakePolicy) ? retakePolicy : 'unlimited',
        cooldownMinutes: Math.max(0, Number(cooldownMinutes || 0)),
      },
    });

    await saveQuestions(test.id, Array.isArray(questions) ? questions : []);
    const saved = await prisma.test.findUnique({ where: { id: test.id }, include: { questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' } } } } } });
    res.status(201).json({ success: true, data: saved });
  } catch (error) { next(error); }
});

async function saveQuestions(testId, questions) {
  const ids = questions.map(question => question.id).filter(Boolean);
  await prisma.question.deleteMany({ where: { testId, id: { notIn: ids } } });

  for (let index = 0; index < questions.length; index += 1) {
    const item = questions[index];
    if (!item.questionText?.trim()) continue;
    const questionType = item.questionType === 'multiple_choice' ? 'multiple_choice' : 'single_choice';
    const points = Math.max(0, Number(item.points || 1));

    let question;
    if (item.id) {
      question = await prisma.question.update({
        where: { id: item.id },
        data: { testId, questionText: item.questionText, questionType, position: index, points },
      });
    } else {
      question = await prisma.question.create({
        data: { testId, questionText: item.questionText, questionType, position: index, points },
      });
    }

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

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.test.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Test not found' });
    const { title, description, courseId, passingScore, randomizeQuestions, retakePolicy, cooldownMinutes, questions } = req.body;

    await prisma.test.update({
      where: { id: req.params.id },
      data: {
        ...(title?.trim() ? { title: title.trim() } : {}),
        ...(courseId ? { courseId } : {}),
        description: description ?? existing.description,
        ...(Number.isFinite(Number(passingScore)) ? { passingScore: Number(passingScore) } : {}),
        ...(typeof randomizeQuestions === 'boolean' ? { randomizeQuestions } : {}),
        ...( ['unlimited', 'cooldown', 'one_attempt'].includes(retakePolicy) ? { retakePolicy } : {}),
        ...(Number.isFinite(Number(cooldownMinutes)) ? { cooldownMinutes: Math.max(0, Number(cooldownMinutes)) } : {}),
      },
    });
    if (Array.isArray(questions)) await saveQuestions(req.params.id, questions);

    const saved = await prisma.test.findUnique({ where: { id: req.params.id }, include: { course: true, questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' } } } } } });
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