import { InMemoryCatalogRepository } from './in-memory-catalog.repository';

describe('InMemoryCatalogRepository', () => {
  let repository: InMemoryCatalogRepository;

  beforeEach(() => {
    repository = new InMemoryCatalogRepository();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('findByType', () => {
    it('should return order statuses catalog', async () => {
      const promise = repository.findByType('order-statuses');
      jest.advanceTimersByTime(2000);
      const result = await promise;

      expect(result).toBeDefined();
      expect(result?.length).toBeGreaterThan(0);
      expect(result?.[0]).toHaveProperty('id');
      expect(result?.[0]).toHaveProperty('label');
    });

    it('should return shipping methods catalog', async () => {
      const promise = repository.findByType('shipping-methods');
      jest.advanceTimersByTime(2000);
      const result = await promise;

      expect(result).toBeDefined();
      expect(result?.length).toBeGreaterThan(0);
    });

    it('should return null for non-existent catalog', async () => {
      const promise = repository.findByType('non-existent');
      jest.advanceTimersByTime(2000);
      const result = await promise;

      expect(result).toBeNull();
    });

    it('should include pending status in order-statuses', async () => {
      const promise = repository.findByType('order-statuses');
      jest.advanceTimersByTime(2000);
      const result = await promise;

      const pending = result?.find((item) => item.id === 'pending');
      expect(pending).toBeDefined();
      expect(pending?.label).toBe('Pendiente');
    });

    it('should include express shipping in shipping-methods', async () => {
      const promise = repository.findByType('shipping-methods');
      jest.advanceTimersByTime(2000);
      const result = await promise;

      const express = result?.find((item) => item.id === 'express');
      expect(express).toBeDefined();
      expect(express?.label).toBe('Express');
    });

    it('should handle case-sensitive catalog types', async () => {
      const promise1 = repository.findByType('order-statuses');
      const promise2 = repository.findByType('ORDER-STATUSES');

      jest.advanceTimersByTime(2000);
      const result1 = await promise1;

      jest.advanceTimersByTime(2000);
      const result2 = await promise2;

      expect(result1).toBeDefined();
      expect(result2).toBeNull();
    });

    it('should return array with catalog items', async () => {
      const promise = repository.findByType('order-statuses');
      jest.advanceTimersByTime(2000);
      const result = await promise;

      expect(Array.isArray(result)).toBe(true);
      result?.forEach((item) => {
        expect(typeof item.id).toBe('string');
        expect(typeof item.label).toBe('string');
      });
    });

    it('should include all order statuses', async () => {
      const promise = repository.findByType('order-statuses');
      jest.advanceTimersByTime(2000);
      const result = await promise;

      const ids = result?.map((item) => item.id);
      expect(ids).toContain('pending');
      expect(ids).toContain('in-process');
      expect(ids).toContain('shipped');
      expect(ids).toContain('delivered');
      expect(ids).toContain('cancelled');
    });

    it('should include all shipping methods', async () => {
      const promise = repository.findByType('shipping-methods');
      jest.advanceTimersByTime(2000);
      const result = await promise;

      const ids = result?.map((item) => item.id);
      expect(ids).toContain('ground');
      expect(ids).toContain('air');
      expect(ids).toContain('express');
      expect(ids).toContain('pickup');
    });
  });

  describe('async behavior', () => {
    it('should return a promise', () => {
      const result = repository.findByType('order-statuses');
      expect(result instanceof Promise).toBe(true);
    });

    it('should simulate database delay', async () => {
      const startTime = jest.now();
      const promise = repository.findByType('order-statuses');

      jest.advanceTimersByTime(1000);
      jest.advanceTimersByTime(1000);

      await promise;

      expect(jest.now() - startTime).toBe(2000);
    });

    it('should handle multiple concurrent requests', async () => {
      const promise1 = repository.findByType('order-statuses');
      const promise2 = repository.findByType('shipping-methods');

      jest.advanceTimersByTime(2000);

      const result1 = await promise1;
      const result2 = await promise2;

      expect(result1).toBeDefined();
      expect(result2).toBeDefined();
    });
  });

  describe('data consistency', () => {
    it('should return same data for multiple calls', async () => {
      const promise1 = repository.findByType('order-statuses');
      jest.advanceTimersByTime(2000);
      const result1 = await promise1;

      const promise2 = repository.findByType('order-statuses');
      jest.advanceTimersByTime(2000);
      const result2 = await promise2;

      expect(result1).toEqual(result2);
    });

    it('should return same reference for cached data', async () => {
      const promise1 = repository.findByType('order-statuses');
      jest.advanceTimersByTime(2000);
      const result1 = await promise1;

      const promise2 = repository.findByType('order-statuses');
      jest.advanceTimersByTime(2000);
      const result2 = await promise2;

      expect(result1 === result2).toBe(true);
      expect(result1).toEqual(result2);
    });
  });
});
