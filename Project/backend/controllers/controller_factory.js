const prisma = require('../lib/prisma');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function pagination(req) {
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
  if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0) {
    const error = new Error('limit must be from 1 to 100 and offset must be non-negative');
    error.status = 400;
    throw error;
  }
  return { take: limit, skip: offset, limit, offset };
}

function sendError(res, error) {
  if (error.status) return res.status(error.status).json({ success: false, message: error.message });
  if (error.code === 'P2002') return res.status(409).json({ success: false, message: 'A record with this value already exists' });
  if (error.code === 'P2003') return res.status(400).json({ success: false, message: 'A related record does not exist' });
  if (error.code === 'P2025') return res.status(404).json({ success: false, message: 'Record not found' });
  return res.status(500).json({ success: false, message: error.message });
}

function asyncHandler(handler) {
  return (req, res) => Promise.resolve(handler(req, res)).catch((error) => sendError(res, error));
}

function createController(modelName, options = {}) {
  const delegate = prisma[modelName];
  if (!delegate) throw new Error(`Unknown Prisma model: ${modelName}`);

  return {
    getAll: asyncHandler(async (req, res) => {
      const page = pagination(req);
      const orderBy = req.query.orderBy;
      const order = String(req.query.order || '').toUpperCase() === 'DESC' ? 'desc' : 'asc';
      const allowedOrderFields = options.orderFields || ['id'];
      const sorting = orderBy && allowedOrderFields.includes(orderBy)
        ? { [orderBy]: order }
        : options.defaultOrder || { id: 'asc' };
      const rows = await delegate.findMany({ take: page.take, skip: page.skip, orderBy: sorting });
      res.json({ success: true, data: rows, pagination: { limit: page.limit, offset: page.offset } });
    }),

    getById: asyncHandler(async (req, res) => {
      const identifier = req.params.id;
      const row = UUID_RE.test(identifier)
        ? await delegate.findUnique({ where: { id: identifier } })
        : options.slugLookup
          ? await delegate.findUnique({ where: { slug: identifier } })
          : null;
      if (!row) return res.status(404).json({ success: false, message: 'Record not found' });
      res.json({ success: true, data: row });
    }),

    create: asyncHandler(async (req, res) => {
      if (!req.body || typeof req.body !== 'object' || !Object.keys(req.body).length) {
        return res.status(400).json({ success: false, message: 'Request data is required' });
      }
      const row = await delegate.create({ data: req.body });
      res.status(201).json({ success: true, data: row });
    }),

    update: asyncHandler(async (req, res) => {
      if (!UUID_RE.test(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid UUID id' });
      }
      if (!req.body || typeof req.body !== 'object' || !Object.keys(req.body).length) {
        return res.status(400).json({ success: false, message: 'Request data is required' });
      }
      const row = await delegate.update({ where: { id: req.params.id }, data: req.body });
      res.json({ success: true, data: row });
    }),

    remove: asyncHandler(async (req, res) => {
      if (!UUID_RE.test(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid UUID id' });
      }
      const row = await delegate.delete({ where: { id: req.params.id } });
      res.json({ success: true, data: row });
    }),
  };
}

module.exports = { createController, pagination, asyncHandler, sendError };
