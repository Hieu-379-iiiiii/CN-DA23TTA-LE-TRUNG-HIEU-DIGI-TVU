async function awardCourseCompletion(tx, userId, course) {
  const inserted = await tx.$queryRaw`INSERT INTO course_completion_awards (user_id, course_id) VALUES (${userId}::uuid, ${course.id}::uuid) ON CONFLICT (user_id, course_id) DO NOTHING RETURNING id`;
  if (!inserted.length) return false;

  const targets = await tx.courseSkillTarget.findMany({
    where: { courseId: course.id, increaseAmount: { gt: 0 } },
    select: { skillId: true, level: true, maxProgress: true, increaseAmount: true },
  });
  for (const target of targets) {
    const current = await tx.userSkillProgress.findUnique({
      where: { userId_skillId: { userId, skillId: target.skillId } },
      select: { progress: true },
    });
    const currentProgress = Math.max(0, Math.min(100, current?.progress ?? 0));
    const levelLimit = target.level * 12.5;
    const effectiveLimit = Math.min(target.maxProgress, levelLimit, 100);
    const progress = Math.max(currentProgress, Math.min(effectiveLimit, currentProgress + target.increaseAmount));
    const awardedAmount = progress - currentProgress;
    if (awardedAmount > 0) {
      await tx.userCourseSkillAward.create({
        data: { userId, courseId: course.id, skillId: target.skillId, awardedAmount },
      });
    }
    await tx.userSkillProgress.upsert({
      where: { userId_skillId: { userId, skillId: target.skillId } },
      update: { progress },
      create: { userId, skillId: target.skillId, progress },
    });
  }
  return true;
}

module.exports = { awardCourseCompletion };
