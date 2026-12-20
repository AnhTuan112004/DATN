/**
 * [Xác thực & Phiên] Quản lý trạng thái đăng nhập toàn cục, lưu thông tin người dùng hiện tại và kiểm tra phân quyền vai trò.
 * @author nat
 */
import React, { useContext, useState, useEffect, useCallback } from 'react';
import { User, Role, Permission } from '../types/auth';
import { authApi, setAccessToken, getAccessToken } from '../api/client';

import { AuthContext, type AuthContextType } from './authState';

// [nat] Component giao diện AuthProvider (Auth Provider)
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessTokenState, setAccessTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    try {
      const response = await authApi.getMe();
      if (response.success && response.data) {
        setUser(response.data);
      }
    } catch {
      setUser(null);
      setAccessToken(null);
      setAccessTokenState(null);
    }
  }, []);

  // Khôi phục phiên làm việc khi mở ứng dụng bằng refresh token trong cookie.
  useEffect(() => {
    let active = true;
    const initAuth = async () => {
      try {
        // Yêu cầu cấp access token mới bằng cookie HttpOnly.
        const token = await authApi.refresh();
        if (!active) return;
        setAccessTokenState(token);
        const meRes = await authApi.getMe();
        if (active && meRes.success) {
          setUser(meRes.data);
        }
      } catch {
        if (!active) return;
        setUser(null);
        setAccessToken(null);
        setAccessTokenState(null);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    initAuth();
    return () => { active = false; };
  }, []);

  const login = async (email: string, password: string, factorCode?: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.login(email, password, factorCode);
      if (res.success && res.data) {
        setUser(res.data.user);
        setAccessTokenState(res.data.accessToken);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setAccessToken(null);
      setAccessTokenState(null);
      setIsLoading(false);
    }
  };

  const hasRole = useCallback(
    (roles: Role | Role[]): boolean => {
      if (!user) return false;
      const roleList = Array.isArray(roles) ? roles : [roles];
      return roleList.includes(user.role);
    },
    [user]
  );

  const hasPermission = useCallback(
    (permission: Permission): boolean => Boolean(user?.permissions?.includes(permission)),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken: accessTokenState || getAccessToken(),
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshUser,
        hasRole,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// [nat] Hook quản lý auth (useAuth)
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
