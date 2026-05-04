import { Order, PaymentRecord } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface PaymentActionResponseData {
  payment: PaymentRecord;
  order: Order;
}

interface AdminPaymentsResponseData {
  payments: PaymentRecord[];
}

export interface CreatePaymentPayload {
  orderId: string;
  paymentMethod?: string;
  transactionId?: string;
  gatewayResponse?: unknown;
}

export interface ConfirmPaymentPayload {
  paymentReference: string;
  status?: 'paid' | 'failed';
  transactionId?: string;
  gatewayStatus?: string;
  gatewayResponse?: unknown;
}

export async function createPayment(payload: CreatePaymentPayload) {
  const response = await apiRequest<ApiResponse<PaymentActionResponseData>>('/payments/create', {
    method: 'POST',
    body: {
      orderId: payload.orderId,
      paymentMethod: payload.paymentMethod,
      transactionId: payload.transactionId || undefined,
      gatewayResponse: payload.gatewayResponse,
    },
  });

  return response.data;
}

export async function confirmPayment(payload: ConfirmPaymentPayload) {
  const response = await apiRequest<ApiResponse<PaymentActionResponseData>>('/payments/confirm', {
    method: 'POST',
    body: {
      paymentReference: payload.paymentReference,
      status: payload.status || 'paid',
      transactionId: payload.transactionId || undefined,
      gatewayStatus: payload.gatewayStatus || undefined,
      gatewayResponse: payload.gatewayResponse,
    },
  });

  return response.data;
}

export async function fetchAdminPayments() {
  const response = await apiRequest<ApiResponse<AdminPaymentsResponseData>>('/admin/payments');
  return response.data.payments || [];
}