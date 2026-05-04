import { District, Product } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface CheckoutSummaryRequestItem {
  id?: string;
  productId?: string;
  quantity: number;
  selectedSize?: string;
  sizeLabel?: string;
}

export interface CheckoutSummaryLineItem {
  productId: string;
  quantity: number;
  selectedSize: string | null;
  unitPrice: number;
  lineSubtotal: number;
}

export interface CheckoutSummaryData {
  items: CheckoutSummaryLineItem[];
  subtotal: number;
  discount: number;
  discounts?: Array<{
    id?: string;
    type: string;
    amount: number;
    description: string;
    code?: string | null;
  }>;
  totalDiscount?: number;
  shipping: number;
  total: number;
  district: District | null;
  couponCode?: string;
  couponStatus?: string;
  couponMessage?: string | null;
}

export interface BuyNowPreparation {
  product: Product;
  quantity: number;
  selectedSize: string | null;
  availableStock: number;
  unitPrice: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  district: District | null;
  couponCode?: string;
  couponStatus?: string;
  couponMessage?: string | null;
}

export async function fetchShippingDistricts() {
  const response = await apiRequest<ApiResponse<{ districts: District[] }>>('/shipping/districts');
  return response.data.districts || [];
}

export async function fetchCheckoutSummary(payload: {
  items: CheckoutSummaryRequestItem[];
  districtId?: string;
  couponCode?: string;
}) {
  const response = await apiRequest<ApiResponse<{ summary: CheckoutSummaryData }>>('/checkout/summary', {
    method: 'POST',
    body: {
      items: payload.items,
      districtId: payload.districtId || undefined,
      couponCode: payload.couponCode || undefined,
    },
  });

  return response.data.summary;
}

export async function prepareBuyNow(payload: {
  productId: string;
  quantity: number;
  selectedSize?: string;
  districtId?: string;
}) {
  const response = await apiRequest<ApiResponse<{ preparation: BuyNowPreparation }>>('/buy-now/prepare', {
    method: 'POST',
    body: {
      productId: payload.productId,
      quantity: payload.quantity,
      selectedSize: payload.selectedSize || '',
      districtId: payload.districtId || undefined,
    },
  });

  return response.data.preparation;
}
