const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readPagination(req) {
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw httpError(400, 'limit must be from 1 to 100');
  }

  if (!Number.isInteger(offset) || offset < 0) {
    throw httpError(400, 'offset must be non-negative');
  }

  return { limit, offset, take: limit, skip: offset };
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function isUuid(value) {
  return UUID_PATTERN.test(String(value || ''));
}

function sendError(error, res) {
  if (error.status) {
    return res.status(error.status).json({ success: false, message: error.message });
  }

  const prismaResponses = {
    P2002: [409, 'A record with this value already exists'],
    P2003: [400, 'A related record does not exist'],
    P2025: [404, 'Record not found'],
  };
  const response = prismaResponses[error.code];

  if (response) {
    return res.status(response[0]).json({ success: false, message: response[1] });
  }

  const message = process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : error.message;
  return res.status(500).json({ success: false, message });
}

module.exports = { readPagination, httpError, asyncHandler, isUuid, sendError };
