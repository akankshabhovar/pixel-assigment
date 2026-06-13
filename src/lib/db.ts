import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Types
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'CLIENT' | 'MANAGER';
  created_at: string;
  password?: string;
}

export interface Website {
  id: string;
  name: string;
  url: string;
  status: 'ONLINE' | 'DEGRADED' | 'DOWN' | 'UNKNOWN';
  last_checked: string;
  client_id: string | null;
  created_at: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: 'BUG' | 'FEEDBACK' | 'SUGGESTION' | 'IMPROVEMENT';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'IN_REVIEW' | 'IN_PROGRESS' | 'WAITING_FOR_CLIENT' | 'RESOLVED' | 'CLOSED';
  created_at: string;
  updated_at: string;
  website_id: string;
  client_id: string;
}

export interface TimelineEvent {
  id: string;
  issue_id: string;
  type: 'CREATED' | 'STATUS_CHANGE' | 'SEVERITY_CHANGE' | 'COMMENT' | 'AI_ASSIST';
  message: string;
  actor_name: string;
  actor_role: 'CLIENT' | 'MANAGER' | 'SYSTEM';
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  message: string;
  read: boolean;
  created_at: string;
}

interface DBConfig {
  users: User[];
  websites: Website[];
  issues: Issue[];
  timeline_events: TimelineEvent[];
  notifications: Notification[];
}

// Check if Supabase variables are set
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = !!(
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('your-supabase') && 
  !supabaseAnonKey.includes('your-supabase')
);

export const supabaseClient = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// JSON File Database Fallback (used if Supabase is not configured)
const JSON_DB_PATH = path.join(process.cwd(), 'db.json');

const DEFAULT_JSON_DATA: DBConfig = {
  users: [
    { id: 'usr_client_1', email: 'client@demo.com', name: 'Alice Carter', role: 'CLIENT', created_at: new Date().toISOString(), password: 'password' },
    { id: 'usr_manager_1', email: 'manager@demo.com', name: 'Bob Miller', role: 'MANAGER', created_at: new Date().toISOString(), password: 'password' }
  ],
  websites: [
    { id: 'web_acme', name: 'Acme Corp Portal', url: 'https://acme-portal.com', status: 'ONLINE', last_checked: new Date(Date.now() - 5 * 60000).toISOString(), client_id: 'usr_client_1', created_at: new Date().toISOString() },
    { id: 'web_blog', name: 'Client Blog', url: 'https://aliceblog.io', status: 'DEGRADED', last_checked: new Date(Date.now() - 12 * 60000).toISOString(), client_id: 'usr_client_1', created_at: new Date().toISOString() },
    { id: 'web_shop', name: 'E-Commerce Store', url: 'https://cartshop.com', status: 'DOWN', last_checked: new Date(Date.now() - 2 * 60000).toISOString(), client_id: 'usr_client_1', created_at: new Date().toISOString() }
  ],
  issues: [
    {
      id: 'iss_checkout_bug',
      title: 'Payment Gateway Connection Timeout',
      description: 'Getting a connection timeout whenever a customer attempts to pay using credit cards. The checkout page spinner keeps rotating and eventually displays a 504 error.',
      category: 'BUG',
      severity: 'CRITICAL',
      status: 'OPEN',
      created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
      website_id: 'web_shop',
      client_id: 'usr_client_1'
    },
    {
      id: 'iss_speed_degrad',
      title: 'Homepage load speed has degraded significantly',
      description: 'The homepage takes over 8 seconds to load images. Seems like there is no caching or image compression implemented on the main banner assets.',
      category: 'FEEDBACK',
      severity: 'MEDIUM',
      status: 'IN_PROGRESS',
      created_at: new Date(Date.now() - 24 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 4 * 3600000).toISOString(),
      website_id: 'web_blog',
      client_id: 'usr_client_1'
    },
    {
      id: 'iss_text_improve',
      title: 'Typo in footer copyright notice',
      description: 'The footer says Copyright 2024 instead of 2026. Needs a simple update.',
      category: 'IMPROVEMENT',
      severity: 'LOW',
      status: 'RESOLVED',
      created_at: new Date(Date.now() - 72 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 48 * 3600000).toISOString(),
      website_id: 'web_acme',
      client_id: 'usr_client_1'
    }
  ],
  timeline_events: [
    { id: 'evt_checkout_1', issue_id: 'iss_checkout_bug', type: 'CREATED', message: 'Alice Carter reported: Payment Gateway Connection Timeout', actor_name: 'Alice Carter', actor_role: 'CLIENT', created_at: new Date(Date.now() - 2 * 3600000).toISOString() },
    { id: 'evt_speed_1', issue_id: 'iss_speed_degrad', type: 'CREATED', message: 'Alice Carter reported: Homepage load speed has degraded significantly', actor_name: 'Alice Carter', actor_role: 'CLIENT', created_at: new Date(Date.now() - 24 * 3600000).toISOString() },
    { id: 'evt_speed_2', issue_id: 'iss_speed_degrad', type: 'STATUS_CHANGE', message: 'Bob Miller updated status from OPEN to IN_PROGRESS', actor_name: 'Bob Miller', actor_role: 'MANAGER', created_at: new Date(Date.now() - 10 * 3600000).toISOString() },
    { id: 'evt_speed_3', issue_id: 'iss_speed_degrad', type: 'COMMENT', message: 'Bob Miller commented: We are looking into this, Alice. We are planning to enable Cloudflare CDN caching and run image optimizations on the asset folder.', actor_name: 'Bob Miller', actor_role: 'MANAGER', created_at: new Date(Date.now() - 9 * 3600000).toISOString() },
    { id: 'evt_typo_1', issue_id: 'iss_text_improve', type: 'CREATED', message: 'Alice Carter reported: Typo in footer copyright notice', actor_name: 'Alice Carter', actor_role: 'CLIENT', created_at: new Date(Date.now() - 72 * 3600000).toISOString() },
    { id: 'evt_typo_2', issue_id: 'iss_text_improve', type: 'STATUS_CHANGE', message: 'Bob Miller updated status from OPEN to IN_PROGRESS', actor_name: 'Bob Miller', actor_role: 'MANAGER', created_at: new Date(Date.now() - 60 * 3600000).toISOString() },
    { id: 'evt_typo_3', issue_id: 'iss_text_improve', type: 'COMMENT', message: 'Bob Miller commented: Fixed in commit #aef283a. Deploying now.', actor_name: 'Bob Miller', actor_role: 'MANAGER', created_at: new Date(Date.now() - 49 * 3600000).toISOString() },
    { id: 'evt_typo_4', issue_id: 'iss_text_improve', type: 'STATUS_CHANGE', message: 'Bob Miller updated status from IN_PROGRESS to RESOLVED', actor_name: 'Bob Miller', actor_role: 'MANAGER', created_at: new Date(Date.now() - 48 * 3600000).toISOString() }
  ],
  notifications: [
    { id: 'ntf_typo_resolved', user_id: 'usr_client_1', message: 'Issue "Typo in footer copyright notice" has been resolved by Bob Miller.', read: false, created_at: new Date(Date.now() - 48 * 3600000).toISOString() }
  ]
};

