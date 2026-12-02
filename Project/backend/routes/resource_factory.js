const express = require('express');
const { authenticate } = require('../middleware/auth');

function createResourceRouter(controller) {
  const router = express.Router();
  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', authenticate, controller.create);
  router.put('/:id', authenticate, controller.update);
  router.patch('/:id', authenticate, controller.update);
  router.delete('/:id', authenticate, controller.remove);
  return router;
}

module.exports = createResourceRouter;
