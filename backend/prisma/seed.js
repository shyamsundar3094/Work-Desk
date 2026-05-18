const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const dobToPassword = (dob) => {
  const d = new Date(dob);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}-${mm}-${yy}`;
};

async function main() {
  console.log('🌱 Seeding WorkDesk database...');

  // Admin user
  const adminPassword = await bcrypt.hash('Admin@1234', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@workdesk.in' },
    update: {},
    create: {
      email: 'admin@workdesk.in',
      password: adminPassword,
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin created:', admin.email);

  // Members
  const membersData = [
    { name: 'Ravi Kumar', email: 'ravi@workdesk.in', dob: '1992-05-15', designation: 'BDE / BA', phone: '9876540001' },
    { name: 'Sunita Rao', email: 'sunita@workdesk.in', dob: '1994-08-22', designation: 'BDE / BA', phone: '9876540002' },
    { name: 'Karthik M', email: 'karthik@workdesk.in', dob: '1995-03-10', designation: 'Full Stack Developer', phone: '9876540003' },
    { name: 'Divya S', email: 'divya@workdesk.in', dob: '1996-11-05', designation: 'Frontend Developer', phone: '9876540004' },
    { name: 'Arun T', email: 'arun@workdesk.in', dob: '1993-07-18', designation: 'QA Engineer', phone: '9876540005' },
  ];

  const members = [];
  for (const m of membersData) {
    const rawPwd = dobToPassword(m.dob);
    const hashedPwd = await bcrypt.hash(rawPwd, 12);
    const user = await prisma.user.upsert({
      where: { email: m.email },
      update: {},
      create: {
        email: m.email,
        password: hashedPwd,
        role: 'MEMBER',
        member: {
          create: {
            fullName: m.name,
            email: m.email,
            phone: m.phone,
            dateOfBirth: new Date(m.dob),
            designation: m.designation,
            status: 'ACTIVE',
          },
        },
      },
      include: { member: true },
    });
    members.push(user.member);
    console.log(`✅ Member: ${m.name} | Login: ${m.email} / ${rawPwd}`);
  }

  // Leads
  const leads = await Promise.all([
    prisma.lead.create({ data: { leadName: 'Arjun Sharma', company: 'TechNova Pvt Ltd', email: 'arjun@technova.in', phone: '9876543210', source: 'LINKEDIN', category: 'HOT', status: 'INTERESTED', assignedToId: members[0].id, notes: 'Decision maker, needs IMS demo', followupDate: new Date('2025-05-02') } }),
    prisma.lead.create({ data: { leadName: 'Priya Mehta', company: 'RetailMax', email: 'priya@retailmax.com', phone: '9123456780', source: 'REFERRAL', category: 'WARM', status: 'CONTACTED', assignedToId: members[1].id, notes: 'Interested in cloud modules', followupDate: new Date('2025-05-05') } }),
    prisma.lead.create({ data: { leadName: 'Deepika Nair', company: 'MedPlus Healthcare', email: 'deepika@medplus.in', phone: '9876501234', source: 'WEBSITE', category: 'HOT', status: 'NEGOTIATION', assignedToId: members[1].id, notes: 'Finalize pricing', followupDate: new Date('2025-05-01') } }),
    prisma.lead.create({ data: { leadName: 'Kiran Reddy', company: 'AgroTech Solutions', email: 'kiran@agrotech.in', phone: '9000123456', source: 'LINKEDIN', category: 'WARM', status: 'CONVERTED', assignedToId: members[0].id, notes: 'Deal closed ₹4.2L' } }),
  ]);
  console.log(`✅ ${leads.length} leads created`);

  // Projects
  const project1 = await prisma.project.create({
    data: {
      name: 'IMS Core Platform',
      clientName: 'TechNova Pvt Ltd',
      description: 'Inventory management system with analytics and reporting',
      startDate: new Date('2025-02-01'),
      endDate: new Date('2025-06-30'),
      status: 'ONGOING',
      managerId: members[0].id,
      members: { create: [members[0], members[2], members[3], members[4]].map(m => ({ memberId: m.id })) },
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'MedPlus Patient Portal',
      clientName: 'MedPlus Healthcare',
      description: 'Patient management and billing system',
      startDate: new Date('2025-01-15'),
      endDate: new Date('2025-05-31'),
      status: 'ONGOING',
      managerId: members[1].id,
      members: { create: [members[1], members[2], members[4]].map(m => ({ memberId: m.id })) },
    },
  });
  console.log(`✅ 2 projects created`);

  // Tasks for project 1
  await prisma.task.createMany({
    data: [
      { projectId: project1.id, title: 'Setup PostgreSQL schema', description: 'Design and migrate database', assigneeId: members[2].id, sprint: 'Sprint 1', priority: 'HIGH', status: 'DONE', dueDate: new Date('2025-04-10'), position: 1 },
      { projectId: project1.id, title: 'Build REST API endpoints', description: 'Inventory CRUD APIs', assigneeId: members[2].id, sprint: 'Sprint 2', priority: 'HIGH', status: 'IN_PROGRESS', dueDate: new Date('2025-05-10'), position: 2 },
      { projectId: project1.id, title: 'Analytics dashboard UI', description: 'Charts and reports interface', assigneeId: members[3].id, sprint: 'Sprint 2', priority: 'MEDIUM', status: 'IN_PROGRESS', dueDate: new Date('2025-05-15'), position: 3 },
      { projectId: project1.id, title: 'QA regression testing', description: 'Full regression test cycle', assigneeId: members[4].id, sprint: 'Sprint 2', priority: 'CRITICAL', status: 'TODO', dueDate: new Date('2025-05-20'), position: 4 },
      { projectId: project1.id, title: 'UI design system', description: 'Component library setup', assigneeId: members[3].id, sprint: 'Sprint 1', priority: 'MEDIUM', status: 'IN_REVIEW', dueDate: new Date('2025-05-05'), position: 5 },
    ],
  });
  console.log(`✅ Tasks created`);

  // Demo
  await prisma.demo.create({
    data: {
      leadId: leads[0].id,
      clientName: 'Arjun Sharma',
      title: 'IMS Full Demo',
      demoDate: new Date('2025-05-02T11:00:00'),
      mode: 'ONLINE',
      meetingLink: 'https://meet.google.com/abc-def-ghi',
      assignedToId: members[0].id,
      status: 'SCHEDULED',
      notes: 'Prepare analytics module walkthrough',
    },
  });
  console.log(`✅ Demo created`);

  console.log('\n🎉 Seed complete!\n');
  console.log('─────────────────────────────────────────');
  console.log('ADMIN LOGIN:');
  console.log('  Email:    admin@workdesk.in');
  console.log('  Password: Admin@1234');
  console.log('─────────────────────────────────────────');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
