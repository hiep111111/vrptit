import { apiClient } from './client';
import type { ApiResponse, Product } from '../types';

export interface SellerStore {
  id: string;
  shopName: string;
  slug: string;
  logoUrl?: string;
  bannerUrl?: string;
  description?: string;
  status: 'pending' | 'active' | 'suspended';
  rating: number;
  productCount: number;
  createdAt: string;
}

export interface SellerProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  salePrice?: number;
  status: string;
  stock: number;
  categoryName: string;
  categorySlug: string;
  primaryImage?: string;
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
  createdAt: string;
}

export interface SellerStats {
  shopName: string;
  slug: string;
  status: string;
  totalProducts: number;
  activeProducts: number;
  orderCount: number;
  revenue: number;
}

export interface ProductInput {
  name: string;
  categoryId: string;
  price: number;
  salePrice?: number | null;
  description?: string;
  style?: string;
  material?: string;
  widthCm?: number;
  depthCm?: number;
  heightCm?: number;
  model3dUrl?: string;
  stock: number;
  images: { url: string; isPrimary?: boolean }[];
  variants?: { colorName: string; colorHex: string; priceDelta?: number; stock?: number }[];
}

// Public
export async function getSellerStore(slug: string): Promise<SellerStore> {
  const { data } = await apiClient.get<ApiResponse<SellerStore>>(`/sellers/${slug}`);
  return data.data;
}

export async function getSellerStoreProducts(slug: string, page = 1): Promise<{ products: Product[]; total: number }> {
  const { data } = await apiClient.get<ApiResponse<Product[]>>(`/sellers/${slug}/products?page=${page}`);
  return { products: data.data, total: data.meta?.total ?? 0 };
}

// Seller self-service
export async function getMySeller(): Promise<SellerStore | null> {
  try {
    const { data } = await apiClient.get<ApiResponse<SellerStore>>('/sellers/me');
    return data.data;
  } catch {
    return null;
  }
}

export async function registerSeller(shopName: string, description?: string): Promise<SellerStore> {
  const { data } = await apiClient.post<ApiResponse<SellerStore>>('/sellers', { shopName, description });
  return data.data;
}

export async function updateSeller(payload: Partial<Pick<SellerStore, 'shopName' | 'description' | 'logoUrl' | 'bannerUrl'>>): Promise<SellerStore> {
  const { data } = await apiClient.put<ApiResponse<SellerStore>>('/sellers/me', payload);
  return data.data;
}

export async function getSellerStats(): Promise<SellerStats> {
  const { data } = await apiClient.get<ApiResponse<SellerStats>>('/sellers/me/stats');
  return data.data;
}

export async function getMyProducts(page = 1): Promise<{ products: SellerProduct[]; total: number }> {
  const { data } = await apiClient.get<ApiResponse<SellerProduct[]>>(`/sellers/me/products?page=${page}`);
  return { products: data.data, total: data.meta?.total ?? 0 };
}

export async function addProduct(input: ProductInput): Promise<Product> {
  const { data } = await apiClient.post<ApiResponse<Product>>('/sellers/me/products', input);
  return data.data;
}

export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<Product> {
  const { data } = await apiClient.put<ApiResponse<Product>>(`/sellers/me/products/${id}`, input);
  return data.data;
}

export async function deleteProduct(id: string): Promise<void> {
  await apiClient.delete(`/sellers/me/products/${id}`);
}
