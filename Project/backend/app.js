require('dotenv').config();

const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const { spawn } = require('child_process');
const fs = require('fs/promises');
const path = require('path');

const prisma = require('./lib/prisma');
const { authenticate, requireAdmin } = require('./middleware/auth');
const optionalAuthenticate = require('./middleware/optionalAuth');
const search = require('./controllers/search_controller');
const { sendError } = require('./lib/http');

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
  credentials: true,
}));
app.use(logger('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const routes = [
  ['/api/users', './routes/users'],
  ['/api/units', './routes/units'],
  ['/api/recommendations', './routes/recommendations'],
  ['/api/posts', './routes/posts'],
  ['/api/courses', './routes/courses'],
  ['/api/skill-assessments', './routes/skill_assessments'],
  ['/api/skills', './routes/competence_skills'],
  ['/api/tags', './routes/tags'],
  ['/api/series', './routes/series'],
  ['/api/series-posts', './routes/series_posts'],
  ['/api/post-tags', './routes/post_tags'],
  ['/api/tests', './routes/tests'],
  ['/api/questions', './routes/questions'],
  ['/api/options', './routes/options'],
  ['/api/course-steps', './routes/course_steps'],
  ['/api/skill-trees', './routes/skill_trees'],
  ['/api/skill-tree-nodes', './routes/skill_tree_nodes'],
  ['/api/cards', './routes/cards'],
  ['/api/user-step-progress', './routes/user_step_progress'],
  ['/api/user-course-progress', './routes/user_course_progress'],
  ['/api/uploads', './routes/uploads'],
  ['/api/test-attempts', './routes/test_attempts'],
  ['/api/skill-tree-connections', './routes/skill_tree_connections'],
];

routes.forEach(([url, modulePath]) => app.use(url, require(modulePath)));

app.get('/api/search', optionalAuthenticate, search.searchAll);
app.get('/api/search/posts', optionalAuthenticate, search.searchPosts);
app.get('/api/search/courses', optionalAuthenticate, search.searchCourses);
app.get('/api/search/skills', optionalAuthenticate, search.searchSkills);
app.get('/api/search/series', optionalAuthenticate, search.searchSeries);
app.get('/api/search/tests', optionalAuthenticate, search.searchTests);
app.get('/api/posts/newest', search.newestPosts);
app.get('/api/courses/newest', search.newestCourses);
app.get('/api/series/newest', search.newestSeries);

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

async function createDatabaseBackup() {
  const filename = 'backup.sql';
  const backupPath = path.join('/backups', filename);
  const temporaryPath = `${backupPath}.${process.pid}.${Date.now()}.tmp`;

  await fs.mkdir('/backups', { recursive: true });

  try {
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
      dump.stderr.on('data', chunk => {
        stderr = (stderr + chunk.toString()).slice(-4000);
      });
      dump.on('error', reject);
      dump.on('close', code => {
        if (code === 0) resolve();
        else reject(new Error(`pg_dump failed with code ${code}: ${stderr}`));
      });
    });

    await fs.rename(temporaryPath, backupPath);
    return filename;
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

app.post('/api/dashboard/backup', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const filename = await createDatabaseBackup();
    res.json({ success: true, data: { filename, createdAt: new Date().toISOString() } });
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

app.use((error, req, res, next) => {
  sendError(error, res);
});

module.exports = app;
