const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');
const { emitNotification } = require('./socket');

const prisma = new PrismaClient();

// ─── DAILY LEAD FOLLOW-UP REMINDERS (8:00 AM every day) ──
cron.schedule('0 8 * * *', async () => {
  console.log('[Cron] Running lead follow-up reminders...');
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const leads = await prisma.lead.findMany({
      where: {
        followupDate: { gte: today, lt: tomorrow },
        status: { notIn: ['CONVERTED', 'LOST'] },
        assignedTo: { isNot: null },
      },
      include: { assignedTo: true },
    });

    for (const lead of leads) {
      if (!lead.assignedTo) continue;
      const notification = await prisma.notification.create({
        data: {
          memberId: lead.assignedTo.id,
          section: 'BDE',
          message: `Follow-up due today: ${lead.leadName} (${lead.company})`,
          metadata: { leadId: lead.id, type: 'FOLLOWUP_REMINDER' },
        },
      });
      emitNotification(lead.assignedTo.userId, notification);
    }

    console.log(`[Cron] Sent ${leads.length} follow-up reminders`);
  } catch (err) {
    console.error('[Cron] Follow-up error:', err.message);
  }
});

// ─── DEMO REMINDERS (every 15 minutes) ──────────────────
cron.schedule('*/15 * * * *', async () => {
  try {
    const now = new Date();
    const in60 = new Date(now.getTime() + 60 * 60 * 1000);
    const in61 = new Date(now.getTime() + 61 * 60 * 1000);

    const demos = await prisma.demo.findMany({
      where: {
        demoDate: { gte: in60, lt: in61 },
        status: 'SCHEDULED',
        reminderSent: false,
        assignedTo: { isNot: null },
      },
      include: { assignedTo: true },
    });

    for (const demo of demos) {
      if (!demo.assignedTo) continue;
      const notification = await prisma.notification.create({
        data: {
          memberId: demo.assignedTo.id,
          section: 'BDE',
          message: `Demo in 1 hour: ${demo.title} with ${demo.clientName}`,
          metadata: { demoId: demo.id, type: 'DEMO_REMINDER' },
        },
      });
      emitNotification(demo.assignedTo.userId, notification);
      await prisma.demo.update({
        where: { id: demo.id },
        data: { reminderSent: true },
      });
    }
  } catch (err) {
    console.error('[Cron] Demo reminder error:', err.message);
  }
});

console.log('[Cron] Jobs scheduled: follow-up reminders + demo reminders');
