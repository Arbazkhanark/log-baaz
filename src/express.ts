import { Request, Response, NextFunction } from 'express';
import { logger as defaultLogger, UniversalLogger } from './core.js';
import onFinished from 'on-finished';
import { v4 as uuidv4 } from 'uuid';
import { createNamespace } from 'cls-hooked';

const namespace = createNamespace('logger-context');

export const expressLogger = (options: any = {}) => {
  const instance = new UniversalLogger({ ...options, logLevel: 'info' });

  return (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    const traceId = uuidv4();
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const userAgent = req.get('User-Agent') || 'unknown';

    namespace.run(() => {
      namespace.set('traceId', traceId);

      instance.info('Request received', {
        functionName: 'ExpressMiddleware',
        method: req.method,
        url: req.originalUrl || req.url,
        ip,
        userAgent,
        body: JSON.stringify(req.body || {}),
        queries: JSON.stringify(req.query),
        traceId,
      });

      onFinished(res, () => {
        const duration = Date.now() - start;
        const contentLength = res.get('Content-Length') || '0';

        instance.info('Response sent', {
          functionName: 'ExpressMiddleware',
          method: req.method,
          url: req.originalUrl || req.url,
          status: res.statusCode,
          ip,
          userAgent,
          responseTime: `${duration}ms`,
          contentLength,
          sendData: JSON.stringify(res.locals.sendData || ''),
          traceId,
        });
      });

      next();
    });
  };
};