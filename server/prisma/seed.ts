import { PrismaClient, Role, TicketPriority, TicketStatus } from '@prisma/client';
import { hashPassword } from '../src/utils/password.js';

const prisma = new PrismaClient();

async function main() {
  const adminPw = await hashPassword('admin1234');
  const userPw = await hashPassword('user1234');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@smartdesk.local' },
    update: {},
    create: {
      email: 'admin@smartdesk.local',
      name: 'Admin',
      passwordHash: adminPw,
      role: Role.ADMIN,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@smartdesk.local' },
    update: {},
    create: {
      email: 'user@smartdesk.local',
      name: 'Demo User',
      passwordHash: userPw,
      role: Role.USER,
    },
  });

  await prisma.ticket.createMany({
    data: [
      {
        title: 'Cannot log in to portal',
        description: 'Getting 401 after submitting credentials.',
        status: TicketStatus.OPEN,
        priority: TicketPriority.HIGH,
        category: 'Account',
        creatorId: user.id,
      },
      {
        title: 'Request: increase storage quota',
        description: 'Running out of space on shared drive.',
        status: TicketStatus.IN_PROGRESS,
        priority: TicketPriority.MEDIUM,
        category: 'Storage',
        creatorId: user.id,
        assigneeId: admin.id,
      },
    ],
  });

  console.log('Seeded admin and user, plus 2 tickets.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
