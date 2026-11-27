import { Router } from 'express';
import { z } from 'zod';
import { Prisma, TicketPriority, TicketStatus } from '@prisma/client';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

export const ticketsRouter = Router();

ticketsRouter.use(requireAuth);

const createSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  priority: z.nativeEnum(TicketPriority).optional(),
  category: z.string().max(100).optional(),
  dueAt: z.string().datetime().optional(),
});

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(5000).optional(),
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  category: z.string().max(100).nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
});

const listQuerySchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  assigneeId: z.string().optional(),
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

ticketsRouter.get('/', async (req, res, next) => {
  try {
    const { status, priority, assigneeId, q, page, pageSize } = listQuerySchema.parse(req.query);
    const where: Prisma.TicketWhereInput = {};
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (req.user!.role !== 'ADMIN') {
      where.OR = [
        ...(where.OR ?? []),
        { creatorId: req.user!.sub },
        { assigneeId: req.user!.sub },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.ticket.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          creator: { select: { id: true, name: true, email: true } },
          assignee: { select: { id: true, name: true, email: true } },
          _count: { select: { comments: true } },
        },
      }),
      prisma.ticket.count({ where }),
    ]);

    res.json({ items, total, page, pageSize });
  } catch (err) {
    next(err);
  }
});

ticketsRouter.post('/', async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const ticket = await prisma.ticket.create({
      data: {
        ...data,
        dueAt: data.dueAt ? new Date(data.dueAt) : null,
        creatorId: req.user!.sub,
      },
    });
    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
});

ticketsRouter.get('/:id', async (req, res, next) => {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, name: true, email: true } } },
        },
        history: {
          orderBy: { createdAt: 'asc' },
          include: { user: { select: { id: true, name: true } } },
        },
      },
    });
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }
    if (
      req.user!.role !== 'ADMIN' &&
      ticket.creatorId !== req.user!.sub &&
      ticket.assigneeId !== req.user!.sub
    ) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    res.json(ticket);
  } catch (err) {
    next(err);
  }
});

ticketsRouter.patch('/:id', async (req, res, next) => {
  try {
    const patch = updateSchema.parse(req.body);
    const existing = await prisma.ticket.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }

    const isAdmin = req.user!.role === 'ADMIN';
    const isCreator = existing.creatorId === req.user!.sub;
    const isAssignee = existing.assigneeId === req.user!.sub;

    if (!isAdmin && !isCreator && !isAssignee) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    if (!isAdmin && (patch.assigneeId !== undefined || patch.priority !== undefined)) {
      res.status(403).json({ error: 'Only admins can change assignee or priority' });
      return;
    }

    const changes: { field: string; oldValue: string | null; newValue: string | null }[] = [];
    const track = <K extends keyof typeof patch>(field: K, oldVal: unknown, newVal: unknown) => {
      if (newVal !== undefined && oldVal !== newVal) {
        changes.push({
          field: String(field),
          oldValue: oldVal == null ? null : String(oldVal),
          newValue: newVal == null ? null : String(newVal),
        });
      }
    };
    track('status', existing.status, patch.status);
    track('priority', existing.priority, patch.priority);
    track('assigneeId', existing.assigneeId, patch.assigneeId);
    track('category', existing.category, patch.category);

    const resolvedAt =
      patch.status && patch.status === TicketStatus.RESOLVED && existing.status !== TicketStatus.RESOLVED
        ? new Date()
        : patch.status && patch.status !== TicketStatus.RESOLVED
          ? null
          : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      const t = await tx.ticket.update({
        where: { id: req.params.id },
        data: {
          ...patch,
          dueAt:
            patch.dueAt === undefined ? undefined : patch.dueAt === null ? null : new Date(patch.dueAt),
          ...(resolvedAt !== undefined ? { resolvedAt } : {}),
        },
      });
      if (changes.length) {
        await tx.ticketHistory.createMany({
          data: changes.map((c) => ({ ...c, ticketId: t.id, userId: req.user!.sub })),
        });
      }
      return t;
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

const commentSchema = z.object({ body: z.string().min(1).max(5000) });

ticketsRouter.post('/:id/comments', async (req, res, next) => {
  try {
    const { body } = commentSchema.parse(req.body);
    const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id } });
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }
    if (
      req.user!.role !== 'ADMIN' &&
      ticket.creatorId !== req.user!.sub &&
      ticket.assigneeId !== req.user!.sub
    ) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const comment = await prisma.comment.create({
      data: { body, ticketId: ticket.id, authorId: req.user!.sub },
      include: { author: { select: { id: true, name: true, email: true } } },
    });
    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
});
