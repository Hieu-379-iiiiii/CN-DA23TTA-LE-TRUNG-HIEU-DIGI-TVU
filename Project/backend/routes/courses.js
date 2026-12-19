const express = require('express');
const prisma = require('../lib/prisma');
const optionalAuthenticate = require('../middleware/optionalAuth');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { normalizeCourseSkillTargets, saveCourseSkillTargets } = require('../lib/content_targets');
const { awardCourseCompletion } = require('../lib/course_awards');

const router = express.Router();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isValidLevel(level) { return Number.isInteger(level) && level >= 1 && level <= 8; }

function slugify(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 240) || 'khoa-hoc';
}

async function uniqueCourseSlug(title, excludeId) {
  const base = slugify(title);
  let candidate = base;
  let suffix = 2;
  while (true) {
    const existing = await prisma.course.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!existing || (excludeId && existing.id === excludeId)) return candidate;
    candidate = `${base}-${suffix++}`;
  }
}

function resolveItem(step) {
  const resource = step.post || step.test;
  return {
    id: step.id,
    courseId: step.courseId,
    sectionId: step.sectionId,
    stepNumber: step.stepNumber,
    stepType: step.stepType,
    postId: step.postId,
    testId: step.testId,
    title: resource?.title || (step.stepType === 'post' ? 'Bài học' : 'Bài kiểm tra'),
  };
}

async function loadCourse(identifier) {
  return UUID_RE.test(identifier)
    ? prisma.course.findUnique({ where: { id: identifier } })
    : prisma.course.findUnique({ where: { slug: identifier } });
}

async function loadStructure(courseId) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      sections: {
        orderBy: { position: 'asc' },
        include: { items: { orderBy: { stepNumber: 'asc' }, include: { post: true, test: { include: { questions: { include: { options: true } } } } } } },
      },
      testLinks: { include: { test: { include: { questions: { include: { options: true } } } } } },
      skillTargets: { include: { skill: { select: { id: true, name: true, parentId: true } } } },
    },
  });
  if (!course) return null;
  const flatItems = course.sections.flatMap(section => section.items.map(resolveItem));
  return { course, flatItems };
}

router.get('/', optionalAuthenticate, async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const offset = Math.max(0, Number(req.query.offset || 0));
    const isAdmin = req.user?.role === 'admin';
    const includeDrafts = isAdmin && req.query.includeDrafts === 'true';
    const rows = await prisma.course.findMany({
      where: includeDrafts ? {} : { status: 'published' },
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: rows, pagination: { limit, offset } });
  } catch (error) { next(error); }
});

router.get('/:id', optionalAuthenticate, async (req, res, next) => {
  try {
    const base = await loadCourse(req.params.id);
    if (!base) return res.status(404).json({ success: false, message: 'Course not found' });
    if (base.status !== 'published' && req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'This course is not published' });
    }

    const loaded = await loadStructure(base.id);
    const course = loaded.course;
    const progressRows = req.user?.sub
      ? await prisma.userStepProgress.findMany({ where: { userId: req.user.sub, courseStep: { courseId: course.id } } })
      : [];
    const completed = new Set(progressRows.filter(row => row.status === 'completed').map(row => row.courseStepId));

    let unlocked = true;
    const itemsById = {};
    for (const item of loaded.flatItems) {
      const isUnlocked = course.accessMode === 'free' || unlocked;
      itemsById[item.id] = { ...item, unlocked: isUnlocked, completed: completed.has(item.id) };
      if (course.accessMode === 'sequential' && !completed.has(item.id)) unlocked = false;
    }

    const sections = course.sections.map(section => ({
      id: section.id,
      courseId: section.courseId,
      title: section.title,
      description: section.description,
      position: section.position,
      items: section.items.map(step => itemsById[step.id]),
    }));

    let courseProgress = null;
    let grades = [];
    if (req.user?.sub) {
      courseProgress = await prisma.userCourseProgress.findUnique({
        where: { userId_courseId: { userId: req.user.sub, courseId: course.id } },
      });
      const testIds = course.testLinks.map(link => link.testId);
      const attempts = testIds.length ? await prisma.testAttempt.findMany({
        where: { userId: req.user.sub, testId: { in: testIds }, status: 'submitted' },
        orderBy: { submittedAt: 'desc' },
        include: { test: true },
      }) : [];
      const latestByTest = new Map();
      for (const attempt of attempts) if (!latestByTest.has(attempt.testId)) latestByTest.set(attempt.testId, attempt);
      grades = course.testLinks.map(link => {
        const attempt = latestByTest.get(link.testId);
        const max = attempt?.totalPossibleScore ? Number(attempt.totalPossibleScore) : (link.test.questions?.reduce((sum, q) => sum + q.points, 0) || 0);
        const score = attempt ? Number(attempt.finalScore || 0) : null;
        return { testId: link.testId, title: link.test.title, completed: Boolean(attempt), score, maxPossibleScore: max };
      });

      const total = loaded.flatItems.length;
      const done = loaded.flatItems.filter(item => completed.has(item.id)).length;
      const percentage = total ? Math.round(done * 100 / total) : 0;
      courseProgress = await prisma.userCourseProgress.upsert({
        where: { userId_courseId: { userId: req.user.sub, courseId: course.id } },
        update: { completionPercentage: percentage, status: percentage === 100 && total ? 'completed' : done ? 'in_progress' : 'not_started' },
        create: { userId: req.user.sub, courseId: course.id, completionPercentage: percentage, status: percentage === 100 && total ? 'completed' : done ? 'in_progress' : 'not_started' },
      });
    }

    res.json({ success: true, data: { ...course, sections, testLinks: undefined, tests: course.testLinks.map(link => link.test), progress: courseProgress, completedItemCount: completed.size, totalItemCount: loaded.flatItems.length, grades } });
  } catch (error) { next(error); }
});

