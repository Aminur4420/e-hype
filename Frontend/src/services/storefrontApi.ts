import { Banner, Brand, Category, Product } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PublicSettings {
  storeName?: string;
  email: string;
  supportEmail?: string;
  location: string;
  locationText?: string;
  phoneNumber: string;
  whatsappNumber?: string;
  bkashNumber?: string;
  nagadNumber?: string;
  chatAutoMessage?: string;
  defaultCurrency?: string;
  defaultCountry?: string;
  timezoneName?: string;
}

export interface PublicPolicies {
  shippingPolicy: string;
  returnPolicy: string;
  privacyPolicy: string;
  termsOfService: string;
}

interface ProductQueryParams {
  category?: string;
  subcategory?: string;
  brand?: string;
  search?: string;
  sort?: string;
  limit?: number;
  exclude?: string;
  featured?: boolean;
  bestSeller?: boolean;
}

const buildQueryString = (params: Record<string, string>) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== '') {
      searchParams.set(key, value);
    }
  });

  const queryString = searchParams.toString();

  return queryString ? `?${queryString}` : '';
};

export async function fetchCategories(): Promise<Category[]> {
  const response = await apiRequest<ApiResponse<{ categories: Category[] }>>('/categories');
  return response.data.categories || [];
}

export async function fetchBrands(): Promise<Brand[]> {
  const response = await apiRequest<ApiResponse<{ brands: Brand[] }>>('/brands');
  return response.data.brands || [];
}

export async function fetchProducts(params: ProductQueryParams = {}): Promise<Product[]> {
  const queryString = buildQueryString({
    category: params.category || '',
    subcategory: params.subcategory || '',
    brand: params.brand || '',
    search: params.search || '',
    sort: params.sort || '',
    limit: params.limit ? String(params.limit) : '',
    exclude: params.exclude || '',
    featured: params.featured ? 'true' : '',
    bestSeller: params.bestSeller ? 'true' : '',
  });

  const response = await apiRequest<ApiResponse<{ products: Product[] }>>(`/products${queryString}`);
  return response.data.products || [];
}

export async function fetchProductById(id: string): Promise<Product> {
  const response = await apiRequest<ApiResponse<{ product: Product }>>(`/products/${id}`);
  return response.data.product;
}

export async function fetchFeaturedProducts(limit: number = 4): Promise<Product[]> {
  const response = await apiRequest<ApiResponse<{ products: Product[] }>>(`/products/featured/list?limit=${limit}`);
  return response.data.products || [];
}

export async function fetchBestSellerProducts(limit: number = 4): Promise<Product[]> {
  const response = await apiRequest<ApiResponse<{ products: Product[] }>>(`/products/best-sellers/list?limit=${limit}`);
  return response.data.products || [];
}

export async function fetchBanners(): Promise<Banner[]> {
  const response = await apiRequest<ApiResponse<{ banners: Banner[] }>>('/banners');
  return response.data.banners || [];
}

export async function fetchGeneralSettings(): Promise<PublicSettings> {
  const response = await apiRequest<ApiResponse<{ settings: PublicSettings }>>('/settings/general');
  return response.data.settings;
}

export async function fetchPolicies(): Promise<PublicPolicies> {
  const response = await apiRequest<ApiResponse<{ policies: PublicPolicies }>>('/policies');
  return response.data.policies;
}