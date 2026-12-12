const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/:attemptId', async (req, res, next) => {
  try {
    const attempt = await prisma.testAttempt.findFirst({
      where: { id: req.params.attemptId, userId: req.user.sub },
      include: { answers: true, test: { include: { questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' } } } } } } },
    });
    if (!attempt) return res.status(404).json({ success: false, message: 'Attempt not found' });
    res.json({ success: true, data: attempt });
  } catch (error) { next(error); }
});

router.patch('/:attemptId/answers', async (req, res, next) => {
  try {
    const attempt = await prisma.testAttempt.findFirst({ where: { id: req.params.attemptId, userId: req.user.sub } });
    if (!attempt) return res.status(404).json({ success: false, message: 'Attempt not found' });
    if (attempt.status === 'submitted') return res.status(409).json({ success: false, message: 'Submitted attempts cannot be modified' });

    const { questionId, optionIds } = req.body;
    if (!questionId || !Array.isArray(optionIds)) return res.status(400).json({ success: false, message: 'questionId and optionIds are required' });

    const question = await prisma.question.findFirst({ where: { id: questionId, testId: attempt.testId }, include: { options: true } });
    if (!question) return res.status(400).json({ success: false, message: 'Invalid question' });
    if (question.questionType === 'single_choice' && optionIds.length > 1) return res.status(400).json({ success: false, message: 'Single-choice questions accept one answer' });

    const validOptionIds = new Set(question.options.map(option => option.id));
    if (optionIds.some(id => !validOptionIds.has(id))) return res.status(400).json({ success: false, message: 'Invalid answer option' });

    const answer = await prisma.testAttemptAnswer.upsert({
      where: { attemptId_questionId: { attemptId: attempt.id, questionId } },
      update: { optionIds, flagged: undefined },
      create: { attemptId: attempt.id, questionId, optionIds },
    });
    res.json({ success: true, data: answer });
  } catch (error) { next(error); }
});

router.patch('/:attemptId/flag', async (req, res, next) => {
  try {
    const attempt = await prisma.testAttempt.findFirst({ where: { id: req.params.attemptId, userId: req.user.sub } });
    if (!attempt) return res.status(404).json({ success: false, message: 'Attempt not found' });
    if (attempt.status === 'submitted') return res.status(409).json({ success: false, message: 'Submitted attempts cannot be modified' });

    const { questionId, flagged } = req.body;
    if (!questionId || typeof flagged !== 'boolean') return res.status(400).json({ success: false, message: 'questionId and flagged are required' });
    const question = await prisma.question.findFirst({ where: { id: questionId, testId: attempt.testId } });
    if (!question) return res.status(400).json({ success: false, message: 'Invalid question' });

    const answer = await prisma.testAttemptAnswer.upsert({
      where: { attemptId_questionId: { attemptId: attempt.id, questionId } },
      update: { flagged },
      create: { attemptId: attempt.id, questionId, flagged, optionIds: [] },
    });
    res.json({ success: true, data: answer });
  } catch (error) { next(error); }
});

router.post('/:attemptId/submit', async (req, res, next) => {
  try {
    const attempt = await prisma.testAttempt.findFirst({
      where: { id: req.params.attemptId, userId: req.user.sub },
      include: { answers: true },
    });
    if (!attempt) return res.status(404).json({ success: false, message: 'Attempt not found' });
    if (attempt.status === 'submitted') return res.status(409).json({ success: false, message: 'Attempt already submitted' });

    const questions = await prisma.question.findMany({
      where: { testId: attempt.testId },
      include: { options: true },
    });

    let earned = 0;
    let total = 0;
    const answersByQuestion = new Map(attempt.answers.map(answer => [answer.questionId, answer.optionIds]));

    for (const question of questions) {
      total += question.points;
      const selected = Array.isArray(answersByQuestion.get(question.id)) ? answersByQuestion.get(question.id).map(String) : [];
      const correct = question.options.filter(option => option.isCorrect).map(option => option.id);
      const exactMatch = selected.length === correct.length && selected.every(id => correct.includes(id));
      if (exactMatch) earned += question.points;
    }

    const submitted = await prisma.testAttempt.update({
      where: { id: attempt.id },
      data: { status: 'submitted', submittedAt: new Date(), finalScore: earned, totalPossibleScore: total },
    });

    res.json({ success: true, data: {
      attempt: submitted,
      earnedScore: earned,
      totalPossibleScore: total,
      percentage: total > 0 ? Math.round((earned / total) * 100) : 0,
    } });
  } catch (error) { next(error); }
});

module.exports = router;