async function saveStructure(tx, courseId, sections, testIds) {
  await tx.courseStep.deleteMany({ where: { courseId } });
  await tx.courseSection.deleteMany({ where: { courseId } });
  await tx.courseTest.deleteMany({ where: { courseId } });

  const validTestIds = [...new Set(testIds || [])];
  for (const testId of validTestIds) {
    if (await tx.test.findUnique({ where: { id: testId }, select: { id: true } })) {
      await tx.courseTest.create({ data: { courseId, testId } });
    }
  }

  let globalPosition = 0;
  for (let sectionIndex = 0; sectionIndex < (sections || []).length; sectionIndex++) {
    const source = sections[sectionIndex];
    const section = await tx.courseSection.create({ data: { courseId, title: String(source.title || `Section ${sectionIndex + 1}`).slice(0, 255), description: source.description || null, position: sectionIndex } });
    for (let itemIndex = 0; itemIndex < (source.items || []).length; itemIndex++) {
      const item = source.items[itemIndex];
      const stepType = ['post', 'test'].includes(item.stepType) ? item.stepType : null;
      if (!stepType) continue;
      const data = { courseId, sectionId: section.id, stepNumber: globalPosition++, stepType };
      if (stepType === 'post') data.postId = item.postId;
      if (stepType === 'test') data.testId = item.testId;
      const step = await tx.courseStep.create({ data });
      if (stepType === 'post' && item.postId) {
        await tx.post.update({ where: { id: item.postId }, data: { courseId, visibility: 'course' } });
      }
      if (stepType === 'test' && item.testId) {
        await tx.courseTest.upsert({ where: { courseId_testId: { courseId, testId: item.testId } }, update: {}, create: { courseId, testId: item.testId } });
      }
    }
  }
}

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.title?.trim()) return res.status(400).json({ success: false, message: 'Title is required' });
    if (body.level !== undefined && !isValidLevel(body.level)) return res.status(400).json({ success: false, message: 'level must be an integer from 1 to 8' });
    const skillTargets = normalizeCourseSkillTargets(body.skillTargets, body.level || 1);
    const slug = body.slug?.trim() ? await uniqueCourseSlug(body.slug.trim()) : await uniqueCourseSlug(body.title.trim());
    const course = await prisma.$transaction(async tx => {
      const created = await tx.course.create({ data: { title: body.title.trim(), slug, description: body.description || null, imageUrl: body.imageUrl || null, level: body.level || 1, status: body.status === 'published' ? 'published' : 'draft', accessMode: body.accessMode === 'free' ? 'free' : 'sequential', createdBy: req.user.sub } });
      await saveStructure(tx, created.id, body.sections || [], body.testIds || []);
      await saveCourseSkillTargets(tx, created.id, skillTargets);
      return created;
    });
    res.status(201).json({ success: true, data: course });
  } catch (error) { next(error); }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.course.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Course not found' });
    const body = req.body || {};
    if (body.level !== undefined && !isValidLevel(body.level)) return res.status(400).json({ success: false, message: 'level must be an integer from 1 to 8' });
    const skillTargets = normalizeCourseSkillTargets(body.skillTargets, body.level || existing.level);
    const title = body.title?.trim() || existing.title;
    const slug = body.slug?.trim() && body.slug.trim() !== existing.slug ? await uniqueCourseSlug(body.slug.trim(), existing.id) : existing.slug;
    await prisma.$transaction(async tx => {
      await tx.course.update({ where: { id: existing.id }, data: { title, slug, description: body.description ?? existing.description, imageUrl: body.imageUrl === undefined ? existing.imageUrl : body.imageUrl, level: body.level ?? existing.level, status: body.status === 'draft' || body.status === 'published' ? body.status : existing.status, accessMode: body.accessMode === 'free' || body.accessMode === 'sequential' ? body.accessMode : existing.accessMode } });
      await saveCourseSkillTargets(tx, existing.id, skillTargets);
      if (Array.isArray(body.sections)) await saveStructure(tx, existing.id, body.sections, body.testIds || []);
      else if (Array.isArray(body.testIds)) {
        await tx.courseTest.deleteMany({ where: { courseId: existing.id } });
        for (const testId of [...new Set(body.testIds)]) await tx.courseTest.create({ data: { courseId: existing.id, testId } }).catch(() => undefined);
      }
    });
    const saved = await loadStructure(existing.id);
    res.json({ success: true, data: saved.course });
  } catch (error) { next(error); }
});

