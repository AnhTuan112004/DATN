/**
 * [Xác thực & Phiên] Kiểu dữ liệu và trạng thái khởi tạo cho ngữ cảnh xác thực người dùng (AuthContext).
 * @author nat
 */
import { createContext } from 'react';
import type { User, Role } from '../types/auth';

export interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, factorCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (roles: Role | Role[]) => boolean;
}

// Keep the context independent of provider reloads in Vite.
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
