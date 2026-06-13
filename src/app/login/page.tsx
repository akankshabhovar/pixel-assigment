'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'next/navigation';
import { AlertCircle, Key, User, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  const { login, currentUser, isLoading } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  // If already logged in, redirect to home page
  useEffect(() => {
    if (!isLoading && currentUser) {
      router.push('/');
    }
  }, [currentUser, isLoading]);

  const validateEmail = (emailStr: string) => {
    if (!emailStr || emailStr.trim() === '') {
      return 'Email is required';
    }
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regex.test(emailStr)) {
      return 'Please enter a valid email address';
    }
    return '';
  };

  const validatePassword = (passStr: string) => {
    if (!passStr || passStr.trim() === '') {
      return 'Password is required';
    }
    if (passStr.length < 6) {
      return 'Password must be at least 6 characters long';
    }
    return '';
  };

  const emailError = touched ? validateEmail(email) : '';
  const passwordError = passwordTouched ? validatePassword(password) : '';
  const isFormInvalid = !!validateEmail(email) || !!validatePassword(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setPasswordTouched(true);

    if (isFormInvalid) {
      return;
    }

    setSubmitting(true);
    setError('');

    const success = await login(email, password);
    if (!success) {
      setError('Invalid email or password. Use client@demo.com or manager@demo.com with password "password" to log in.');
      setSubmitting(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password');
    setTouched(true);
    setPasswordTouched(true);
    setSubmitting(true);
    setError('');

    const success = await login(demoEmail, 'password');
    if (!success) {
      setError('Quick login failed. Verify database seeding.');
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-app)' }}>
        <div className="status-indicator ONLINE pulse" style={{ width: '24px', height: '24px' }}></div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '80vh', alignItems: 'center', justifyContent: 'center', marginTop: '3rem', marginBottom: '3rem' }}>
      <div className="card" style={{ width: '100%', maxWidth: '420px', padding: '2.5rem' }}>
        
        {/* Branding header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--font-headings)', lineHeight: 1 }}>
            <span className="status-indicator ONLINE pulse" style={{ width: '14px', height: '14px', flexShrink: 0, marginTop: '3px' }}></span>
            <span>PIXEL <span className="neon-text-primary">TRACKER</span></span>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Client Website Monitoring & Support Dashboard
          </p>
        </div>


        {error && (
          <div className="card" style={{ borderColor: 'var(--status-down)', backgroundColor: 'rgba(239, 68, 68, 0.05)', marginBottom: '1.5rem', padding: '0.85rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <AlertCircle size={16} style={{ color: 'var(--status-down)' }} />
            <span style={{ fontSize: '0.75rem', color: '#ff8a8a', fontWeight: 500 }}>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Email Input */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">
              Account Email <span style={{ color: 'var(--brand-pink)' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                className="input"
                placeholder="Enter client@demo.com or manager@demo.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onBlur={() => setTouched(true)}
                required
                style={{ borderColor: emailError ? 'var(--status-down)' : '' }}
              />
            </div>
            {emailError && (
              <p style={{ color: 'var(--status-down)', fontSize: '0.75rem', marginTop: '0.25rem', fontWeight: 500 }}>{emailError}</p>
            )}
          </div>

          {/* Password Input */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">
              Account Password <span style={{ color: 'var(--brand-pink)' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                className="input"
                placeholder="Enter password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onBlur={() => setPasswordTouched(true)}
                required
                style={{ borderColor: passwordError ? 'var(--status-down)' : '' }}
              />
            </div>
            {passwordError && (
              <p style={{ color: 'var(--status-down)', fontSize: '0.75rem', marginTop: '0.25rem', fontWeight: 500 }}>{passwordError}</p>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || isFormInvalid}
            style={{ width: '100%', padding: '0.75rem' }}
          >
            <Key size={14} />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', margin: '1.5rem 0', color: 'var(--text-light)', fontSize: '0.75rem' }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }}></div>
          <span style={{ padding: '0 0.75rem' }}>OR DEMO ACCESS</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }}></div>
        </div>

        {/* Quick Logins */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => handleQuickLogin('client@demo.com')}
            className="btn btn-secondary"
            disabled={submitting}
            style={{ width: '100%', fontSize: '0.8rem', justifyContent: 'flex-start' }}
          >
            <User size={14} style={{ color: 'var(--brand-blue)' }} />
            Sign in as Client (Alice Carter)
          </button>
          
          <button
            onClick={() => handleQuickLogin('manager@demo.com')}
            className="btn btn-secondary"
            disabled={submitting}
            style={{ width: '100%', fontSize: '0.8rem', justifyContent: 'flex-start' }}
          >
            <ShieldCheck size={14} style={{ color: 'var(--brand-orange)' }} />
            Sign in as Support Manager (Bob Miller)
          </button>
        </div>

      </div>
    </div>
  );
}
