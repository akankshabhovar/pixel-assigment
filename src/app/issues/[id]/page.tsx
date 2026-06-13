'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { Issue, TimelineEvent, Website } from '@/lib/db';
import { 
  ArrowLeft, Calendar, Shield, Activity, User, Globe, AlertTriangle, 
  MessageSquare, Sparkles, Send, CheckCircle2, Lock, Clock, Info
} from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function IssueDetailPage({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);
  const { currentUser, refreshTrigger, triggerRefresh } = useApp();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [website, setWebsite] = useState<Website | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // Form inputs
  const [newComment, setNewComment] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [updatingMetadata, setUpdatingMetadata] = useState(false);

  // AI draft reply state
  const [aiDrafting, setAiDrafting] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchIssueDetails = async () => {
    if (!currentUser) return;
    const token = localStorage.getItem('x-user-token');
    if (!token) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/issues/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setIssue(data.issue);
        setTimeline(data.timeline || []);
        
        // Fetch website info
        const webRes = await fetch('/api/websites', {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (webRes.ok) {
          const webData = await webRes.json();
          const site = webData.websites.find((w: Website) => w.id === data.issue.website_id);
          setWebsite(site || null);
        }
      } else {
        router.push('/');
      }
    } catch (err) {
      console.error('Failed to load issue details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssueDetails();
  }, [id, currentUser, refreshTrigger]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || commenting) return;

    setCommenting(true);
    setFormError('');

    try {
      const token = localStorage.getItem('x-user-token');
      if (!token) return;
      const res = await fetch(`/api/issues/${id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: newComment })
      });


      if (res.ok) {
        setNewComment('');
        triggerRefresh();
      } else {
        const data = await res.json();
        setFormError(data.error || 'Failed to post comment.');
      }
    } catch (err) {
      setFormError('Network error. Failed to add comment.');
    } finally {
      setCommenting(false);
    }
  };

  const handleAiDraft = async () => {
    if (!issue) return;
    setAiDrafting(true);
    setFormError('');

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
          action: 'draft_reply',
          title: issue.title,
          category: issue.category,
          severity: issue.severity,
          comments: timeline
        })
      });


      if (res.ok) {
        const data = await res.json();
        if (data.reply) {
          setNewComment(data.reply);
        }
      } else {
        throw new Error('Failed to generate draft');
      }
    } catch (err) {
      setFormError('Failed to generate AI draft reply. Standard reply default applied.');
      setNewComment(`Hi Alice,\n\nI have reviewed the details of the "${issue.title}" issue. Our team is investigating this ${issue.severity} priority bug, and we will update you as soon as we make progress.`);
    } finally {
      setAiDrafting(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!issue || updatingMetadata) return;
    setUpdatingMetadata(true);
    try {
      const token = localStorage.getItem('x-user-token');
      if (!token) return;
      const res = await fetch(`/api/issues/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        triggerRefresh();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update status');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingMetadata(false);
    }
  };

  const handleUpdateSeverity = async (newSeverity: string) => {
    if (!issue || updatingMetadata) return;
    setUpdatingMetadata(true);
    try {
      const token = localStorage.getItem('x-user-token');
      if (!token) return;
      const res = await fetch(`/api/issues/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ severity: newSeverity })
      });

      if (res.ok) {
        triggerRefresh();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update severity');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingMetadata(false);
    }
  };


  if (loading || !issue) {
    return (
      <div>
        <div className="skeleton skeleton-badge" style={{ width: '150px', height: '2rem', marginBottom: '1.5rem' }}></div>
        <div className="flex justify-between align-center flex-wrap gap-4" style={{ marginBottom: '2.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
          <div>
            <div className="flex align-center gap-2" style={{ marginBottom: '0.75rem' }}>
              <div className="skeleton skeleton-badge" style={{ width: '70px' }}></div>
              <div className="skeleton skeleton-badge" style={{ width: '60px' }}></div>
              <div className="skeleton skeleton-badge" style={{ width: '60px' }}></div>
            </div>
            <div className="skeleton skeleton-title" style={{ width: '300px', height: '2.2rem' }}></div>
          </div>
          <div className="skeleton skeleton-badge" style={{ width: '100px', height: '2.2rem' }}></div>
        </div>
        <div className="grid grid-sidebar gap-6">
          <div className="flex flex-col gap-6">
            <div className="card">
              <div className="skeleton skeleton-text" style={{ width: '100px', height: '0.85rem', marginBottom: '0.75rem' }}></div>
              <div className="skeleton skeleton-text" style={{ width: '100%' }}></div>
              <div className="skeleton skeleton-text" style={{ width: '95%' }}></div>
              <div className="skeleton skeleton-text" style={{ width: '70%' }}></div>
            </div>
            <div>
              <div className="skeleton skeleton-title" style={{ width: '150px', height: '1.25rem', marginBottom: '1rem' }}></div>
              <div className="timeline">
                {[1, 2].map(i => (
                  <div key={i} className="timeline-item">
                    <div className="timeline-badge skeleton" style={{ background: '#e2e8f0' }}></div>
                    <div className="timeline-content">
                      <div className="timeline-header" style={{ marginBottom: '0.75rem' }}>
                        <div className="skeleton skeleton-text" style={{ width: '120px', height: '0.75rem' }}></div>
                        <div className="skeleton skeleton-text" style={{ width: '80px', height: '0.75rem' }}></div>
                      </div>
                      <div className="skeleton skeleton-text" style={{ width: '90%', height: '0.8rem' }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <div className="card">
              <div className="skeleton skeleton-text" style={{ width: '100px', height: '0.85rem', marginBottom: '1rem' }}></div>
              <div className="flex align-center gap-3" style={{ marginBottom: '1rem' }}>
                <div className="skeleton" style={{ width: '32px', height: '32px', borderRadius: '8px' }}></div>
                <div style={{ flex: 1 }}>
                  <div className="skeleton skeleton-text" style={{ width: '100px', height: '0.9rem', marginBottom: '0.35rem' }}></div>
                  <div className="skeleton skeleton-text" style={{ width: '150px', height: '0.7rem' }}></div>
                </div>
              </div>
              <div className="skeleton" style={{ height: '3.5rem', borderRadius: '8px' }}></div>
            </div>
          </div>
        </div>
      </div>
    );
  }


  const isResolvedOrClosed = issue.status === 'RESOLVED' || issue.status === 'CLOSED';

  return (
    <div>
      <Link href="/" className="btn btn-secondary" style={{ marginBottom: '1.5rem', padding: '0.5rem 0.75rem', alignSelf: 'flex-start' }}>
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>

      {/* Header */}
      <div className="flex justify-between align-center flex-wrap gap-4" style={{ marginBottom: '2.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
        <div>
          <div className="flex align-center gap-2" style={{ marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>Ticket #{issue.id}</span>
            <span className={`badge badge-${issue.category.toLowerCase()}`}>
              {issue.category}
            </span>
            <span className={`badge ${
              issue.severity === 'CRITICAL' ? 'badge-critical' :
              issue.severity === 'HIGH' ? 'badge-high' :
              issue.severity === 'MEDIUM' ? 'badge-medium' : 'badge-low'
            }`}>
              {issue.severity}
            </span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.2 }}>{issue.title}</h1>
        </div>

        <div>
          <span className={`badge ${
            issue.status === 'OPEN' ? 'badge-open' :
            issue.status === 'IN_REVIEW' ? 'badge-review' :
            issue.status === 'IN_PROGRESS' ? 'badge-progress' :
            issue.status === 'WAITING_FOR_CLIENT' ? 'badge-waiting' :
            issue.status === 'RESOLVED' ? 'badge-resolved' : 'badge-closed'
          }`} style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', borderRadius: '8px' }}>
            {issue.status}
          </span>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-sidebar gap-6">
        
        {/* Main Column */}
        <div className="flex flex-col gap-6">
          {/* Issue Description */}
          <div className="card">
            <h3 style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Description</h3>
            <p style={{ fontSize: '0.95rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{issue.description}</p>
          </div>

          {/* Interactive Timeline */}
          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} className="neon-text-secondary" /> Activity Timeline
            </h3>

            <div className="timeline">
              {timeline.map((event) => {
                let badgeClass = '';
                if (event.type === 'CREATED') badgeClass = 'created';
                else if (event.type === 'STATUS_CHANGE' || event.type === 'SEVERITY_CHANGE') badgeClass = 'status';
                else if (event.type === 'COMMENT') badgeClass = 'comment';
                else if (event.type === 'AI_ASSIST') badgeClass = 'ai';

                return (
                  <div key={event.id} className="timeline-item">
                    <div className={`timeline-badge ${badgeClass}`}></div>
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <span className="timeline-actor">
                          {event.actor_name} <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 400, textTransform: 'uppercase', marginLeft: '4px' }}>({event.actor_role})</span>
                        </span>
                        <span>
                          {new Date(event.created_at).toLocaleDateString()} {new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="timeline-body">{event.message}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Post Comment Section */}
          <div className="card">
            <div className="flex justify-between align-center" style={{ marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageSquare size={16} style={{ color: 'var(--primary)' }} /> Write a Reply <span style={{ color: 'var(--brand-pink)', marginLeft: '2px' }}>*</span>
              </h3>
              
              {currentUser?.role === 'MANAGER' && !isResolvedOrClosed && (
                <button
                  onClick={handleAiDraft}
                  className="btn btn-ai"
                  disabled={aiDrafting}
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                >
                  <Sparkles size={12} className={aiDrafting ? 'pulse' : ''} />
                  {aiDrafting ? 'Drafting reply...' : 'AI Auto-Draft Reply'}
                </button>
              )}
            </div>

            {formError && (
              <div className="card" style={{ borderColor: 'var(--status-down)', backgroundColor: 'rgba(239, 68, 68, 0.05)', marginBottom: '1rem', padding: '0.75rem', fontSize: '0.8rem', color: '#ff8a8a' }}>
                {formError}
              </div>
            )}

            {isResolvedOrClosed ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem', background: 'rgba(38,47,69,0.15)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <Lock size={16} />
                <span>This ticket is resolved or closed. Comments are disabled.</span>
              </div>
            ) : (
              <form onSubmit={handlePostComment} className="flex flex-col gap-3">
                <textarea
                  className="textarea"
                  placeholder="Ask a question or provide status updates here..."
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  required
                />
                
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={commenting || !newComment.trim()}
                    style={{ padding: '0.5rem 1.25rem' }}
                  >
                    <Send size={14} />
                    {commenting ? 'Posting...' : 'Post Reply'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="flex flex-col gap-6">
          {/* Associated Website Details */}
          {website && (
            <div className="card">
              <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Affected Asset</h3>
              <div className="flex align-center gap-3" style={{ marginBottom: '0.75rem' }}>
                <div style={{ background: 'rgba(0, 255, 204, 0.1)', padding: '0.5rem', borderRadius: '8px' }}>
                  <Globe size={18} className="neon-text-primary" />
                </div>
                <div>
                  <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>{website.name}</p>
                  <a href={website.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.7rem', color: 'var(--primary)', textDecoration: 'underline' }}>{website.url}</a>
                </div>
              </div>

              <div style={{ background: 'var(--bg-app)', borderRadius: '8px', padding: '0.75rem', border: '1px solid var(--border-color)' }}>
                <div className="flex justify-between align-center" style={{ fontSize: '0.75rem', marginBottom: '0.5rem' }}>
                  <span>Asset Uptime:</span>
                  <span className={`badge ${
                    website.status === 'ONLINE' ? 'badge-online' :
                    website.status === 'DEGRADED' ? 'badge-degraded' : 'badge-down'
                  }`} style={{ fontSize: '0.6rem', padding: '0.15rem 0.45rem' }}>

                    {website.status}
                  </span>
                </div>
                <div className="flex justify-between align-center" style={{ fontSize: '0.75rem' }}>
                  <span>Last Checked:</span>
                  <span style={{ color: 'var(--text-muted)' }}>{new Date(website.last_checked).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            </div>
          )}

          {/* Ticket Info Card */}
          <div className="card flex flex-col gap-3">
            <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ticket Details</h3>
            
            <div className="flex align-center gap-2" style={{ fontSize: '0.8rem' }}>
              <User size={14} style={{ color: 'var(--text-muted)' }} />
              <span style={{ color: 'var(--text-muted)' }}>Reporter:</span>
              <span style={{ fontWeight: 500 }}>{issue.client_id === 'usr_client_1' ? 'Alice Carter' : 'Client User'}</span>
            </div>

            <div className="flex align-center gap-2" style={{ fontSize: '0.8rem' }}>
              <Calendar size={14} style={{ color: 'var(--text-muted)' }} />
              <span style={{ color: 'var(--text-muted)' }}>Reported:</span>
              <span>{new Date(issue.created_at).toLocaleDateString()}</span>
            </div>

            <div className="flex align-center gap-2" style={{ fontSize: '0.8rem' }}>
              <Clock size={14} style={{ color: 'var(--text-muted)' }} />
              <span style={{ color: 'var(--text-muted)' }}>Last Update:</span>
              <span>{new Date(issue.updated_at).toLocaleDateString()} {new Date(issue.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>

          {/* Administrative / Action Panel */}
          <div className="card">
            <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Triage Management</h3>
            
            {currentUser?.role === 'MANAGER' ? (
              <div className="flex flex-col gap-4">
                {/* Status Selector */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Update Ticket Status</label>
                  <select
                    className="select"
                    value={issue.status}
                    onChange={e => handleUpdateStatus(e.target.value)}
                    disabled={updatingMetadata}
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_FOR_CLIENT">Waiting for Client</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>

                {/* Severity Selector */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Set Priority Level</label>
                  <select
                    className="select"
                    value={issue.severity}
                    onChange={e => handleUpdateSeverity(e.target.value)}
                    disabled={updatingMetadata}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
              </div>
            ) : (
              /* Client Actions */
              <div className="flex flex-col gap-2">
                {!isResolvedOrClosed ? (
                  <>
                    <button 
                      onClick={() => handleUpdateStatus('RESOLVED')}
                      className="btn btn-success" 
                      style={{ width: '100%' }}
                      disabled={updatingMetadata}
                    >
                      <CheckCircle2 size={14} />
                      Mark as Resolved
                    </button>
                    <button 
                      onClick={() => handleUpdateStatus('CLOSED')}
                      className="btn btn-secondary" 
                      style={{ width: '100%' }}
                      disabled={updatingMetadata}
                    >
                      Close Ticket
                    </button>
                  </>
                ) : (
                  <div style={{ display: 'flex', gap: '8px', color: 'var(--text-muted)', fontSize: '0.75rem', alignItems: 'flex-start' }}>
                    <Info size={14} style={{ marginTop: '2px' }} />
                    <span>No administrative actions available. Ticket has been resolved or closed. Contact support if this issue reoccurs.</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
