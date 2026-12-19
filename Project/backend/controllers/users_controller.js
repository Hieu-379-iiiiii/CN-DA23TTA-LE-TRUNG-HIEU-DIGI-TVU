const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const callOtpService = require('../lib/otp_service');

const publicFields = {
  id: true,
  email: true,
  name: true,
  role: true,
  unitId: true,
  unit: { select: { id: true, code: true, name: true } },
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
  'unitId',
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
  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
      ...(error.attemptsRemaining !== undefined ? { attemptsRemaining: error.attemptsRemaining } : {}),
      ...(error.retryAfterSeconds !== undefined ? { retryAfterSeconds: error.retryAfterSeconds } : {}),
    });
  }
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
    const { password, name, unitId, yearOfStudy, avatarUrl, description } = req.body;

    if (!isValidEmail(email) || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Valid email and a password of at least 8 characters are required',
      });
    }

    if (name !== undefined && name !== null && typeof name !== 'string') {
      return res.status(400).json({ success: false, message: 'Name must be text' });
    }
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const data = { email, password: await bcrypt.hash(password, 12), name: name?.trim() || null };

    if (unitId !== undefined) {
      if (unitId !== null && (typeof unitId !== 'string' || !await prisma.unit.findUnique({ where: { id: unitId }, select: { id: true } }))) {
        return res.status(400).json({ success: false, message: 'unitId must reference an existing unit' });
      }
      data.unitId = unitId;
    }
    if (yearOfStudy !== undefined) data.yearOfStudy = Number(yearOfStudy);
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl;
    if (description !== undefined) data.description = description;

    await callOtpService('/otp/request', { email, purpose: 'signup', payload: data });
    return res.status(202).json({
      success: true,
      message: 'Verification code sent. Enter it within 2 minutes to finish registration.',
      data: { email, expiresInSeconds: 120 },
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.verifyRegistration = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { code } = req.body;
    if (!isValidEmail(email) || typeof code !== 'string') {
      return res.status(400).json({ success: false, message: 'Email and verification code are required' });
    }

    const verification = await callOtpService('/otp/verify', { email, purpose: 'signup', code });
    const data = verification.data?.payload;
    if (verification.data?.email !== email || verification.data?.purpose !== 'signup' || data?.email !== email || typeof data?.password !== 'string') {
      return res.status(400).json({ success: false, message: 'Registration verification is invalid or expired' });
    }

    const user = await prisma.user.create({ data: { ...data, role: 'user' }, select: publicFields });
    const token = signToken(user);
    res.status(201).json({ success: true, data: { user, token } });
  } catch (error) {
    handleError(res, error);
  }
};

exports.requestPasswordReset = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'A valid email is required' });
    }
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      return res.status(202).json({ success: true, message: 'If this address can receive email, a verification code has been sent.' });
    }
    await callOtpService('/otp/request', { email, purpose: 'password_reset' });
    res.status(202).json({ success: true, message: 'If this address can receive email, a verification code has been sent.' });
  } catch (error) {
    handleError(res, error);
  }
};

exports.verifyPasswordReset = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { code, password } = req.body;
    if (!isValidEmail(email) || typeof code !== 'string' || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Email, verification code, and a password of at least 8 characters are required' });
    }

    const verification = await callOtpService('/otp/verify', { email, purpose: 'password_reset', code });
    if (verification.data?.email !== email || verification.data?.purpose !== 'password_reset') {
      return res.status(400).json({ success: false, message: 'Password reset verification is invalid or expired' });
    }
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Unable to reset password for this account' });
    }
    await prisma.user.update({ where: { email }, data: { password: await bcrypt.hash(password, 12) } });
    res.json({ success: true, message: 'Password updated. You can now sign in.' });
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

    if (Object.hasOwn(data, 'unitId') && data.unitId !== null) {
      if (typeof data.unitId !== 'string' || !await prisma.unit.findUnique({ where: { id: data.unitId }, select: { id: true } })) {
        return res.status(400).json({ success: false, message: 'unitId must reference an existing unit' });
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
