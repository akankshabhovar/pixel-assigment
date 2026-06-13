'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { Bell, Shield, Activity, PlusCircle, LayoutDashboard, Check, LogOut, User as UserIcon } from 'lucide-react';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { currentUser, logout, notifications, unreadCount, markNotificationsRead, isLoading } = useApp();
  const [showNotifications, setShowNotifications] = useState(false);
  const pathname = usePathname();

  // If loading, show global spinner
  if (isLoading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-app)' }}>
        <div className="status-indicator ONLINE pulse" style={{ width: '24px', height: '24px' }}></div>
      </div>
    );
  }

  // If on login page, render child component full-screen
  if (pathname === '/login') {
    return <>{children}</>;
  }

  // If unauthenticated and not on login page, AppContext will push to /login, render spinner in the meantime
  if (!currentUser) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-app)' }}>
        <div className="status-indicator ONLINE pulse" style={{ width: '24px', height: '24px' }}></div>
      </div>
    );
  }

  const handleNotificationClick = () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications && unreadCount > 0) {
      markNotificationsRead();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header className="app-header">
        <div className="container flex align-center justify-between">
          <div className="flex align-center gap-6">
            <Link href="/" className="app-logo" style={{ display: 'flex', alignItems: 'center' }}>
              <span className="status-indicator ONLINE pulse" style={{ width: '12px', height: '12px', flexShrink: 0, marginTop: '2px' }}></span>
              <span>PIXEL <span className="neon-text-primary">TRACKER</span></span>
            </Link>



            <nav className="flex gap-4" style={{ marginLeft: '1.5rem' }}>
              <Link 
                href="/" 
                className="btn btn-secondary" 
                style={{ 
                  background: pathname === '/' ? 'rgba(0, 200, 255, 0.08)' : 'transparent',
                  borderColor: pathname === '/' ? 'rgba(0, 200, 255, 0.3)' : 'transparent',
                  padding: '0.5rem 0.85rem'
                }}
              >
                <LayoutDashboard size={16} />
                Dashboard
              </Link>
              {currentUser.role === 'CLIENT' && (
                <Link 
                  href="/issues/new" 
                  className="btn btn-secondary"
                  style={{ 
                    background: pathname === '/issues/new' ? 'rgba(0, 200, 255, 0.08)' : 'transparent',
                    borderColor: pathname === '/issues/new' ? 'rgba(0, 200, 255, 0.3)' : 'transparent',
                    padding: '0.5rem 0.85rem'
                  }}
                >
                  <PlusCircle size={16} />
                  Report Issue
                </Link>
              )}
            </nav>
          </div>

          <div className="flex align-center gap-4">
            
            {/* Notification Bell */}
            <div style={{ position: 'relative' }}>
              <button 
                onClick={handleNotificationClick}
                className="btn btn-secondary"
                style={{ padding: '0.5rem', borderRadius: '50%', position: 'relative' }}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    backgroundColor: 'var(--brand-pink)',
                    color: '#fff',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid #ffffff'
                  }}>
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="notifications-dropdown">
                  <div className="notifications-header">
                    <span className="notifications-title">Notifications</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={markNotificationsRead}
                        style={{ background: 'transparent', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '2px' }}
                      >
                        <Check size={10} /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notifications-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">No notifications yet.</div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={`notification-item ${!n.read ? 'unread' : ''}`}>
                          <p style={{ color: 'var(--text-main)', marginBottom: '0.25rem' }}>{n.message}</p>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>
                            {new Date(n.created_at).toLocaleDateString()} {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Info & Logout */}
            <div className="flex align-center gap-3" style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '1rem' }}>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>{currentUser.name}</p>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {currentUser.role === 'CLIENT' ? 'Client' : 'Support Manager'}
                </p>
              </div>

              <button
                onClick={logout}
                className="btn btn-secondary"
                style={{ padding: '0.5rem', borderRadius: '8px' }}
                title="Sign Out"
              >
                <LogOut size={16} style={{ color: 'var(--brand-pink)' }} />
              </button>
            </div>

          </div>
        </div>
      </header>

      <main className="container" style={{ flex: 1, padding: '2.5rem 2rem' }}>
        {children}
      </main>

      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '1.5rem 0', color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '3rem', background: '#ffffff' }}>
        <div className="container flex justify-between align-center">
          <p>&copy; {new Date().getFullYear()} Pixel Future. All rights reserved.</p>
          <div className="flex gap-4">
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Shield size={12} className="neon-text-primary" /> SECURE SSL
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Activity size={12} className="neon-text-primary" /> ALL SYSTEMS OPERATIONAL
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
