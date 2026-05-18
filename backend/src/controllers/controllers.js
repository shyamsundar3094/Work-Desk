const { PrismaClient } = require('@prisma/client');
const { emitNotification, emitChatMessage } = require('../config/socket');
const { deleteFile } = require('../config/cloudinary');

const prisma = new PrismaClient();

// ─── DEMO CONTROLLER ─────────────────────────────────────

const getDemos = async (req, res) => {
  const { status, assignedToId } = req.query;
  const demos = await prisma.demo.findMany({
    where: {
      ...(status && { status }),
      ...(assignedToId && { assignedToId }),
    },
    include: { assignedTo: { select: { id: true, fullName: true } }, lead: true },
    orderBy: { demoDate: 'asc' },
  });
  res.json(demos);
};

const createDemo = async (req, res) => {
  const { leadId, clientName, title, description, demoDate, mode, meetingLink, assignedToId, notes } = req.body;
  const demo = await prisma.demo.create({
    data: {
      leadId, clientName, title, description,
      demoDate: new Date(demoDate), mode, meetingLink, assignedToId, notes,
    },
    include: { assignedTo: true },
  });
  res.status(201).json(demo);
};

const updateDemo = async (req, res) => {
  const { title, demoDate, mode, meetingLink, status, notes, description } = req.body;
  const demo = await prisma.demo.update({
    where: { id: req.params.id },
    data: {
      ...(title && { title }), ...(demoDate && { demoDate: new Date(demoDate) }),
      ...(mode && { mode }), ...(meetingLink !== undefined && { meetingLink }),
      ...(status && { status }), ...(notes !== undefined && { notes }),
      ...(description !== undefined && { description }),
      ...(status === 'RESCHEDULED' && { reminderSent: false }),
    },
    include: { assignedTo: true },
  });
  res.json(demo);
};

const deleteDemo = async (req, res) => {
  await prisma.demo.delete({ where: { id: req.params.id } });
  res.json({ message: 'Demo deleted' });
};

// ─── DOCUMENTATION CONTROLLER ────────────────────────────

const getDocs = async (req, res) => {
  const { status, search } = req.query;
  const docs = await prisma.documentation.findMany({
    where: {
      ...(status && { status }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { clientName: { contains: search, mode: 'insensitive' } },
        ],
      }),
    },
    include: { uploads: true, lead: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(docs);
};

const createDoc = async (req, res) => {
  const { title, leadId, clientName, gdocLink, status } = req.body;
  const doc = await prisma.documentation.create({
    data: { title, leadId, clientName, gdocLink, status: status || 'DRAFT' },
    include: { uploads: true },
  });
  res.status(201).json(doc);
};

const updateDoc = async (req, res) => {
  const { title, gdocLink, status } = req.body;
  const doc = await prisma.documentation.update({
    where: { id: req.params.id },
    data: {
      ...(title && { title }), ...(gdocLink !== undefined && { gdocLink }),
      ...(status && { status }),
    },
    include: { uploads: true },
  });
  res.json(doc);
};

const uploadDocFile = async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const { label } = req.body;
  const upload = await prisma.docUpload.create({
    data: {
      documentationId: req.params.id,
      label: label || req.file.originalname,
      fileUrl: req.file.path,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      publicId: req.file.filename,
    },
  });
  res.status(201).json(upload);
};

const deleteDocFile = async (req, res) => {
  const upload = await prisma.docUpload.findUnique({ where: { id: req.params.fileId } });
  if (!upload) return res.status(404).json({ error: 'File not found' });
  if (upload.publicId) await deleteFile(upload.publicId);
  await prisma.docUpload.delete({ where: { id: req.params.fileId } });
  res.json({ message: 'File deleted' });
};

// ─── PROJECT CONTROLLER ──────────────────────────────────

