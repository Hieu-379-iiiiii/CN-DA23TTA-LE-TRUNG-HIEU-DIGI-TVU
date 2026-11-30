const createResourceRouter = require('./resource_factory');
module.exports = createResourceRouter(require('../controllers/resources_controller').userCourseProgress);