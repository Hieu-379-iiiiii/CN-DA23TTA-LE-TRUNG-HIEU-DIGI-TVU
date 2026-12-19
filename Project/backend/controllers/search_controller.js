const prisma = require('../lib/prisma');
const { bm25Rank, normalizeText } = require('../lib/bm25_search');

const SEARCH_FIELDS = {
  post: ['title', 'slug', 'content'],
  course: ['title', 'slug', 'description'],
  skill: ['name', 'description'],
  series: ['title', 'slug', 'description'],
  test: ['title'],
};

const VECTOR_SIZE = 24;
const TYPE_ALIASES = { 'skill-tree': 'skillTree', skill_tree: 'skillTree', tree: 'skillTree' };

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

function parseLevelRange(req) {
  const min = normalizeQuery(req.query.levelMin || req.query.minLevel);
  const max = normalizeQuery(req.query.levelMax || req.query.maxLevel);
  const legacyMinimum = { beginner: 1, intermediate: 3, advanced: 5, expert: 7 };
  const legacyMaximum = { beginner: 2, intermediate: 4, advanced: 6, expert: 8 };
  const parse = (value, isMinimum) => {
    if (!value) return undefined;
    const text = value.toLowerCase();
    if (Object.hasOwn(legacyMinimum, text)) return isMinimum ? legacyMinimum[text] : legacyMaximum[text];
    const level = Number(text);
    return Number.isInteger(level) && level >= 1 && level <= 8 ? level : null;
  };
  const minimum = min ? parse(min, true) : 1;
  const maximum = max ? parse(max, false) : 8;
  if (minimum === null || maximum === null || minimum > maximum) {
    const error = new Error('levelMin and levelMax must be from 1 to 8, with minimum <= maximum');
    error.status = 400;
    throw error;
  }
  return { minimum, maximum, enabled: Boolean(min || max) };
}

function getType(req, forcedType) {
  const value = forcedType || normalizeQuery(req.query.type) || 'all';
  const type = TYPE_ALIASES[value] || value;
  if (!['all', 'post', 'course', 'series', 'skillTree'].includes(type)) {
    const error = new Error('type must be post, course, series, or skillTree');
    error.status = 400;
    throw error;
  }
  return type;
}

function buildSkillTree(skills) {
  const byId = new Map(skills.map(skill => [skill.id, skill]));
  const children = new Map();
  skills.forEach(skill => {
    if (!skill.parentId) return;
    const siblings = children.get(skill.parentId) || [];
    siblings.push(skill.id);
    children.set(skill.parentId, siblings);
  });
  const descendants = new Map();
  function collect(id, visiting = new Set()) {
    if (descendants.has(id)) return descendants.get(id);
    if (visiting.has(id) || !byId.has(id)) return [];
    const next = new Set(visiting).add(id);
    const childIds = children.get(id) || [];
    const result = [id, ...childIds.flatMap(childId => collect(childId, next))];
    descendants.set(id, result);
    return result;
  }
  skills.forEach(skill => collect(skill.id));

  const leaves = skills.filter(skill => !(children.get(skill.id) || []).length)
    .sort((left, right) => (byId.get(left.parentId)?.position ?? 0) - (byId.get(right.parentId)?.position ?? 0)
      || left.position - right.position || left.id.localeCompare(right.id))
    .slice(0, VECTOR_SIZE);
  return { byId, children, descendants, leaves };
}

function resolveSkillFilter(req, skills, skillTree) {
  const rawValues = [req.query.subskill, req.query.skill]
    .flatMap(value => typeof value === 'string' ? value.split(',') : [])
    .map(value => value.trim())
    .filter(Boolean);
  const sector = normalizeQuery(req.query.sector);
  if (!rawValues.length && !sector) return null;

  const selectedIds = new Set();
  for (const value of rawValues) {
    const normalized = normalizeText(value);
    const found = skills.filter(skill => skill.id === value || skill.code === value || normalizeText(skill.name) === normalized);
    found.forEach(skill => (skillTree.descendants.get(skill.id) || [skill.id]).forEach(id => selectedIds.add(id)));
  }
  if (sector) {
    skills.filter(skill => skill.sector === sector).forEach(skill => {
      (skillTree.descendants.get(skill.id) || [skill.id]).forEach(id => selectedIds.add(id));
    });
  }
  return selectedIds;
}

function cosine(left, right) {
  if (!left?.length || !right?.length) return 0;
  const dot = left.reduce((sum, value, index) => sum + value * (right[index] || 0), 0);
  const leftNorm = Math.sqrt(left.reduce((sum, value) => sum + value * value, 0));
  const rightNorm = Math.sqrt(right.reduce((sum, value) => sum + value * value, 0));
  return leftNorm && rightNorm ? Math.max(0, dot / (leftNorm * rightNorm)) : 0;
}

