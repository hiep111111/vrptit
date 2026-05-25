import { apiClient } from './client';
import type { RoomDesign, Wall, FurniturePlacement, ApiResponse } from '../types';

export interface RoomDesignSummary {
  id: string;
  name: string;
  roomType: string | null;
  thumbnailUrl: string | null;
  isPublic: boolean;
  shareToken: string;
  totalPrice: number;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SharedDesignResponse {
  id: string;
  name: string;
  roomType: string | null;
  wallsJson: unknown;
  furnitureJson: unknown;
  isPublic: boolean;
  shareToken: string;
  totalPrice: number;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  user: { fullName: string; avatarUrl: string | null };
}

interface SavePayload {
  name: string;
  roomType: string;
  wallsJson: Wall[];
  furnitureJson: FurniturePlacement[];
  isPublic: boolean;
  totalPrice: number;
}

export async function listMyDesigns(): Promise<RoomDesignSummary[]> {
  const { data } = await apiClient.get<ApiResponse<RoomDesignSummary[]>>('/rooms');
  return data.data;
}

export async function createDesign(payload: SavePayload): Promise<RoomDesign & { id: string; shareToken: string }> {
  const { data } = await apiClient.post<ApiResponse<RoomDesign & { id: string; shareToken: string }>>('/rooms', payload);
  return data.data;
}

export async function updateDesign(id: string, payload: Partial<SavePayload>): Promise<RoomDesign & { id: string; shareToken: string }> {
  const { data } = await apiClient.put<ApiResponse<RoomDesign & { id: string; shareToken: string }>>(`/rooms/${id}`, payload);
  return data.data;
}

export async function deleteDesign(id: string): Promise<void> {
  await apiClient.delete(`/rooms/${id}`);
}

export async function getSharedDesign(token: string): Promise<SharedDesignResponse> {
  const { data } = await apiClient.get<ApiResponse<SharedDesignResponse>>(`/rooms/shared/${token}`);
  return data.data;
}
