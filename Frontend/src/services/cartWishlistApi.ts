import { CartItem, Product } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface CartPayload {
  cart: CartItem[];
  couponCode: string;
}

interface WishlistPayload {
  wishlist: string[];
  products: Product[];
}

const normalizeCartItem = (item: CartItem): CartItem => ({
  ...item,
  cartItemId: item.cartItemId ? String(item.cartItemId) : undefined,
  selectedSize: item.selectedSize || undefined,
});

export async function getCart() {
  const response = await apiRequest<ApiResponse<CartPayload>>('/cart');

  return {
    cart: (response.data.cart || []).map(normalizeCartItem),
    couponCode: response.data.couponCode || '',
  };
}

export async function addCartItem(productId: string, quantity: number = 1, sizeLabel?: string) {
  const response = await apiRequest<ApiResponse<CartPayload>>('/cart/items', {
    method: 'POST',
    body: {
      productId,
      quantity,
      sizeLabel: sizeLabel || '',
    },
  });

  return {
    cart: (response.data.cart || []).map(normalizeCartItem),
    couponCode: response.data.couponCode || '',
  };
}

export async function updateCartItem(cartItemId: string, payload: { quantity?: number; sizeLabel?: string }) {
  const response = await apiRequest<ApiResponse<CartPayload>>(`/cart/items/${cartItemId}`, {
    method: 'PUT',
    body: {
      quantity: payload.quantity,
      sizeLabel: payload.sizeLabel,
    },
  });

  return {
    cart: (response.data.cart || []).map(normalizeCartItem),
    couponCode: response.data.couponCode || '',
  };
}

export async function deleteCartItem(cartItemId: string) {
  const response = await apiRequest<ApiResponse<CartPayload>>(`/cart/items/${cartItemId}`, {
    method: 'DELETE',
  });

  return {
    cart: (response.data.cart || []).map(normalizeCartItem),
    couponCode: response.data.couponCode || '',
  };
}

export async function getWishlist() {
  const response = await apiRequest<ApiResponse<WishlistPayload>>('/wishlist');

  return {
    wishlist: response.data.wishlist || [],
    products: response.data.products || [],
  };
}

export async function addWishlistItem(productId: string) {
  const response = await apiRequest<ApiResponse<WishlistPayload>>('/wishlist/items', {
    method: 'POST',
    body: { productId },
  });

  return {
    wishlist: response.data.wishlist || [],
    products: response.data.products || [],
  };
}

export async function deleteWishlistItem(productId: string) {
  const response = await apiRequest<ApiResponse<WishlistPayload>>(`/wishlist/items/${productId}`, {
    method: 'DELETE',
  });

  return {
    wishlist: response.data.wishlist || [],
    products: response.data.products || [],
  };
}