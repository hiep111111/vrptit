import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';

export const apiClient = axios.create({
  baseURL: '/api/v1',
  withCredentials: true, // gửi HttpOnly cookie refreshToken
  headers: { 'Content-Type': 'application/json' },
});

// Lưu tạm access token — dùng closure thay vì import store để tránh circular dependency
let _accessToken: string | null = null;
let _isRefreshing = false;
let _pendingRequests: Array<(token: string) => void> = [];

export function setClientAccessToken(token: string | null): void {
  _accessToken = token;
}

// Request interceptor: gắn access token vào header
apiClient.interceptors.request.use((config) => {
  if (_accessToken && config?.headers) {
    (config.headers as Record<string, string>).Authorization = `Bearer ${_accessToken}`;
  }
  return config;
});

// Response interceptor: tự động refresh khi gặp 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
    if (!originalRequest.headers) originalRequest.headers = {} as any;

    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // Tránh gọi refresh nhiều lần cùng lúc
    if (_isRefreshing) {
      return new Promise((resolve) => {
        _pendingRequests.push((token: string) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          resolve(apiClient(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    _isRefreshing = true;

    try {
      const { data } = await axios.post<{ success: boolean; data: { accessToken: string } }>(
        '/api/v1/auth/refresh',
        {},
        { withCredentials: true }
      );

      const newToken = data.data.accessToken;
      _accessToken = newToken;

      // Giải quyết các request đang chờ
      _pendingRequests.forEach((cb) => cb(newToken));
      _pendingRequests = [];

      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(originalRequest);
    } catch {
      _accessToken = null;
      _pendingRequests = [];
      // Token hết hạn hoàn toàn — xóa user state
      window.dispatchEvent(new Event('auth:expired'));
      return Promise.reject(error);
    } finally {
      _isRefreshing = false;
    }
  }
);
