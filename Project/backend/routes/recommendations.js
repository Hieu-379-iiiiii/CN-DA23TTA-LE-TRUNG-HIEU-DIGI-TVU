const express = require('express');
const prisma = require('../lib/prisma');
const optionalAuthenticate = require('../middleware/optionalAuth');

const router = express.Router();
const VECTOR_SIZE = 24;
const SKILL_WEIGHT = 0.75;
const UNIT_WEIGHT = 0.25;

function normalize(vector) {
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return magnitude ? vector.map(value => value / magnitude) : vector.map(() => 0);
}

function cosine(left, right) {
  if (!left.some(Boolean) || !right.some(Boolean)) return 0;
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

function getLevelFit(level, expectedLevel) {
  if (!expectedLevel) return 1;
  const distance = Math.abs(Number(level) - Number(expectedLevel));
  return distance <= 1 ? 1 : distance <= 2 ? 0.82 : 0.62;
}

function getExpectedLevel(average) {
  if (average === null) return null;
  return Math.max(1, Math.min(8, 1 + Math.round(average * 7)));
}

async function getRecommendationProfile(userId) {
  if (!userId) return { vector: null, unit: null, expectedLevel: null, strategy: 'recent', fallbackReason: 'anonymous' };

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { unitId: true, unit: { select: { id: true, name: true, biasVector: true } } },
  });
  if (!user) return { vector: null, unit: null, expectedLevel: null, strategy: 'recent', fallbackReason: 'profile_not_found' };

  const leaves = await prisma.skill.findMany({
    where: { parentId: { not: null }, children: { none: {} } },
    select: { id: true, position: true, parent: { select: { position: true } } },
  });
  leaves.sort((left, right) => (left.parent.position - right.parent.position) || (left.position - right.position) || left.id.localeCompare(right.id));
  const orderedLeaves = leaves.slice(0, VECTOR_SIZE);
  const skillRows = orderedLeaves.length
    ? await prisma.userSkillProgress.findMany({
      where: { userId, skillId: { in: orderedLeaves.map(skill => skill.id) } },
      select: { skillId: true, progress: true },
    })
    : [];
  const progressBySkill = new Map(skillRows.map(row => [row.skillId, Math.max(0, Math.min(100, Number(row.progress) || 0))]));
  const rawSkillVector = orderedLeaves.map(skill => (progressBySkill.get(skill.id) || 0) / 100);
  const hasSkillScores = rawSkillVector.some(value => value > 0);
  const skillVector = hasSkillScores ? normalize(rawSkillVector) : null;

  const rawBias = Array.isArray(user.unit?.biasVector) && user.unit.biasVector.length === VECTOR_SIZE
    ? user.unit.biasVector.map(value => Math.max(0, Math.min(1, Number(value) || 0)))
    : null;
  const unitVector = rawBias?.some(value => value > 0) ? normalize(rawBias) : null;
  let vector = null;
  let strategy = 'recent';
  let fallbackReason = null;

  if (skillVector && unitVector) {
    vector = normalize(skillVector.map((value, index) => SKILL_WEIGHT * value + UNIT_WEIGHT * unitVector[index]));
    strategy = 'skills_and_unit';
  } else if (skillVector) {
    vector = skillVector;
    strategy = 'skills_only';
    fallbackReason = 'unit_not_selected';
  } else if (unitVector) {
    vector = unitVector;
    strategy = 'unit_bias_only';
    fallbackReason = 'skill_scores_missing';
  } else {
    fallbackReason = user.unit ? 'skill_scores_missing' : 'skill_scores_and_unit_missing';
  }

  const scoredProgress = [...progressBySkill.values()];
  const average = scoredProgress.length ? scoredProgress.reduce((sum, value) => sum + value, 0) / scoredProgress.length : null;
  return { vector, progressBySkill, unit: user.unit ? { id: user.unit.id, name: user.unit.name } : null, expectedLevel: getExpectedLevel(average), strategy, fallbackReason };
}

