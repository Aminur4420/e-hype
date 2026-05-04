import { Order, ShippingAddress } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface OrderResponseData {
  order: Order;
}

interface OrdersResponseData {
  orders: Order[];
}

export interface PlaceOrderPayload {
  source: 'cart' | 'buy_now';
  email: string;
  districtId?: string;
  paymentMethod: string;
  transactionId?: string;
  shippingAddress: ShippingAddress;
  productId?: string;
  quantity?: number;
  selectedSize?: string;
}

export async function placeOrder(payload: PlaceOrderPayload) {
  const response = await apiRequest<ApiResponse<OrderResponseData>>('/orders', {
    method: 'POST',
    body: {
      source: payload.source,
      email: payload.email,
      districtId: payload.districtId || undefined,
      paymentMethod: payload.paymentMethod,
      transactionId: payload.transactionId || undefined,
      shippingAddress: payload.shippingAddress,
      productId: payload.productId,
      quantity: payload.quantity,
      selectedSize: payload.selectedSize || '',
    },
  });

  return response.data.order;
}

export async function fetchMyOrders() {
  const response = await apiRequest<ApiResponse<OrdersResponseData>>('/orders/my-orders');
  return response.data.orders || [];
}

export async function fetchOrderDetails(orderId: string) {
  const response = await apiRequest<ApiResponse<OrderResponseData>>(`/orders/${orderId}`);
  return response.data.order;
}

export async function fetchAdminOrders() {
  const response = await apiRequest<ApiResponse<OrdersResponseData>>('/admin/orders');
  return response.data.orders || [];
}

export async function updateAdminOrderStatus(orderId: string, status: string) {
  const response = await apiRequest<ApiResponse<OrderResponseData>>(`/admin/orders/${orderId}/status`, {
    method: 'PUT',
    body: { status },
  });

  return response.data.order;
}

export async function updateAdminOrderPaymentStatus(orderId: string, paymentStatus: string) {
  const response = await apiRequest<ApiResponse<OrderResponseData>>(`/admin/orders/${orderId}/payment-status`, {
    method: 'PUT',
    body: { paymentStatus },
  });

  return response.data.order;
}