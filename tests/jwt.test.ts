import { describe, it, expect, vi } from 'vitest';
import { signToken, verifyToken, getAuthUser } from '../src/lib/jwt';
import { db } from '../src/lib/db';

vi.mock('../src/lib/db', () => ({
  db: {
    getUserById: vi.fn(async (id: string) => {
      if (id === 'usr_client_1') {
        return { id: 'usr_client_1', email: 'client@demo.com', name: 'Alice Carter', role: 'CLIENT', created_at: new Date().toISOString() };
      }
      return null;
    })
  }
}));

describe('JWT Utility Functions', () => {
  const mockPayload = {
    id: 'usr_client_1',
    email: 'client@demo.com',
    role: 'CLIENT' as const,
    name: 'Alice Carter'
  };

  it('should sign a token and produce a valid three-part JWT string', () => {
    const token = signToken(mockPayload);
    expect(token).toBeTypeOf('string');
    expect(token.split('.').length).toBe(3);
  });

  it('should verify a valid token and return the decoded payload', () => {
    const token = signToken(mockPayload);
    const decoded = verifyToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.id).toBe(mockPayload.id);
    expect(decoded?.email).toBe(mockPayload.email);
    expect(decoded?.role).toBe(mockPayload.role);
    expect(decoded?.name).toBe(mockPayload.name);
  });

  it('should reject a tampered token signature', () => {
    const token = signToken(mockPayload);
    const parts = token.split('.');
    // Tamper with signature part
    parts[2] = 'invalidSignatureHash12345';
    const tamperedToken = parts.join('.');
    const decoded = verifyToken(tamperedToken);
    expect(decoded).toBeNull();
  });

  it('should extract user information from request headers using getAuthUser', async () => {
    const token = signToken(mockPayload);
    const mockRequest = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'authorization') {
            return `Bearer ${token}`;
          }
          return null;
        }
      }
    } as unknown as Request;

    const user = await getAuthUser(mockRequest);
    expect(user).not.toBeNull();
    expect(user?.id).toBe('usr_client_1');
    expect(user?.email).toBe('client@demo.com');
  });

  it('should return null in getAuthUser if Authorization header is missing or invalid', async () => {
    const mockRequestNoHeader = {
      headers: {
        get: () => null
      }
    } as unknown as Request;

    const user1 = await getAuthUser(mockRequestNoHeader);
    expect(user1).toBeNull();

    const mockRequestBadHeader = {
      headers: {
        get: () => 'Bearer invalidTokenStringHere'
      }
    } as unknown as Request;

    const user2 = await getAuthUser(mockRequestBadHeader);
    expect(user2).toBeNull();
  });
});
