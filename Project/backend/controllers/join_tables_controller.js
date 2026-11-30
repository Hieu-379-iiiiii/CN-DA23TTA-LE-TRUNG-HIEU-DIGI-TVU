const prisma = require('../lib/prisma');

const PRISMA_ERROR_MAP = {
  P2002: { status: 409, message: 'Relationship already exists' },
  P2003: { status: 400, message: 'Related record does not exist' },
  P2025: { status: 404, message: 'Relationship not found' },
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

function asyncHandler(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (error) {
      if (error.status) {
        return res.status(error.status).json({
          success: false,
          message: error.message,
        });
      }

      const mappedError = PRISMA_ERROR_MAP[error.code];
      if (mappedError) {
        return res.status(mappedError.status).json({
          success: false,
          message: mappedError.message,
        });
      }

      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };
}

exports.postTags = {
  getAll: asyncHandler(async (req, res) => {
    const { take, skip, limit, offset } = getPagination(req);

    const rows = await prisma.postTag.findMany({
      take,
      skip,
      orderBy: [{ postId: 'asc' }, { tagId: 'asc' }],
    });

    res.json({
      success: true,
      data: rows,
      pagination: { limit, offset },
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const { postId, tagId } = req.params;

    const row = await prisma.postTag.findUnique({
      where: {
        postId_tagId: { postId, tagId },
      },
    });

    if (!row) {
      return res.status(404).json({
        success: false,
        message: 'Relationship not found',
      });
    }

    res.json({ success: true, data: row });
  }),

  create: asyncHandler(async (req, res) => {
    const { postId, tagId } = req.body;

    if (!postId || !tagId) {
      return res.status(400).json({
        success: false,
        message: 'postId and tagId are required',
      });
    }

    const row = await prisma.postTag.create({
      data: { postId, tagId },
    });

    res.status(201).json({ success: true, data: row });
  }),

  remove: asyncHandler(async (req, res) => {
    const { postId, tagId } = req.params;

    const row = await prisma.postTag.delete({
      where: {
        postId_tagId: { postId, tagId },
      },
    });

    res.json({ success: true, data: row });
  }),
};

exports.seriesPosts = {
  getAll: asyncHandler(async (req, res) => {
    const { take, skip, limit, offset } = getPagination(req);

    const rows = await prisma.seriesPost.findMany({
      take,
      skip,
      orderBy: [{ seriesId: 'asc' }, { stepNumber: 'asc' }],
    });

    res.json({
      success: true,
      data: rows,
      pagination: { limit, offset },
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const { seriesId, postId } = req.params;

    const row = await prisma.seriesPost.findUnique({
      where: {
        seriesId_postId: { seriesId, postId },
      },
    });

    if (!row) {
      return res.status(404).json({
        success: false,
        message: 'Relationship not found',
      });
    }

    res.json({ success: true, data: row });
  }),

  create: asyncHandler(async (req, res) => {
    const { seriesId, postId, stepNumber } = req.body;

    if (!seriesId || !postId || stepNumber === undefined) {
      return res.status(400).json({
        success: false,
        message: 'seriesId, postId and stepNumber are required',
      });
    }

    const row = await prisma.seriesPost.create({
      data: {
        seriesId,
        postId,
        stepNumber: Number(stepNumber),
      },
    });

    res.status(201).json({ success: true, data: row });
  }),

  update: asyncHandler(async (req, res) => {
    const { seriesId, postId } = req.params;
    const { stepNumber } = req.body;

    if (stepNumber === undefined) {
      return res.status(400).json({
        success: false,
        message: 'stepNumber is required',
      });
    }

    const row = await prisma.seriesPost.update({
      where: {
        seriesId_postId: { seriesId, postId },
      },
      data: {
        stepNumber: Number(stepNumber),
      },
    });

    res.json({ success: true, data: row });
  }),

  remove: asyncHandler(async (req, res) => {
    const { seriesId, postId } = req.params;

    const row = await prisma.seriesPost.delete({
      where: {
        seriesId_postId: { seriesId, postId },
      },
    });

    res.json({ success: true, data: row });
  }),
};
