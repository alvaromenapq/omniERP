import { InMemoryCacheService } from './in-memory-cache.service';

describe('InMemoryCacheService', () => {
  let service: InMemoryCacheService;

  beforeEach(() => {
    service = new InMemoryCacheService();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('set and get', () => {
    it('should store and retrieve data', () => {
      const key = 'test-key';
      const value = { test: 'value' };

      service.set(key, value, 1000);
      const result = service.get<typeof value>(key);

      expect(result).toEqual(value);
    });

    it('should return null for non-existent key', () => {
      const result = service.get('non-existent');
      expect(result).toBeNull();
    });

    it('should handle different data types', () => {
      service.set('string-key', 'string-value', 1000);
      service.set('number-key', 42, 1000);
      service.set('object-key', { nested: { value: 'test' } }, 1000);
      service.set('array-key', [1, 2, 3], 1000);

      expect(service.get('string-key')).toBe('string-value');
      expect(service.get('number-key')).toBe(42);
      expect(service.get('object-key')).toEqual({ nested: { value: 'test' } });
      expect(service.get('array-key')).toEqual([1, 2, 3]);
    });
  });

  describe('expiration', () => {
    it('should return null for expired cache entries', () => {
      const key = 'expiring-key';
      const value = 'test-value';
      const ttl = 1000;

      service.set(key, value, ttl);
      expect(service.get(key)).toBe(value);

      jest.advanceTimersByTime(ttl + 1);

      expect(service.get(key)).toBeNull();
    });

    it('should not return expired entries even if called immediately after expiration', () => {
      const key = 'test-key';
      const ttl = 100;

      service.set(key, 'value', ttl);
      jest.advanceTimersByTime(ttl + 1);

      expect(service.get(key)).toBeNull();
    });
  });

  describe('invalidate', () => {
    it('should remove cached entry', () => {
      const key = 'test-key';
      service.set(key, 'value', 1000);

      expect(service.get(key)).toBe('value');

      service.invalidate(key);

      expect(service.get(key)).toBeNull();
    });

    it('should handle invalidation of non-existent keys', () => {
      expect(() => {
        service.invalidate('non-existent');
      }).not.toThrow();
    });
  });

  describe('multiple entries', () => {
    it('should handle multiple cache entries independently', () => {
      service.set('key1', 'value1', 1000);
      service.set('key2', 'value2', 2000);
      service.set('key3', 'value3', 500);

      jest.advanceTimersByTime(600);

      expect(service.get('key1')).toBe('value1');
      expect(service.get('key2')).toBe('value2');
      expect(service.get('key3')).toBeNull();
    });

    it('should overwrite existing keys', () => {
      service.set('key', 'value1', 1000);
      expect(service.get('key')).toBe('value1');

      service.set('key', 'value2', 1000);
      expect(service.get('key')).toBe('value2');
    });
  });
});
