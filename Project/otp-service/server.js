const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const Database = require('better-sqlite3');
const nodemailer = require('nodemailer');

const PORT = Number(process.env.PORT || 5100);
const OTP_TTL_MS = 2 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const SQLITE_PATH = process.env.SQLITE_PATH || path.join(__dirname, 'data', 'otp.sqlite');
const apiKey = process.env.OTP_SERVICE_API_KEY;

if (!apiKey) throw new Error('OTP_SERVICE_API_KEY must be configured');

fs.mkdirSync(path.dirname(SQLITE_PATH), { recursive: true });
const database = new Database(SQLITE_PATH);
database.pragma('journal_mode = WAL');
database.pragma('busy_timeout = 5000');
database.exec(`
  CREATE TABLE IF NOT EXISTS otp_challenges (
    email TEXT NOT NULL,
    purpose TEXT NOT NULL CHECK (purpose IN ('signup', 'password_reset')),
    code_hash TEXT NOT NULL,
    payload TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    PRIMARY KEY (email, purpose)
  );
`);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function requireServiceKey(req, res, next) {
  if (!safeEqual(req.get('x-otp-service-key') || '', apiKey)) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  next();
}

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function hashCode(email, purpose, code) {
  return crypto.createHmac('sha256', apiKey).update(`${email}\n${purpose}\n${code}`).digest('hex');
}

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, '');
  const port = Number(process.env.SMTP_PORT || 587);
  if (!host || !user || !pass || !Number.isInteger(port)) {
    const error = new Error('Email delivery is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.');
    error.status = 503;
    throw error;
  }
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function emailContent(purpose, code) {
  const action = purpose === 'signup' ? 'complete your account registration' : 'reset your password';
  return {
    subject: 'Your Digi TVU verification code',
    text: `Use this verification code to ${action}: ${code}\n\nIt expires in 2 minutes. If you did not request this, you can ignore this email.`,
    html: `<p>Use this verification code to ${action}:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>This code expires in 2 minutes. If you did not request this, you can ignore this email.</p>`,
  };
}

app.get('/health', (req, res) => res.json({ success: true }));

app.post('/otp/request', requireServiceKey, async (req, res, next) => {
  const email = normalizeEmail(req.body?.email);
  const purpose = req.body?.purpose;
  const payload = req.body?.payload ?? null;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['signup', 'password_reset'].includes(purpose)) {
    return res.status(400).json({ success: false, message: 'A valid email and OTP purpose are required' });
  }
  if (purpose === 'signup' && (!payload || typeof payload !== 'object' || Array.isArray(payload))) {
    return res.status(400).json({ success: false, message: 'Signup details are required' });
  }

  const now = Date.now();
  const existing = database.prepare('SELECT created_at FROM otp_challenges WHERE email = ? AND purpose = ?').get(email, purpose);
  if (existing && now - existing.created_at < RESEND_COOLDOWN_MS) {
    const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.created_at)) / 1000);
    return res.status(429).json({ success: false, message: 'Please wait before requesting another code', retryAfterSeconds });
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const codeHash = hashCode(email, purpose, code);
  database.prepare(`
    INSERT INTO otp_challenges (email, purpose, code_hash, payload, attempts, created_at, expires_at)
    VALUES (?, ?, ?, ?, 0, ?, ?)
    ON CONFLICT(email, purpose) DO UPDATE SET
      code_hash = excluded.code_hash,
      payload = excluded.payload,
      attempts = 0,
      created_at = excluded.created_at,
      expires_at = excluded.expires_at
  `).run(email, purpose, codeHash, purpose === 'signup' ? JSON.stringify(payload) : null, now, now + OTP_TTL_MS);

  try {
    const transporter = getTransporter();
    const content = emailContent(purpose, code);
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: email,
      ...content,
    });
    res.status(202).json({ success: true, message: 'Verification code sent', expiresInSeconds: OTP_TTL_MS / 1000 });
  } catch (error) {
    database.prepare('DELETE FROM otp_challenges WHERE email = ? AND purpose = ? AND code_hash = ?').run(email, purpose, codeHash);
    next(error);
  }
});

app.post('/otp/verify', requireServiceKey, (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const purpose = req.body?.purpose;
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['signup', 'password_reset'].includes(purpose) || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ success: false, message: 'Valid email, purpose, and six-digit code are required' });
  }

  const challenge = database.prepare('SELECT * FROM otp_challenges WHERE email = ? AND purpose = ?').get(email, purpose);
  if (!challenge || challenge.expires_at <= Date.now()) {
    if (challenge) database.prepare('DELETE FROM otp_challenges WHERE email = ? AND purpose = ?').run(email, purpose);
    return res.status(400).json({ success: false, message: 'Code is invalid or expired' });
  }
  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    return res.status(429).json({ success: false, message: 'Maximum verification attempts reached; request a new code' });
  }

  if (!safeEqual(hashCode(email, purpose, code), challenge.code_hash)) {
    const attempts = challenge.attempts + 1;
    database.prepare('UPDATE otp_challenges SET attempts = ? WHERE email = ? AND purpose = ?').run(attempts, email, purpose);
    return res.status(attempts >= OTP_MAX_ATTEMPTS ? 429 : 400).json({
      success: false,
      message: attempts >= OTP_MAX_ATTEMPTS ? 'Maximum verification attempts reached; request a new code' : 'Code is invalid or expired',
      attemptsRemaining: Math.max(0, OTP_MAX_ATTEMPTS - attempts),
    });
  }

  database.prepare('DELETE FROM otp_challenges WHERE email = ? AND purpose = ?').run(email, purpose);
  let payload = null;
  try {
    payload = challenge.payload ? JSON.parse(challenge.payload) : null;
  } catch {
    return res.status(500).json({ success: false, message: 'Stored verification data is invalid' });
  }
  return res.json({ success: true, data: { email, purpose, payload } });
});

app.use((error, req, res, next) => {
  console.error('OTP service request failed:', error.message);
  const status = Number.isInteger(error.status) ? error.status : 502;
  res.status(status).json({
    success: false,
    message: status === 503 ? error.message : 'Unable to send verification email',
  });
});

const cleanup = setInterval(() => {
  database.prepare('DELETE FROM otp_challenges WHERE expires_at < ?').run(Date.now() - 24 * 60 * 60 * 1000);
}, 60 * 60 * 1000);
cleanup.unref();

const server = app.listen(PORT, '0.0.0.0', () => console.log(`OTP service listening on ${PORT}`));
function shutdown() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);