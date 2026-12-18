const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');

const publicFields = {
  id: true,
  email: true,
  name: true,
  role: true,
  major: true,
  yearOfStudy: true,
  avatarUrl: true,
  description: true,
  scoreInfoData: true,
  scoreComCollab: true,
  scoreContentCreation: true,
  scoreSafety: true,
  scoreProblemSolving: true,
  scoreAi: true,
  createdAt: true,
};

const userEditableFields = [
  'name',
  'major',
  'yearOfStudy',
  'avatarUrl',
  'description',
  'scoreInfoData',
  'scoreComCollab',
  'scoreContentCreation',
  'scoreSafety',
  'scoreProblemSolving',
  'scoreAi',
];

const adminEditableFields = [...userEditableFields, 'role', 'email'];

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function handleError(res, error) {
  if (error.code === 'P2002') {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }
  if (error.code === 'P2025') {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  return res.status(500).json({ success: false, message: error.message });
}

exports.register = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password, name, major, yearOfStudy, avatarUrl, description } = req.body;

    if (!isValidEmail(email) || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Valid email and a password of at least 8 characters are required',
      });
    }

    const data = {
      email,
      password: await bcrypt.hash(password, 12),
      name: name?.trim() || null,
      role: 'user',
    };

    if (major !== undefined) data.major = major;
    if (yearOfStudy !== undefined) data.yearOfStudy = Number(yearOfStudy);
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl;
    if (description !== undefined) data.description = description;

    const user = await prisma.user.create({ data, select: publicFields });
    const token = signToken(user);

    res.status(201).json({ success: true, data: { user, token } });
  } catch (error) {
    handleError(res, error);
  }
};

exports.login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    if (!isValidEmail(email) || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    const isPasswordValid = user && (await bcrypt.compare(password, user.password));

    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const { password: _password, ...safeUser } = user;
    res.json({ success: true, data: { user: safeUser, token: signToken(user) } });
  } catch (error) {
    handleError(res, error);
  }
};

exports.logout = (req, res) => {
  res.json({ success: true, message: 'Logged out' });
};

exports.getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      select: publicFields,
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getUsers = async (req, res) => {
  try {
    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);

    if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0) {
      return res.status(400).json({
        success: false,
        message: 'limit must be from 1 to 100 and offset must be non-negative',
      });
    }

    const users = await prisma.user.findMany({
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      select: publicFields,
    });

    res.json({ success: true, data: users, pagination: { limit, offset } });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: publicFields,
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    handleError(res, error);
  }
};

exports.updateUser = async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const isSelf = req.user.sub === req.params.id;

    if (!isAdmin && !isSelf) {
      return res.status(403).json({ success: false, message: 'You can only edit your own account' });
    }

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ success: false, message: 'User data is required' });
    }

    const allowedFields = isAdmin ? adminEditableFields : userEditableFields;
    const data = {};

    for (const key of allowedFields) {
      if (Object.hasOwn(req.body, key)) {
        data[key] = req.body[key];
      }
    }

    const scoreKeys = [
      'scoreInfoData', 'scoreComCollab', 'scoreContentCreation',
      'scoreSafety', 'scoreProblemSolving', 'scoreAi',
    ];
    for (const key of scoreKeys) {
      if (Object.hasOwn(data, key)) {
        const score = Number(data[key]);
        if (!Number.isInteger(score) || score < 0 || score > 100) {
          return res.status(400).json({ success: false, message: `${key} must be an integer from 0 to 100` });
        }
        data[key] = score;
      }
    }

    if (Object.hasOwn(req.body, 'password')) {
      if (typeof req.body.password !== 'string' || req.body.password.length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
      }
      data.password = await bcrypt.hash(req.body.password, 12);
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ success: false, message: 'No editable fields were provided' });
    }

    if (data.email) {
      data.email = normalizeEmail(data.email);
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: publicFields,
    });

    res.json({ success: true, data: user });
  } catch (error) {
    handleError(res, error);
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (req.user.sub === req.params.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    const user = await prisma.user.delete({
      where: { id: req.params.id },
      select: publicFields,
    });

    res.json({ success: true, data: user });
  } catch (error) {
    handleError(res, error);
  }
};
