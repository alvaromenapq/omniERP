export interface UpdateOrderDto {
  customerName: string;
  deliveryAddress: string;
  status: string;
  shippingMethod: string;
  internalComment: string;
  version: number;
}
