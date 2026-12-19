require('dotenv').config();

const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const { spawn } = require('child_process');
const fs = require('fs/promises');
const path = require('path');

const users = require('./routes/users');
const posts = require('./routes/posts');
const courses = require('./routes/courses');
const skills = require('./routes/competence_skills');
const skillAssessments = require('./routes/skill_assessments');
const tags = require('./routes/tags');
const series = require('./routes/series');
const seriesPosts = require('./routes/series_posts');
const postTags = require('./routes/post_tags');
const tests = require('./routes/tests');
const questions = require('./routes/questions');
const options = require('./routes/options');
const courseSteps = require('./routes/course_steps');
const skillTrees = require('./routes/skill_trees');
const skillTreeNodes = require('./routes/skill_tree_nodes');
const cards = require('./routes/cards');
const userStepProgress = require('./routes/user_step_progress');
const userCourseProgress = require('./routes/user_course_progress');
const uploads = require('./routes/uploads');
const search = require('./controllers/search_controller');
const prisma = require('./lib/prisma');
const { authenticate, requireAdmin } = require('./middleware/auth');
const optionalAuthenticate = require('./middleware/optionalAuth');
const testAttempts = require('./routes/test_attempts');
const skillTreeConnections = require('./routes/skill_tree_connections');
const recommendations = require('./routes/recommendations');
const units = require('./routes/units');

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true, credentials: true }));
app.use(logger('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

app.use('/api/users', users);
app.use('/api/units', units);
app.use('/api/recommendations', recommendations);

app.get('/api/search', optionalAuthenticate, search.searchAll);
app.get('/api/search/posts', optionalAuthenticate, search.searchPosts);
app.get('/api/search/courses', optionalAuthenticate, search.searchCourses);
app.get('/api/search/skills', optionalAuthenticate, search.searchSkills);
app.get('/api/search/series', optionalAuthenticate, search.searchSeries);
app.get('/api/search/tests', optionalAuthenticate, search.searchTests);
app.get('/api/posts/newest', search.newestPosts);
app.get('/api/courses/newest', search.newestCourses);
app.get('/api/series/newest', search.newestSeries);

app.use('/api/posts', posts);
app.use('/api/courses', courses);
app.use('/api/skill-assessments', skillAssessments);
app.use('/api/skills', skills);
app.use('/api/tags', tags);
app.use('/api/series', series);
app.use('/api/series-posts', seriesPosts);
app.use('/api/post-tags', postTags);
app.use('/api/tests', tests);
app.use('/api/questions', questions);
app.use('/api/options', options);
app.use('/api/course-steps', courseSteps);
app.use('/api/skill-trees', skillTrees);
app.use('/api/skill-tree-nodes', skillTreeNodes);
app.use('/api/cards', cards);
app.use('/api/user-step-progress', userStepProgress);
app.use('/api/user-course-progress', userCourseProgress);
app.use('/api/uploads', uploads);
app.use('/api/test-attempts', testAttempts);
app.use('/api/skill-tree-connections', skillTreeConnections);

app.get('/api/dashboard/stats', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const [users, posts, courses, skills, tags, series, tests, skillTrees] = await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.course.count(),
      prisma.skill.count(),
      prisma.tag.count(),
      prisma.series.count(),
      prisma.test.count(),
      prisma.skillTree.count(),
    ]);
    res.json({
      success: true,
      data: { users, posts, courses, skills, tags, series, tests, skillTrees },
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/dashboard/backup', authenticate, requireAdmin, async (req, res, next) => {
  const filename = 'backup.sql';
  const backupPath = path.join('/backups', filename);
  const temporaryPath = `${backupPath}.${process.pid}.${Date.now()}.tmp`;

  try {
    await fs.mkdir('/backups', { recursive: true });
    await new Promise((resolve, reject) => {
      const dump = spawn('pg_dump', [
        '--host', process.env.DB_HOST || 'db',
        '--port', process.env.DB_PORT || '5432',
        '--username', process.env.DB_USER,
        '--dbname', process.env.DB_NAME,
        '--format=plain',
        '--no-owner',
        '--no-acl',
        '--file', temporaryPath,
      ], {
        env: { ...process.env, PGPASSWORD: process.env.DB_PASSWORD || '' },
        stdio: ['ignore', 'ignore', 'pipe'],
      });
      let stderr = '';
      dump.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-4000); });
      dump.on('error', reject);
      dump.on('close', code => {
        if (code === 0) resolve();
        else reject(new Error(`pg_dump failed with code ${code}: ${stderr}`));
      });
    });
    await fs.rename(temporaryPath, backupPath);
    res.json({ success: true, data: { filename, createdAt: new Date().toISOString() } });
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => undefined);
    next(error);
  }
});

app.use((req, res) => res.status(404).json({ success: false, message: 'API endpoint not found' }));

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: status === 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

module.exports = app;
