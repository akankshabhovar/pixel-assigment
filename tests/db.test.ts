import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/lib/db';
import fs from 'fs';

// Mock fs read/write calls to prevent test run modifications to the actual workspace db.json file
vi.mock('fs', () => ({
  default: {
    existsSync: vi.fn(() => true),
    readFileSync: vi.fn(() => JSON.stringify({
      users: [
        { id: 'usr_client_1', email: 'client@demo.com', name: 'Alice Carter', role: 'CLIENT', created_at: new Date().toISOString() },
        { id: 'usr_manager_1', email: 'manager@demo.com', name: 'Bob Miller', role: 'MANAGER', created_at: new Date().toISOString() }
      ],
      websites: [
        { id: 'web_acme', name: 'Acme Corp Portal', url: 'https://acme-portal.com', status: 'ONLINE', last_checked: new Date().toISOString(), client_id: 'usr_client_1', created_at: new Date().toISOString() }
      ],
      issues: [
        {
          id: 'iss_checkout_bug',
          title: 'Payment Gateway Connection Timeout',
          description: 'Getting a connection timeout whenever a customer attempts to pay using credit cards.',
          category: 'BUG',
          severity: 'CRITICAL',
          status: 'OPEN',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          website_id: 'web_acme',
          client_id: 'usr_client_1'
        }
      ],
      timeline_events: [],
      notifications: []
    })),
    writeFileSync: vi.fn()
  },
  existsSync: vi.fn(() => true),
  readFileSync: vi.fn(() => JSON.stringify({
    users: [
      { id: 'usr_client_1', email: 'client@demo.com', name: 'Alice Carter', role: 'CLIENT', created_at: new Date().toISOString() },
      { id: 'usr_manager_1', email: 'manager@demo.com', name: 'Bob Miller', role: 'MANAGER', created_at: new Date().toISOString() }
    ],
    websites: [
      { id: 'web_acme', name: 'Acme Corp Portal', url: 'https://acme-portal.com', status: 'ONLINE', last_checked: new Date().toISOString(), client_id: 'usr_client_1', created_at: new Date().toISOString() }
    ],
    issues: [
      {
        id: 'iss_checkout_bug',
        title: 'Payment Gateway Connection Timeout',
        description: 'Getting a connection timeout whenever a customer attempts to pay using credit cards.',
        category: 'BUG',
        severity: 'CRITICAL',
        status: 'OPEN',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        website_id: 'web_acme',
        client_id: 'usr_client_1'
      }
    ],
    timeline_events: [],
    notifications: []
  })),
  writeFileSync: vi.fn()
}));

describe('Database Wrapper Operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should retrieve list of users from fallback database', async () => {
    const users = await db.getUsers();
    expect(users.length).toBe(2);
    expect(users[0].name).toBe('Alice Carter');
    expect(users[1].name).toBe('Bob Miller');
  });

  it('should retrieve a single user by ID', async () => {
    const user = await db.getUserById('usr_client_1');
    expect(user).not.toBeNull();
    expect(user?.email).toBe('client@demo.com');
  });

  it('should return null when searching for a non-existent user ID', async () => {
    const user = await db.getUserById('usr_non_existent');
    expect(user).toBeNull();
  });

  it('should fetch websites assigned to a client', async () => {
    const websites = await db.getWebsites('usr_client_1');
    expect(websites.length).toBe(1);
    expect(websites[0].id).toBe('web_acme');
  });

  it('should fetch issues by ID', async () => {
    const issue = await db.getIssueById('iss_checkout_bug');
    expect(issue).not.toBeNull();
    expect(issue?.title).toBe('Payment Gateway Connection Timeout');
    expect(issue?.severity).toBe('CRITICAL');
  });
});
