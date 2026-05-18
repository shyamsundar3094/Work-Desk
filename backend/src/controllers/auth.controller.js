const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.member?.fullName },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
  return { accessToken, refreshToken };
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { member: true },
  });

  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

  if (user.member?.status === 'INACTIVE') {
    return res.status(403).json({ error: 'Your account has been deactivated. Contact admin.' });
  }

  const { accessToken, refreshToken } = generateTokens(user);

  // Store refresh token
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);
  await prisma.refreshToken.create({
    data: { token: refreshToken, userId: user.id, expiresAt },
  });

  res.json({
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.member?.fullName || 'Admin',
      memberId: user.member?.id,
      profilePhoto: user.member?.profilePhoto,
    },
  });
};

// POST /api/auth/refresh
const refresh = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ error: 'Refresh token required' });

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }

  const stored = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
    include: { user: { include: { member: true } } },
  });

  if (!stored || stored.expiresAt < new Date()) {
    return res.status(401).json({ error: 'Refresh token expired or not found' });
  }

  const { accessToken, refreshToken: newRefreshToken } = generateTokens(stored.user);

  // Rotate refresh token
  await prisma.refreshToken.delete({ where: { token: refreshToken } });
  const newExpiry = new Date();
  newExpiry.setDate(newExpiry.getDate() + 7);
  await prisma.refreshToken.create({
    data: { token: newRefreshToken, userId: stored.userId, expiresAt: newExpiry },
  });

  res.json({ accessToken, refreshToken: newRefreshToken });
};

// POST /api/auth/logout
const logout = async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
  }
  res.json({ message: 'Logged out successfully' });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: {
      member: {
        include: {
          projectMemberships: { include: { project: true } },
        },
      },
    },
  });
  res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.member?.fullName || 'Admin',
    member: user.member,
  });
};

module.exports = { login, refresh, logout, getMe };
