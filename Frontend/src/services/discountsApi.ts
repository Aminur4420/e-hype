import { AppliedDiscount, CartTotals, Discount, DiscountType } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface PricingRequestItem {
  id?: string;
  productId?: string;
  quantity: number;
  selectedSize?: string;
}

interface ApiAppliedDiscount {
  id?: string;
  type: string;
  amount: number;
  description: string;
  code?: string | null;
}

interface ApiPricingSummary {
  subtotal: number;
  discount: number;
  discounts?: ApiAppliedDiscount[];
  totalDiscount?: number;
  shipping: number;
  total: number;
  couponCode?: string;
  couponStatus?: string;
  couponMessage?: string | null;
}

interface DiscountsResponseData {
  discounts: any[];
}

interface ApplyDiscountsResponseData {
  source: string;
  summary: ApiPricingSummary;
}

interface AdminDiscountResponseData {
  discount: any;
}

const apiTypeToFrontendType: Record<string, DiscountType> = {
  product_specific: DiscountType.PRODUCT_SPECIFIC,
  category: DiscountType.CATEGORY,
  percentage: DiscountType.PERCENTAGE,
  fixed_amount: DiscountType.FIXED_AMOUNT,
  coupon: DiscountType.COUPON,
  cart_based: DiscountType.CART_BASED,
  bundle: DiscountType.BUNDLE,
  bogo: DiscountType.BOGO,
  free_shipping: DiscountType.FREE_SHIPPING,
  flash_sale: DiscountType.FLASH_SALE,
  user_based: DiscountType.USER_BASED,
};

const frontendTypeToApiType: Record<DiscountType, string> = {
  [DiscountType.PRODUCT_SPECIFIC]: 'product_specific',
  [DiscountType.CATEGORY]: 'category',
  [DiscountType.PERCENTAGE]: 'percentage',
  [DiscountType.FIXED_AMOUNT]: 'fixed_amount',
  [DiscountType.COUPON]: 'coupon',
  [DiscountType.CART_BASED]: 'cart_based',
  [DiscountType.BUNDLE]: 'bundle',
  [DiscountType.BOGO]: 'bogo',
  [DiscountType.FREE_SHIPPING]: 'free_shipping',
  [DiscountType.FLASH_SALE]: 'flash_sale',
  [DiscountType.USER_BASED]: 'user_based',
};

const normalizeFrontendType = (rawType: string): DiscountType => {
  return apiTypeToFrontendType[rawType] || DiscountType.PERCENTAGE;
};

const normalizeFrontendTargetType = (rawType: string | undefined): 'all' | 'category' | 'product' | 'user' => {
  if (rawType === 'category' || rawType === 'product' || rawType === 'user') {
    return rawType;
  }

  return 'all';
};

const mapDiscount = (discount: any): Discount => ({
  id: String(discount.id),
  type: normalizeFrontendType(String(discount.type || 'percentage')),
  value: Number(discount.value || 0),
  description: String(discount.description || discount.name || 'Discount available'),
  code: discount.code ? String(discount.code) : undefined,
  isActive: Boolean(discount.isActive ?? discount.status === 'active'),
  rules: {
    minPurchase: discount.rules?.minPurchase ? Number(discount.rules.minPurchase) : undefined,
    maxDiscount: discount.rules?.maxDiscount ? Number(discount.rules.maxDiscount) : undefined,
    expiryDate: discount.rules?.expiryDate || undefined,
  },
  target: {
    type: normalizeFrontendTargetType(discount.target?.type),
    ids: Array.isArray(discount.target?.ids) ? discount.target.ids.map((id: unknown) => String(id)) : [],
  },
  createdAt: discount.createdAt,
  updatedAt: discount.updatedAt,
});

const mapAppliedDiscount = (discount: ApiAppliedDiscount): AppliedDiscount => ({
  type: normalizeFrontendType(String(discount.type || 'percentage')),
  amount: Number(discount.amount || 0),
  description: String(discount.description || 'Discount applied'),
});

const serializeDiscount = (discount: Partial<Discount>) => ({
  type: frontendTypeToApiType[discount.type as DiscountType] || 'percentage',
  amountType: discount.type === DiscountType.FIXED_AMOUNT ? 'fixed' : 'percentage',
  value: Number(discount.value || 0),
  description: discount.description || '',
  code: discount.code ? String(discount.code).trim().toUpperCase() : '',
  isActive: Boolean(discount.isActive ?? true),
  rules: {
    minPurchase: discount.rules?.minPurchase || 0,
    maxDiscount: discount.rules?.maxDiscount || 0,
    expiryDate: discount.rules?.expiryDate || '',
  },
  target: {
    type: discount.target?.type || 'all',
    ids: (discount.target?.ids || []).map((id) => String(id)),
  },
});

export async function fetchActiveDiscounts(): Promise<Discount[]> {
  const response = await apiRequest<ApiResponse<DiscountsResponseData>>('/discounts/active');
  return (response.data.discounts || []).map(mapDiscount);
}

export async function applyDiscounts(payload: {
  items: PricingRequestItem[];
  couponCode?: string;
  persistCart?: boolean;
}) {
  const response = await apiRequest<ApiResponse<ApplyDiscountsResponseData>>('/discounts/apply', {
    method: 'POST',
    body: {
      source: 'cart',
      items: payload.items,
      couponCode: payload.couponCode || '',
      persistCart: Boolean(payload.persistCart),
    },
  });

  const summary = response.data.summary;

  const totals: CartTotals = {
    subtotal: Number(summary.subtotal || 0),
    discounts: (summary.discounts || []).map(mapAppliedDiscount),
    totalDiscount: Number(summary.totalDiscount ?? summary.discount ?? 0),
    shipping: Number(summary.shipping || 0),
    total: Number(summary.total || 0),
  };

  return {
    totals,
    couponCode: String(summary.couponCode || ''),
    couponStatus: String(summary.couponStatus || 'none'),
    couponMessage: summary.couponMessage || null,
  };
}

export async function fetchAdminDiscounts(): Promise<Discount[]> {
  const response = await apiRequest<ApiResponse<DiscountsResponseData>>('/admin/discounts');
  return (response.data.discounts || []).map(mapDiscount);
}

export async function createAdminDiscount(discount: Partial<Discount>): Promise<Discount> {
  const response = await apiRequest<ApiResponse<AdminDiscountResponseData>>('/admin/discounts', {
    method: 'POST',
    body: serializeDiscount(discount),
  });

  return mapDiscount(response.data.discount);
}

export async function updateAdminDiscount(id: string, discount: Partial<Discount>): Promise<Discount> {
  const response = await apiRequest<ApiResponse<AdminDiscountResponseData>>(`/admin/discounts/${id}`, {
    method: 'PUT',
    body: serializeDiscount(discount),
  });

  return mapDiscount(response.data.discount);
}

export async function deleteAdminDiscount(id: string) {
  await apiRequest<ApiResponse<Record<string, never>>>(`/admin/discounts/${id}`, {
    method: 'DELETE',
  });
}
