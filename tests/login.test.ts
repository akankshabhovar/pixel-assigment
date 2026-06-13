import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '../src/app/api/auth/login/route';
import { db } from '../src/lib/db';

vi.mock('../src/lib/db', () => {
  const mockUsers: any[] = [
    { id: 'usr_client_1', email: 'client@demo.com', name: 'Alice Carter', role: 'CLIENT', created_at: new Date().toISOString() }
  ];
  const mockWebsites: any[] = [];
  return {
    db: {
      getUsers: vi.fn(async () => mockUsers),
      createUser: vi.fn(async (u) => {
        const newUser = { id: `usr_${Math.random()}`, ...u, created_at: new Date().toISOString() };
        mockUsers.push(newUser);
        return newUser;
      }),
      createWebsite: vi.fn(async (w) => {
        const newWebsite = { id: `web_${Math.random()}`, ...w, created_at: new Date().toISOString() };
        mockWebsites.push(newWebsite);
        return newWebsite;
      })
    }
  };
});

describe('Login API Auto-registration & Default Role', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should auto-register new unknown email as CLIENT by default', async () => {
    const mockReq = {
      json: async () => ({
        email: 'newuser@example.com',
        password: 'password'
      })
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.user).toBeDefined();
    expect(data.user.email).toBe('newuser@example.com');
    expect(data.user.role).toBe('CLIENT'); // Default role must be CLIENT
    expect(data.user.name).toBe('Newuser'); // Derived from email prefix
    expect(data.token).toBeDefined();

    // Verify db.createUser and db.createWebsite were called
    expect(db.createUser).toHaveBeenCalled();
    expect(db.createWebsite).toHaveBeenCalledTimes(3);
  });

  it('should reject login if password is less than 6 characters', async () => {
    const mockReq = {
      json: async () => ({
        email: 'client@demo.com',
        password: '123'
      })
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(400);

    const data = await res.json();
    expect(data.error).toContain('at least 6 characters');
  });

  it('should reject login for correct existing user if incorrect password', async () => {
    const mockReq = {
      json: async () => ({
        email: 'client@demo.com',
        password: 'wrongpassword'
      })
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(401);

    const data = await res.json();
    expect(data.error).toContain('Incorrect password');
  });

  it('should log in existing user successfully with password password', async () => {
    const mockReq = {
      json: async () => ({
        email: 'client@demo.com',
        password: 'password'
      })
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.user.email).toBe('client@demo.com');
  });
});
