const MAX_TARGETS = 32;

function normalizeSkillTargets(value, fallbackLevel = 1) {
  if (value === undefined) return null;
  if (!Array.isArray(value) || value.length > MAX_TARGETS) {
    const error = new Error(`skillTargets must be an array of at most ${MAX_TARGETS} subskills`);
    error.status = 400;
    throw error;
  }
  const targets = new Map();
  for (const target of value) {
    const skillId = String(target?.skillId || '').trim();
    const level = Number(target?.level ?? fallbackLevel);
    if (!skillId || !Number.isInteger(level) || level < 1 || level > 8) {
      const error = new Error('Each skill target needs a skillId and a level from 1 to 8');
      error.status = 400;
      throw error;
    }
    targets.set(skillId, { skillId, level });
  }
  return [...targets.values()];
}

function normalizeCourseSkillTargets(value, fallbackLevel = 1) {
  if (value === undefined) return null;
  if (!Array.isArray(value) || value.length > MAX_TARGETS) {
    const error = new Error(`skillTargets must be an array of at most ${MAX_TARGETS} subskills`);
    error.status = 400;
    throw error;
  }
  const targets = new Map();
  for (const target of value) {
    const skillId = String(target?.skillId || '').trim();
    const level = Number(target?.level ?? fallbackLevel);
    const maxProgress = Number(target?.maxProgress ?? 100);
    const increaseAmount = Number(target?.increaseAmount ?? 0);
    if (!skillId || !Number.isInteger(level) || level < 1 || level > 8) {
      const error = new Error('Each skill target needs a skillId and a level from 1 to 8');
      error.status = 400;
      throw error;
    }
    if (!Number.isInteger(maxProgress) || maxProgress < 0 || maxProgress > 100 || !Number.isInteger(increaseAmount) || increaseAmount < 0 || increaseAmount > 100) {
      const error = new Error('Skill reward limit and increase must be whole numbers from 0 to 100');
      error.status = 400;
      throw error;
    }
    targets.set(skillId, { skillId, level, maxProgress, increaseAmount });
  }
  return [...targets.values()];
}

async function saveSkillTargets(tx, model, contentKey, contentId, targets) {
  if (targets === null) return;
  const delegate = tx[model];
  const field = `${contentKey}Id`;
  const skillIds = targets.map(target => target.skillId);
  if (skillIds.length) {
    const leaves = await tx.skill.findMany({
      where: { id: { in: skillIds }, children: { none: {} } },
      select: { id: true },
    });
    if (leaves.length !== new Set(skillIds).size) {
      const error = new Error('Only existing leaf subskills can be targeted');
      error.status = 400;
      throw error;
    }
  }
  await delegate.deleteMany({ where: { [field]: contentId } });
  if (targets.length) {
    await delegate.createMany({
      data: targets.map(({ skillId, level }) => ({ [field]: contentId, skillId, level })),
    });
  }
}

async function saveCourseSkillTargets(tx, courseId, targets) {
  if (targets === null) return;
  const skillIds = targets.map(target => target.skillId);
  if (skillIds.length) {
    const leaves = await tx.skill.findMany({
      where: { id: { in: skillIds }, children: { none: {} } },
      select: { id: true },
    });
    if (leaves.length !== new Set(skillIds).size) {
      const error = new Error('Only existing leaf subskills can be targeted');
      error.status = 400;
      throw error;
    }
  }
  await tx.courseSkillTarget.deleteMany({ where: { courseId } });
  if (targets.length) {
    await tx.courseSkillTarget.createMany({
      data: targets.map(({ skillId, level, maxProgress, increaseAmount }) => ({ courseId, skillId, level, maxProgress, increaseAmount })),
    });
  }
}

module.exports = { normalizeSkillTargets, normalizeCourseSkillTargets, saveSkillTargets, saveCourseSkillTargets };