const getProjects = async (req, res) => {
  const { status, search } = req.query;
  const isMember = req.user.role === 'MEMBER';

  const where = {
    ...(status && { status }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { clientName: { contains: search, mode: 'insensitive' } },
      ],
    }),
    ...(isMember && {
      members: { some: { memberId: req.member.id } },
    }),
  };

  const projects = await prisma.project.findMany({
    where,
    include: {
      manager: { select: { id: true, fullName: true } },
      members: { include: { member: { select: { id: true, fullName: true, profilePhoto: true } } } },
      _count: { select: { tasks: true, chatMessages: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(projects);
};

const getProjectById = async (req, res) => {
  const project = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: {
      manager: true,
      members: { include: { member: true } },
      tasks: { include: { assignee: true }, orderBy: { position: 'asc' } },
      _count: { select: { tasks: true, chatMessages: true } },
    },
  });
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json(project);
};

const createProject = async (req, res) => {
  const { name, clientName, description, startDate, endDate, status, managerId, memberIds } = req.body;
  const project = await prisma.project.create({
    data: {
      name, clientName, description,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      status: status || 'SCHEDULED',
      managerId,
      ...(memberIds?.length && {
        members: { create: memberIds.map(id => ({ memberId: id })) },
      }),
    },
    include: { manager: true, members: { include: { member: true } } },
  });

  // Notify assigned members
  if (memberIds?.length) {
    for (const memberId of memberIds) {
      const notif = await prisma.notification.create({
        data: {
          memberId,
          section: 'PC',
          message: `You have been assigned to project: ${name}`,
          metadata: { projectId: project.id, type: 'PROJECT_ASSIGNED' },
        },
      });
      const member = await prisma.member.findUnique({ where: { id: memberId } });
      if (member) emitNotification(member.userId, notif);
    }
  }

  res.status(201).json(project);
};

const updateProject = async (req, res) => {
  const { name, clientName, description, startDate, endDate, status, managerId } = req.body;
  const project = await prisma.project.update({
    where: { id: req.params.id },
    data: {
      ...(name && { name }), ...(clientName && { clientName }),
      ...(description !== undefined && { description }),
      ...(startDate && { startDate: new Date(startDate) }),
      ...(endDate && { endDate: new Date(endDate) }),
      ...(status && { status }), ...(managerId !== undefined && { managerId }),
    },
    include: { manager: true, members: { include: { member: true } } },
  });
  res.json(project);
};

const addProjectMember = async (req, res) => {
  const { memberId } = req.body;
  const project = await prisma.project.findUnique({ where: { id: req.params.id } });

  await prisma.projectMember.create({
    data: { projectId: req.params.id, memberId },
  });

  const notif = await prisma.notification.create({
    data: {
      memberId,
      section: 'PC',
      message: `You have been assigned to project: ${project.name}`,
      metadata: { projectId: project.id, type: 'PROJECT_ASSIGNED' },
    },
  });
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (member) emitNotification(member.userId, notif);

  res.json({ message: 'Member added to project' });
};

const removeProjectMember = async (req, res) => {
  await prisma.projectMember.delete({
    where: {
      projectId_memberId: {
        projectId: req.params.id,
        memberId: req.params.memberId,
      },
    },
  });
  res.json({ message: 'Member removed from project' });
};

// ─── TASK CONTROLLER ─────────────────────────────────────

const getTasks = async (req, res) => {
  const { projectId } = req.params;
  const { status, priority, assigneeId, sprint } = req.query;

  const tasks = await prisma.task.findMany({
    where: {
      projectId,
      ...(status && { status }),
      ...(priority && { priority }),
      ...(assigneeId && { assigneeId }),
      ...(sprint && { sprint }),
    },
    include: {
      assignee: { select: { id: true, fullName: true, profilePhoto: true } },
      attachments: true,
      _count: { select: { comments: true } },
    },
    orderBy: [{ status: 'asc' }, { position: 'asc' }],
  });
  res.json(tasks);
};

const createTask = async (req, res) => {
  const { projectId } = req.params;
  const { title, description, assigneeId, sprint, priority, status, dueDate } = req.body;

  const task = await prisma.task.create({
    data: {
      projectId, title, description, assigneeId,
      sprint, priority: priority || 'MEDIUM',
      status: status || 'TODO',
      dueDate: dueDate ? new Date(dueDate) : null,
    },
    include: { assignee: true },
  });

  if (assigneeId) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    const notif = await prisma.notification.create({
      data: {
        memberId: assigneeId,
        section: 'PC',
        message: `New task assigned: "${title}" in ${project?.name}`,
        metadata: { taskId: task.id, projectId, type: 'TASK_ASSIGNED' },
      },
    });
    const member = await prisma.member.findUnique({ where: { id: assigneeId } });
    if (member) emitNotification(member.userId, notif);
  }

  res.status(201).json(task);
};

const updateTask = async (req, res) => {
  const { title, description, assigneeId, sprint, priority, status, dueDate, position } = req.body;
  const task = await prisma.task.update({
    where: { id: req.params.taskId },
    data: {
      ...(title && { title }), ...(description !== undefined && { description }),
      ...(assigneeId !== undefined && { assigneeId }),
      ...(sprint !== undefined && { sprint }), ...(priority && { priority }),
      ...(status && { status }),
      ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
      ...(position !== undefined && { position }),
    },
    include: { assignee: true, attachments: true },
  });
  res.json(task);
};

const deleteTask = async (req, res) => {
  await prisma.task.delete({ where: { id: req.params.taskId } });
  res.json({ message: 'Task deleted' });
};

const getTaskComments = async (req, res) => {
  const comments = await prisma.taskComment.findMany({
    where: { taskId: req.params.taskId },
    include: { author: { select: { id: true, fullName: true, profilePhoto: true } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json(comments);
};

const addTaskComment = async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Comment text required' });
  const comment = await prisma.taskComment.create({
    data: { taskId: req.params.taskId, authorId: req.member.id, text },
    include: { author: true },
  });
  res.status(201).json(comment);
};

// ─── CHAT CONTROLLER ─────────────────────────────────────

const getChatMessages = async (req, res) => {
  const { projectId } = req.params;
  const { cursor, limit = 50 } = req.query;

  const messages = await prisma.chatMessage.findMany({
    where: {
      projectId,
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    },
    include: {
      sender: { select: { id: true, fullName: true, profilePhoto: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: parseInt(limit),
  });

  res.json(messages.reverse());
};

const sendChatMessage = async (req, res) => {
  const { projectId } = req.params;
  const { text, linkUrl } = req.body;
  const file = req.file;

  if (!text && !file && !linkUrl) {
    return res.status(400).json({ error: 'Message must have text, file, or link' });
  }

  const message = await prisma.chatMessage.create({
    data: {
      projectId,
      senderId: req.member.id,
      text,
      linkUrl,
      ...(file && {
        fileUrl: file.path,
        fileType: file.mimetype,
        fileName: file.originalname,
      }),
    },
    include: { sender: { select: { id: true, fullName: true, profilePhoto: true } } },
  });

  emitChatMessage(projectId, message);
  res.status(201).json(message);
};

const pinMessage = async (req, res) => {
  const { messageId } = req.params;
  const message = await prisma.chatMessage.findUnique({ where: { id: messageId } });
  if (!message) return res.status(404).json({ error: 'Message not found' });

  const pinned = await prisma.pinnedMessage.upsert({
    where: { messageId },
    update: {},
    create: { projectId: message.projectId, messageId },
  });
  res.json(pinned);
};

const getPinnedMessages = async (req, res) => {
  const pinned = await prisma.pinnedMessage.findMany({
    where: { projectId: req.params.projectId },
    include: { message: { include: { sender: true } } },
    orderBy: { pinnedAt: 'desc' },
  });
  res.json(pinned);
};

// ─── NOTIFICATION CONTROLLER ─────────────────────────────

const getNotifications = async (req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { memberId: req.member?.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(notifications);
};

const markRead = async (req, res) => {
  await prisma.notification.update({
    where: { id: req.params.id },
    data: { isRead: true },
  });
  res.json({ message: 'Marked as read' });
};

const markAllRead = async (req, res) => {
  await prisma.notification.updateMany({
    where: { memberId: req.member?.id, isRead: false },
    data: { isRead: true },
  });
  res.json({ message: 'All notifications marked as read' });
};

// ─── REPORT CONTROLLER ────────────────────────────────────

const getReports = async (req, res) => {
  const [
    projectsByStatus,
    tasksByStatus,
    tasksByPriority,
    memberWorkload,
    leadsOverview,
  ] = await Promise.all([
    prisma.project.groupBy({ by: ['status'], _count: { id: true } }),
    prisma.task.groupBy({ by: ['status'], _count: { id: true } }),
    prisma.task.groupBy({ by: ['priority'], _count: { id: true } }),
    prisma.member.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true, fullName: true,
        _count: {
          select: { assignedTasks: true, projectMemberships: true },
        },
      },
    }),
    prisma.lead.groupBy({ by: ['status'], _count: { id: true } }),
  ]);

  const projects = await prisma.project.findMany({
    select: {
      id: true, name: true, clientName: true, status: true,
      startDate: true, endDate: true,
      _count: { select: { tasks: true } },
      tasks: { select: { status: true } },
    },
  });

  const projectsWithProgress = projects.map(p => {
    const total = p.tasks.length;
    const done = p.tasks.filter(t => t.status === 'DONE').length;
    return {
      ...p,
      progress: total > 0 ? Math.round((done / total) * 100) : 0,
      tasks: undefined,
    };
  });

  res.json({
    projectsByStatus,
    tasksByStatus,
    tasksByPriority,
    memberWorkload,
    leadsOverview,
    projects: projectsWithProgress,
  });
};

module.exports = {
  getDemos, createDemo, updateDemo, deleteDemo,
  getDocs, createDoc, updateDoc, uploadDocFile, deleteDocFile,
  getProjects, getProjectById, createProject, updateProject, addProjectMember, removeProjectMember,
  getTasks, createTask, updateTask, deleteTask, getTaskComments, addTaskComment,
  getChatMessages, sendChatMessage, pinMessage, getPinnedMessages,
  getNotifications, markRead, markAllRead,
  getReports,
};
