import { apiClient } from './client';
import type { Order, PaymentMethod, ApiResponse } from '../types';

export interface CreateOrderInput {
  items: Array<{ productId: string; variantId?: string; quantity: number }>;
  shippingAddress: {
    fullName: string;
    phone: string;
    addressLine: string;
    ward?: string;
    district: string;
    city: string;
  };
  addressId?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  note?: string;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const { data } = await apiClient.post<ApiResponse<Order>>('/orders', input);
  return data.data;
}

export async function getMyOrders(): Promise<Order[]> {
  const { data } = await apiClient.get<ApiResponse<Order[]>>('/orders');
  return data.data;
}

export async function getOrder(id: string): Promise<Order> {
  const { data } = await apiClient.get<ApiResponse<Order>>(`/orders/${id}`);
  return data.data;
}

export async function initiatePayment(orderId: string): Promise<{ paymentUrl: string }> {
  const { data } = await apiClient.post<ApiResponse<{ paymentUrl: string }>>(`/orders/${orderId}/payment`);
  return data.data;
}

export async function cancelOrder(orderId: string): Promise<Order> {
  const { data } = await apiClient.post<ApiResponse<Order>>(`/orders/${orderId}/cancel`);
  return data.data;
}

export async function verifyVNPayReturn(params: Record<string, string>): Promise<{ responseCode: string; orderId: string; valid: boolean }> {
  const qs = new URLSearchParams(params).toString();
  const { data } = await apiClient.get<ApiResponse<{ responseCode: string; orderId: string; valid: boolean }>>(
    `/orders/payment/vnpay-return?${qs}`
  );
  return data.data;
}