function normalizeVector(vector) {
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return norm ? vector.map(value => value / norm) : vector;
}

async function getRerankProfile(userId, skillTree) {
  if (!userId) return null;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { unit: { select: { biasVector: true } } },
  });
  if (!user) return null;

  const leafIds = skillTree.leaves.map(skill => skill.id);
  const progress = await prisma.userSkillProgress.findMany({
    where: { userId, skillId: { in: leafIds } },
    select: { skillId: true, progress: true },
  });
  const progressById = new Map(progress.map(row => [row.skillId, Math.max(0, Math.min(100, Number(row.progress) || 0)) / 100]));
  const skills = normalizeVector(leafIds.map(id => progressById.get(id) || 0));
  const hasSkills = skills.some(Boolean);
  const unitBias = Array.isArray(user.unit?.biasVector) && user.unit.biasVector.length === VECTOR_SIZE
    ? normalizeVector(user.unit.biasVector.map(value => Math.max(0, Number(value) || 0)))
    : null;
  return { skills: hasSkills ? skills : null, unitBias: unitBias?.some(Boolean) ? unitBias : null };
}

function getDocumentVector(skillIds, skillTree) {
  const vector = Array(VECTOR_SIZE).fill(0);
  const leafIndex = new Map(skillTree.leaves.map((skill, index) => [skill.id, index]));
  for (const skillId of skillIds) {
    for (const leafId of skillTree.descendants.get(skillId) || [skillId]) {
      const index = leafIndex.get(leafId);
      if (index !== undefined) vector[index] = 1;
    }
  }
  return normalizeVector(vector);
}

function getBoost(document, profile, skillTree) {
  if (!profile || (!profile.skills && !profile.unitBias)) return 0;
  const target = getDocumentVector(document.skillIds, skillTree);
  const schoolMatch = profile.unitBias ? cosine(profile.unitBias, target) : 0;
  const skillMatch = profile.skills ? cosine(profile.skills, target) : 0;
  return Math.min(0.08, (schoolMatch * 0.03) + (skillMatch * 0.05));
}

function getIndexedDocuments({ posts, courses, series, skillTrees }) {
  const documents = [];
  posts.forEach(row => {
    const tags = row.tags.map(item => item.tag).filter(Boolean);
    const { skillTargets, tags: _postTags, ...content } = row;
    documents.push({
      type: 'post', item: { ...content, tags }, skillIds: skillTargets.map(target => target.skillId),
      levels: [row.level], sortDate: row.createdAt,
      searchFields: { title: row.title, tags: tags.map(tag => tag.name).join(' '), body: row.content, slug: row.slug },
    });
  });
  courses.forEach(row => {
    const { skillTargets, ...content } = row;
    documents.push({
      type: 'course', item: content, skillIds: skillTargets.map(target => target.skillId), levels: [row.level], sortDate: row.createdAt,
      searchFields: { title: row.title, summary: row.description, slug: row.slug },
    });
  });
  series.forEach(row => documents.push({
    type: 'series', item: (({ posts: _posts, skillTargets, ...content }) => content)(row), skillIds: row.skillTargets.map(target => target.skillId),
    levels: row.posts.map(entry => entry.post?.level).filter(Boolean), sortDate: row.createdAt,
    searchFields: { title: row.title, summary: row.description, slug: row.slug },
  }));
  skillTrees.forEach(row => {
    const skills = row.skills.map(entry => entry.skill).filter(Boolean);
    const skillIds = [...new Set([...skills.map(skill => skill.id), ...row.nodes.map(node => node.skillId)])];
    documents.push({
      type: 'skillTree', item: { id: row.id, title: row.title, description: row.description }, skillIds,
      levels: row.nodes.flatMap(node => [node.targetCourse?.level, node.targetPost?.level]).filter(Boolean), sortDate: null,
      searchFields: {
        title: row.title,
        tags: [...skills.map(skill => skill.name), ...row.nodes.map(node => node.skill?.name).filter(Boolean)].join(' '),
        summary: row.description,
      },
    });
  });
  return documents;
}

