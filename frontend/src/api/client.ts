/**
 * [Tầng gọi API] Khởi tạo Axios instance, tự động đính kèm Access Token và xoay vòng Refresh Token khi gặp lỗi 401.
 * @author nat
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { AuthResponse, RefreshResponse, User } from '../types/auth';

let inMemoryToken: string | null = null;

// [nat] Thiết lập quyền truy cập token xác thực (setAccessToken)
export const setAccessToken = (token: string | null) => {
  inMemoryToken = token;
};

// [nat] Lấy dữ liệu quyền truy cập token xác thực (getAccessToken)
export const getAccessToken = (): string | null => {
  return inMemoryToken;
};

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Gắn Access Token vào Header Authorization cho mọi request
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (inMemoryToken && config.headers) {
      config.headers.Authorization = `Bearer ${inMemoryToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Bộ chặn phản hồi Axios tự động làm mới token đơn luồng (Single-Flight Refresh Rotation)
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Bắt lỗi 401 Unauthorized khi token hết hạn
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      // Bỏ qua nếu endpoint chính là login hoặc refresh
      if (originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/refresh')) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers && token) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newAccessToken = await authApi.refresh();

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        processQueue(null, newAccessToken);
        return apiClient(originalRequest);
      } catch (refreshError) {
        setAccessToken(null);
        processQueue(refreshError, null);
        // Không redirect nếu đang ở trang login
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// Dùng chung một lượt làm mới token giữa các lần mount StrictMode và yêu cầu thử lại.
let pendingRefresh: Promise<string> | undefined;

export const authApi = {
  login: async (email: string, password: string, factorCode?: string): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>('/auth/login', { email, password, factorCode });
    if (res.data?.data?.accessToken) {
      setAccessToken(res.data.data.accessToken);
    }
    return res.data;
  },

  refresh: (): Promise<string> => {
    const requestRefresh = () => axios.post<RefreshResponse>('/api/auth/refresh', {}, { withCredentials: true, timeout: 15000 })
      .then(({ data }) => {
        setAccessToken(data.data.accessToken);
        return data.data.accessToken;
      });

    if (!pendingRefresh) {
      const lockRefresh = typeof navigator !== 'undefined' && 'locks' in navigator
        ? navigator.locks.request<Promise<string>>('peopleinsight-auth-refresh', { mode: 'exclusive' }, () => requestRefresh())
        : undefined;
      const coordinatedRefresh: Promise<string> = lockRefresh
        ? lockRefresh.then((refreshResult) => refreshResult)
        : requestRefresh();
      pendingRefresh = coordinatedRefresh.finally(() => { pendingRefresh = undefined; });
    }
    return pendingRefresh;
  },

  getMe: async (): Promise<{ success: boolean; data: User }> => {
    const res = await apiClient.get<{ success: boolean; data: User }>('/auth/me');
    return res.data;
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      setAccessToken(null);
    }
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post<{ success: boolean; message: string }>('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return res.data;
  },

  forgotPassword: async (email: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post<{ success: boolean; message: string }>('/auth/forgot-password', {
      email,
    });
    return res.data;
  },

  resetPassword: async (email: string, otp: string, newPassword: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post<{ success: boolean; message: string }>('/auth/reset-password', {
      email,
      otp,
      newPassword,
    });
    return res.data;
  },
};
