import { execSync } from 'node:child_process';
import { afterAll, beforeAll, beforeEach } from 'vitest';

export function useDatabase(): void {
  beforeAll(() => {
    if (!process.env.DATABASE_URL?.includes('smartdesk_test')) {
      throw new Error(
        'Refusing to run DB tests: DATABASE_URL must include "smartdesk_test".',
      );
    }
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  });

  beforeEach(async () => {
    const { prisma } = await import('../src/db.js');
    await prisma.$transaction([
      prisma.ticketHistory.deleteMany(),
      prisma.comment.deleteMany(),
      prisma.ticket.deleteMany(),
      prisma.user.deleteMany(),
    ]);
  });

  afterAll(async () => {
    const { prisma } = await import('../src/db.js');
    await prisma.$disconnect();
  });
}
