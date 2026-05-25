import { apiClient } from './client';
import type { ApiResponse } from '../types';

interface CouponResult {
  couponId: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  discountAmount: number;
}

export async function validateCoupon(code: string, orderAmount: number): Promise<CouponResult> {
  const { data } = await apiClient.post<ApiResponse<CouponResult>>('/coupons/validate', { code, orderAmount });
  return data.data;
}
