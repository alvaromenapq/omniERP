import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { OrdersService } from './orders.service';
import { ConflictAnalyzerService } from './conflict-analyzer.service';
import { Order } from '../models/order.model';
import { environment } from '../../../environments/environment';

describe('OrdersService', () => {
  let service: OrdersService;
  let httpMock: HttpTestingController;
  let conflictAnalyzerMock: jasmine.SpyObj<ConflictAnalyzerService>;

  const mockOrder: Order = {
    id: 'order-1',
    customerName: 'John Doe',
    deliveryAddress: '123 Main St',
    status: 'pending',
    shippingMethod: 'standard',
    internalComment: 'Test order',
    version: 1,
    updatedAt: '2024-01-01T00:00:00Z',
  };

  beforeEach(() => {
    conflictAnalyzerMock = jasmine.createSpyObj('ConflictAnalyzerService', ['analyzeConflicts']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        OrdersService,
        { provide: ConflictAnalyzerService, useValue: conflictAnalyzerMock },
      ],
    });

    service = TestBed.inject(OrdersService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('loadOrders', () => {
    it('should load orders from API', async () => {
      const orders = [mockOrder];

      const loadPromise = service.loadOrders();
      const req = httpMock.expectOne(`${environment.apiUrl}/orders`);
      expect(req.request.method).toBe('GET');
      req.flush(orders);

      await loadPromise;

      expect(service.orders()).toEqual(orders);
    });

    it('should set isLoading to true then false', async () => {
      expect(service.isLoading()).toBe(false);

      const loadPromise = service.loadOrders();
      expect(service.isLoading()).toBe(true);

      const req = httpMock.expectOne(`${environment.apiUrl}/orders`);
      req.flush([]);

      await loadPromise;

      expect(service.isLoading()).toBe(false);
    });

    it('should handle empty orders list', async () => {
      const loadPromise = service.loadOrders();
      const req = httpMock.expectOne(`${environment.apiUrl}/orders`);
      req.flush([]);

      await loadPromise;

      expect(service.orders()).toEqual([]);
    });

    it('should set isLoading to false on error', async () => {
      const loadPromise = service.loadOrders();
      const req = httpMock.expectOne(`${environment.apiUrl}/orders`);
      req.error(new ErrorEvent('Network error'));

      try {
        await loadPromise;
      } catch {}

      expect(service.isLoading()).toBe(false);
    });
  });

  describe('loadOrder', () => {
    it('should load single order from API', async () => {
      const loadPromise = service.loadOrder('order-1');
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      expect(req.request.method).toBe('GET');
      req.flush(mockOrder);

      await loadPromise;

      expect(service.currentOrder()).toEqual(mockOrder);
    });

    it('should clear conflict data when loading', async () => {
      service.conflictData.set(mockOrder);
      service.conflictInfo.set({ localChanges: {}, serverChanges: {}, fieldConflicts: {} });

      const loadPromise = service.loadOrder('order-1');
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      expect(service.conflictData()).toBeNull();
      expect(service.conflictInfo()).toBeNull();

      req.flush(mockOrder);
      await loadPromise;
    });

    it('should set initial order as copy', async () => {
      const loadPromise = service.loadOrder('order-1');
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      req.flush(mockOrder);

      await loadPromise;

      const initial = service.initialOrder();
      expect(initial).toEqual(mockOrder);
      expect(initial).not.toBe(mockOrder);
    });

    it('should set isLoading to false after load', async () => {
      const loadPromise = service.loadOrder('order-1');
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      req.flush(mockOrder);

      await loadPromise;

      expect(service.isLoading()).toBe(false);
    });
  });

  describe('updateOrder', () => {
    it('should update order successfully', async () => {
      const updatedOrder = { ...mockOrder, status: 'completed' };
      const payload = { ...mockOrder, status: 'completed' };

      service.currentOrder.set(mockOrder);
      service.initialOrder.set(mockOrder);

      const updatePromise = service.updateOrder('order-1', payload);
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(payload);
      req.flush(updatedOrder);

      const result = await updatePromise;

      expect(result).toBe(true);
      expect(service.currentOrder()).toEqual(updatedOrder);
    });

    it('should clear conflict data on successful update', async () => {
      service.currentOrder.set(mockOrder);
      service.initialOrder.set(mockOrder);
      service.conflictData.set(mockOrder);
      service.conflictInfo.set({ localChanges: {}, serverChanges: {}, fieldConflicts: {} });

      const updatePromise = service.updateOrder('order-1', mockOrder);
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      req.flush(mockOrder);

      await updatePromise;

      expect(service.conflictData()).toBeNull();
      expect(service.conflictInfo()).toBeNull();
    });

    it('should return false on 404 error', async () => {
      service.currentOrder.set(mockOrder);
      service.initialOrder.set(mockOrder);

      const updatePromise = service.updateOrder('order-1', mockOrder);
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      req.flush('Not found', { status: 404, statusText: 'Not Found' });

      const result = await updatePromise;

      expect(result).toBe(false);
    });

    it('should return false on 409 conflict error', async () => {
      service.currentOrder.set(mockOrder);
      service.initialOrder.set(mockOrder);
      conflictAnalyzerMock.analyzeConflicts.and.returnValue({ localChanges: {}, serverChanges: {}, fieldConflicts: {} });

      const conflictOrder = { ...mockOrder, version: 2 };
      const updatePromise = service.updateOrder('order-1', mockOrder);
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      req.flush({ currentData: conflictOrder }, { status: 409, statusText: 'Conflict' });

      const result = await updatePromise;

      expect(result).toBe(false);
      expect(service.conflictData()).toEqual(conflictOrder);
    });

    it('should set isLoading to false after update', async () => {
      service.currentOrder.set(mockOrder);
      service.initialOrder.set(mockOrder);

      const updatePromise = service.updateOrder('order-1', mockOrder);
      const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
      req.flush(mockOrder);

      await updatePromise;

      expect(service.isLoading()).toBe(false);
    });
  });

  describe('clearConflict', () => {
    it('should clear conflict data', () => {
      service.conflictData.set(mockOrder);

      service.clearConflict();

      expect(service.conflictData()).toBeNull();
    });

    it('should keep other signals unchanged', () => {
      service.currentOrder.set(mockOrder);
      service.conflictData.set(mockOrder);

      service.clearConflict();

      expect(service.currentOrder()).toEqual(mockOrder);
      expect(service.conflictData()).toBeNull();
    });
  });

  describe('signal initialization', () => {
    it('should initialize with default values', () => {
      expect(service.orders()).toEqual([]);
      expect(service.currentOrder()).toBeNull();
      expect(service.initialOrder()).toBeNull();
      expect(service.conflictData()).toBeNull();
      expect(service.conflictInfo()).toBeNull();
      expect(service.isLoading()).toBe(false);
    });
  });
});
