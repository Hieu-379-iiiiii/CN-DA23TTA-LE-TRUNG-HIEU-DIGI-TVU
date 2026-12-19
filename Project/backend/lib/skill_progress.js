const prisma = require('./prisma');

async function recalculateNodeProgress(userId, nodeId) {
  const node = await prisma.skillTreeNode.findUnique({
    where: { id: nodeId },
    include: { skillTree: true, skill: true, contents: true },
  });
  if (!node) return null;

  const testIds = node.contents.filter(item => item.contentType === 'test').map(item => item.contentId);
  let passed = 0;
  if (testIds.length) {
    const tests = await prisma.test.findMany({ where: { id: { in: testIds } }, include: { attempts: { where: { userId, status: 'submitted' }, orderBy: { submittedAt: 'desc' } } } });
    for (const test of tests) {
      if (!test.attempts.length) continue;
      const best = test.attempts.reduce((highest, attempt) => {
        const total = Number(attempt.totalPossibleScore || 0);
        const score = total > 0 ? Number(attempt.finalScore || 0) * 100 / total : 0;
        const highTotal = Number(highest?.totalPossibleScore || 0);
        const highScore = highTotal > 0 ? Number(highest?.finalScore || 0) * 100 / highTotal : 0;
        return score > highScore ? attempt : highest;
      }, null);
      if (best) {
        const total = Number(best.totalPossibleScore || 0);
        const score = total > 0 ? Number(best.finalScore || 0) * 100 / total : 0;
        if (score >= Number(test.passingScore || 70)) passed += 1;
      }
    }
  }

  const progress = testIds.length ? Math.round(passed * 100 / testIds.length) : 0;
  const completed = testIds.length > 0 && passed === testIds.length;
  const saved = await prisma.userSkillTreeNodeProgress.upsert({
    where: { userId_nodeId: { userId, nodeId } },
    update: { progress, completed, completedAt: completed ? new Date() : null },
    create: { userId, nodeId, progress, completed, completedAt: completed ? new Date() : null },
  });
  return { node, saved };
}

async function recalculateTreeProgress(userId, treeId) {
  const tree = await prisma.skillTree.findUnique({
    where: { id: treeId },
    include: { nodes: { include: { skill: true, contents: true } }, skills: { include: { skill: true } } },
  });
  if (!tree) return null;

  for (const node of tree.nodes) await recalculateNodeProgress(userId, node.id);

  const progressRows = await prisma.userSkillTreeNodeProgress.findMany({ where: { userId, nodeId: { in: tree.nodes.map(node => node.id) } } });
  const progressByNode = new Map(progressRows.map(row => [row.nodeId, row.progress]));
  const treeProgress = tree.nodes.length
    ? Math.round(tree.nodes.reduce((sum, node) => sum + (progressByNode.get(node.id) || 0), 0) / tree.nodes.length)
    : 0;

  await recalculateUserSkillMastery(userId);

  return { treeProgress, completed: tree.nodes.length > 0 && tree.nodes.every(node => progressByNode.get(node.id) === 100) };
}

async function recalculateUserSkillMastery(userId) {
  const [skills, nodes, nodeProgress, courseAwards] = await Promise.all([
    prisma.skill.findMany({ select: { id: true, parentId: true, position: true } }),
    prisma.skillTreeNode.findMany({ select: { id: true, skillId: true } }),
    prisma.userSkillTreeNodeProgress.findMany({ where: { userId }, select: { nodeId: true, progress: true } }),
    prisma.userCourseSkillAward.findMany({ where: { userId }, select: { skillId: true, awardedAmount: true } }),
  ]);
  const childrenByParent = new Map();
  for (const skill of skills) {
    if (!skill.parentId) continue;
    const children = childrenByParent.get(skill.parentId) || [];
    children.push(skill.id);
    childrenByParent.set(skill.parentId, children);
  }
  const progressByNode = new Map(nodeProgress.map(row => [row.nodeId, row.progress]));
  const nodesBySkill = new Map();
  for (const node of nodes) {
    const skillNodes = nodesBySkill.get(node.skillId) || [];
    skillNodes.push(node.id);
    nodesBySkill.set(node.skillId, skillNodes);
  }
  const masteryBySkill = new Map();
  const calculateMastery = (skillId, visiting = new Set()) => {
    if (masteryBySkill.has(skillId)) return masteryBySkill.get(skillId);
    if (visiting.has(skillId)) return 0;
    const nextVisiting = new Set(visiting).add(skillId);
    const children = childrenByParent.get(skillId) || [];
    let mastery = 0;
    if (children.length) {
      mastery = Math.round(children.reduce((sum, childId) => sum + calculateMastery(childId, nextVisiting), 0) / children.length);
    } else {
      const skillNodes = nodesBySkill.get(skillId) || [];
      mastery = skillNodes.length
        ? Math.round(skillNodes.reduce((sum, nodeId) => sum + (progressByNode.get(nodeId) || 0), 0) / skillNodes.length)
        : 0;
    }
    masteryBySkill.set(skillId, mastery);
    return mastery;
  };

  for (const skill of skills) calculateMastery(skill.id);
  const bonusBySkill = new Map();
  for (const award of courseAwards) {
    bonusBySkill.set(award.skillId, (bonusBySkill.get(award.skillId) || 0) + award.awardedAmount);
  }
  await Promise.all(skills.map(skill => {
    const baseProgress = masteryBySkill.get(skill.id) || 0;
    const progress = Math.min(100, baseProgress + (bonusBySkill.get(skill.id) || 0));
    return prisma.userSkillProgress.upsert({
      where: { userId_skillId: { userId, skillId: skill.id } },
      update: { progress },
      create: { userId, skillId: skill.id, progress },
    });
  }));
}

async function recalculateForTest(userId, testId) {
  const contents = await prisma.skillTreeNodeContent.findMany({ where: { contentType: 'test', contentId: testId }, include: { node: { select: { skillTreeId: true } } } });
  const treeIds = new Set();
  for (const content of contents) {
    await recalculateNodeProgress(userId, content.nodeId);
    treeIds.add(content.node.skillTreeId);
  }
  for (const treeId of treeIds) await recalculateTreeProgress(userId, treeId);
}

module.exports = { recalculateNodeProgress, recalculateTreeProgress, recalculateForTest };
