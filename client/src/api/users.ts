import { apiClient } from './client';
import type { Address, ApiResponse, User } from '../types';

export async function getProfile(): Promise<User> {
  const { data } = await apiClient.get<ApiResponse<User>>('/users/me');
  return data.data;
}

export async function updateProfile(input: { fullName?: string; phone?: string; avatarUrl?: string }): Promise<User> {
  const { data } = await apiClient.put<ApiResponse<User>>('/users/me', input);
  return data.data;
}

export async function getMyAddresses(): Promise<Address[]> {
  const { data } = await apiClient.get<ApiResponse<Address[]>>('/users/me/addresses');
  return data.data;
}

export async function createAddress(input: Omit<Address, 'id' | 'userId' | 'createdAt'>): Promise<Address> {
  const { data } = await apiClient.post<ApiResponse<Address>>('/users/me/addresses', input);
  return data.data;
}

export async function setDefaultAddress(id: string): Promise<void> {
  await apiClient.put(`/users/me/addresses/${id}/default`);
}

export async function deleteAddress(id: string): Promise<void> {
  await apiClient.delete(`/users/me/addresses/${id}`);
}
