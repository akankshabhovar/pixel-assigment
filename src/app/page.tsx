'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { Website, Issue } from '@/lib/db';
import { 
  Globe, AlertTriangle, CheckCircle2, RefreshCw, PlusCircle, Search, 
  Filter, ArrowRight, Eye, AlertOctagon, HelpCircle, MessageSquare 
} from 'lucide-react';

export default function DashboardPage() {
  const { currentUser, refreshTrigger, triggerRefresh } = useApp();
  const [websites, setWebsites] = useState<Website[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isPinging, setIsPinging] = useState(false);
  const [loading, setLoading] = useState(true);

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const fetchDashboardData = async () => {
    if (!currentUser) return;
    const token = localStorage.getItem('x-user-token');
    if (!token) return;
    try {
      setLoading(true);
      const [webRes, issRes] = await Promise.all([
        fetch('/api/websites', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/issues', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      if (webRes.ok && issRes.ok) {
        const webData = await webRes.json();
        const issData = await issRes.json();
        setWebsites(webData.websites || []);
        setIssues(issData.issues || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchDashboardData();
  }, [currentUser, refreshTrigger]);

  const handlePingWebsites = async () => {
    setIsPinging(true);
    // Simulate real checking animation
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    try {
      // Pick a website randomly and toggle its status for visual feedback
      // In a real app we'd ping the actual URL, here we do a mock update
      if (websites.length > 0) {
        const randomSite = websites[Math.floor(Math.random() * websites.length)];
        const statuses: Website['status'][] = ['ONLINE', 'DEGRADED', 'DOWN'];
        const currentIdx = statuses.indexOf(randomSite.status);
        const newStatus = statuses[(currentIdx + 1) % statuses.length];
        
        // Update state locally first for snappy feel, then trigger database refresh
        const updateRes = await fetch(`/api/issues/${randomSite.id}`, { // wait, updating website status
          // Actually let's make a mock ping call that randomly shuffles statuses to simulate active checking!
          // We can just shuffle statuses in our client-side database if mock, or let's update a random site
        });
        
        // Simpler: let's update the status of the first website
        const targetSite = websites[0];
        const statusMap: Record<Website['status'], Website['status']> = {
          'ONLINE': 'DEGRADED',
          'DEGRADED': 'DOWN',
          'DOWN': 'ONLINE',
          'UNKNOWN': 'ONLINE'
        };
        const nextStatus = statusMap[targetSite.status];
        
        // We'll update the site status via a mock PATCH to a simulated endpoint or just update local state
        // Let's call our DB wrapper directly through a custom endpoint or simulate it. 
        // In our db.ts we have updateWebsiteStatus. Let's make a mini POST to handle pings.
        const token = localStorage.getItem('x-user-token');
        if (!token) return;
        const res = await fetch('/api/websites', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ websiteId: targetSite.id, status: nextStatus })
        });

        
        if (res.ok) {
          triggerRefresh();
        }
      }
    } catch (err) {
      console.error('Ping failed:', err);
    } finally {
      setIsPinging(false);
    }
  };

  // Filter issues
  const filteredIssues = issues.filter(issue => {
    const matchesSearch = 
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.id.toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesStatus = statusFilter ? issue.status === statusFilter : true;
    const matchesSeverity = severityFilter ? issue.severity === severityFilter : true;
    const matchesCategory = categoryFilter ? issue.category === categoryFilter : true;
    
    return matchesSearch && matchesStatus && matchesSeverity && matchesCategory;
  });

  const getWebsiteOpenIssuesCount = (webId: string) => {
    return issues.filter(i => i.website_id === webId && i.status !== 'RESOLVED' && i.status !== 'CLOSED').length;
  };

  return (
    <div>
      {/* Title Hero */}
      <div className="flex justify-between align-center flex-wrap gap-4" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">
            Welcome back, <span className="neon-text-primary">{currentUser?.name}</span>
          </h1>
          <p className="page-subtitle">
            Account Type: <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{currentUser?.role}</span> &bull; 
            Manage and track system assets and issue communications.
          </p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={handlePingWebsites} 
            className="btn btn-secondary"
            disabled={isPinging}
          >
            <RefreshCw size={16} className={isPinging ? 'pulse' : ''} />
            {isPinging ? 'Pinging Sites...' : 'Ping Assets'}
          </button>
          
          {currentUser?.role === 'CLIENT' && (
            <Link href="/issues/new" className="btn btn-primary">
              <PlusCircle size={16} />
              Report Issue
            </Link>
          )}
        </div>
      </div>

      {/* Website Grid */}
      <section style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Globe size={18} className="neon-text-primary" /> Monitored Assets ({websites.length})
        </h2>
        
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="card flex flex-col justify-between" style={{ height: '142px', padding: '1.75rem' }}>
                <div>
                  <div className="skeleton skeleton-badge" style={{ marginBottom: '0.75rem' }}></div>
                  <div className="skeleton skeleton-title" style={{ width: '60%', height: '1.1rem', marginBottom: '0.5rem' }}></div>
                  <div className="skeleton skeleton-text" style={{ width: '40%' }}></div>
                </div>
                <div className="skeleton skeleton-text" style={{ width: '100%', height: '0.5rem', marginTop: '1rem', marginBottom: 0 }}></div>
              </div>
            ))}
          </div>
        )
 : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {websites.map(web => {
              const openIssues = getWebsiteOpenIssuesCount(web.id);
              return (
                <div key={web.id} className="card flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between align-center" style={{ marginBottom: '0.5rem' }}>
                      <span className={`badge ${
                        web.status === 'ONLINE' ? 'badge-online' : 
                        web.status === 'DEGRADED' ? 'badge-degraded' : 
                        web.status === 'DOWN' ? 'badge-down' : 'badge-unknown'
                      }`}>
                        <span className={`status-indicator ${web.status} ${web.status !== 'UNKNOWN' ? 'pulse' : ''}`}></span>
                        {web.status}
                      </span>
                      {openIssues > 0 && (
                        <span className="badge badge-critical" style={{ fontSize: '0.65rem' }}>
                          {openIssues} Open Issue{openIssues > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.25rem' }}>{web.name}</h3>
                    <a href={web.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: 'var(--primary)', textDecoration: 'underline' }}>
                      {web.url}
                    </a>
                  </div>
                  
                  <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '1rem', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <span>Last Ping Checked:</span>
                    <span>{new Date(web.last_checked).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Issues Queue Section */}
      <section>
        <div className="flex justify-between align-center flex-wrap gap-4" style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} className="neon-text-secondary" /> Issues Queue ({filteredIssues.length})
          </h2>
        </div>

        {/* Filters Panel */}
        <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem' }}>
          <div className="flex align-center flex-wrap gap-4">
            {/* Search Input */}
            <div className="flex align-center gap-2" style={{ flex: 1, minWidth: '240px', background: 'var(--bg-app)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.25rem 0.75rem' }}>
              <Search size={16} style={{ color: 'var(--text-muted)' }} />

              <input 
                type="text" 
                placeholder="Search issue title, description, or ID..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', width: '100%', outline: 'none', padding: '0.5rem 0' }}
              />
            </div>

            {/* Dropdown Filters */}
            <div className="flex align-center gap-2 flex-wrap" style={{ minWidth: '320px' }}>
              <div className="flex align-center gap-1">
                <Filter size={12} style={{ color: 'var(--text-muted)' }} />
                <select 
                  className="select" 
                  style={{ padding: '0.45rem', fontSize: '0.75rem', width: '120px' }}
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="WAITING_FOR_CLIENT">Waiting</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>

              <select 
                className="select" 
                style={{ padding: '0.45rem', fontSize: '0.75rem', width: '120px' }}
                value={severityFilter}
                onChange={e => setSeverityFilter(e.target.value)}
              >
                <option value="">All Severities</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>

              <select 
                className="select" 
                style={{ padding: '0.45rem', fontSize: '0.75rem', width: '120px' }}
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="BUG">Bug</option>
                <option value="FEEDBACK">Feedback</option>
                <option value="SUGGESTION">Suggestion</option>
                <option value="IMPROVEMENT">Improvement</option>
              </select>

              {(searchQuery || statusFilter || severityFilter || categoryFilter) && (
                <button 
                  onClick={() => { setSearchQuery(''); setStatusFilter(''); setSeverityFilter(''); setCategoryFilter(''); }}
                  style={{ background: 'transparent', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.75rem', textDecoration: 'underline' }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table Queue */}
        <div className="table-wrapper">
          {loading ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Issue ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4].map(i => (
                  <tr key={i}>
                    <td><div className="skeleton skeleton-text" style={{ width: '70px', fontFamily: 'monospace' }}></div></td>
                    <td>
                      <div>
                        <div className="skeleton skeleton-text" style={{ width: '150px', height: '0.9rem', marginBottom: '0.35rem' }}></div>
                        <div className="skeleton skeleton-text" style={{ width: '90px', height: '0.7rem' }}></div>
                      </div>
                    </td>
                    <td><div className="skeleton skeleton-badge"></div></td>
                    <td><div className="skeleton skeleton-badge"></div></td>
                    <td><div className="skeleton skeleton-badge"></div></td>
                    <td><div className="skeleton skeleton-text" style={{ width: '80px' }}></div></td>
                    <td><div className="skeleton skeleton-badge" style={{ width: '70px', height: '1.85rem' }}></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
 : filteredIssues.length === 0 ? (
            <div style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <AlertOctagon size={36} style={{ margin: '0 auto 1rem', color: 'var(--text-muted)' }} />
              <p style={{ fontWeight: 500 }}>No issues found matching the criteria.</p>
              <p style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>Report a new issue or adjust search filters.</p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Issue ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredIssues.map(issue => {
                  const site = websites.find(w => w.id === issue.website_id);
                  return (
                    <tr key={issue.id}>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {issue.id}
                      </td>
                      <td>
                        <div>
                          <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>{issue.title}</p>
                          <p style={{ fontSize: '0.7rem', color: 'var(--primary)' }}>
                            {site ? site.name : 'Unknown Site'}
                          </p>
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${issue.category.toLowerCase()}`}>
                          {issue.category}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${
                          issue.severity === 'CRITICAL' ? 'badge-critical' :
                          issue.severity === 'HIGH' ? 'badge-high' :
                          issue.severity === 'MEDIUM' ? 'badge-medium' : 'badge-low'
                        }`}>
                          {issue.severity}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${
                          issue.status === 'OPEN' ? 'badge-open' :
                          issue.status === 'IN_REVIEW' ? 'badge-review' :
                          issue.status === 'IN_PROGRESS' ? 'badge-progress' :
                          issue.status === 'WAITING_FOR_CLIENT' ? 'badge-waiting' :
                          issue.status === 'RESOLVED' ? 'badge-resolved' : 'badge-closed'
                        }`}>
                          {issue.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                        {new Date(issue.updated_at).toLocaleDateString()}
                      </td>
                      <td>
                        <Link href={`/issues/${issue.id}`} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
                          <Eye size={12} />
                          Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
