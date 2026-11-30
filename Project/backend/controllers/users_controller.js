const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

const publicFields = [
  'id', 'email', 'role', 'name', 'major', 'year_of_study', 'avatar_url',
  'score_info_data', 'score_com_collab', 'score_content_creation',
  'score_safety', 'score_problem_solving', 'created_at',
];

function toPublicUser(user) {
  if (!user) return null;
  return Object.fromEntries(publicFields.filter((key) => key in user).map((key) => [key, user[key]]));
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

function validateEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

exports.register = async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const { password, name, major, year_of_study, avatar_url } = req.body;

    if (!validateEmail(email) || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Valid email and a password of at least 8 characters are required',
      });
    }

    const existing = await User.findByEmail(email);
    if (existing) return res.status(409).json({ success: false, message: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email,
      password: passwordHash,
      role: 'user',
      ...(name ? { name: name.trim() } : {}),
      ...(major ? { major: major.trim() } : {}),
      ...(year_of_study !== undefined ? { year_of_study: Number(year_of_study) } : {}),
      ...(avatar_url ? { avatar_url } : {}),
    });

    return res.status(201).json({
      success: true,
      data: { user: toPublicUser(user), token: signToken(user) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const { password } = req.body;

    if (!validateEmail(email) || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    return res.json({
      success: true,
      data: { user: toPublicUser(user), token: signToken(user) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.logout = async (req, res) => {
  res.json({ success: true, message: 'Logged out' });
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, data: toPublicUser(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      limit: req.query.limit !== undefined ? Number(req.query.limit) : undefined,
      offset: req.query.offset !== undefined ? Number(req.query.offset) : undefined,
      orderBy: req.query.orderBy || 'created_at',
      order: req.query.order || 'DESC',
    });
    return res.json({ success: true, data: users.map(toPublicUser) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, data: toPublicUser(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ success: false, message: 'User data is required' });
    }

    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'You can only edit your own account' });
    }

    const allowed = ['name', 'major', 'year_of_study', 'avatar_url', 'score_info_data', 'score_com_collab', 'score_content_creation', 'score_safety', 'score_problem_solving'];
    if (req.user.role === 'admin') allowed.push('role', 'email');

    const data = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) data[key] = req.body[key];
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'password')) {
      if (typeof req.body.password !== 'string' || req.body.password.length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
      }
      data.password = await bcrypt.hash(req.body.password, 12);
    }

    if (!Object.keys(data).length) {
      return res.status(400).json({ success: false, message: 'No editable fields were provided' });
    }

    if (data.email) data.email = data.email.trim().toLowerCase();
    if (data.role && !['admin', 'user'].includes(data.role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const user = await User.update(req.params.id, data);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, data: toPublicUser(user) });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ success: false, message: 'Email already in use' });
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (req.user.id === req.params.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }
    const user = await User.delete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, data: toPublicUser(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
