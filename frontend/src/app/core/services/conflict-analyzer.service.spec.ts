import { TestBed } from '@angular/core/testing';
import { ConflictAnalyzerService } from './conflict-analyzer.service';
import { Order, UpdateOrderPayload } from '../models/order.model';

describe('ConflictAnalyzerService', () => {
  let service: ConflictAnalyzerService;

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
    TestBed.configureTestingModule({
      providers: [ConflictAnalyzerService],
    });

    service = TestBed.inject(ConflictAnalyzerService);
  });

  describe('analyzeConflicts', () => {
    it('should detect no conflicts when nothing changed', () => {
      const payload: UpdateOrderPayload = { ...mockOrder };

      const result = service.analyzeConflicts(mockOrder, payload, mockOrder);

      expect(Object.keys(result.localChanges).length).toBe(0);
      expect(Object.keys(result.serverChanges).length).toBe(0);
      expect(Object.keys(result.fieldConflicts).length).toBe(0);
    });

    it('should detect local changes only', () => {
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        customerName: 'Jane Doe',
      };

      const result = service.analyzeConflicts(mockOrder, payload, mockOrder);

      expect(result.localChanges['customerName']).toBeDefined();
      expect(result.localChanges['customerName'].old).toBe('John Doe');
      expect(result.localChanges['customerName'].new).toBe('Jane Doe');
      expect(Object.keys(result.serverChanges).length).toBe(0);
    });

    it('should detect server changes only', () => {
      const serverOrder: Order = {
        ...mockOrder,
        status: 'completed',
      };
      const payload: UpdateOrderPayload = { ...mockOrder };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);

      expect(result.serverChanges['status']).toBeDefined();
      expect(result.serverChanges['status'].old).toBe('pending');
      expect(result.serverChanges['status'].new).toBe('completed');
      expect(Object.keys(result.localChanges).length).toBe(0);
    });

    it('should detect conflicts when both sides changed same field', () => {
      const serverOrder: Order = {
        ...mockOrder,
        status: 'completed',
      };
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        status: 'processing',
      };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);

      expect(result.fieldConflicts['status']).toBeDefined();
      const conflict = result.fieldConflicts['status'];
      expect(conflict.original).toBe('pending');
      expect(conflict.yourChange).toBe('processing');
      expect(conflict.serverChange).toBe('completed');
    });

    it('should handle multiple field changes', () => {
      const serverOrder: Order = {
        ...mockOrder,
        status: 'completed',
        customerName: 'Server Name',
      };
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        customerName: 'User Name',
        deliveryAddress: 'New Address',
      };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);

      expect(result.fieldConflicts['status']).toBeDefined();
      expect(result.fieldConflicts['customerName']).toBeDefined();
      expect(result.fieldConflicts['deliveryAddress']).toBeDefined();
    });

    it('should track all changed fields in conflict info', () => {
      const serverOrder: Order = {
        ...mockOrder,
        status: 'completed',
        shippingMethod: 'express',
      };
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        customerName: 'New Name',
        status: 'processing',
      };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);

      expect(result).toBeDefined();
      expect(result.fieldConflicts).toBeDefined();
      expect(result.localChanges).toBeDefined();
      expect(result.serverChanges).toBeDefined();
    });
  });

  describe('local changes detection', () => {
    it('should detect customer name change', () => {
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        customerName: 'Jane Doe',
      };

      const result = service.analyzeConflicts(mockOrder, payload, mockOrder);

      expect(result.localChanges['customerName']).toBeDefined();
      expect(result.localChanges['customerName'].new).toBe('Jane Doe');
    });

    it('should detect delivery address change', () => {
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        deliveryAddress: '456 Oak Ave',
      };

      const result = service.analyzeConflicts(mockOrder, payload, mockOrder);

      expect(result.localChanges['deliveryAddress']).toBeDefined();
      expect(result.localChanges['deliveryAddress'].new).toBe('456 Oak Ave');
    });

    it('should detect status change', () => {
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        status: 'completed',
      };

      const result = service.analyzeConflicts(mockOrder, payload, mockOrder);

      expect(result.localChanges['status']).toBeDefined();
    });

    it('should detect shipping method change', () => {
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        shippingMethod: 'express',
      };

      const result = service.analyzeConflicts(mockOrder, payload, mockOrder);

      expect(result.localChanges['shippingMethod']).toBeDefined();
    });

    it('should detect comment change', () => {
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        internalComment: 'Updated comment',
      };

      const result = service.analyzeConflicts(mockOrder, payload, mockOrder);

      expect(result.localChanges['internalComment']).toBeDefined();
    });
  });

  describe('server changes detection', () => {
    it('should detect status change on server', () => {
      const serverOrder: Order = {
        ...mockOrder,
        status: 'completed',
      };
      const payload: UpdateOrderPayload = { ...mockOrder };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);

      expect(result.serverChanges['status']).toBeDefined();
      expect(result.serverChanges['status'].new).toBe('completed');
    });

    it('should detect multiple changes on server', () => {
      const serverOrder: Order = {
        ...mockOrder,
        status: 'completed',
        customerName: 'Server Updated Name',
      };
      const payload: UpdateOrderPayload = { ...mockOrder };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);

      expect(result.serverChanges['status']).toBeDefined();
      expect(result.serverChanges['customerName']).toBeDefined();
    });
  });

  describe('conflict resolution information', () => {
    it('should include original value in conflict', () => {
      const serverOrder: Order = {
        ...mockOrder,
        status: 'completed',
      };
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        status: 'processing',
      };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);
      const conflict = result.fieldConflicts['status'];

      expect(conflict.original).toBe('pending');
    });

    it('should include user and server changes in conflict', () => {
      const serverOrder: Order = {
        ...mockOrder,
        customerName: 'Server Name',
      };
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        customerName: 'User Name',
      };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);
      const conflict = result.fieldConflicts['customerName'];

      expect(conflict.yourChange).toBe('User Name');
      expect(conflict.serverChange).toBe('Server Name');
    });

    it('should initialize chosen as undefined', () => {
      const serverOrder: Order = {
        ...mockOrder,
        status: 'completed',
      };
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        status: 'processing',
      };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);
      const conflict = result.fieldConflicts['status'];

      expect(conflict.chosen).toBeUndefined();
    });
  });

  describe('edge cases', () => {
    it('should handle empty string changes', () => {
      const serverOrder: Order = {
        ...mockOrder,
        internalComment: '',
      };
      const payload: UpdateOrderPayload = {
        ...mockOrder,
        internalComment: 'Comment',
      };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);

      expect(result.fieldConflicts['internalComment']).toBeDefined();
    });

    it('should handle all fields changing simultaneously', () => {
      const serverOrder: Order = {
        id: 'order-1',
        customerName: 'Server Name',
        deliveryAddress: 'Server Address',
        status: 'shipped',
        shippingMethod: 'air',
        internalComment: 'Server Comment',
        version: 2,
        updatedAt: '2024-02-01T00:00:00Z',
      };
      const payload: UpdateOrderPayload = {
        customerName: 'User Name',
        deliveryAddress: 'User Address',
        status: 'processing',
        shippingMethod: 'ground',
        internalComment: 'User Comment',
        version: 2,
      };

      const result = service.analyzeConflicts(mockOrder, payload, serverOrder);

      expect(Object.keys(result.fieldConflicts).length).toBeGreaterThan(0);
    });
  });
});