function collectLeafIndexes(skills) {
  const childrenByParent = new Map();
  const skillById = new Map(skills.map(skill => [skill.id, skill]));
  for (const skill of skills) {
    if (!skill.parentId) continue;
    const children = childrenByParent.get(skill.parentId) || [];
    children.push(skill.id);
    childrenByParent.set(skill.parentId, children);
  }
  const leafIds = skills.filter(skill => !childrenByParent.has(skill.id))
    .sort((left, right) => (left.parent?.position ?? 0) - (right.parent?.position ?? 0)
      || left.position - right.position || left.id.localeCompare(right.id))
    .slice(0, VECTOR_SIZE)
    .map(skill => skill.id);
  const indexByLeafId = new Map(leafIds.map((id, index) => [id, index]));
  const leavesBySkill = new Map();
  function descend(skillId, visiting = new Set()) {
    if (leavesBySkill.has(skillId)) return leavesBySkill.get(skillId);
    if (visiting.has(skillId) || !skillById.has(skillId)) return [];
    const next = new Set(visiting).add(skillId);
    const children = childrenByParent.get(skillId) || [];
    const result = children.length ? children.flatMap(childId => descend(childId, next)) : [skillId];
    leavesBySkill.set(skillId, result);
    return result;
  }
  skills.forEach(skill => descend(skill.id));
  return { indexByLeafId, leavesBySkill };
}

async function recommend(req, res, contentType) {
  const requestedLimit = Number(req.query.limit || 6);
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 50) {
    return res.status(400).json({ success: false, message: 'limit must be from 1 to 50' });
  }

  const profile = await getRecommendationProfile(req.user?.sub);
  const skills = await prisma.skill.findMany({
    select: { id: true, parentId: true, position: true, parent: { select: { position: true } } },
  });
  const { indexByLeafId, leavesBySkill } = collectLeafIndexes(skills);
  const where = contentType === 'course'
    ? { status: 'published' }
    : { visibility: { not: 'course' } };
  const fields = contentType === 'course'
    ? { id: true, title: true, slug: true, description: true, imageUrl: true, level: true, createdAt: true, skillTargets: { select: { skillId: true, level: true, skill: { select: { id: true, name: true, parentId: true } } } } }
    : { id: true, title: true, slug: true, content: true, imageUrl: true, level: true, createdAt: true, tags: { include: { tag: true } }, skillTargets: { select: { skillId: true, level: true, skill: { select: { id: true, name: true, parentId: true } } } } };
  const candidates = contentType === 'course'
    ? await prisma.course.findMany({ where, take: 1000, orderBy: { createdAt: 'desc' }, select: fields })
    : await prisma.post.findMany({ where, take: 1000, orderBy: { createdAt: 'desc' }, select: fields });

  const scored = candidates.map(candidate => {
    const targetVector = Array(VECTOR_SIZE).fill(0);
    for (const target of candidate.skillTargets) {
      for (const leafId of leavesBySkill.get(target.skillId) || []) {
        const index = indexByLeafId.get(leafId);
        if (index !== undefined && index < VECTOR_SIZE) targetVector[index] = 1;
      }
    }
    const similarity = profile.vector ? cosine(profile.vector, normalize(targetVector)) : 0;
    const targetLevelFits = candidate.skillTargets.map(target => {
      const progress = profile.progressBySkill?.get(target.skillId);
      const expected = progress === undefined ? profile.expectedLevel : getExpectedLevel(progress / 100);
      return getLevelFit(target.level, expected);
    });
    const levelFit = targetLevelFits.length
      ? targetLevelFits.reduce((sum, value) => sum + value, 0) / targetLevelFits.length
      : getLevelFit(candidate.level, profile.expectedLevel);
    const score = profile.vector ? (similarity * 0.9) + (levelFit * 0.1) : 0;
    const { tags, ...content } = candidate;
    content.skillTargets = candidate.skillTargets.map(({ skillId, level, skill }) => ({ skillId, level, skill }));
    return {
      ...content,
      ...(tags ? { tags: tags.map(item => item.tag).filter(Boolean) } : {}),
      recommendationScore: Number(score.toFixed(5)),
      similarity: Number(similarity.toFixed(5)),
      levelFit: Number(levelFit.toFixed(2)),
    };
  });

  scored.sort((left, right) => right.recommendationScore - left.recommendationScore || new Date(right.createdAt) - new Date(left.createdAt));
  res.json({
    success: true,
    data: scored.slice(0, requestedLimit),
    meta: {
      strategy: profile.strategy,
      fallbackReason: profile.fallbackReason,
      unit: profile.unit,
      vectorDimensions: VECTOR_SIZE,
      levelPreference: profile.expectedLevel,
    },
  });
}

router.get('/courses', optionalAuthenticate, (req, res, next) => Promise.resolve(recommend(req, res, 'course')).catch(next));
router.get('/posts', optionalAuthenticate, (req, res, next) => Promise.resolve(recommend(req, res, 'post')).catch(next));

module.exports = router;
