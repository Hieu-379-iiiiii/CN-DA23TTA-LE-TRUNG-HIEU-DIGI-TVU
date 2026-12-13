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

  const skillIds = new Set([
    ...tree.skills.map(item => item.skillId),
    ...tree.nodes.map(node => node.skillId),
  ]);
  for (const skillId of skillIds) {
    const nodes = tree.nodes.filter(node => node.skillId === skillId);
    const progress = nodes.length
      ? Math.round(nodes.reduce((sum, node) => sum + (progressByNode.get(node.id) || 0), 0) / nodes.length)
      : 0;
    await prisma.userSkillProgress.upsert({
      where: { userId_skillId: { userId, skillId } },
      update: { progress },
      create: { userId, skillId, progress },
    });
  }

  return { treeProgress, completed: tree.nodes.length > 0 && tree.nodes.every(node => progressByNode.get(node.id) === 100) };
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
