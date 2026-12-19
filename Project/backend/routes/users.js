const express = require('express');
const router = express.Router();
const controller = require('../controllers/users_controller');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.post('/register', controller.register);
router.post('/register/verify', controller.verifyRegistration);
router.post('/forgot-password', controller.requestPasswordReset);
router.post('/forgot-password/verify', controller.verifyPasswordReset);
router.post('/login', controller.login);
router.post('/logout', authenticate, controller.logout);
router.get('/me', authenticate, controller.getMe);
router.get('/', authenticate, requireAdmin, controller.getUsers);
router.get('/:id', authenticate, controller.getUserById);
router.put('/:id', authenticate, controller.updateUser);
router.patch('/:id', authenticate, controller.updateUser);
router.delete('/:id', authenticate, requireAdmin, controller.deleteUser);

module.exports = router;
