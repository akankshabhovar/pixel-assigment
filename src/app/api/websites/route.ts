import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Session invalid or expired' }, { status: 401 });
    }

    let websites;
    if (user.role === 'CLIENT') {
      websites = await db.getWebsites(user.id);
    } else {
      websites = await db.getWebsites();
    }

    return NextResponse.json({ websites });
  } catch (error: any) {
    console.error('[API_WEBSITES_GET_EXCEPTION]:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Session invalid or expired' }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { websiteId, status } = body;

    if (!websiteId || !status) {
      return NextResponse.json({ error: 'Missing websiteId or status' }, { status: 400 });
    }

    const validStatuses = ['ONLINE', 'DEGRADED', 'DOWN', 'UNKNOWN'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` }, { status: 400 });
    }

    // Update website status
    const updatedWebsite = await db.updateWebsiteStatus(websiteId, status);
    return NextResponse.json({ website: updatedWebsite });
  } catch (error: any) {
    console.error('[API_WEBSITES_POST_EXCEPTION]:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
