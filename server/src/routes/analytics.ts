import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

export const analyticsRouter = Router();

analyticsRouter.use(requireAuth);

analyticsRouter.get('/summary', async (req, res, next) => {
  try {
    const scope =
      req.user!.role === 'ADMIN'
        ? {}
        : { OR: [{ creatorId: req.user!.sub }, { assigneeId: req.user!.sub }] };

    const [byStatus, byPriority, overdue, workload, resolved] = await Promise.all([
      prisma.ticket.groupBy({
        by: ['status'],
        where: scope,
        _count: { _all: true },
      }),
      prisma.ticket.groupBy({
        by: ['priority'],
        where: scope,
        _count: { _all: true },
      }),
      prisma.ticket.count({
        where: {
          ...scope,
          dueAt: { lt: new Date() },
          status: { notIn: ['RESOLVED', 'CLOSED'] },
        },
      }),
      prisma.ticket.groupBy({
        by: ['assigneeId'],
        where: { ...scope, status: { notIn: ['RESOLVED', 'CLOSED'] } },
        _count: { _all: true },
      }),
      prisma.ticket.findMany({
        where: { ...scope, resolvedAt: { not: null } },
        select: { createdAt: true, resolvedAt: true },
      }),
    ]);

    const avgResolutionHours =
      resolved.length === 0
        ? null
        : resolved.reduce(
            (sum, t) =>
              sum + (t.resolvedAt!.getTime() - t.createdAt.getTime()) / 1000 / 60 / 60,
            0,
          ) / resolved.length;

    res.json({
      byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r._count._all])),
      byPriority: Object.fromEntries(byPriority.map((r) => [r.priority, r._count._all])),
      overdue,
      avgResolutionHours,
      workload: workload.map((r) => ({ assigneeId: r.assigneeId, open: r._count._all })),
    });
  } catch (err) {
    next(err);
  }
});
