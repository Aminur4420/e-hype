import { Product, ProductSize } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AdminProductPayload {
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  subcategory?: string;
  brand?: string;
  stock: number;
  sizes: ProductSize[];
  images: string[];
  featured: boolean;
  bestSeller: boolean;
}

export async function uploadAdminProductImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);

  const response = await apiRequest<ApiResponse<{ imageUrl: string }>>('/admin/uploads/product-image', {
    method: 'POST',
    body: formData,
  });

  return response.data.imageUrl;
}

export async function fetchAdminProducts(): Promise<Product[]> {
  const response = await apiRequest<ApiResponse<{ products: Product[] }>>('/admin/products');
  return response.data.products || [];
}

export async function createAdminProduct(payload: AdminProductPayload): Promise<Product> {
  const response = await apiRequest<ApiResponse<{ product: Product }>>('/admin/products', {
    method: 'POST',
    body: payload,
  });

  return response.data.product;
}

export async function updateAdminProduct(productId: string, payload: AdminProductPayload): Promise<Product> {
  const response = await apiRequest<ApiResponse<{ product: Product }>>(`/admin/products/${productId}`, {
    method: 'PUT',
    body: payload,
  });

  return response.data.product;
}

export async function deleteAdminProduct(productId: string): Promise<void> {
  await apiRequest<ApiResponse<Record<string, never>>>(`/admin/products/${productId}`, {
    method: 'DELETE',
  });
}
