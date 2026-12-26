const prisma = require('../lib/prisma');
const { readPagination, httpError, asyncHandler, isUuid } = require('../lib/http');

function createController(modelName, options = {}) {
  const model = prisma[modelName];
  if (!model) throw new Error(`Unknown Prisma model: ${modelName}`);

  function findByIdentifier(identifier) {
    if (isUuid(identifier)) {
      return model.findUnique({ where: { id: identifier } });
    }

    if (options.slugLookup) {
      return model.findUnique({ where: { slug: identifier } });
    }

    return null;
  }

  return {
    getAll: asyncHandler(async (req, res) => {
      const page = readPagination(req);
      const canSortById = options.orderFields?.includes(req.query.orderBy);
      const order = String(req.query.order).toUpperCase() === 'DESC' ? 'desc' : 'asc';
      const orderBy = canSortById
        ? { [req.query.orderBy]: order }
        : options.defaultOrder || { id: 'asc' };

      const rows = await model.findMany({
        take: page.take,
        skip: page.skip,
        orderBy,
      });

      res.json({
        success: true,
        data: rows,
        pagination: { limit: page.limit, offset: page.offset },
      });
    }),

    getById: asyncHandler(async (req, res) => {
      const row = await findByIdentifier(req.params.id);
      if (!row) throw httpError(404, 'Record not found');
      res.json({ success: true, data: row });
    }),

    create: asyncHandler(async (req, res) => {
      if (!req.body || typeof req.body !== 'object' || Object.keys(req.body).length === 0) {
        throw httpError(400, 'Request data is required');
      }

      const row = await model.create({ data: req.body });
      res.status(201).json({ success: true, data: row });
    }),

    update: asyncHandler(async (req, res) => {
      if (!isUuid(req.params.id)) throw httpError(400, 'Invalid UUID id');
      if (!req.body || typeof req.body !== 'object' || Object.keys(req.body).length === 0) {
        throw httpError(400, 'Request data is required');
      }

      const row = await model.update({
        where: { id: req.params.id },
        data: req.body,
      });
      res.json({ success: true, data: row });
    }),

    remove: asyncHandler(async (req, res) => {
      if (!isUuid(req.params.id)) throw httpError(400, 'Invalid UUID id');
      const row = await model.delete({ where: { id: req.params.id } });
      res.json({ success: true, data: row });
    }),
  };
}

module.exports = { createController, pagination: readPagination, asyncHandler };