router.patch('/:id', authenticate, requireAdmin, async (req, res, next) => {
  req.method = 'PUT';
  router.handle(req, res, next);
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const deleted = await prisma.course.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: deleted });
  } catch (error) { next(error); }
});

router.post('/:id/items/:itemId/complete', authenticate, async (req, res, next) => {
  try {
    const course = await prisma.course.findUnique({ where: { id: req.params.id } });
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (course.status !== 'published' && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Course is not published' });

    const loaded = await loadStructure(course.id);
    const item = loaded.flatItems.find(candidate => candidate.id === req.params.itemId);
    if (!item) return res.status(404).json({ success: false, message: 'Learning item not found in course' });

    const progressRows = await prisma.userStepProgress.findMany({ where: { userId: req.user.sub, courseStep: { courseId: course.id } } });
    const completed = new Set(progressRows.filter(row => row.status === 'completed').map(row => row.courseStepId));
    if (course.accessMode === 'sequential') {
      for (const candidate of loaded.flatItems) {
        if (candidate.id === item.id) break;
        if (!completed.has(candidate.id)) return res.status(403).json({ success: false, message: 'This learning item is locked' });
      }
    }

    if (item.stepType === 'test') {
      const submitted = await prisma.testAttempt.findFirst({ where: { testId: item.testId, userId: req.user.sub, status: 'submitted' }, orderBy: { submittedAt: 'desc' } });
      if (!submitted) return res.status(409).json({ success: false, message: 'Submit the test before completing this item' });
    }

    await prisma.$transaction(async tx => {
      await tx.userStepProgress.upsert({
        where: { userId_courseStepId: { userId: req.user.sub, courseStepId: item.id } },
        update: { status: 'completed' },
        create: { userId: req.user.sub, courseStepId: item.id, status: 'completed' },
      });
      const all = await tx.userStepProgress.findMany({ where: { userId: req.user.sub, courseStep: { courseId: course.id } } });
      const done = all.filter(row => row.status === 'completed').length;
      const percentage = loaded.flatItems.length ? Math.round(done * 100 / loaded.flatItems.length) : 0;
      await tx.userCourseProgress.upsert({
        where: { userId_courseId: { userId: req.user.sub, courseId: course.id } },
        update: { completionPercentage: percentage, status: percentage === 100 && loaded.flatItems.length ? 'completed' : done ? 'in_progress' : 'not_started' },
        create: { userId: req.user.sub, courseId: course.id, completionPercentage: percentage, status: percentage === 100 && loaded.flatItems.length ? 'completed' : done ? 'in_progress' : 'not_started' },
      });
      if (percentage === 100 && loaded.flatItems.length > 0) {
        await awardCourseCompletion(tx, req.user.sub, course);
      }
    });

    const currentIndex = loaded.flatItems.findIndex(candidate => candidate.id === item.id);
    const nextItem = course.accessMode === 'free' ? loaded.flatItems[currentIndex + 1] : loaded.flatItems[currentIndex + 1];
    res.json({ success: true, data: { completedItemId: item.id, nextItem: nextItem || null } });
  } catch (error) { next(error); }
});

module.exports = router;