const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const adminQuestionInclude = {
  options: { orderBy: { position: 'asc' } },
  skillPoints: { include: { skill: { include: { parent: { select: { id: true, name: true, sector: true } } } } } },
};

function validateQuestion(body) {
  if (!body.questionText?.trim()) return 'Question text is required';
  if (!['single_choice', 'multiple_choice'].includes(body.questionType)) return 'Choose a supported question type';
  if (!Array.isArray(body.options) || body.options.length < 2 || !body.options.some(option => option.isCorrect) || body.options.some(option => !option.optionText?.trim())) {
    return 'Add at least two labeled choices and mark at least one as correct';
  }
  if (body.questionType === 'single_choice' && body.options.filter(option => option.isCorrect).length !== 1) {
    return 'Single-choice questions must have exactly one correct choice';
  }
  if (body.options.some(option => !Number.isInteger(Number(option.score)) || Number(option.score) < 0 || Number(option.score) > 100)) {
    return 'Each answer choice needs a score from 0 to 100';
  }
  if (!body.options.some(option => option.isCorrect && Number(option.score) > 0)) {
    return 'At least one correct choice needs a score greater than 0';
  }
  if (!Array.isArray(body.skillPoints) || !body.skillPoints.length) return 'Assign points to at least one subskill';
  const skillIds = new Set();
  for (const item of body.skillPoints) {
    const points = Number(item.points);
    if (typeof item.skillId !== 'string' || skillIds.has(item.skillId) || !Number.isInteger(points) || points < 1 || points > 100) {
      return 'Each subskill needs a unique skill and points from 1 to 100';
    }
    skillIds.add(item.skillId);
  }
  return null;
}

async function saveQuestion(body, questionId) {
  const skillIds = body.skillPoints.map(item => item.skillId);
  const skills = await prisma.skill.findMany({
    where: { id: { in: skillIds }, parentId: { not: null }, children: { none: {} } },
    select: { id: true },
  });
  if (skills.length !== new Set(skillIds).size) throw Object.assign(new Error('Choose valid subskills for all point assignments'), { status: 400 });

  const saved = await prisma.$transaction(async tx => {
    const data = {
      questionText: body.questionText.trim(),
      questionType: body.questionType,
      position: Math.max(0, Number(body.position) || 0),
    };
    const question = questionId
      ? await tx.skillAssessmentQuestion.update({ where: { id: questionId }, data })
      : await tx.skillAssessmentQuestion.create({ data });

    await tx.skillAssessmentOption.deleteMany({ where: { questionId: question.id } });
    await tx.skillAssessmentQuestionSkill.deleteMany({ where: { questionId: question.id } });
    await tx.skillAssessmentOption.createMany({ data: body.options.map((option, position) => ({
      questionId: question.id,
      optionText: option.optionText.trim(),
      isCorrect: Boolean(option.isCorrect),
      score: Number(option.score),
      position,
    })) });
    await tx.skillAssessmentQuestionSkill.createMany({ data: body.skillPoints.map(item => ({
      questionId: question.id,
      skillId: item.skillId,
      points: Number(item.points),
    })) });
    return question;
  });
  return prisma.skillAssessmentQuestion.findUnique({ where: { id: saved.id }, include: adminQuestionInclude });
}

