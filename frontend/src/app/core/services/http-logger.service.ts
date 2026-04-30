import { Injectable } from '@angular/core';

/**
 * Service responsible for logging HTTP requests and responses.
 * Follows Single Responsibility Principle: only handles HTTP logging logic.
 * Can be easily configured or replaced without affecting interceptors.
 */
@Injectable({ providedIn: 'root' })
export class HttpLoggerService {
  private readonly logStyle = 'color: #0f3460; font-weight: 600';

  /**
   * Logs HTTP request completion with method, endpoint, and duration.
   * @param method HTTP method (GET, POST, PUT, etc.)
   * @param url Full request URL
   * @param durationMs Time taken for the request in milliseconds
   */
  logRequest(method: string, url: string, durationMs: number): void {
    const shortUrl = this.extractShortPath(url);
    const formattedDuration = durationMs.toFixed(2);

    console.log(
      `%c[HTTP ${method}] /${shortUrl} - ${formattedDuration}ms`,
      this.logStyle,
    );
  }

  /**
   * Extracts a short, readable path from a full URL.
   * Example: 'https://api.example.com/api/orders/123' → 'orders/123'
   * @param url Full URL to extract path from
   * @returns Short path representation
   */
  private extractShortPath(url: string): string {
    return url.split('/api/').pop() || url;
  }
}