function readJsonDb(): DBConfig {
  try {
    if (!fs.existsSync(JSON_DB_PATH)) {
      fs.writeFileSync(JSON_DB_PATH, JSON.stringify(DEFAULT_JSON_DATA, null, 2), 'utf-8');
      return DEFAULT_JSON_DATA;
    }
    const content = fs.readFileSync(JSON_DB_PATH, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Failed to read JSON DB, using default', error);
    return DEFAULT_JSON_DATA;
  }
}

function writeJsonDb(data: DBConfig) {
  try {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to write JSON DB', error);
  }
}

// Database Operations Wrapper
export const db = {
  // Users
  async getUsers(): Promise<User[]> {
    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient.from('users').select('*');
      if (error) throw error;
      return data || [];
    }
    return readJsonDb().users;
  },

  async getUserById(id: string): Promise<User | null> {
    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient.from('users').select('*').eq('id', id).single();
      if (error) return null;
      return data;
    }
    const users = readJsonDb().users;
    return users.find(u => u.id === id) || null;
  },

  async createUser(user: Omit<User, 'id' | 'created_at'>): Promise<User> {
    const id = `usr_${Math.random().toString(36).substring(2, 9)}`;
    const nowStr = new Date().toISOString();
    const newUser: User = {
      ...user,
      id,
      created_at: nowStr
    };

    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('users')
        .insert([newUser])
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const store = readJsonDb();
    store.users.push(newUser);
    writeJsonDb(store);
    return newUser;
  },

  async createWebsite(website: Omit<Website, 'id' | 'created_at'>): Promise<Website> {
    const id = `web_${Math.random().toString(36).substring(2, 9)}`;
    const nowStr = new Date().toISOString();
    const newWebsite: Website = {
      ...website,
      id,
      created_at: nowStr
    };

    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('websites')
        .insert([newWebsite])
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const store = readJsonDb();
    store.websites.push(newWebsite);
    writeJsonDb(store);
    return newWebsite;
  },


  // Websites
  async getWebsites(clientId?: string): Promise<Website[]> {
    if (isSupabaseConfigured && supabaseClient) {
      let query = supabaseClient.from('websites').select('*');
      if (clientId) {
        query = query.eq('client_id', clientId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
    const websites = readJsonDb().websites;
    if (clientId) {
      return websites.filter(w => w.client_id === clientId);
    }
    return websites;
  },

  async updateWebsiteStatus(id: string, status: Website['status']): Promise<Website> {
    const timestamp = new Date().toISOString();
    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('websites')
        .update({ status, last_checked: timestamp })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = readJsonDb();
    const idx = store.websites.findIndex(w => w.id === id);
    if (idx === -1) throw new Error('Website not found');
    store.websites[idx] = { ...store.websites[idx], status, last_checked: timestamp };
    writeJsonDb(store);
    return store.websites[idx];
  },

  // Issues
  async getIssues(clientId?: string): Promise<Issue[]> {
    if (isSupabaseConfigured && supabaseClient) {
      let query = supabaseClient.from('issues').select('*').order('created_at', { ascending: false });
      if (clientId) {
        query = query.eq('client_id', clientId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
    const issues = readJsonDb().issues;
    const sorted = [...issues].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    if (clientId) {
      return sorted.filter(i => i.client_id === clientId);
    }
    return sorted;
  },

  async getIssueById(id: string): Promise<Issue | null> {
    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient.from('issues').select('*').eq('id', id).single();
      if (error) return null;
      return data;
    }
    const issues = readJsonDb().issues;
    return issues.find(i => i.id === id) || null;
  },

  async createIssue(issue: Omit<Issue, 'id' | 'created_at' | 'updated_at'>): Promise<Issue> {
    const id = `iss_${Math.random().toString(36).substring(2, 9)}`;
    const nowStr = new Date().toISOString();
    const newIssue: Issue = {
      ...issue,
      id,
      created_at: nowStr,
      updated_at: nowStr
    };

    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('issues')
        .insert([newIssue])
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const store = readJsonDb();
    store.issues.push(newIssue);
    writeJsonDb(store);
    return newIssue;
  },

  async updateIssue(id: string, updates: Partial<Omit<Issue, 'id' | 'created_at'>>): Promise<Issue> {
    const nowStr = new Date().toISOString();
    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('issues')
        .update({ ...updates, updated_at: nowStr })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const store = readJsonDb();
    const idx = store.issues.findIndex(i => i.id === id);
    if (idx === -1) throw new Error('Issue not found');
    store.issues[idx] = { ...store.issues[idx], ...updates, updated_at: nowStr };
    writeJsonDb(store);
    return store.issues[idx];
  },

  // Timeline Events
  async getTimelineEvents(issueId: string): Promise<TimelineEvent[]> {
    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('timeline_events')
        .select('*')
        .eq('issue_id', issueId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    const events = readJsonDb().timeline_events;
    return events
      .filter(e => e.issue_id === issueId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  },

  async addTimelineEvent(event: Omit<TimelineEvent, 'id' | 'created_at'>): Promise<TimelineEvent> {
    const id = `evt_${Math.random().toString(36).substring(2, 9)}`;
    const nowStr = new Date().toISOString();
    const newEvent: TimelineEvent = {
      ...event,
      id,
      created_at: nowStr
    };

    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('timeline_events')
        .insert([newEvent])
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const store = readJsonDb();
    store.timeline_events.push(newEvent);
    writeJsonDb(store);
    return newEvent;
  },

  // Notifications
  async getNotifications(userId: string): Promise<Notification[]> {
    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const notifications = readJsonDb().notifications;
    return notifications
      .filter(n => n.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async createNotification(userId: string, message: string): Promise<Notification> {
    const id = `ntf_${Math.random().toString(36).substring(2, 9)}`;
    const nowStr = new Date().toISOString();
    const newNotification: Notification = {
      id,
      user_id: userId,
      message,
      read: false,
      created_at: nowStr
    };

    if (isSupabaseConfigured && supabaseClient) {
      const { data, error } = await supabaseClient
        .from('notifications')
        .insert([newNotification])
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const store = readJsonDb();
    store.notifications.push(newNotification);
    writeJsonDb(store);
    return newNotification;
  },

  async markNotificationsRead(userId: string): Promise<void> {
    if (isSupabaseConfigured && supabaseClient) {
      const { error } = await supabaseClient
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId);
      if (error) throw error;
      return;
    }

    const store = readJsonDb();
    store.notifications = store.notifications.map(n =>
      n.user_id === userId ? { ...n, read: true } : n
    );
    writeJsonDb(store);
  }
};
