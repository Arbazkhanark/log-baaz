import { DynamicModule, Module } from '@nestjs/common';
import { UniversalLogger, LoggerOptions } from './core.js';

@Module({})
export class LoggerModule {
  static forRoot(options: LoggerOptions = {}): DynamicModule {
    return {
      module: LoggerModule,
      providers: [
        {
          provide: 'UniversalLogger',
          useValue: new UniversalLogger(options),
        },
      ],
      exports: ['UniversalLogger'],
    };
  }
}
