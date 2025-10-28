import * as winston from 'winston';
import { v4 as uuidv4 } from 'uuid';
import { createNamespace } from 'cls-hooked';
import { format } from 'winston';
import { pid } from 'process';
import chalk from 'chalk';
import DailyRotateFile from 'winston-daily-rotate-file';
import { LoggerCircuitBreaker, CircuitBreakerOptions } from './circuit-breaker.js';

// CLS for traceId
const namespace = createNamespace('logger-context');

export interface LoggerOptions extends CircuitBreakerOptions {
  mode?: 'simple' | 'advanced';
  logLevel?: string;
  excludeFields?: string[];
  includeIp?: boolean;
  includeUserAgent?: boolean;
  includeParams?: boolean;
  includeQueries?: boolean;
  includeResponseHeaders?: boolean;
  includeSendData?: boolean;
  rotationMaxSize?: string;
  rotationMaxFiles?: string;
  circuitBreakerCount?: number;
  circuitBreakerTime?: number;
  circuitBreakerCooldown?: number;
  circuitBreakerCallback?: () => void;
}

export interface LogData {
  id?: string;
  status?: number;
  method?: string;
  url?: string;
  ip?: string;
  userAgent?: string;
  body?: string;
  queries?: string;
  params?: string;
  responseHeaders?: string;
  traceId?: string;
  sendData?: string;
  userId?: string;
  functionName?: string;
  [key: string]: any;
}

export class UniversalLogger {
  private logger: winston.Logger;
  private options: LoggerOptions;
  private circuitBreaker: LoggerCircuitBreaker;

  constructor(options: LoggerOptions = {}) {
    this.options = {
      mode: options.mode || 'simple',
      logLevel: options.logLevel || 'info',
      excludeFields: options.excludeFields || [],
      includeIp: options.includeIp ?? true,
      includeUserAgent: options.includeUserAgent ?? false,
      includeParams: options.includeParams ?? false,
      includeQueries: options.includeQueries ?? false,
      includeResponseHeaders: options.includeResponseHeaders ?? false,
      includeSendData: options.includeSendData ?? false,
      rotationMaxSize: options.rotationMaxSize ?? '20m',
      rotationMaxFiles: options.rotationMaxFiles ?? '14d',
      circuitBreakerCount: options.circuitBreakerCount ?? 100,
      circuitBreakerTime: options.circuitBreakerTime ?? 60000,
      circuitBreakerCooldown: options.circuitBreakerCooldown ?? 300000,
      circuitBreakerCallback: options.circuitBreakerCallback,
    };

    this.circuitBreaker = new LoggerCircuitBreaker(this, {
      circuitBreakerCount: this.options.circuitBreakerCount,
      circuitBreakerTime: this.options.circuitBreakerTime,
      circuitBreakerCooldown: this.options.circuitBreakerCooldown,
      circuitBreakerCallback: this.options.circuitBreakerCallback,
    });

    const simpleFormat = format.printf(({ level, message, timestamp, ...metadata }) => {
      const time = chalk.green(new Date(timestamp as string | number | Date).toLocaleTimeString());
      const traceId = metadata.traceId ? chalk.cyan(metadata.traceId) : chalk.cyan('N/A');
      const method = metadata.method || '';
      const url = metadata.url || '';
      const ip = this.options.includeIp && metadata.ip ? ` from ${metadata.ip}` : '';
      const status = metadata.status ? `, Status: ${metadata.status}` : '';
      const functionName = metadata.functionName || 'UniversalLogger';

      // Colorize logger prefix based on log level (no bold)
      let coloredPrefix: string;
      switch (level.toUpperCase()) {
        case 'INFO':
          coloredPrefix = chalk.blue(`[UniversalLogger] ${pid}`);
          break;
        case 'WARN':
          coloredPrefix = chalk.yellow(`[UniversalLogger] ${pid}`);
          break;
        case 'ERROR':
          coloredPrefix = chalk.red(`[UniversalLogger] ${pid}`);
          break;
        case 'DEBUG':
          coloredPrefix = chalk.magenta(`[UniversalLogger] ${pid}`);
          break;
        default:
          coloredPrefix = `[UniversalLogger] ${pid}`;
      }

      // Colorize log level
      let coloredLevel: string;
      switch (level.toUpperCase()) {
        case 'INFO':
          coloredLevel = chalk.blue(level.toUpperCase());
          break;
        case 'WARN':
          coloredLevel = chalk.yellow(level.toUpperCase());
          break;
        case 'ERROR':
          coloredLevel = chalk.red(level.toUpperCase());
          break;
        case 'DEBUG':
          coloredLevel = chalk.magenta(level.toUpperCase());
          break;
        default:
          coloredLevel = level.toUpperCase();
      }

      // Build simplified message for simple mode
      let logMessage = `${message}${method ? `: ${method} ${url}${status}${ip}` : ''}`;

      // Append optional fields if enabled
      const optionalFields: string[] = [];
      if (this.options.includeParams && metadata.params) optionalFields.push(`params: ${metadata.params}`);
      if (this.options.includeQueries && metadata.queries) optionalFields.push(`queries: ${metadata.queries}`);
      if (this.options.includeResponseHeaders && metadata.responseHeaders) optionalFields.push(`responseHeaders: ${metadata.responseHeaders}`);
      if (this.options.includeSendData && metadata.sendData) optionalFields.push(`sendData: ${metadata.sendData}`);
      if (optionalFields.length > 0) {
        logMessage += ` [${optionalFields.join(', ')}]`;
      }

      // Append additional metadata (excluding core fields)
      const extraFields = Object.keys(metadata).filter(
        (key) => !['id', 'method', 'url', 'ip', 'status', 'traceId', 'userAgent', 'body', 'queries', 'params', 'responseHeaders', 'sendData', 'userId', 'functionName'].includes(key)
      );
      if (extraFields.length > 0) {
        const extraData = extraFields.map((key) => `${key}: ${metadata[key]}`).join(', ');
        logMessage += ` [${extraData}]`;
      }

      return `${coloredPrefix} - ${time}  ${coloredLevel} [${functionName}] ${logMessage} (Trace: ${traceId})`;
    });

    this.logger = winston.createLogger({
      level: this.options.logLevel,
      format: format.combine(
        format.timestamp(),
        this.options.mode === 'simple'
          ? simpleFormat
          : format.combine(format.json(), format.metadata())
      ),
      transports: [
        new winston.transports.Console(),
        ...(this.options.mode === 'advanced'
          ? [new DailyRotateFile({
            filename: 'logs/app-%DATE%.log',
            datePattern: 'YYYY-MM-DD',
            zippedArchive: true,
            maxSize: this.options.rotationMaxSize,
            maxFiles: this.options.rotationMaxFiles,
          })]
          : []),
      ],
    });
  }

