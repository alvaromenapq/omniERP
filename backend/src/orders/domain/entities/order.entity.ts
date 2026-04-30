export interface OrderProperties {
  id: string;
  customerName: string;
  deliveryAddress: string;
  status: string;
  shippingMethod: string;
  internalComment: string;
  version: number;
  updatedAt: string;
}

export class Order implements OrderProperties {
  id: string;
  customerName: string;
  deliveryAddress: string;
  status: string;
  shippingMethod: string;
  internalComment: string;
  version: number;
  updatedAt: string;

  constructor({
    id,
    customerName,
    deliveryAddress,
    status,
    shippingMethod,
    internalComment,
    version,
    updatedAt,
  }: OrderProperties) {
    this.id = id;
    this.customerName = customerName;
    this.deliveryAddress = deliveryAddress;
    this.status = status;
    this.shippingMethod = shippingMethod;
    this.internalComment = internalComment;
    this.version = version;
    this.updatedAt = updatedAt;
  }
}
