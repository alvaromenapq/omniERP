import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { HttpLoggerService } from '../services/http-logger.service';

/**
 * HTTP interceptor for request timing and logging.
 * Separates timing logic from logging service for better testability and maintainability.
 * Dependency Inversion: depends on HttpLoggerService interface.
 */
export const timingInterceptor: HttpInterceptorFn = (req, next) => {
  const logger = inject(HttpLoggerService);
  const startTime = performance.now();
  const method = req.method;
  const url = req.url;

  return next(req).pipe(
    finalize(() => {
      const endTime = performance.now();
      const durationMs = endTime - startTime;
      logger.logRequest(method, url, durationMs);
    }),
  );
};
