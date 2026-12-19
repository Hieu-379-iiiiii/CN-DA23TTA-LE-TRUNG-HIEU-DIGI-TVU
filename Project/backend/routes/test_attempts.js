const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const { recalculateForTest } = require('../lib/skill_progress');
const { awardCourseCompletion } = require('../lib/course_awards');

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

    await recalculateForTest(req.user.sub, attempt.testId);

    const courseId = req.body?.courseId;
    if (courseId) {
      const course = await prisma.course.findUnique({ where: { id: courseId } });
      const courseTest = await prisma.courseTest.findUnique({ where: { courseId_testId: { courseId, testId: attempt.testId } } });
      const step = await prisma.courseStep.findFirst({ where: { courseId, testId: attempt.testId } });
      if (!course || !courseTest || !step) return res.status(403).json({ success: false, message: 'Test is not authorized for this course' });
      if (course.status !== 'published' && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Course is not published' });
      if (course.accessMode === 'sequential') {
        const items = await prisma.courseStep.findMany({ where: { courseId }, orderBy: { stepNumber: 'asc' } });
        const completed = await prisma.userStepProgress.findMany({ where: { userId: req.user.sub, courseStep: { courseId }, status: 'completed' } });
        const done = new Set(completed.map(row => row.courseStepId));
        for (const candidate of items) { if (candidate.id === step.id) break; if (!done.has(candidate.id)) return res.status(403).json({ success: false, message: 'Test is locked' }); }
      }
      await prisma.$transaction(async tx => {
        await tx.userStepProgress.upsert({ where: { userId_courseStepId: { userId: req.user.sub, courseStepId: step.id } }, update: { status: 'completed' }, create: { userId: req.user.sub, courseStepId: step.id, status: 'completed' } });
        const items = await tx.courseStep.findMany({ where: { courseId } });
        const allProgress = await tx.userStepProgress.findMany({ where: { userId: req.user.sub, courseStep: { courseId }, status: 'completed' } });
        const percentage = items.length ? Math.round(allProgress.length * 100 / items.length) : 0;
        await tx.userCourseProgress.upsert({ where: { userId_courseId: { userId: req.user.sub, courseId } }, update: { completionPercentage: percentage, status: percentage === 100 ? 'completed' : percentage ? 'in_progress' : 'not_started' }, create: { userId: req.user.sub, courseId, completionPercentage: percentage, status: percentage === 100 ? 'completed' : percentage ? 'in_progress' : 'not_started' } });
        if (percentage === 100 && items.length > 0) await awardCourseCompletion(tx, req.user.sub, course);
      });
    }

    res.json({ success: true, data: {
      attempt: submitted,
      earnedScore: earned,
      totalPossibleScore: total,
      percentage: total > 0 ? Math.round((earned / total) * 100) : 0,
    } });
  } catch (error) { next(error); }
});

module.exports = router;
