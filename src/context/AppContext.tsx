'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { User, Notification } from '@/lib/db';

interface AppContextType {
  currentUser: User | null;
  login: (email: string, password?: string) => Promise<boolean>;
  logout: () => void;
  notifications: Notification[];
  unreadCount: number;
  fetchNotifications: () => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  refreshTrigger: number;
  triggerRefresh: () => void;
  isLoading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const demoUsers: User[] = [
  { id: 'usr_client_1', email: 'client@demo.com', name: 'Alice Carter', role: 'CLIENT', created_at: new Date().toISOString() },
  { id: 'usr_manager_1', email: 'manager@demo.com', name: 'Bob Miller', role: 'MANAGER', created_at: new Date().toISOString() }
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Validate session on mount
  useEffect(() => {
    const checkSession = async () => {
      const savedToken = localStorage.getItem('x-user-token');
      
      if (!savedToken) {
        setIsLoading(false);
        if (pathname !== '/login') {
          router.push('/login');
        }
        return;
      }

      try {
        const res = await fetch('/api/auth/session', {
          headers: { 'Authorization': `Bearer ${savedToken}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          setCurrentUserState(data.user);
          if (pathname === '/login') {
            router.push('/');
          }
        } else {
          // Clear invalid session
          localStorage.removeItem('x-user-token');
          if (pathname !== '/login') {
            router.push('/login');
          }
        }
      } catch (err) {
        console.error('Failed to validate session:', err);
      } finally {
        setIsLoading(false);
      }
    };

    checkSession();
  }, [pathname]);

  const login = async (email: string, passwordStr?: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      const password = passwordStr || 'password';
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.token) {
          setCurrentUserState(data.user);
          localStorage.setItem('x-user-token', data.token);
          router.push('/');
          triggerRefresh();
          return true;
        }
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setCurrentUserState(null);
    localStorage.removeItem('x-user-token');
    setNotifications([]);
    router.push('/login');
  };

  const triggerRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const fetchNotifications = async () => {
    if (!currentUser) return;
    const token = localStorage.getItem('x-user-token');
    if (!token) return;
    try {
      const res = await fetch('/api/notifications', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  const markNotificationsRead = async () => {
    if (!currentUser) return;
    const token = localStorage.getItem('x-user-token');
    if (!token) return;
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      }
    } catch (err) {
      console.error('Failed to mark notifications read:', err);
    }
  };

  // Poll notifications
  useEffect(() => {
    if (currentUser) {
      fetchNotifications();
      const interval = setInterval(() => {
        fetchNotifications();
      }, 15000);
      return () => clearInterval(interval);
    }
  }, [currentUser, refreshTrigger]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        currentUser,
        login,
        logout,
        notifications,
        unreadCount,
        fetchNotifications,
        markNotificationsRead,
        refreshTrigger,
        triggerRefresh,
        isLoading
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

