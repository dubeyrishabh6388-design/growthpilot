import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';

export const tasksRouter = Router();

tasksRouter.use(authMiddleware);

// GET /api/v1/tasks
tasksRouter.get('/', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { status, priority, assigneeId } = req.query;

  const tasks = await prisma.task.findMany({
    where: {
      organizationId: orgId,
      ...(status ? { status: status as string } : {}),
      ...(priority ? { priority: priority as string } : {}),
      ...(assigneeId ? { assigneeId: assigneeId as string } : {}),
    },
    include: {
      assignee: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const enriched = tasks.map((t) => ({
    ...t,
    assigneeName: t.assignee?.name || 'Unassigned',
  }));

  return sendSuccess(res, enriched);
});

// POST /api/v1/tasks
tasksRouter.post('/', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { title, description, priority, assigneeId, dueAt, labels } = req.body;

  if (!title) {
    return sendError(res, 'VALIDATION_FAILED', 'Task title is required', 400);
  }

  const newTask = await prisma.task.create({
    data: {
      organizationId: orgId,
      title,
      description: description || '',
      status: 'TODO',
      priority: priority || 'MEDIUM',
      ownerId: req.user!.userId,
      assigneeId: assigneeId || req.user!.userId,
      dueAt: dueAt ? new Date(dueAt) : null,
      labels: labels || [],
    },
  });

  return sendSuccess(res, newTask, undefined, 201);
});

// PATCH /api/v1/tasks/:id
tasksRouter.patch('/:id', async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const task = await prisma.task.findFirst({
    where: { id, organizationId: req.user!.organizationId },
  });

  if (!task) {
    return sendError(res, 'NOT_FOUND', 'Task not found', 404);
  }

  const { status, priority, assigneeId, dueAt } = req.body;
  const updated = await prisma.task.update({
    where: { id: task.id },
    data: {
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      ...(assigneeId !== undefined ? { assigneeId } : {}),
      ...(dueAt ? { dueAt: new Date(dueAt) } : {}),
    },
  });

  return sendSuccess(res, updated);
});
