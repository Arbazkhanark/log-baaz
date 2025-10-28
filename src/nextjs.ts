// import { NextApiRequest, NextApiResponse } from 'next';
// import { UniversalLogger, LogData, LoggerOptions } from './core';

// export function nextLogger(options: LoggerOptions = {}) {
//   const logger = new UniversalLogger(options);

//   return (handler: (req: NextApiRequest, res: NextApiResponse) => void) => {
//     return (req: NextApiRequest, res: NextApiResponse) => {
//       logger.initTraceId(() => {
//         const logData: LogData = {
//           id: uuidv4(),
//           method: req.method,
//           url: req.url,
//           ip: req.headers['x-forwarded-for'] as string || req.socket.remoteAddress,
//           userAgent: req.headers['user-agent'],
//           body: options.mode === 'simple' ? undefined : JSON.stringify(req.body),
//           queries: JSON.stringify(req.query),
//           params: JSON.stringify(req.query), // Next.js uses query for params
//           userId: (req as any).user?.id,
//         };

//         logger.log('info', `Request received`, logData);

//         const originalEnd = res.end;
//         res.end = function (body) {
//           logData.status = res.statusCode;
//           logData.responseHeaders = JSON.stringify(res.getHeaders());
//           logData.sendData = options.mode === 'simple' ? undefined : body?.toString();
//           logger.log('info', `Response sent`, logData);
//           return originalEnd.apply(res, arguments);
//         };

//         return handler(req, res);
//       });
//     };
//   };
// }





// import { NextApiRequest, NextApiResponse } from 'next';
// import { NextRequest, NextResponse } from 'next/server';
// import { UniversalLogger, LogData, LoggerOptions } from './core';
// import { v4 as uuidv4 } from 'uuid';

// // Pages Router (pages/api/)
// export function nextLogger(options: LoggerOptions = {}) {
//   const logger = new UniversalLogger(options);

//   return (handler: (req: NextApiRequest, res: NextApiResponse) => void) => {
//     return (req: NextApiRequest, res: NextApiResponse) => {
//       logger.initTraceId(() => {
//         const logData: LogData = {
//           id: uuidv4(),
//           method: req.method,
//           url: req.url,
//           ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '',
//           userAgent: req.headers['user-agent'],
//           body: options.mode === 'simple' ? undefined : JSON.stringify(req.body),
//           queries: JSON.stringify(req.query),
//           params: JSON.stringify(req.query), // Next.js Pages Router uses query for params
//           userId: (req as any).user?.id,
//         };

//         logger.log('info', `Request received`, logData);

//         const originalEnd = res.end;
//         res.end = function (body) {
//           logData.status = res.statusCode;
//           logData.responseHeaders = JSON.stringify(res.getHeaders());
//           logData.sendData = options.mode === 'simple' ? undefined : body?.toString();
//           logger.log('info', `Response sent`, logData);
//           return originalEnd.apply(res, arguments as any);
//         };

//         return handler(req, res);
//       });
//     };
//   };
// }

// // App Router (app/api/)
// export function nextAppRouterLogger(options: LoggerOptions = {}) {
//   const logger = new UniversalLogger(options);

//   return (handler: (req: NextRequest) => Promise<NextResponse>) => {
//     return async (req: NextRequest) => {
//       return logger.initTraceId(async () => {
//         const logData: LogData = {
//           id: uuidv4(),
//           method: req.method,
//           url: req.url,
//           ip: req.headers.get('x-forwarded-for') || req.ip || '',
//           userAgent: req.headers.get('user-agent') || '',
//           body: options.mode === 'simple' ? undefined : await req.text(),
//           queries: JSON.stringify(Object.fromEntries(req.nextUrl.searchParams)),
//           params: JSON.stringify(Object.fromEntries(req.nextUrl.searchParams)), // App Router uses searchParams
//           userId: (req as any).user?.id,
//         };

//         logger.log('info', `Request received`, logData);

//         const response = await handler(req);

//         logData.status = response.status;
//         logData.responseHeaders = JSON.stringify(Object.fromEntries(response.headers));
//         logData.sendData = options.mode === 'simple' ? undefined : await response.text();
//         logger.log('info', `Response sent`, logData);

//         return response;
//       });
//     };
//   };
// }