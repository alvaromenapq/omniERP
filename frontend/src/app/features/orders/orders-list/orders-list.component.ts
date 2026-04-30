import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SlicePipe } from '@angular/common';
import { OrdersService } from '../../../core/services/orders.service';

@Component({
  selector: 'app-orders-list',
  standalone: true,
  imports: [SlicePipe],
  templateUrl: './orders-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersListComponent implements OnInit {
  protected readonly ordersService = inject(OrdersService);
  private readonly router = inject(Router);

  async ngOnInit(): Promise<void> {
    await this.ordersService.loadOrders();
  }

  navigateToEdit(id: string): void {
    this.router.navigate(['/orders', id]);
  }
}
