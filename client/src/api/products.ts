import { apiClient } from './client';
import type { Product, Category, ProductFilters, ApiResponse } from '../types';

interface ProductsResult {
  products: Product[];
  meta: { page: number; limit: number; total: number };
}

interface ProductDetailResult {
  product: Product;
  related: Product[];
}

export async function getProducts(filters: ProductFilters = {}): Promise<ProductsResult> {
  const params = new URLSearchParams();
  if (filters.q)         params.set('q', filters.q);
  if (filters.category)  params.set('category', filters.category);
  if (filters.style)     params.set('style', filters.style);
  if (filters.roomType && filters.roomType !== 'all') params.set('roomType', filters.roomType);
  if (filters.minPrice)  params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice)  params.set('maxPrice', String(filters.maxPrice));
  if (filters.maxWidth)  params.set('maxWidth', String(filters.maxWidth));
  if (filters.sortBy)    params.set('sortBy', filters.sortBy);
  if (filters.page)      params.set('page', String(filters.page));
  if (filters.limit)     params.set('limit', String(filters.limit));

  const { data } = await apiClient.get<ApiResponse<Product[]>>(`/products?${params.toString()}`);
  return { products: data.data, meta: data.meta! };
}

export async function getProduct(slug: string): Promise<ProductDetailResult> {
  const { data } = await apiClient.get<ApiResponse<ProductDetailResult>>(`/products/${slug}`);
  return data.data;
}

export async function getCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<ApiResponse<Category[]>>('/products/categories');
  return data.data;
}
