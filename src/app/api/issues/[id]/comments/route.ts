import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthUser(request);
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }


    const issue = await db.getIssueById(id);
    if (!issue) {
      return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
    }

    // Client can only comment on their own issue
    if (user.role === 'CLIENT' && issue.client_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { message } = body;

    if (!message || message.trim() === '') {
      return NextResponse.json({ error: 'Comment message cannot be empty' }, { status: 400 });
    }

    // Add Comment Event to Timeline
    const event = await db.addTimelineEvent({
      issue_id: id,
      type: 'COMMENT',
      message: `${user.name} commented: ${message}`,
      actor_name: user.name,
      actor_role: user.role
    });

    // Notify the client if a manager commented
    if (user.role === 'MANAGER') {
      const notificationMsg = `Manager ${user.name} responded to your issue: "${issue.title}".`;
      await db.createNotification(issue.client_id, notificationMsg);
    }

    return NextResponse.json({ event });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add comment' }, { status: 500 });
  }
}