async function getAttemptState(userId, attempt) {
  const ids = Array.isArray(attempt.randomizedQuestionIds) ? attempt.randomizedQuestionIds : [];
  const questions = await prisma.skillAssessmentQuestion.findMany({
    where: { id: { in: ids } },
    orderBy: { position: 'asc' },
    include: { options: { orderBy: { position: 'asc' } }, skillPoints: { include: { skill: { select: { id: true, code: true, name: true, parent: { select: { name: true } } } } } } },
  });
  questions.sort((left, right) => ids.indexOf(left.id) - ids.indexOf(right.id));
  const answers = await prisma.skillAssessmentAnswer.findMany({ where: { attemptId: attempt.id } });
  const answeredIds = new Set(answers.map(answer => answer.questionId));
  const currentQuestion = questions.find(question => !answeredIds.has(question.id));

  if (!currentQuestion) {
    if (!questions.length) return { done: false, needsConfiguration: true };
    await recordSkillScores(userId, questions, answers);
    const lastAttempt = await prisma.skillAssessmentAttempt.update({ where: { id: attempt.id }, data: { status: 'submitted', submittedAt: new Date() } });
    const skillProgress = await prisma.userSkillProgress.findMany({
      where: { userId, skill: { parentId: { not: null }, children: { none: {} } } },
      select: { skillId: true, progress: true, skill: { select: { name: true } } },
    });
    return { done: true, progress: { completed: skillProgress.length, total: skillProgress.length }, results: skillProgress, submittedAt: lastAttempt.submittedAt };
  }

  const answer = answers.find(item => item.questionId === currentQuestion.id);
  const completed = await prisma.userSkillProgress.count({ where: { userId, skill: { parentId: { not: null }, children: { none: {} } } } });
  const total = await prisma.skill.count({ where: { parentId: { not: null }, children: { none: {} } } });
  return {
    done: false,
    attemptId: attempt.id,
    questionIndex: answeredIds.size + 1,
    questionCount: questions.length,
    progress: { completed, total },
    question: {
      id: currentQuestion.id,
      questionText: currentQuestion.questionText,
      questionType: currentQuestion.questionType,
      options: currentQuestion.options.map(option => ({ id: option.id, optionText: option.optionText })),
      selectedOptionIds: Array.isArray(answer?.optionIds) ? answer.optionIds : [],
    },
  };
}

async function recordSkillScores(userId, questions, answers) {
  const answerMap = new Map(answers.map(answer => [answer.questionId, Array.isArray(answer.optionIds) ? answer.optionIds : []]));
  const earned = new Map();
  const possible = new Map();
  for (const question of questions) {
    const mappings = question.skillPoints || [];
    const selectedIds = new Set((answerMap.get(question.id) || []).map(String));
    const maximumScore = question.options.reduce((total, option) => total + (option.isCorrect ? option.score : 0), 0);
    const selectedScore = question.options.reduce((total, option) => total + (selectedIds.has(option.id) ? option.score : 0), 0);
    const scoreFraction = maximumScore > 0 ? Math.max(0, Math.min(1, selectedScore / maximumScore)) : 0;
    for (const mapping of mappings) {
      possible.set(mapping.skillId, (possible.get(mapping.skillId) || 0) + mapping.points);
      earned.set(mapping.skillId, (earned.get(mapping.skillId) || 0) + mapping.points * scoreFraction);
    }
  }

  await prisma.$transaction([...possible.entries()].map(([skillId, totalPoints]) => {
    const percentage = totalPoints ? (earned.get(skillId) || 0) * 100 / totalPoints : 0;
    // Persist an assessed zero as 1 so it remains distinguishable from unassessed (no row).
    const mastery = Math.max(1, Math.min(100, Math.round(percentage * 10) / 10));
    return prisma.userSkillProgress.upsert({
      where: { userId_skillId: { userId, skillId } },
      create: { userId, skillId, progress: mastery },
      update: { progress: mastery },
    });
  }));
}

