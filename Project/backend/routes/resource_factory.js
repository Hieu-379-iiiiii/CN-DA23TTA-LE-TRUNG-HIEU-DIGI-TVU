const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');

function createResourceRouter(controller) {
  const router = express.Router();

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', authenticate, requireAdmin, controller.create);
  router.put('/:id', authenticate, requireAdmin, controller.update);
  router.patch('/:id', authenticate, requireAdmin, controller.update);
  router.delete('/:id', authenticate, requireAdmin, controller.remove);

  return router;
}

module.exports = createResourceRouter;
