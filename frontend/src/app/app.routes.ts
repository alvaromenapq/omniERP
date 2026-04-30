import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/orders/orders-list/orders-list.component').then(
        (m) => m.OrdersListComponent,
      ),
  },
  {
    path: 'orders/:id',
    loadComponent: () =>
      import('./features/orders/order-edit/order-edit.component').then(
        (m) => m.OrderEditComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
