'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { Website } from '@/lib/db';
import { CATEGORIES, SEVERITIES, SEVERITY_LABELS, CATEGORY_LABELS } from '@/lib/constants';
import { ArrowLeft, Sparkles, AlertCircle, Info } from 'lucide-react';
import Link from 'next/link';

export default function NewIssuePage() {
  const router = useRouter();
  const { currentUser } = useApp();
  const [websites, setWebsites] = useState<Website[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [websiteId, setWebsiteId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<keyof typeof CATEGORIES>('BUG');
  const [severity, setSeverity] = useState<keyof typeof SEVERITIES>('MEDIUM');
  
  // Validation State
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  // AI Assist State
  const [aiClassifying, setAiClassifying] = useState(false);
  const [aiReasoning, setAiReasoning] = useState('');
  const [formError, setFormError] = useState('');

  // Fetch Assigned Websites
  useEffect(() => {
    if (currentUser && currentUser.role !== 'CLIENT') {
      router.push('/');
      return;
    }

    const fetchWebsites = async () => {
      const token = localStorage.getItem('x-user-token');
      if (!token) return;
      try {
        const res = await fetch('/api/websites', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setWebsites(data.websites || []);
          if (data.websites && data.websites.length > 0) {
            setWebsiteId(data.websites[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load websites:', err);
      } finally {
        setLoading(false);
      }
    };


    if (currentUser) {
      fetchWebsites();
    }
  }, [currentUser]);

  // Run validation on inputs change
  useEffect(() => {
    const errors: Record<string, string> = {};
    
    if (touched.title) {
      if (!title || title.trim() === '') {
        errors.title = 'Title is required';
      } else if (title.trim().length < 5) {
        errors.title = 'Title must be at least 5 characters long';
      } else if (title.length > 100) {
        errors.title = 'Title cannot exceed 100 characters';
      }
    }

    if (touched.description) {
      if (!description || description.trim() === '') {
        errors.description = 'Description is required';
      } else if (description.trim().length < 10) {
        errors.description = 'Description must be at least 10 characters long';
      }
    }

    if (touched.websiteId && !websiteId) {
      errors.websiteId = 'You must select a website asset';
    }

    setFieldErrors(errors);
  }, [title, description, websiteId, touched]);

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleAiAssist = async () => {
    if (!title || !description) {
      setFormError('Please fill in both the Title and Description first so the AI can analyze them.');
      return;
    }
    
    setFormError('');
    setAiClassifying(true);
    setAiReasoning('');

    try {
      const token = localStorage.getItem('x-user-token');
      if (!token) return;
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'classify',
          title,
          description
        })
      });


      if (res.ok) {
        const data = await res.json();
        if (data.category) setCategory(data.category);
        if (data.severity) setSeverity(data.severity);
        if (data.reasoning) setAiReasoning(data.reasoning);
      } else {
        throw new Error('AI analysis failed');
      }
    } catch (err) {
      setFormError('Failed to connect to AI triage. Heuristics fallback applied.');
    } finally {
      setAiClassifying(false);
    }
  };

  const isFormInvalid = !title.trim() || title.trim().length < 5 || !description.trim() || description.trim().length < 10 || !websiteId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Mark all as touched to trigger validations
    setTouched({ title: true, description: true, websiteId: true });

    if (isFormInvalid) {
      setFormError('Please resolve all validation errors before submitting.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    setFieldErrors({});

    try {
      const token = localStorage.getItem('x-user-token');
      if (!token) return;
      const res = await fetch('/api/issues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          severity,
          website_id: websiteId
        })
      });


      if (res.ok) {
        const data = await res.json();
        router.push(`/issues/${data.issue.id}`);
      } else {
        const errData = await res.json();
        if (errData.fields) {
          // Map backend field errors directly to inputs
          setFieldErrors(errData.fields);
          setFormError('Triage validation failed on the server. Please correct indicated fields.');
        } else {
          setFormError(errData.error || 'Failed to submit issue.');
        }
      }
    } catch (err) {
      setFormError('Network error. Failed to submit issue.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>
        <div className="skeleton skeleton-badge" style={{ width: '150px', height: '2rem', marginBottom: '1.5rem' }}></div>
        <div className="skeleton skeleton-title" style={{ width: '280px', height: '2.5rem', marginBottom: '0.5rem' }}></div>
        <div className="skeleton skeleton-text" style={{ width: '350px', marginBottom: '1.5rem' }}></div>
        <div className="card flex flex-col gap-4" style={{ padding: '1.75rem' }}>
          <div className="form-group">
            <div className="skeleton skeleton-text" style={{ width: '150px', height: '0.85rem', marginBottom: '0.5rem' }}></div>
            <div className="skeleton" style={{ height: '2.5rem', borderRadius: '8px' }}></div>
          </div>
          <div className="form-group">
            <div className="skeleton skeleton-text" style={{ width: '120px', height: '0.85rem', marginBottom: '0.5rem' }}></div>
            <div className="skeleton" style={{ height: '2.5rem', borderRadius: '8px' }}></div>
          </div>
          <div className="form-group">
            <div className="skeleton skeleton-text" style={{ width: '180px', height: '0.85rem', marginBottom: '0.5rem' }}></div>
            <div className="skeleton" style={{ height: '120px', borderRadius: '8px' }}></div>
          </div>
          <div className="skeleton" style={{ height: '2.8rem', borderRadius: '8px', marginTop: '1rem' }}></div>
        </div>
      </div>
    );
  }


  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
      <Link href="/" className="btn btn-secondary" style={{ marginBottom: '1.5rem', padding: '0.5rem 0.75rem', alignSelf: 'flex-start' }}>
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>

      <h1 className="page-title">Report New <span className="neon-text-primary">Issue</span></h1>
      <p className="page-subtitle" style={{ marginBottom: '1.5rem' }}>Submit a ticket to support team for quick resolution.</p>

      {formError && (
        <div className="card" style={{ borderColor: 'var(--status-down)', backgroundColor: 'rgba(239, 68, 68, 0.05)', marginBottom: '1.5rem', padding: '1rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <AlertCircle size={18} style={{ color: 'var(--status-down)' }} />
          <span style={{ fontSize: '0.85rem', color: '#ff8a8a', fontWeight: 500 }}>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card flex flex-col gap-4">
        {/* Associated Website */}
        <div className="form-group">
          <label className="form-label">
            Asset Website Affected <span style={{ color: 'var(--brand-pink)' }}>*</span>
          </label>
          <select 
            className="select"
            value={websiteId}
            onChange={e => { setWebsiteId(e.target.value); handleBlur('websiteId'); }}
            onBlur={() => handleBlur('websiteId')}
            required
          >
            {websites.length === 0 ? (
              <option value="">No websites assigned</option>
            ) : (
              websites.map(w => (
                <option key={w.id} value={w.id}>{w.name} ({w.url})</option>
              ))
            )}
          </select>
          {fieldErrors.website_id && (
            <p style={{ color: 'var(--status-down)', fontSize: '0.75rem', marginTop: '0.25rem', fontWeight: 500 }}>{fieldErrors.website_id}</p>
          )}
        </div>

        {/* Title */}
        <div className="form-group">
          <label className="form-label">
            Issue Summary / Title <span style={{ color: 'var(--brand-pink)' }}>*</span>
          </label>
          <input 
            type="text"
            className="input"
            placeholder="e.g., Image upload fails on profile page"
            value={title}
            onChange={e => setTitle(e.target.value)}
            onBlur={() => handleBlur('title')}
            required
            style={{ borderColor: fieldErrors.title ? 'var(--status-down)' : '' }}
          />
          {fieldErrors.title && (
            <p style={{ color: 'var(--status-down)', fontSize: '0.75rem', marginTop: '0.25rem', fontWeight: 500 }}>{fieldErrors.title}</p>
          )}
        </div>

        {/* Description */}
        <div className="form-group">
          <label className="form-label">
            Description & Steps to Reproduce <span style={{ color: 'var(--brand-pink)' }}>*</span>
          </label>
          <textarea 
            className="textarea"
            placeholder="Please detail the issue behavior, any error messages, and what steps lead to it."
            value={description}
            onChange={e => setDescription(e.target.value)}
            onBlur={() => handleBlur('description')}
            required
            style={{ borderColor: fieldErrors.description ? 'var(--status-down)' : '' }}
          />
          {fieldErrors.description && (
            <p style={{ color: 'var(--status-down)', fontSize: '0.75rem', marginTop: '0.25rem', fontWeight: 500 }}>{fieldErrors.description}</p>
          )}
        </div>

        {/* AI Triage Trigger */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
          <button
            type="button"
            onClick={handleAiAssist}
            className="btn btn-ai"
            disabled={aiClassifying || !title || !description}
            style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
          >
            <Sparkles size={14} className={aiClassifying ? 'pulse' : ''} />
            {aiClassifying ? 'Analyzing Content...' : 'AI Triage Auto-fill'}
          </button>
        </div>

        {/* AI Reasoning Panel */}
        {aiReasoning && (
          <div className="card" style={{ borderColor: 'var(--primary)', backgroundColor: 'rgba(0, 200, 255, 0.02)', padding: '0.85rem', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <Info size={16} className="neon-text-primary" style={{ marginTop: '2px' }} />
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)', textTransform: 'uppercase', marginBottom: '2px' }}>AI Triage Recommendations Applied</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-main)', lineHeight: 1.4 }}>{aiReasoning}</p>
            </div>
          </div>
        )}

        {/* Category & Severity Row */}
        <div className="grid grid-2 gap-4">
          <div className="form-group">
            <label className="form-label">Category</label>
            <select 
              className="select"
              value={category}
              onChange={e => setCategory(e.target.value as any)}
            >
              {Object.keys(CATEGORIES).map(cat => (
                <option key={cat} value={cat}>{CATEGORY_LABELS[cat as keyof typeof CATEGORIES]}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Initial Severity</label>
            <select 
              className="select"
              value={severity}
              onChange={e => setSeverity(e.target.value as any)}
            >
              {Object.keys(SEVERITIES).map(sev => (
                <option key={sev} value={sev}>{SEVERITY_LABELS[sev as keyof typeof SEVERITIES]}</option>
              ))}
            </select>
          </div>
        </div>

        <button 
          type="submit"
          className="btn btn-primary"
          disabled={submitting || isFormInvalid}
          style={{ marginTop: '1rem', width: '100%' }}
        >
          {submitting ? 'Submitting ticket...' : 'Report Issue'}
        </button>
      </form>
    </div>
  );
}
