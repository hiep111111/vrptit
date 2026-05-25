import { apiClient } from './client';
import type { User } from '../types';

interface AuthResponse {
  user: User;
  accessToken: string;
}

export async function register(fullName: string, email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<{ success: true; data: AuthResponse }>('/auth/register', {
    fullName,
    email,
    password,
  });
  return data.data;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<{ success: true; data: AuthResponse }>('/auth/login', {
    email,
    password,
  });
  return data.data;
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout');
}

export async function getMe(): Promise<User> {
  const { data } = await apiClient.get<{ success: true; data: User }>('/auth/me');
  return data.data;
}

export async function googleLogin(idToken: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<{ success: true; data: AuthResponse }>('/auth/google', {
    idToken,
  });
  return data.data;
}
