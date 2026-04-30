import { Injectable } from '@nestjs/common';
import { ICacheService } from './cache.service.interface';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

@Injectable()
export class InMemoryCacheService implements ICacheService {
  private readonly store = new Map<string, CacheEntry<unknown>>();

  get<T>(cacheKey: string): T | null {
    const entry = this.store.get(cacheKey);

    if (!entry) {
      return null;
    }

    if (this.isExpired(entry.expiresAt)) {
      this.store.delete(cacheKey);
      return null;
    }

    return entry.data as T;
  }

  set<T>(cacheKey: string, value: T, ttlMs: number): void {
    this.store.set(cacheKey, {
      data: value,
      expiresAt: this.calculateExpirationTime(ttlMs),
    });
  }

  invalidate(cacheKey: string): void {
    this.store.delete(cacheKey);
  }

  private isExpired(expirationTime: number): boolean {
    return Date.now() > expirationTime;
  }

  private calculateExpirationTime(ttlMs: number): number {
    return Date.now() + ttlMs;
  }
}
