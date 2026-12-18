const prisma = require('../lib/prisma');

const SEARCH_FIELDS = {
  post: ['title', 'slug', 'content'],
  course: ['title', 'slug', 'description'],
  skill: ['name', 'description'],
  series: ['title', 'slug', 'description'],
  test: ['title'],
};

function getPagination(req) {
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);

  const isValidLimit = Number.isInteger(limit) && limit >= 1 && limit <= 100;
  const isValidOffset = Number.isInteger(offset) && offset >= 0;

  if (!isValidLimit || !isValidOffset) {
    const error = new Error('limit must be from 1 to 100 and offset must be non-negative');
    error.status = 400;
    throw error;
  }

  return {
    take: limit,
    skip: offset,
    limit,
    offset,
  };
}

function sendError(res, error) {
  const status = error.status || 500;
  return res.status(status).json({
    success: false,
    message: error.message,
  });
}

function normalizeQuery(query) {
  if (typeof query !== 'string') {
    return undefined;
  }

  const trimmed = query.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function buildSearchWhere(fields, query) {
  if (!query) {
    return {};
  }

  return {
    OR: fields.map((field) => ({
      [field]: { contains: query, mode: 'insensitive' },
    })),
  };
}

async function getSkillTagTargets(req) {
  const skillParam = normalizeQuery(req.query.skill);
  const sector = normalizeQuery(req.query.sector);

  if (!skillParam && !sector) return null;

  const skillValues = skillParam ? skillParam.split(',').map(value => value.trim()).filter(Boolean) : [];
  const skills = await prisma.skill.findMany({
    where: skillValues.length
      ? {
          OR: [
            { id: { in: skillValues } },
            { code: { in: skillValues } },
            { name: { in: skillValues } },
          ],
        }
      : sector
        ? { sector }
        : { id: '__never__' },
    select: { id: true, children: { select: { id: true } } },
  });

  const skillIds = new Set();
  skills.forEach(skill => {
    skillIds.add(skill.id);
    skill.children.forEach(child => skillIds.add(child.id));
  });

  if (!skillIds.size) return { courseIds: [], postIds: [] };

  const nodes = await prisma.skillTreeNode.findMany({
    where: { skillId: { in: [...skillIds] } },
    select: {
      targetCourseId: true,
      targetPostId: true,
      contents: { select: { contentType: true, contentId: true } },
    },
  });

  const courseIds = new Set();
  const postIds = new Set();
  nodes.forEach(node => {
    if (node.targetCourseId) courseIds.add(node.targetCourseId);
    if (node.targetPostId) postIds.add(node.targetPostId);
    node.contents.forEach(content => {
      if (content.contentType === 'post') postIds.add(content.contentId);
    });
  });

  return { courseIds: [...courseIds], postIds: [...postIds] };
}

exports.searchAll = async (req, res) => {
  try {
    const query = normalizeQuery(req.query.q);

    if (!query && !normalizeQuery(req.query.skill) && !normalizeQuery(req.query.sector)) {
      return res.status(400).json({
        success: false,
        message: 'Search query q, skill, or sector is required',
      });
    }

    const { take, skip, limit, offset } = getPagination(req);

    const postWhere = { ...buildSearchWhere(SEARCH_FIELDS.post, query), visibility: { not: 'course' } };
    const courseWhere = { ...buildSearchWhere(SEARCH_FIELDS.course, query), status: 'published' };
    const targets = await getSkillTagTargets(req);
    if (targets) {
      courseWhere.id = { in: targets.courseIds };
      postWhere.id = { in: targets.postIds };
    }

    const [posts, courses, series] = await Promise.all([
      prisma.post.findMany({
        where: postWhere,
        take,
        skip,
      }),
      prisma.course.findMany({
        where: courseWhere,
        take,
        skip,
      }),
      prisma.series.findMany({
        where: buildSearchWhere(SEARCH_FIELDS.series, query),
        take,
        skip,
      }),
    ]);

    res.json({
      success: true,
      data: { posts, courses, series },
      pagination: { limit, offset },
    });
  } catch (error) {
    sendError(res, error);
  }
};

async function searchModel(req, res, modelName, { newest = false } = {}) {
  try {
    const { take, skip, limit, offset } = getPagination(req);
    const query = normalizeQuery(req.query.q);
    const fields = SEARCH_FIELDS[modelName];

    const searchWhere = buildSearchWhere(fields, query);
    if (modelName === 'post') searchWhere.visibility = { not: 'course' };
    if (modelName === 'course') searchWhere.status = 'published';

    if ((modelName === 'course' || modelName === 'post') && (normalizeQuery(req.query.skill) || normalizeQuery(req.query.sector))) {
      const targets = await getSkillTagTargets(req);
      if (modelName === 'course') searchWhere.id = { in: targets.courseIds };
      if (modelName === 'post') searchWhere.id = { in: targets.postIds };
    }

    const rows = await prisma[modelName].findMany({
      where: searchWhere,
      orderBy: newest ? { createdAt: 'desc' } : { id: 'asc' },
      take,
      skip,
    });

    res.json({
      success: true,
      data: rows,
      pagination: { limit, offset },
    });
  } catch (error) {
    sendError(res, error);
  }
}

exports.searchPosts = (req, res) => searchModel(req, res, 'post');
exports.newestPosts = (req, res) => searchModel(req, res, 'post', { newest: true });

exports.searchCourses = (req, res) => searchModel(req, res, 'course');
exports.newestCourses = (req, res) => searchModel(req, res, 'course', { newest: true });

exports.searchSkills = (req, res) => searchModel(req, res, 'skill');
exports.searchSeries = (req, res) => searchModel(req, res, 'series');
exports.searchTests = (req, res) => searchModel(req, res, 'test');
exports.newestSeries = (req, res) => searchModel(req, res, 'series', { newest: true });