async function loadSearchDocuments() {
  const skillRelation = { select: { skillId: true } };
  const [posts, courses, series, skillTrees, skills] = await Promise.all([
    prisma.post.findMany({
      where: { visibility: { not: 'course' } },
      select: {
        id: true, title: true, slug: true, content: true, imageUrl: true, level: true, createdAt: true,
        tags: { select: { tag: { select: { id: true, name: true, slug: true } } } }, skillTargets: skillRelation,
      },
    }),
    prisma.course.findMany({
      where: { status: 'published' },
      select: { id: true, title: true, slug: true, description: true, imageUrl: true, level: true, createdAt: true, skillTargets: skillRelation },
    }),
    prisma.series.findMany({
      select: {
        id: true, title: true, slug: true, description: true, imageUrl: true, createdAt: true,
        posts: { select: { post: { select: { level: true } } } }, skillTargets: skillRelation,
      },
    }),
    prisma.skillTree.findMany({
      select: {
        id: true, title: true, description: true,
        skills: { select: { skill: { select: { id: true, name: true } } } },
        nodes: { select: {
          skillId: true, skill: { select: { name: true } },
          targetCourse: { select: { level: true } }, targetPost: { select: { level: true } },
        } },
      },
    }),
    prisma.skill.findMany({ select: { id: true, code: true, name: true, sector: true, parentId: true, position: true } }),
  ]);
  return { documents: getIndexedDocuments({ posts, courses, series, skillTrees }), skills };
}

function filterDocuments(documents, { type, selectedSkillIds, levelRange }) {
  return documents.filter(document => {
    if (type !== 'all' && document.type !== type) return false;
    if (selectedSkillIds && !document.skillIds.some(id => selectedSkillIds.has(id))) return false;
    if (levelRange.enabled) {
      const documentLevels = document.levels.map(Number).filter(level => Number.isInteger(level) && level >= 1 && level <= 8);
      if (!documentLevels.some(level => level >= levelRange.minimum && level <= levelRange.maximum)) return false;
    }
    return true;
  });
}

async function runRankedSearch(req, forcedType) {
  const { take, skip, limit, offset } = getPagination(req);
  const query = normalizeQuery(req.query.q);
  const type = getType(req, forcedType);
  const levelRange = parseLevelRange(req);
  const rerank = ['1', 'true', 'on'].includes(String(req.query.rerank || '').toLowerCase());
  const { documents, skills } = await loadSearchDocuments();
  const skillTree = buildSkillTree(skills);
  const selectedSkillIds = resolveSkillFilter(req, skills, skillTree);
  const hasFilters = Boolean(selectedSkillIds || levelRange.enabled || (req.query.type && type !== 'all'));
  if (!query && !hasFilters) {
    const error = new Error('Search query q or a search filter is required');
    error.status = 400;
    throw error;
  }

  const profile = rerank ? await getRerankProfile(req.user?.sub, skillTree) : null;
  const ranked = bm25Rank(documents, query || '')
    .filter(document => !query || document.bm25Score > 0)
    .map(document => {
      const boost = rerank ? getBoost(document, profile, skillTree) : 0;
      return { ...document, rerankBoost: boost, searchScore: document.bm25Score * (1 + boost) };
    });
  const filtered = filterDocuments(ranked, { type, selectedSkillIds, levelRange });
  filtered.sort((left, right) => right.searchScore - left.searchScore
    || new Date(right.sortDate || 0).getTime() - new Date(left.sortDate || 0).getTime());

  const grouped = { posts: [], courses: [], series: [], skillTrees: [] };
  const totals = { posts: 0, courses: 0, series: 0, skillTrees: 0 };
  const keyByType = { post: 'posts', course: 'courses', series: 'series', skillTree: 'skillTrees' };
  for (const document of filtered) {
    const key = keyByType[document.type];
    const index = totals[key]++;
    if (index < skip || index >= skip + take) continue;
    const { searchFields, skillIds, levels, sortDate, ...publicDocument } = document;
    grouped[key].push({
      ...publicDocument.item,
      bm25Score: Number(document.bm25Score.toFixed(6)),
      searchScore: Number(document.searchScore.toFixed(6)),
      ...(rerank ? { rerankBoost: Number(document.rerankBoost.toFixed(4)) } : {}),
    });
  }
  return { grouped, totals, pagination: { limit, offset }, reranked: rerank && Boolean(profile) };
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

exports.searchAll = async (req, res) => {
  try {
    const result = await runRankedSearch(req);
    res.json({
      success: true,
      data: result.grouped,
      totals: result.totals,
      pagination: result.pagination,
      meta: { algorithm: 'bm25', reranked: result.reranked },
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

    if (!newest && ['post', 'course', 'series'].includes(modelName)) {
      const result = await runRankedSearch(req, modelName);
      const key = { post: 'posts', course: 'courses', series: 'series' }[modelName];
      return res.json({
        success: true,
        data: result.grouped[key],
        total: result.totals[key],
        pagination: result.pagination,
        meta: { algorithm: 'bm25', reranked: result.reranked },
      });
    }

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
