import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function sendSuccess<T>(
  res: Response, 
  data: T, 
  pagination?: PaginationMeta, 
  statusCode: number = 200
) {
  return res.status(statusCode).json({
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: `req_${uuidv4().slice(0, 8)}`,
      ...(pagination ? { pagination } : {})
    }
  });
}

export function sendError(
  res: Response,
  code: string,
  message: string,
  statusCode: number = 400,
  details?: any
) {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      requestId: `req_${uuidv4().slice(0, 8)}`,
      timestamp: new Date().toISOString()
    }
  });
}
