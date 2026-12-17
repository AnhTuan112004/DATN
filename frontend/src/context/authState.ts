/**
 * [Xác thực & Phiên] Kiểu dữ liệu và trạng thái khởi tạo cho ngữ cảnh xác thực người dùng (AuthContext).
 * @author nat
 */
import { createContext } from 'react';
import type { User, Role, Permission } from '../types/auth';

export interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, factorCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (roles: Role | Role[]) => boolean;
  hasPermission: (permission: Permission) => boolean;
}

// Tách ngữ cảnh xác thực độc lập để tránh mất trạng thái khi Vite tải nóng (HMR).
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
