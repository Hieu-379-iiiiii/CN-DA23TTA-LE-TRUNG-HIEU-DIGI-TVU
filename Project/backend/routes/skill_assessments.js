const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { randomInt } = require('node:crypto');

const router = express.Router();
const adminQuestionInclude = {
  options: {
    orderBy: { position: 'asc' },
    select: { id: true, optionText: true, score: true, position: true },
  },
  skillPoints: { include: { skill: { include: { parent: { select: { id: true, name: true, sector: true } } } } } },
};

function shuffle(items, seed) {
  const shuffled = [...items];
  let state = 0;
  for (let index = 0; index < seed.length; index += 1) {
    state = (Math.imul(state, 31) + seed.charCodeAt(index)) | 0;
  }
  if (!state) state = 0x6d2b79f5;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x100000000;
  };
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(next() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function shuffleRandom(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function validateQuestion(body) {
  if (!body.questionText?.trim()) return 'Question text is required';
  if (!Array.isArray(body.options) || body.options.length < 2 || body.options.some(option => !option.optionText?.trim())) {
    return 'Add at least two labeled answer choices';
  }
  if (body.options.some(option => !Number.isInteger(Number(option.score)) || Number(option.score) < 0 || Number(option.score) > 100)) {
    return 'Each answer choice needs a proficiency score from 0 to 100';
  }
  if (!body.options.some(option => Number(option.score) > 0)) {
    return 'At least one answer choice needs a score greater than 0';
  }
  if (!Array.isArray(body.skillPoints) || !body.skillPoints.length) return 'Assign points to at least one subskill';
  const skillIds = new Set();
  for (const item of body.skillPoints) {
    const points = Number(item.points);
    if (typeof item.skillId !== 'string' || skillIds.has(item.skillId) || !Number.isSafeInteger(points) || points < 1) {
      return 'Each subskill needs a unique skill and a contribution weight of at least 1';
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
      questionType: 'single_choice',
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
  const result = await prisma.skillAssessmentQuestion.findUnique({ where: { id: saved.id }, include: adminQuestionInclude });
  return { ...result, questionType: 'single_choice' };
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
  const answeredSkillIds = new Set(questions
    .filter(question => answeredIds.has(question.id))
    .flatMap(question => (question.skillPoints || []).map(mapping => mapping.skillId)));
  const total = await prisma.skill.count({ where: { parentId: { not: null }, children: { none: {} } } });
  return {
    done: false,
    attemptId: attempt.id,
    questionIndex: answeredIds.size + 1,
    questionCount: questions.length,
    progress: { completed: answeredSkillIds.size, total },
    question: {
      id: currentQuestion.id,
      questionText: currentQuestion.questionText,
      questionType: 'single_choice',
      options: shuffle(currentQuestion.options, `${attempt.id}:${currentQuestion.id}`).map(option => ({ id: option.id, optionText: option.optionText })),
      selectedOptionId: Array.isArray(answer?.optionIds) ? String(answer.optionIds[0] || '') : '',
    },
  };
}

async function recordSkillScores(userId, questions, answers) {
  const answerMap = new Map(answers.map(answer => [answer.questionId, Array.isArray(answer.optionIds) ? answer.optionIds : []]));
  const earned = new Map();
  const possible = new Map();
  for (const question of questions) {
    const mappings = question.skillPoints || [];
    const selectedId = String((answerMap.get(question.id) || [])[0] || '');
    const selectedOption = question.options.find(option => option.id === selectedId);
    if (!selectedOption) continue;
    const selectedScore = selectedOption.score;
    // Option scores are absolute proficiency points on a fixed 0–100 scale.
    const scoreFraction = Math.max(0, Math.min(1, Number(selectedScore) / 100));
    for (const mapping of mappings) {
      possible.set(mapping.skillId, (possible.get(mapping.skillId) || 0) + mapping.points);
      earned.set(mapping.skillId, (earned.get(mapping.skillId) || 0) + mapping.points * scoreFraction);
    }
  }

  const leafSkills = await prisma.skill.findMany({
    where: { parentId: { not: null }, children: { none: {} } },
    select: { id: true },
  });
  await prisma.userSkillProgress.createMany({
    data: leafSkills.map(skill => ({ userId, skillId: skill.id, progress: 0 })),
    skipDuplicates: true,
  });

  await prisma.$transaction([...possible.entries()].map(([skillId, totalPoints]) => {
    const percentage = totalPoints ? (earned.get(skillId) || 0) * 100 / totalPoints : 0;
    const mastery = Math.max(0, Math.min(100, Math.round(percentage * 10) / 10));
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
        const questionIds = Array.isArray(previous.randomizedQuestionIds) ? previous.randomizedQuestionIds : [];
        const previousQuestions = await prisma.skillAssessmentQuestion.findMany({
          where: { id: { in: questionIds } },
          include: {
            options: { select: { id: true, score: true } },
            skillPoints: { select: { skillId: true, points: true } },
          },
        });
        previousQuestions.sort((left, right) => questionIds.indexOf(left.id) - questionIds.indexOf(right.id));
        const previousAnswers = await prisma.skillAssessmentAnswer.findMany({ where: { attemptId: previous.id } });
        await recordSkillScores(req.user.sub, previousQuestions, previousAnswers);
        const scores = await prisma.userSkillProgress.findMany({ where: { userId: req.user.sub, skill: { parentId: { not: null }, children: { none: {} } } }, select: { skillId: true, progress: true, skill: { select: { name: true } } } });
        return res.json({ success: true, data: { done: true, progress: { completed: scores.length, total: scores.length }, results: scores } });
      }
      const allSubskills = await prisma.skill.findMany({
        where: { parentId: { not: null }, children: { none: {} } },
        select: { id: true, code: true, name: true, parent: { select: { name: true } } },
      });
      await prisma.userSkillProgress.createMany({
        data: allSubskills.map(skill => ({ userId: req.user.sub, skillId: skill.id, progress: 0 })),
        skipDuplicates: true,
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
      attempt = await prisma.skillAssessmentAttempt.create({ data: { userId: req.user.sub, randomizedQuestionIds: shuffleRandom(questions).map(question => question.id) } });
    }
    const data = await getAttemptState(req.user.sub, attempt);
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.post('/answer', authenticate, async (req, res, next) => {
  try {
    const { attemptId, questionId } = req.body || {};
    const submittedOptionIds = typeof req.body?.optionId === 'string'
      ? [req.body.optionId]
      : Array.isArray(req.body?.optionIds) ? req.body.optionIds : [];
    if (submittedOptionIds.length !== 1) return res.status(400).json({ success: false, message: 'Select exactly one answer' });
    const attempt = await prisma.skillAssessmentAttempt.findFirst({ where: { id: attemptId, userId: req.user.sub, status: 'in_progress' } });
    if (!attempt) return res.status(404).json({ success: false, message: 'Assessment attempt not found' });
    const ids = Array.isArray(attempt.randomizedQuestionIds) ? attempt.randomizedQuestionIds : [];
    const answers = await prisma.skillAssessmentAnswer.findMany({ where: { attemptId: attempt.id }, select: { questionId: true } });
    const nextQuestionId = ids.find(id => !answers.some(answer => answer.questionId === id));
    if (nextQuestionId !== questionId) return res.status(409).json({ success: false, message: 'Answer the current question before continuing' });

    const question = await prisma.skillAssessmentQuestion.findUnique({ where: { id: questionId }, include: { options: true } });
    if (!question) return res.status(404).json({ success: false, message: 'Assessment question not found' });
    const allowed = new Set(question.options.map(option => option.id));
    if (!allowed.has(submittedOptionIds[0])) return res.status(400).json({ success: false, message: 'Invalid answer choice' });

    await prisma.skillAssessmentAnswer.create({ data: { attemptId: attempt.id, questionId, optionIds: submittedOptionIds } });
    const state = await getAttemptState(req.user.sub, attempt);
    res.json({ success: true, data: state });
  } catch (error) { next(error); }
});

// Admin-only CMS APIs. Assessment questions remain separate from public tests and search.
router.get('/questions', authenticate, requireAdmin, async (_req, res, next) => {
  try {
    const questions = await prisma.skillAssessmentQuestion.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], include: adminQuestionInclude });
    const data = questions.map(question => ({ ...question, questionType: 'single_choice' }));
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
