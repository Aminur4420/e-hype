import type { Banner } from '../types';
import type { PublicPolicies, PublicSettings } from './storefrontApi';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface InvoiceSettings {
  invoiceName: string;
  logoUrl: string;
  storeName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  prefix: string;
  footerText: string;
  terms: string;
  paymentText: string;
  contactText: string;
  customerPrefix: string;
  currencySymbol: string;
  labelBillTo: string;
  labelTerms: string;
  pageSize: 'a4' | 'a5';
}

export interface ContentPage {
  id: string;
  pageKey: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  excerpt?: string | null;
  contentBody?: string | null;
  contentJson?: Record<string, unknown> | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  status: 'draft' | 'published' | 'archived';
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchInvoiceSettings(): Promise<InvoiceSettings> {
  const response = await apiRequest<ApiResponse<{ settings: InvoiceSettings }>>('/invoice/settings');
  return response.data.settings;
}

export async function updateAdminGeneralSettings(payload: Partial<PublicSettings>): Promise<PublicSettings> {
  const response = await apiRequest<ApiResponse<{ settings: PublicSettings }>>('/admin/settings/general', {
    method: 'PUT',
    body: payload,
  });

  return response.data.settings;
}

export async function updateAdminInvoiceSettings(payload: InvoiceSettings): Promise<InvoiceSettings> {
  const response = await apiRequest<ApiResponse<{ settings: InvoiceSettings }>>('/admin/invoice/settings', {
    method: 'PUT',
    body: payload,
  });

  return response.data.settings;
}

export async function updateAdminPolicies(payload: PublicPolicies): Promise<PublicPolicies> {
  await Promise.all([
    apiRequest<ApiResponse<{ policy: unknown }>>('/admin/policies/shipping-policy', {
      method: 'PUT',
      body: { content: payload.shippingPolicy },
    }),
    apiRequest<ApiResponse<{ policy: unknown }>>('/admin/policies/return-policy', {
      method: 'PUT',
      body: { content: payload.returnPolicy },
    }),
    apiRequest<ApiResponse<{ policy: unknown }>>('/admin/policies/privacy-policy', {
      method: 'PUT',
      body: { content: payload.privacyPolicy },
    }),
    apiRequest<ApiResponse<{ policy: unknown }>>('/admin/policies/terms-of-service', {
      method: 'PUT',
      body: { content: payload.termsOfService },
    }),
  ]);

  return payload;
}

export async function fetchContentPages(): Promise<ContentPage[]> {
  const response = await apiRequest<ApiResponse<{ pages: ContentPage[] }>>('/content/pages');
  return response.data.pages || [];
}

export async function fetchContentPageBySlug(slug: string): Promise<ContentPage> {
  const response = await apiRequest<ApiResponse<{ page: ContentPage }>>(`/content/pages/${slug}`);
  return response.data.page;
}

export async function createAdminContentPage(payload: Partial<ContentPage> & { contentJson?: Record<string, unknown> | null }): Promise<ContentPage> {
  const response = await apiRequest<ApiResponse<{ page: ContentPage }>>('/admin/content/pages', {
    method: 'POST',
    body: payload,
  });

  return response.data.page;
}

export async function updateAdminContentPage(
  pageId: string,
  payload: Partial<ContentPage> & { contentJson?: Record<string, unknown> | null },
): Promise<ContentPage> {
  const response = await apiRequest<ApiResponse<{ page: ContentPage }>>(`/admin/content/pages/${pageId}`, {
    method: 'PUT',
    body: payload,
  });

  return response.data.page;
}

export async function deleteAdminContentPage(pageId: string): Promise<void> {
  await apiRequest<ApiResponse<Record<string, never>>>(`/admin/content/pages/${pageId}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminBanners(): Promise<Banner[]> {
  const response = await apiRequest<ApiResponse<{ banners: Banner[] }>>('/admin/banners');
  return response.data.banners || [];
}

export async function createAdminBanner(payload: Partial<Banner>): Promise<Banner> {
  const response = await apiRequest<ApiResponse<{ banner: Banner }>>('/admin/banners', {
    method: 'POST',
    body: payload,
  });

  return response.data.banner;
}

export async function updateAdminBanner(bannerId: string, payload: Partial<Banner>): Promise<Banner> {
  const response = await apiRequest<ApiResponse<{ banner: Banner }>>(`/admin/banners/${bannerId}`, {
    method: 'PUT',
    body: payload,
  });

  return response.data.banner;
}

export async function deleteAdminBanner(bannerId: string): Promise<void> {
  await apiRequest<ApiResponse<Record<string, never>>>(`/admin/banners/${bannerId}`, {
    method: 'DELETE',
  });
}
