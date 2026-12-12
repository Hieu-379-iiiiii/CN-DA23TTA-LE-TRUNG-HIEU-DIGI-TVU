const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { asyncHandler, sendError, pagination } = require('../controllers/controller_factory');

const router = express.Router();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 240) || 'bai-viet';
}

async function uniquePostSlug(title, excludeId) {
  const base = slugify(title);
  let candidate = base;
  let suffix = 2;

  while (true) {
    const existing = await prisma.post.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!existing || (excludeId && existing.id === excludeId)) return candidate;
    candidate = `${base}-${suffix++}`;
  }
}

async function uniqueTagSlug(name) {
  const base = slugify(name).slice(0, 45);
  let candidate = base;
  let suffix = 2;
  while (await prisma.tag.findUnique({ where: { slug: candidate } })) {
    candidate = `${base}-${suffix++}`;
  }
  return candidate;
}

function flattenPost(post) {
  if (!post) return post;
  return {
    ...post,
    tags: (post.tags || []).map(item => item.tag).filter(Boolean),
  };
}

router.get('/', asyncHandler(async (req, res) => {
  const page = pagination(req);
  const rows = await prisma.post.findMany({
    take: page.take,
    skip: page.skip,
    orderBy: { createdAt: 'desc' },
    include: { tags: { include: { tag: true } } },
  });
  res.json({ success: true, data: rows.map(flattenPost), pagination: { limit: page.limit, offset: page.offset } });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const identifier = req.params.id;
  const post = UUID_RE.test(identifier)
    ? await prisma.post.findUnique({
        where: { id: identifier },
        include: { tags: { include: { tag: true } } },
      })
    : await prisma.post.findUnique({
        where: { slug: identifier },
        include: { tags: { include: { tag: true } } },
      });
  if (!post) {
    const error = new Error('Record not found');
    error.status = 404;
    throw error;
  }
  res.json({ success: true, data: flattenPost(post) });
}));

async function syncTags(tx, postId, tagNames) {
  // Remove duplicates, trim whitespace, filter out empty strings, and limit to 10 tags
  // Use a Set to ensure uniqueness
  // The fuck did i just do
  const names = [...new Set((tagNames || []).map(name => String(name).trim()).filter(Boolean))].slice(0, 10);

  await tx.postTag.deleteMany({ where: { postId } });

  for (const name of names) {
    let tag = await tx.tag.findFirst({ where: { name } });
    if (!tag) {
      tag = await tx.tag.create({ data: { name: name.slice(0, 50), slug: await uniqueTagSlug(name) } });
    }
    await tx.postTag.create({ data: { postId, tagId: tag.id } });
  }
}

router.post('/', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { title, content, imageUrl, authorId, tagNames } = req.body || {};
  if (!title?.trim() || !content?.trim()) {
    const error = new Error('Title and content are required');
    error.status = 400;
    throw error;
  }

  const post = await prisma.$transaction(async tx => {
    const slug = await uniquePostSlug(title.trim());
    const created = await tx.post.create({
      data: { title: title.trim(), slug, content, imageUrl: imageUrl || undefined, authorId: authorId || undefined },
    });
    await syncTags(tx, created.id, tagNames);
    return created;
  });

  res.status(201).json({ success: true, data: post });
}));

router.put('/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  if (!UUID_RE.test(req.params.id)) {
    const error = new Error('Invalid UUID id');
    error.status = 400;
    throw error;
  }

  const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    const error = new Error('Record not found');
    error.status = 404;
    throw error;
  }

  const title = req.body.title?.trim() || existing.title;
  const content = req.body.content ?? existing.content;
  const imageUrl = req.body.imageUrl === undefined ? existing.imageUrl : req.body.imageUrl;
  const authorId = req.body.authorId === undefined ? existing.authorId : req.body.authorId;
  const slug = title !== existing.title ? await uniquePostSlug(title, existing.id) : existing.slug;

  const post = await prisma.$transaction(async tx => {
    const updated = await tx.post.update({
      where: { id: existing.id },
      data: { title, slug, content, imageUrl, authorId },
    });
    if (Array.isArray(req.body.tagNames)) await syncTags(tx, updated.id, req.body.tagNames);
    return updated;
  });

  res.json({ success: true, data: post });
}));

router.patch('/:id', authenticate, requireAdmin, (req, res, next) => {
  req.method = 'PUT';
  router.handle(req, res, next);
});

router.delete('/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  if (!UUID_RE.test(req.params.id)) {
    const error = new Error('Invalid UUID id');
    error.status = 400;
    throw error;
  }
  const post = await prisma.post.delete({ where: { id: req.params.id } });
  res.json({ success: true, data: post });
}));

module.exports = router;