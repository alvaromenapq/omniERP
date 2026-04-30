/**
 * Contrato que deben cumplir todas las implementaciones de caché.
 * Los casos de uso dependen de esta interfaz, nunca de implementaciones concretas.
 */
export interface ICacheService {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T, ttlMs: number): void;
  invalidate(key: string): void;
}

export const CACHE_SERVICE = Symbol('ICacheService');
