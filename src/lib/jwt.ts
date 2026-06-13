import crypto from 'crypto';
import { db, User } from '@/lib/db';

const JWT_SECRET = process.env.JWT_SECRET || 'pixel-future-secure-fallback-secret-key-987654321';

interface JWTPayload {
  id: string;
  email: string;
  role: 'CLIENT' | 'MANAGER';
  name: string;
  exp?: number;
}

/**
 * Signs a payload and returns a valid HS256 JWT token.
 */
export function signToken(payload: Omit<JWTPayload, 'exp'>): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const base64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  
  const base64Payload = Buffer.from(JSON.stringify({
    ...payload,
    exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24) // 24 hours expiration
  })).toString('base64url');

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${base64Header}.${base64Payload}`)
    .digest('base64url');

  return `${base64Header}.${base64Payload}.${signature}`;
}

/**
 * Verifies a JWT token signature and checks expiration.
 * Returns the decoded payload or null if invalid/expired.
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, payload, signature] = parts;
    
    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');

    if (signature !== expectedSignature) {
      return null;
    }

    const decodedPayload = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as JWTPayload;
    
    // Verify expiration
    if (decodedPayload.exp && Math.floor(Date.now() / 1000) > decodedPayload.exp) {
      return null;
    }

    return decodedPayload;
  } catch (error) {
    console.error('[JWT_VERIFICATION_ERROR]:', error);
    return null;
  }
}

/**
 * Helper middleware to retrieve the authenticated user from a Request.
 * Inspects the Authorization header, validates the JWT, and queries the database.
 */
export async function getAuthUser(request: Request): Promise<User | null> {
  try {
    const authHeader = request.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return null;
    }

    return await db.getUserById(decoded.id);
  } catch (error) {
    console.error('[GET_AUTH_USER_EXCEPTION]:', error);
    return null;
  }
}
