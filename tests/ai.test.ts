import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '../src/app/api/ai/route';
import { getAuthUser } from '../src/lib/jwt';

// Mock getAuthUser to bypass JWT authentication check for testing the AI logic
vi.mock('../src/lib/jwt', () => ({
  getAuthUser: vi.fn(async (req: Request) => {
    // Return mock user if request header has Authorization, otherwise null
    const auth = req.headers.get('Authorization');
    if (auth && auth.startsWith('Bearer ')) {
      return {
        id: 'usr_client_1',
        email: 'client@demo.com',
        name: 'Alice Carter',
        role: 'CLIENT',
        created_at: new Date().toISOString()
      };
    }
    return null;
  })
}));

describe('AI API Route & Heuristics Triage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return 401 Unauthorized if no Bearer token is provided', async () => {
    const mockReq = {
      headers: {
        get: () => null
      },
      json: async () => ({})
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(401);
  });

  it('should auto-classify typo spelling issues as IMPROVEMENT and LOW severity', async () => {
    const mockReq = {
      headers: {
        get: (name: string) => name.toLowerCase() === 'authorization' ? 'Bearer validToken' : null
      },
      json: async () => ({
        action: 'classify',
        title: 'Spelling error in homepage copyright text',
        description: 'The footer page displays a wrong spelling for Acme Corporation in the copyright line.'
      })
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.category).toBe('IMPROVEMENT');
    expect(data.severity).toBe('LOW');
    expect(data.reasoning).toContain('local keyword heuristics');
  });

  it('should auto-classify crash timeout errors as BUG and CRITICAL severity', async () => {
    const mockReq = {
      headers: {
        get: (name: string) => name.toLowerCase() === 'authorization' ? 'Bearer validToken' : null
      },
      json: async () => ({
        action: 'classify',
        title: 'Payment Gateway crash 504 gateway timeout',
        description: 'Customers are getting a 504 server error when they submit the cart page checkout button.'
      })
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.category).toBe('BUG');
    expect(data.severity).toBe('CRITICAL');
  });

  it('should auto-classify feature suggestions as SUGGESTION and LOW severity', async () => {
    const mockReq = {
      headers: {
        get: (name: string) => name.toLowerCase() === 'authorization' ? 'Bearer validToken' : null
      },
      json: async () => ({
        action: 'classify',
        title: 'Feature request: Add a dark mode toggle',
        description: 'It would be nice if we could toggle between dark and light themes on the dashboard portal.'
      })
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.category).toBe('SUGGESTION');
    expect(data.severity).toBe('LOW');
  });

  it('should draft a standard reply template based on category and severity', async () => {
    const mockReq = {
      headers: {
        get: (name: string) => name.toLowerCase() === 'authorization' ? 'Bearer validToken' : null
      },
      json: async () => ({
        action: 'draft_reply',
        title: 'Gateway timeout',
        category: 'BUG',
        severity: 'CRITICAL',
        comments: []
      })
    } as unknown as Request;

    const res = await POST(mockReq);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.reply).toBeTypeOf('string');
    expect(data.reply).toContain('Hi Alice');
    expect(data.reply).toContain('investigating');
  });
});