  enableLoggerCircuitBreaker(): void {
    this.circuitBreaker.enable();
  }

  log(level: string, message: string, data: LogData = {}) {
    if (!this.circuitBreaker.isEnabled()) return;

    let traceId: string | undefined;
    try {
      traceId = namespace.get('traceId') || uuidv4();
      namespace.set('traceId', traceId);
    } catch (error) {
      traceId = data.traceId || uuidv4();
    }

    const filteredData: Record<string, any> = { ...data, traceId };
    this.options.excludeFields?.forEach((field) => delete filteredData[field]);

    if (level.toLowerCase() === 'error' || (filteredData.status && filteredData.status >= 400 && filteredData.status !== 404)) {
      this.circuitBreaker.incrementErrorCount();
    }

    this.logger.log({ level, message, ...filteredData });
  }

  debug(message: string, data: LogData = {}) {
    this.log('debug', message, data);
  }

  info(message: string, data: LogData = {}) {
    this.log('info', message, data);
  }

  warn(message: string, data: LogData = {}) {
    this.log('warn', message, data);
  }

  error(message: string, data: LogData = {}) {
    this.log('error', message, data);
  }

  initTraceId(callback: () => void) {
    namespace.run(() => {
      namespace.set('traceId', uuidv4());
      callback();
    });
  }
}

// Initialize default logger with debug level for developer logs
export const logger = new UniversalLogger({
  logLevel: 'debug', // Enable debug logs for developer usage
  mode: 'simple',
  includeIp: true,
  includeUserAgent: false,
  includeParams: false,
  includeQueries: true,
  includeResponseHeaders: false,
  includeSendData: true,
  rotationMaxSize: '100k',
  rotationMaxFiles: '1d',
  circuitBreakerCount: 5,
  circuitBreakerTime: 30000,
  circuitBreakerCooldown: 60000,
  circuitBreakerCallback: () => console.log('Logging disabled due to circuit breaker'),
});


