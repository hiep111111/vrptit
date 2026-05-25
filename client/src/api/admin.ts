import { apiClient } from './client';
import type { ApiResponse } from '../types';

export interface AdminSeller {
  id: string;
  shopName: string;
  slug: string;
  status: 'pending' | 'active' | 'suspended';
  rating: number;
  productCount: number;
  ownerEmail: string;
  ownerName: string;
  createdAt: string;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  salePrice?: number;
  description?: string;
  status: string;
  stock: number;
  sellerName: string;
  sellerSlug: string;
  categoryName: string;
  primaryImage?: string;
  soldCount: number;
  createdAt: string;
}

export interface AdminProductInput {
  name?: string;
  price?: number;
  salePrice?: number | null;
  description?: string;
  primaryImage?: string;
}

export interface AdminStats {
  totalUsers: number;
  totalSellers: number;
  pendingSellers: number;
  activeSellers: number;
  totalProducts: number;
  activeProducts: number;
  totalOrders: number;
  totalRevenue: number;
}

export interface AdminCoupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount?: number;
  maxUses?: number;
  usedCount: number;
  expiresAt?: string;
  isActive: boolean;
}

export interface CouponInput {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount?: number;
  maxUses?: number;
  expiresAt?: string;
}

export async function getAdminStats(): Promise<AdminStats> {
  const { data } = await apiClient.get<ApiResponse<AdminStats>>('/admin/stats');
  return data.data;
}

export async function getAdminSellers(status?: string): Promise<AdminSeller[]> {
  const q = status ? `?status=${status}` : '';
  const { data } = await apiClient.get<ApiResponse<AdminSeller[]>>(`/admin/sellers${q}`);
  return data.data;
}

export async function updateSellerStatus(id: string, status: 'active' | 'suspended' | 'pending'): Promise<void> {
  await apiClient.put(`/admin/sellers/${id}/status`, { status });
}

export async function getAdminProducts(page = 1, status?: string): Promise<{ products: AdminProduct[]; total: number }> {
  const q = new URLSearchParams({ page: String(page) });
  if (status) q.set('status', status);
  const { data } = await apiClient.get<ApiResponse<AdminProduct[]>>(`/admin/products?${q}`);
  return { products: data.data, total: data.meta?.total ?? 0 };
}

export async function updateProductStatus(id: string, status: 'active' | 'inactive' | 'draft'): Promise<void> {
  await apiClient.put(`/admin/products/${id}/status`, { status });
}

export async function updateAdminProduct(id: string, input: AdminProductInput): Promise<void> {
  await apiClient.put(`/admin/products/${id}`, input);
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

export async function getProductImages(productId: string): Promise<ProductImage[]> {
  const { data } = await apiClient.get<ApiResponse<ProductImage[]>>(`/admin/products/${productId}/images`);
  return data.data;
}

export async function addProductImage(productId: string, url: string, isPrimary: boolean): Promise<ProductImage> {
  const { data } = await apiClient.post<ApiResponse<ProductImage>>(`/admin/products/${productId}/images`, { url, isPrimary });
  return data.data;
}

export async function deleteProductImage(productId: string, imageId: string): Promise<void> {
  await apiClient.delete(`/admin/products/${productId}/images/${imageId}`);
}

export async function setImagePrimary(productId: string, imageId: string): Promise<void> {
  await apiClient.put(`/admin/products/${productId}/images/${imageId}/primary`);
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  // Không set Content-Type — browser tự thêm boundary cho multipart
  const { data } = await apiClient.post<ApiResponse<{ url: string }>>('/upload/image', form, {
    headers: { 'Content-Type': null },
  });
  return data.data.url;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  roomType: string;
  parentId: string | null;
}

export interface ProductCreateInput {
  name: string;
  sellerId: string;
  categoryId: string;
  price: number;
  salePrice?: number;
  description?: string;
  stock?: number;
  status?: 'draft' | 'active' | 'inactive';
}

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const { data } = await apiClient.get<ApiResponse<AdminCategory[]>>('/admin/categories');
  return data.data;
}

export async function createAdminProduct(input: ProductCreateInput): Promise<AdminProduct> {
  const { data } = await apiClient.post<ApiResponse<AdminProduct>>('/admin/products', input);
  return data.data;
}

export async function getAdminCoupons(): Promise<AdminCoupon[]> {
  const { data } = await apiClient.get<ApiResponse<AdminCoupon[]>>('/admin/coupons');
  return data.data;
}

export async function createCoupon(input: CouponInput): Promise<AdminCoupon> {
  const { data } = await apiClient.post<ApiResponse<AdminCoupon>>('/admin/coupons', input);
  return data.data;
}

export async function toggleCoupon(id: string, isActive: boolean): Promise<void> {
  await apiClient.put(`/admin/coupons/${id}/toggle`, { isActive });
}
