const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { deleteFile } = require('../config/cloudinary');

const prisma = new PrismaClient();

// Format DOB dd-mm-yy to password
const dobToPassword = (dob) => {
  const d = new Date(dob);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}-${mm}-${yy}`;
};

// GET /api/members
const getMembers = async (req, res) => {
  const { status, search } = req.query;
  const where = {
    ...(status && { status }),
    ...(search && {
      OR: [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { designation: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const members = await prisma.member.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, fullName: true, email: true, phone: true,
      designation: true, profilePhoto: true, status: true, createdAt: true,
      _count: { select: { assignedTasks: true, projectMemberships: true } },
    },
  });
  res.json(members);
};

// GET /api/members/:id
const getMemberById = async (req, res) => {
  const member = await prisma.member.findUnique({
    where: { id: req.params.id },
    include: {
      projectMemberships: { include: { project: true } },
      assignedTasks: { include: { project: true } },
      _count: { select: { assignedTasks: true, projectMemberships: true } },
    },
  });
  if (!member) return res.status(404).json({ error: 'Member not found' });
  res.json(member);
};

// POST /api/members
const createMember = async (req, res) => {
  const { fullName, email, phone, dateOfBirth, designation } = req.body;

  if (!fullName || !email || !dateOfBirth) {
    return res.status(400).json({ error: 'fullName, email, and dateOfBirth are required' });
  }

  const rawPassword = dobToPassword(dateOfBirth);
  const hashedPassword = await bcrypt.hash(rawPassword, 12);

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'MEMBER',
      member: {
        create: {
          fullName,
          email: email.toLowerCase(),
          phone,
          dateOfBirth: new Date(dateOfBirth),
          designation,
        },
      },
    },
    include: { member: true },
  });

  res.status(201).json({
    member: user.member,
    credentials: { username: email, password: rawPassword },
    message: 'Member created. Share credentials securely.',
  });
};

// PUT /api/members/:id
const updateMember = async (req, res) => {
  const { fullName, phone, designation, status } = req.body;
  const profilePhoto = req.file?.path;

  const member = await prisma.member.update({
    where: { id: req.params.id },
    data: {
      ...(fullName && { fullName }),
      ...(phone && { phone }),
      ...(designation && { designation }),
      ...(status && { status }),
      ...(profilePhoto && { profilePhoto }),
    },
  });
  res.json(member);
};

// DELETE /api/members/:id (deactivate)
const deactivateMember = async (req, res) => {
  await prisma.member.update({
    where: { id: req.params.id },
    data: { status: 'INACTIVE' },
  });
  res.json({ message: 'Member deactivated' });
};

module.exports = { getMembers, getMemberById, createMember, updateMember, deactivateMember };