router.get('/current', authenticate, async (req, res, next) => {
  try {
    let attempt = await prisma.skillAssessmentAttempt.findFirst({
      where: { userId: req.user.sub, status: 'in_progress' },
      orderBy: { startedAt: 'desc' },
    });
    if (!attempt) {
      const previous = await prisma.skillAssessmentAttempt.findFirst({ where: { userId: req.user.sub, status: 'submitted' }, orderBy: { submittedAt: 'desc' } });
      if (previous) {
        const scores = await prisma.userSkillProgress.findMany({ where: { userId: req.user.sub, skill: { parentId: { not: null }, children: { none: {} } } }, select: { skillId: true, progress: true, skill: { select: { name: true } } } });
        return res.json({ success: true, data: { done: true, progress: { completed: scores.length, total: scores.length }, results: scores } });
      }
      const allSubskills = await prisma.skill.findMany({
        where: { parentId: { not: null }, children: { none: {} } },
        select: { id: true, code: true, name: true, parent: { select: { name: true } } },
      });
      const questions = await prisma.skillAssessmentQuestion.findMany({
        where: { options: { some: {} }, skillPoints: { some: {} } },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        select: { id: true },
      });
      const mappedSkills = await prisma.skillAssessmentQuestionSkill.findMany({
        where: { questionId: { in: questions.map(question => question.id) } },
        select: { skillId: true },
        distinct: ['skillId'],
      });
      const mappedIds = new Set(mappedSkills.map(mapping => mapping.skillId));
      const missingSkills = allSubskills.filter(skill => !mappedIds.has(skill.id));
      if (!questions.length || missingSkills.length) {
        return res.json({ success: true, data: { done: false, needsConfiguration: true, missingSkills } });
      }
      attempt = await prisma.skillAssessmentAttempt.create({ data: { userId: req.user.sub, randomizedQuestionIds: questions.map(question => question.id) } });
    }
    const data = await getAttemptState(req.user.sub, attempt);
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.post('/answer', authenticate, async (req, res, next) => {
  try {
    const { attemptId, questionId, optionIds } = req.body || {};
    if (!Array.isArray(optionIds) || !optionIds.length) return res.status(400).json({ success: false, message: 'Select at least one answer' });
    const attempt = await prisma.skillAssessmentAttempt.findFirst({ where: { id: attemptId, userId: req.user.sub, status: 'in_progress' } });
    if (!attempt) return res.status(404).json({ success: false, message: 'Assessment attempt not found' });
    const ids = Array.isArray(attempt.randomizedQuestionIds) ? attempt.randomizedQuestionIds : [];
    const answers = await prisma.skillAssessmentAnswer.findMany({ where: { attemptId: attempt.id }, select: { questionId: true } });
    const nextQuestionId = ids.find(id => !answers.some(answer => answer.questionId === id));
    if (nextQuestionId !== questionId) return res.status(409).json({ success: false, message: 'Answer the current question before continuing' });

    const question = await prisma.skillAssessmentQuestion.findUnique({ where: { id: questionId }, include: { options: true } });
    if (!question) return res.status(404).json({ success: false, message: 'Assessment question not found' });
    if (question.questionType !== 'multiple_choice' && optionIds.length !== 1) return res.status(400).json({ success: false, message: 'Select exactly one answer' });
    const allowed = new Set(question.options.map(option => option.id));
    if (new Set(optionIds).size !== optionIds.length || optionIds.some(id => !allowed.has(id))) return res.status(400).json({ success: false, message: 'Invalid answer choice' });

    await prisma.skillAssessmentAnswer.create({ data: { attemptId: attempt.id, questionId, optionIds } });
    const state = await getAttemptState(req.user.sub, attempt);
    res.json({ success: true, data: state });
  } catch (error) { next(error); }
});

// Admin-only CMS APIs. Assessment questions remain separate from public tests and search.
router.get('/questions', authenticate, requireAdmin, async (_req, res, next) => {
  try {
    const data = await prisma.skillAssessmentQuestion.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], include: adminQuestionInclude });
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.post('/questions', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const message = validateQuestion(req.body || {});
    if (message) return res.status(400).json({ success: false, message });
    const data = await saveQuestion(req.body, null);
    res.status(201).json({ success: true, data });
  } catch (error) { if (error.status) return res.status(error.status).json({ success: false, message: error.message }); next(error); }
});

router.put('/questions/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const message = validateQuestion(req.body || {});
    if (message) return res.status(400).json({ success: false, message });
    const data = await saveQuestion(req.body, req.params.id);
    res.json({ success: true, data });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    if (error.code === 'P2025') return res.status(404).json({ success: false, message: 'Question not found' });
    next(error);
  }
});

router.delete('/questions/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    await prisma.skillAssessmentQuestion.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ success: false, message: 'Question not found' });
    next(error);
  }
});

module.exports = router;
