import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfileDto, RoleName } from '@quarrybooks/shared';
import { apiClient } from '../services/api/client';

interface AuthContextType {
  user: UserProfileDto | null;
  token: string | null;
  isLoading: boolean;
  isReadOnly: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  hasRole: (role: RoleName | string) => boolean;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfileDto | null>(() => {
    // Default initial seed user for offline/development desktop convenience
    return {
      id: '10000000-0000-0000-0000-000000000001',
      username: 'admin',
      fullName: 'Super Administrator',
      roles: [RoleName.SUPER_ADMIN],
      permissions: ['*'],
      isActive: true
    };
  });
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<{ token: string; user: UserProfileDto }>('auth/login', {
        username,
        password
      });
      setToken(res.token);
      setUser(res.user);
      apiClient.setToken(res.token);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    apiClient.clearToken();
  };

  const hasRole = (role: RoleName | string): boolean => {
    if (!user) return false;
    if (user.roles?.includes(RoleName.SUPER_ADMIN)) return true;
    return user.roles?.includes(role as RoleName) || false;
  };

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    if (user.roles?.includes(RoleName.SUPER_ADMIN)) return true;
    return user.permissions?.includes(permission) || user.permissions?.includes('*') || false;
  };

  const refreshProfile = async () => {
    if (!token) return;
    try {
      const profile = await apiClient.get<UserProfileDto>('auth/me');
      setUser(profile);
    } catch (e) {
      console.warn('Could not refresh user profile:', e);
    }
  };

  const isReadOnly =
    !!user &&
    !user.roles?.includes(RoleName.SUPER_ADMIN) &&
    (user.roles?.includes(RoleName.AUDITOR) ||
      !user.permissions?.some(
        (p) =>
          p === '*' ||
          p.endsWith(':add') ||
          p.endsWith(':edit') ||
          p.endsWith(':delete') ||
          p.endsWith(':approve')
      ));

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isReadOnly,
        login,
        logout,
        refreshProfile,
        hasRole,
        hasPermission
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
