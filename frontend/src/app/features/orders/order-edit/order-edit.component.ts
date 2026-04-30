import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SlicePipe } from '@angular/common';
import { OrdersService } from '../../../core/services/orders.service';
import { CatalogsService } from '../../../core/services/catalogs.service';
import { OrderMergeService } from '../../../core/services/order-merge.service';
import { Order } from '../../../core/models/order.model';
import { EDITABLE_ORDER_FIELDS } from '../../../core/constants/order-fields.constant';
import { ConflictDialogComponent } from './conflict-dialog/conflict-dialog.component';

@Component({
  selector: 'app-order-edit',
  standalone: true,
  imports: [ReactiveFormsModule, SlicePipe, ConflictDialogComponent],
  templateUrl: './order-edit.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderEditComponent implements OnInit {
  protected readonly ordersService = inject(OrdersService);
  protected readonly catalogsService = inject(CatalogsService);
  private readonly mergeService = inject(OrderMergeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly showConflictDialog = signal(false);
  protected readonly successMessage = signal('');

  protected readonly form = this.formBuilder.group({
    customerName: ['', Validators.required],
    deliveryAddress: ['', Validators.required],
    status: ['', Validators.required],
    shippingMethod: ['', Validators.required],
    internalComment: [''],
  });

  constructor() {
    effect(
      () => {
        const conflict = this.ordersService.conflictData();
        if (conflict) {
          console.log('[OrderEdit] Conflict detected, opening dialog', conflict);
          this.showConflictDialog.set(true);
        }
      },
      { allowSignalWrites: true },
    );
  }

  async ngOnInit(): Promise<void> {
    const orderId = this.route.snapshot.paramMap.get('id')!;
    await this.loadOrderAndCatalogs(orderId);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      console.log('[OrderEdit] Form validation failed');
      return;
    }

    const currentOrder = this.ordersService.currentOrder();
    if (!currentOrder) {
      console.log('[OrderEdit] No order loaded');
      return;
    }

    const payload = this.buildUpdatePayload(currentOrder);
    const success = await this.ordersService.updateOrder(currentOrder.id, payload);

    if (success) {
      this.displaySuccessMessage('Order updated successfully.');
    }
  }

  async onReloadOrder(): Promise<void> {
    this.showConflictDialog.set(false);
    const orderId = this.route.snapshot.paramMap.get('id')!;
    await this.loadOrderAndCatalogs(orderId);
  }

  async onMergeAndSave(selections: Record<string, 'yours' | 'server'>): Promise<void> {
    const currentOrder = this.ordersService.currentOrder();
    const conflictOrder = this.ordersService.conflictData();

    if (!currentOrder || !conflictOrder) {
      console.log('[OrderEdit] Incomplete data for merge');
      return;
    }

    const mergedPayload = this.mergeService.mergeOrderBySelections(
      this.form.getRawValue(),
      conflictOrder,
      selections,
      conflictOrder.version,
    );

    console.log('[OrderEdit] Sending merge with server version:', mergedPayload.version);
    const success = await this.ordersService.updateOrder(currentOrder.id, mergedPayload);

    if (success) {
      this.showConflictDialog.set(false);
      this.displaySuccessMessage('Order updated successfully with merged changes.');
    }
  }

  onDismissConflict(): void {
    this.showConflictDialog.set(false);
    this.ordersService.clearConflict();
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  /**
   * Loads order data and catalogs in parallel.
   * Reusable method to avoid duplication between init and reload operations.
   * @param orderId The ID of the order to load
   */
  private async loadOrderAndCatalogs(orderId: string): Promise<void> {
    await Promise.all([
      this.ordersService.loadOrder(orderId),
      this.catalogsService.loadAll(),
    ]);

    this.populateFormWithOrder();
  }

  /**
   * Populates the form with current order data.
   * Reusable method extracted to avoid duplication.
   */
  private populateFormWithOrder(): void {
    const order = this.ordersService.currentOrder();
    if (order) {
      this.form.patchValue({
        customerName: order.customerName,
        deliveryAddress: order.deliveryAddress,
        status: order.status,
        shippingMethod: order.shippingMethod,
        internalComment: order.internalComment,
      });
    }
  }

  /**
   * Builds an update payload from form values and current order.
   * Centralizes payload construction to ensure consistency.
   * @param order The current order with version information
   * @returns UpdateOrderPayload ready to send to backend
   */
  private buildUpdatePayload(order: Order) {
    const formValues = this.form.getRawValue();
    return {
      customerName: formValues.customerName || '',
      deliveryAddress: formValues.deliveryAddress || '',
      status: formValues.status || '',
      shippingMethod: formValues.shippingMethod || '',
      internalComment: formValues.internalComment || '',
      version: order.version,
    };
  }

  /**
   * Displays a temporary success message.
   * Extracted to reduce code duplication.
   * @param message The success message to display
   */
  private displaySuccessMessage(message: string): void {
    this.successMessage.set(message);
    setTimeout(() => this.successMessage.set(''), 3000);
  }
}
