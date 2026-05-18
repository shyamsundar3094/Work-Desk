const { PrismaClient } = require('@prisma/client');
const { emitNotification } = require('../config/socket');

const prisma = new PrismaClient();

// GET /api/leads
const getLeads = async (req, res) => {
  const { category, status, assignedToId, search, followupToday, page = 1, limit = 50 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const where = {
    ...(category && { category }),
    ...(status && { status }),
    ...(assignedToId && { assignedToId }),
    ...(followupToday === 'true' && {
      followupDate: { gte: today, lt: tomorrow },
      status: { notIn: ['CONVERTED', 'LOST'] },
    }),
    ...(search && {
      OR: [
        { leadName: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: { assignedTo: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit),
    }),
    prisma.lead.count({ where }),
  ]);

  res.json({ leads, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
};

// GET /api/leads/:id
const getLeadById = async (req, res) => {
  const lead = await prisma.lead.findUnique({
    where: { id: req.params.id },
    include: {
      assignedTo: true,
      followupLogs: { orderBy: { loggedAt: 'desc' } },
      demos: true,
      documents: true,
    },
  });
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  res.json(lead);
};

// POST /api/leads
const createLead = async (req, res) => {
  const { leadName, company, email, phone, source, category, status, assignedToId, notes, followupDate } = req.body;

  if (!leadName || !company || !source || !category) {
    return res.status(400).json({ error: 'leadName, company, source, and category are required' });
  }

  const lead = await prisma.lead.create({
    data: {
      leadName, company, email, phone, source, category,
      status: status || 'NEW', assignedToId, notes,
      followupDate: followupDate ? new Date(followupDate) : null,
    },
    include: { assignedTo: true },
  });

  res.status(201).json(lead);
};

// PUT /api/leads/:id
const updateLead = async (req, res) => {
  const { leadName, company, email, phone, source, category, status, assignedToId, notes, followupDate } = req.body;

  const lead = await prisma.lead.update({
    where: { id: req.params.id },
    data: {
      ...(leadName && { leadName }), ...(company && { company }),
      ...(email && { email }), ...(phone !== undefined && { phone }),
      ...(source && { source }), ...(category && { category }),
      ...(status && { status }), ...(assignedToId !== undefined && { assignedToId }),
      ...(notes !== undefined && { notes }),
      ...(followupDate !== undefined && { followupDate: followupDate ? new Date(followupDate) : null }),
    },
    include: { assignedTo: true },
  });

  res.json(lead);
};

// DELETE /api/leads/:id
const deleteLead = async (req, res) => {
  await prisma.lead.delete({ where: { id: req.params.id } });
  res.json({ message: 'Lead deleted' });
};

// POST /api/leads/:id/followup
const addFollowupLog = async (req, res) => {
  const { note } = req.body;
  if (!note) return res.status(400).json({ error: 'Note is required' });

  const log = await prisma.followupLog.create({
    data: {
      leadId: req.params.id,
      note,
      loggedBy: req.member?.fullName || req.user.email,
    },
  });

  // Update lead follow-up date if provided
  if (req.body.nextFollowupDate) {
    await prisma.lead.update({
      where: { id: req.params.id },
      data: { followupDate: new Date(req.body.nextFollowupDate) },
    });
  }

  res.status(201).json(log);
};

module.exports = { getLeads, getLeadById, createLead, updateLead, deleteLead, addFollowupLog };
