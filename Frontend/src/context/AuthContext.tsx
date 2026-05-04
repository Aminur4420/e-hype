import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile } from '../types';
import { ApiError, apiRequest } from '../services/api';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  emailVerified?: boolean;
  role?: 'admin' | 'user';
}

interface AuthPayload {
  user: AuthUser;
  profile: UserProfile;
}

interface AuthResponse {
  success: boolean;
  message: string;
  data: AuthPayload;
}

interface ProfileResponse {
  success: boolean;
  message: string;
  data: {
    profile: UserProfile;
  };
}

interface AuthContextType {
  user: AuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfileData: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const normalizeProfile = (profile: UserProfile): UserProfile => ({
  ...profile,
  wishlist: profile.wishlist || [],
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const applyAuthPayload = (payload: AuthPayload | null) => {
    if (!payload) {
      setUser(null);
      setProfile(null);
      return;
    }

    setUser(payload.user);
    setProfile(normalizeProfile(payload.profile));
  };

  const refreshProfile = async () => {
    try {
      const response = await apiRequest<AuthResponse>('/auth/me');
      applyAuthPayload(response.data);
    } catch (error) {
      if (!(error instanceof ApiError) || ![401, 403].includes(error.status)) {
        console.error('Failed to load authenticated user:', error);
      }
      applyAuthPayload(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    applyAuthPayload(response.data);
    setLoading(false);
  };

  const register = async (email: string, password: string, displayName?: string) => {
    const response = await apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: { email, password, displayName },
    });

    applyAuthPayload(response.data);
    setLoading(false);
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      applyAuthPayload(null);
      setLoading(false);
    }
  };

  const updateProfileData = async (data: Partial<UserProfile>) => {
    const response = await apiRequest<ProfileResponse>('/users/profile', {
      method: 'PUT',
      body: {
        displayName: data.displayName,
        phone: data.phone,
        shippingAddress: data.shippingAddress,
      },
    });

    const nextProfile = normalizeProfile(response.data.profile);
    setProfile(nextProfile);
    setUser((prev) => prev ? {
      ...prev,
      email: nextProfile.email,
      displayName: nextProfile.displayName,
      role: nextProfile.role,
    } : prev);
  };

  useEffect(() => {
    void refreshProfile();
  }, []);

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, login, register, logout, refreshProfile, updateProfileData }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
