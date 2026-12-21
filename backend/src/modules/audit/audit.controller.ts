import { Router, Request, Response } from 'express';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { sendSuccess } from '../../common/utils/response.js';

export const auditRouter = Router();

auditRouter.use(authMiddleware);

const getLogsHandler = async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const limit = parseInt(req.query.limit as string) || 50;
  const offset = parseInt(req.query.offset as string) || 0;

  const { items } = await AuditRepository.findLogs(orgId, limit, offset);

  const enriched = items.map((log) => ({
    ...log,
    actorName: log.actor?.name || 'System',
    actorEmail: log.actor?.email,
  }));

  return sendSuccess(res, enriched);
};

auditRouter.get('/', getLogsHandler);
auditRouter.get('', getLogsHandler);
