import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { signToken } from '@/lib/jwt';

export async function POST(request: Request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ 
        error: 'Validation failed', 
        fields: {
          email: !email ? 'Email is required' : '',
          password: !password ? 'Password is required' : ''
        }
      }, { status: 400 });
    }

    // Validate password length
    if (!password || password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters long.' }, { status: 400 });
    }

    // Retrieve users
    const users = await db.getUsers();
    const emailClean = email.toLowerCase().trim();
    let user = users.find(u => u.email.toLowerCase() === emailClean);

    if (!user) {
      // Auto-register new users as CLIENT role by default
      const emailParts = emailClean.split('@')[0];
      const name = emailParts
        .split(/[._-]/)
        .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');

      user = await db.createUser({
        email: emailClean,
        name,
        role: 'CLIENT',
        password: password // Save the password they entered to register
      });

      // Create 3 default websites for the new client to prevent empty dashboard
      await db.createWebsite({
        name: 'Acme Corp Portal',
        url: 'https://acme-portal.com',
        status: 'ONLINE',
        last_checked: new Date(Date.now() - 5 * 60000).toISOString(),
        client_id: user.id
      });

      await db.createWebsite({
        name: 'Client Blog',
        url: 'https://aliceblog.io',
        status: 'DEGRADED',
        last_checked: new Date(Date.now() - 12 * 60000).toISOString(),
        client_id: user.id
      });

      await db.createWebsite({
        name: 'E-Commerce Store',
        url: 'https://cartshop.com',
        status: 'DOWN',
        last_checked: new Date(Date.now() - 2 * 60000).toISOString(),
        client_id: user.id
      });
    } else {
      // User exists, verify their registered password
      const expectedPassword = user.password || 'password';
      if (password !== expectedPassword) {
        return NextResponse.json({ error: 'Invalid credentials. Incorrect password.' }, { status: 401 });
      }
    }

    // Sign a secure JWT Token
    const token = signToken({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    });

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });

  } catch (error: any) {
    console.error('[API_LOGIN_EXCEPTION]:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Authentication failed' 
    }, { status: 500 });
  }
}
