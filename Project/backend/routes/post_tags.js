const express = require('express');
const router = express.Router();
const { postTags } = require('../controllers/join_tables_controller');
router.get('/', postTags.getAll);
router.get('/:postId/:tagId', postTags.getById);
router.post('/', postTags.create);
router.delete('/:postId/:tagId', postTags.remove);
module.exports = router;