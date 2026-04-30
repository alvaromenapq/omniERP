import { GetCatalogUseCase } from './get-catalog.use-case';
import { ICatalogRepository } from '../../domain/catalog.repository.interface';
import { ICacheService } from '../../../shared/cache/cache.service.interface';
import { Catalog, CatalogItem } from '../../domain/catalog.entity';
import { CACHE_TTL } from '../../../shared/constants/cache-ttl.constants';

describe('GetCatalogUseCase', () => {
  let useCase: GetCatalogUseCase;
  let mockCatalogRepository: jest.Mocked<ICatalogRepository>;
  let mockCacheService: jest.Mocked<ICacheService>;

  beforeEach(() => {
    mockCatalogRepository = {
      findByType: jest.fn(),
    };

    mockCacheService = {
      get: jest.fn(),
      set: jest.fn(),
      invalidate: jest.fn(),
    };

    useCase = new GetCatalogUseCase(mockCatalogRepository, mockCacheService);
  });

  describe('execute', () => {
    it('should return catalog from cache if available', async () => {
      const catalogType = 'STATUS';
      const cachedItems: CatalogItem[] = [
        { id: '1', label: 'Pending' },
        { id: '2', label: 'Completed' },
      ];

      mockCacheService.get.mockReturnValue(cachedItems);

      const result = await useCase.execute(catalogType);

      expect(result).toEqual(new Catalog(catalogType, cachedItems));
      expect(mockCacheService.get).toHaveBeenCalledWith(`catalog:${catalogType}`);
      expect(mockCatalogRepository.findByType).not.toHaveBeenCalled();
    });

    it('should fetch from repository if not in cache', async () => {
      const catalogType = 'STATUS';
      const catalogItems: CatalogItem[] = [
        { id: '1', label: 'Pending' },
        { id: '2', label: 'Completed' },
      ];

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue(catalogItems);

      const result = await useCase.execute(catalogType);

      expect(result).toEqual(new Catalog(catalogType, catalogItems));
      expect(mockCatalogRepository.findByType).toHaveBeenCalledWith(catalogType);
    });

    it('should cache the fetched catalog items', async () => {
      const catalogType = 'SHIPPING_METHOD';
      const catalogItems: CatalogItem[] = [
        { id: '1', label: 'Standard' },
        { id: '2', label: 'Express' },
      ];

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue(catalogItems);

      await useCase.execute(catalogType);

      expect(mockCacheService.set).toHaveBeenCalledWith(
        `catalog:${catalogType}`,
        catalogItems,
        CACHE_TTL.ONE_HOUR,
      );
    });

    it('should return null if catalog not found in repository', async () => {
      const catalogType = 'NON_EXISTENT';

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue(null);

      const result = await useCase.execute(catalogType);

      expect(result).toBeNull();
      expect(mockCacheService.set).not.toHaveBeenCalled();
    });

    it('should build correct cache key', async () => {
      const catalogType = 'CUSTOM_TYPE';
      const expectedCacheKey = `catalog:${catalogType}`;

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue([]);

      await useCase.execute(catalogType);

      expect(mockCacheService.get).toHaveBeenCalledWith(expectedCacheKey);
      expect(mockCacheService.set).toHaveBeenCalledWith(
        expectedCacheKey,
        expect.anything(),
        expect.anything(),
      );
    });

    it('should use correct TTL when caching', async () => {
      const catalogType = 'STATUS';

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue([]);

      await useCase.execute(catalogType);

      expect(mockCacheService.set).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        CACHE_TTL.ONE_HOUR,
      );
    });
  });

  describe('cache behavior', () => {
    it('should prefer cache over repository', async () => {
      const catalogType = 'STATUS';
      const cachedItems: CatalogItem[] = [
        { id: '1', label: 'Cached Status' },
      ];
      const repoItems: CatalogItem[] = [
        { id: '1', label: 'Repository Status' },
      ];

      mockCacheService.get.mockReturnValue(cachedItems);
      mockCatalogRepository.findByType.mockResolvedValue(repoItems);

      const result = await useCase.execute(catalogType);

      expect(result?.items[0].label).toBe('Cached Status');
      expect(mockCatalogRepository.findByType).not.toHaveBeenCalled();
    });

    it('should not cache null results', async () => {
      const catalogType = 'MISSING';

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue(null);

      await useCase.execute(catalogType);

      expect(mockCacheService.set).not.toHaveBeenCalled();
    });

    it('should handle multiple requests for same type', async () => {
      const catalogType = 'STATUS';
      const cachedItems: CatalogItem[] = [
        { id: '1', label: 'Status 1' },
      ];

      mockCacheService.get.mockReturnValue(cachedItems);

      await useCase.execute(catalogType);
      await useCase.execute(catalogType);

      expect(mockCacheService.get).toHaveBeenCalledTimes(2);
      expect(mockCatalogRepository.findByType).not.toHaveBeenCalled();
    });
  });

  describe('different catalog types', () => {
    it('should handle various catalog types', async () => {
      const types = ['STATUS', 'SHIPPING_METHOD', 'PRIORITY', 'CUSTOM'];
      const items: CatalogItem[] = [{ id: '1', label: 'Item' }];

      for (const type of types) {
        mockCacheService.get.mockReturnValue(null);
        mockCatalogRepository.findByType.mockResolvedValue(items);

        const result = await useCase.execute(type);

        expect(result?.type).toBe(type);
        expect(mockCacheService.get).toHaveBeenCalledWith(`catalog:${type}`);
      }
    });

    it('should maintain separate caches for different types', async () => {
      const type1Items: CatalogItem[] = [
        { id: '1', label: 'Type1 Item' },
      ];
      const type2Items: CatalogItem[] = [
        { id: '1', label: 'Type2 Item' },
      ];

      mockCacheService.get
        .mockReturnValueOnce(null)
        .mockReturnValueOnce(type2Items);
      mockCatalogRepository.findByType.mockResolvedValue(type1Items);

      await useCase.execute('TYPE1');
      await useCase.execute('TYPE2');

      expect(mockCacheService.set).toHaveBeenCalledWith(
        'catalog:TYPE1',
        type1Items,
        CACHE_TTL.ONE_HOUR,
      );
      expect(mockCacheService.get).toHaveBeenCalledWith('catalog:TYPE2');
    });
  });

  describe('catalog items', () => {
    it('should return catalog with correct items', async () => {
      const catalogType = 'STATUS';
      const catalogItems: CatalogItem[] = [
        { id: '1', label: 'Pending' },
        { id: '2', label: 'Completed' },
        { id: '3', label: 'Cancelled' },
      ];

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue(catalogItems);

      const result = await useCase.execute(catalogType);

      expect(result?.items).toEqual(catalogItems);
      expect(result?.items.length).toBe(3);
    });

    it('should handle empty catalog items', async () => {
      const catalogType = 'EMPTY';
      const catalogItems: CatalogItem[] = [];

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue(catalogItems);

      const result = await useCase.execute(catalogType);

      expect(result?.items).toEqual([]);
      expect(result?.items.length).toBe(0);
    });

    it('should handle single item catalog', async () => {
      const catalogType = 'SINGLE';
      const catalogItems: CatalogItem[] = [{ id: '1', label: 'Only Item' }];

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue(catalogItems);

      const result = await useCase.execute(catalogType);

      expect(result?.items.length).toBe(1);
      expect(result?.items[0]).toEqual({ id: '1', label: 'Only Item' });
    });

    it('should handle large number of items', async () => {
      const catalogType = 'LARGE';
      const catalogItems = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        label: `Item ${i}`,
      }));

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue(catalogItems);

      const result = await useCase.execute(catalogType);

      expect(result?.items.length).toBe(1000);
    });
  });

  describe('error handling', () => {
    it('should propagate repository errors', async () => {
      const catalogType = 'ERROR';
      const error = new Error('Repository error');

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockRejectedValue(error);

      await expect(useCase.execute(catalogType)).rejects.toThrow(
        'Repository error',
      );
    });

    it('should not catch repository errors', async () => {
      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockRejectedValue(
        new Error('Connection failed'),
      );

      await expect(useCase.execute('ANY')).rejects.toThrow('Connection failed');
    });
  });

  describe('async behavior', () => {
    it('should return a promise', () => {
      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockResolvedValue([]);

      const result = useCase.execute('ANY');

      expect(result instanceof Promise).toBe(true);
    });

    it('should handle async repository calls', async () => {
      const catalogType = 'ASYNC';
      const items: CatalogItem[] = [{ id: '1', label: 'Async Item' }];

      mockCacheService.get.mockReturnValue(null);
      mockCatalogRepository.findByType.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(items), 10);
          }),
      );

      const result = await useCase.execute(catalogType);

      expect(result?.items).toEqual(items);
    });
  });
});
