// import { UniversalLogger } from './core.js';

// export interface CircuitBreakerOptions {
//   circuitBreakerCount?: number; // Max error logs before disabling
//   circuitBreakerTime?: number; // Time window in ms for counting errors
//   circuitBreakerCooldown?: number; // Cooldown period in ms before re-enabling
//   circuitBreakerCallback?: () => void; // Optional callback when circuit breaker trips
// }

// export class LoggerCircuitBreaker {
//   private logger: UniversalLogger;
//   private options: CircuitBreakerOptions;
//   private errorCount: number = 0;
//   private isLoggingEnabled: boolean = true;
//   private interval: NodeJS.Timeout | null = null;

//   constructor(logger: UniversalLogger, options: CircuitBreakerOptions = {}) {
//     this.logger = logger;
//     this.options = {
//       circuitBreakerCount: options.circuitBreakerCount ?? 100, // Default: 100 errors
//       circuitBreakerTime: options.circuitBreakerTime ?? 60000, // Default: 60s
//       circuitBreakerCooldown: options.circuitBreakerCooldown ?? 300000, // Default: 5min
//       circuitBreakerCallback: options.circuitBreakerCallback,
//     };
//   }

//   enable(): void {
//     if (this.interval) return; // Already enabled

//     this.isLoggingEnabled = true;
//     this.errorCount = 0;

//     this.interval = setInterval(() => {
//       if (this.errorCount >= this.options.circuitBreakerCount!) {
//         this.isLoggingEnabled = false;
//         this.logger.log('warn', 'Circuit breaker tripped: Logging disabled', {
//           functionName: 'LoggerCircuitBreaker',
//         });
//         if (this.options.circuitBreakerCallback) {
//           this.options.circuitBreakerCallback();
//         }
//         if (this.interval) {
//           clearInterval(this.interval);
//           this.interval = null;
//         }
//         setTimeout(() => {
//           this.isLoggingEnabled = true;
//           this.errorCount = 0;
//           this.logger.log('info', 'Circuit breaker reset: Logging re-enabled', {
//             functionName: 'LoggerCircuitBreaker',
//           });
//           this.enable(); // Restart interval
//         }, this.options.circuitBreakerCooldown);
//       } else {
//         this.errorCount = 0; // Reset count if threshold not reached
//       }
//     }, this.options.circuitBreakerTime);
//   }

//   isEnabled(): boolean {
//     return this.isLoggingEnabled;
//   }

//   incrementErrorCount(): void {
//     if (this.isLoggingEnabled) {
//       this.errorCount++;
//     }
//   }
// }













import { UniversalLogger } from './core.js';

export interface CircuitBreakerOptions {
  circuitBreakerCount?: number;
  circuitBreakerTime?: number;
  circuitBreakerCooldown?: number;
  circuitBreakerCallback?: () => void;
}

export class LoggerCircuitBreaker {
  private logger: UniversalLogger;
  private options: Required<CircuitBreakerOptions>;
  private errorCount = 0;
  private lastResetTime = Date.now();
  private isOpen = false;

  constructor(logger: UniversalLogger, options: CircuitBreakerOptions = {}) {
    this.logger = logger;
    this.options = {
      circuitBreakerCount: options.circuitBreakerCount ?? 5,
      circuitBreakerTime: options.circuitBreakerTime ?? 30000,
      circuitBreakerCooldown: options.circuitBreakerCooldown ?? 60000,
      circuitBreakerCallback: options.circuitBreakerCallback ?? (() => console.log('Logging disabled')),
    };
  }

  enable(): void {
    this.errorCount = 0;
    this.lastResetTime = Date.now();
    this.isOpen = false;
  }

  isEnabled(): boolean {
    if (!this.isOpen) return true;
    const now = Date.now();
    if (now - this.lastResetTime >= this.options.circuitBreakerCooldown) {
      this.isOpen = false;
      this.errorCount = 0;
      this.logger.log('info', 'Circuit breaker reset: Logging re-enabled', {
        functionName: 'LoggerCircuitBreaker',
      });
    }
    return !this.isOpen;
  }

  incrementErrorCount(): void {
    if (this.isOpen) return;
    const now = Date.now();
    if (now - this.lastResetTime > this.options.circuitBreakerTime) {
      this.errorCount = 1;
    } else {
      this.errorCount++;
    }
    this.lastResetTime = now;

    if (this.errorCount >= this.options.circuitBreakerCount) {
      this.isOpen = true;
      this.logger.log('warn', 'Circuit breaker tripped: Logging disabled', {
        functionName: 'LoggerCircuitBreaker',
      });
      this.options.circuitBreakerCallback();
    }
  }
}