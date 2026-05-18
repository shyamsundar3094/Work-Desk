const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ─── VERIFY ACCESS TOKEN ──────────────────────────────────
const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { member: true },
    });
    if (!user) return res.status(401).json({ error: 'User not found' });

    req.user = user;
    req.member = user.member;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// ─── ADMIN ONLY ───────────────────────────────────────────
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// ─── MEMBER: only access their own projects ───────────────
const projectAccess = async (req, res, next) => {
  if (req.user.role === 'ADMIN') return next();

  const { projectId } = req.params;
  if (!projectId) return res.status(400).json({ error: 'Project ID required' });

  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_memberId: {
        projectId,
        memberId: req.member.id,
      },
    },
  });

  if (!membership) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }
  next();
};

module.exports = { protect, adminOnly, projectAccess };
