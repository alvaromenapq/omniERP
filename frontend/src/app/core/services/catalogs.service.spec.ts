import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { CatalogsService } from './catalogs.service';
import { CatalogItem } from '../models/order.model';
import { environment } from '../../../environments/environment';

describe('CatalogsService', () => {
  let service: CatalogsService;
  let httpMock: HttpTestingController;

  const mockOrderStatuses: CatalogItem[] = [
    { id: 'pending', label: 'Pendiente' },
    { id: 'completed', label: 'Completado' },
  ];

  const mockShippingMethods: CatalogItem[] = [
    { id: 'standard', label: 'Estándar' },
    { id: 'express', label: 'Express' },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [CatalogsService],
    });

    service = TestBed.inject(CatalogsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('loadAll', () => {
    it('should load all catalogs', async () => {
      const loadPromise = service.loadAll();

      const orderStatusesReq = httpMock.expectOne(
        `${environment.apiUrl}/catalogs/order-statuses`
      );
      const shippingMethodsReq = httpMock.expectOne(
        `${environment.apiUrl}/catalogs/shipping-methods`
      );

      expect(orderStatusesReq.request.method).toBe('GET');
      expect(shippingMethodsReq.request.method).toBe('GET');

      orderStatusesReq.flush({ type: 'order-statuses', items: mockOrderStatuses });
      shippingMethodsReq.flush({
        type: 'shipping-methods',
        items: mockShippingMethods,
      });

      await loadPromise;

      const catalogs = service.catalogs();
      expect(catalogs['order-statuses']).toEqual(mockOrderStatuses);
      expect(catalogs['shipping-methods']).toEqual(mockShippingMethods);
    });

    it('should set isLoading to true then false', async () => {
      expect(service.isLoading()).toBe(false);

      const loadPromise = service.loadAll();
      expect(service.isLoading()).toBe(true);

      const reqs = httpMock.match(() => true);
      reqs.forEach((req) => req.flush({ type: '', items: [] }));

      await loadPromise;

      expect(service.isLoading()).toBe(false);
    });

    it('should set isLoading to false on error', async () => {
      const loadPromise = service.loadAll();

      const reqs = httpMock.match(() => true);
      expect(reqs.length).toBe(2);

      reqs[0].error(new ErrorEvent('Network error'));
      reqs[1].error(new ErrorEvent('Network error'));

      try {
        await loadPromise;
      } catch {}

      expect(service.isLoading()).toBe(false);
    });

    it('should handle empty catalog responses', async () => {
      const loadPromise = service.loadAll();

      const reqs = httpMock.match(() => true);
      reqs[0].flush({ type: 'order-statuses', items: [] });
      reqs[1].flush({ type: 'shipping-methods', items: [] });

      await loadPromise;

      const catalogs = service.catalogs();
      expect(catalogs['order-statuses']).toEqual([]);
      expect(catalogs['shipping-methods']).toEqual([]);
    });

    it('should load catalogs in parallel', async () => {
      const loadPromise = service.loadAll();

      const reqs = httpMock.match(() => true);
      expect(reqs.length).toBe(2);

      expect(reqs[0].request.url).toContain('order-statuses');
      expect(reqs[1].request.url).toContain('shipping-methods');

      reqs[0].flush({ type: 'order-statuses', items: mockOrderStatuses });
      reqs[1].flush({ type: 'shipping-methods', items: mockShippingMethods });

      await loadPromise;

      const catalogs = service.catalogs();
      expect(catalogs).toBeDefined();
      expect(Object.keys(catalogs).length).toBe(2);
    });
  });

  describe('catalogs signal', () => {
    it('should initialize with empty object', () => {
      expect(service.catalogs()).toEqual({});
    });

    it('should be reactively updated', async () => {
      const loadPromise = service.loadAll();

      const reqs = httpMock.match(() => true);
      reqs[0].flush({ type: 'order-statuses', items: mockOrderStatuses });
      reqs[1].flush({ type: 'shipping-methods', items: mockShippingMethods });

      await loadPromise;

      const currentCatalogs = service.catalogs();
      expect(currentCatalogs['order-statuses']).toBeDefined();
      expect(currentCatalogs['shipping-methods']).toBeDefined();
    });
  });

  describe('isLoading signal', () => {
    it('should initialize as false', () => {
      expect(service.isLoading()).toBe(false);
    });

    it('should be true during load', () => {
      const loadPromise = service.loadAll();

      expect(service.isLoading()).toBe(true);

      const reqs = httpMock.match(() => true);
      reqs.forEach((req) => req.flush({ type: '', items: [] }));

      return loadPromise.then(() => {
        expect(service.isLoading()).toBe(false);
      });
    });
  });

  describe('different catalog types', () => {
    it('should load order statuses catalog', async () => {
      const loadPromise = service.loadAll();

      const reqs = httpMock.match(() => true);
      const orderStatusesReq = reqs.find((r) => r.request.url.includes('order-statuses'));

      if (orderStatusesReq) {
        orderStatusesReq.flush({ type: 'order-statuses', items: mockOrderStatuses });
      }

      const shippingReq = reqs.find((r) => r.request.url.includes('shipping-methods'));
      if (shippingReq) {
        shippingReq.flush({ type: 'shipping-methods', items: [] });
      }

      await loadPromise;

      expect(service.catalogs()['order-statuses']).toEqual(mockOrderStatuses);
    });

    it('should load shipping methods catalog', async () => {
      const loadPromise = service.loadAll();

      const reqs = httpMock.match(() => true);
      const orderStatusesReq = reqs.find((r) => r.request.url.includes('order-statuses'));

      if (orderStatusesReq) {
        orderStatusesReq.flush({ type: 'order-statuses', items: [] });
      }

      const shippingReq = reqs.find((r) => r.request.url.includes('shipping-methods'));
      if (shippingReq) {
        shippingReq.flush({ type: 'shipping-methods', items: mockShippingMethods });
      }

      await loadPromise;

      expect(service.catalogs()['shipping-methods']).toEqual(mockShippingMethods);
    });
  });
});
