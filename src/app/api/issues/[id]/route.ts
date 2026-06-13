import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { STATUSES, SEVERITIES } from '@/lib/constants';
import { getAuthUser } from '@/lib/jwt';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Bad Request: Missing issue ID' }, { status: 400 });
    }

    const user = await getAuthUser(request);
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const issue = await db.getIssueById(id);
    if (!issue) {
      return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
    }

    // Verify access
    if (user.role === 'CLIENT' && issue.client_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden: Access to this ticket is restricted' }, { status: 403 });
    }

    const timeline = await db.getTimelineEvents(id);

    return NextResponse.json({ issue, timeline });
  } catch (error: any) {
    console.error('[API_ISSUE_GET_EXCEPTION]:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Failed to fetch issue details' 
    }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Bad Request: Missing issue ID' }, { status: 400 });
    }

    const user = await getAuthUser(request);
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }


    const issue = await db.getIssueById(id);
    if (!issue) {
      return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
    }

    // Verify access
    if (user.role === 'CLIENT' && issue.client_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden: Access is restricted' }, { status: 403 });
    }

    // Safely parse body
    let body;
    try {
      body = await request.json();
    } catch (parseErr) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { status, severity } = body;
    const updates: any = {};
    const timelineMsgs: string[] = [];

    // 1. Status Update Validation
    if (status) {
      if (!Object.values(STATUSES).includes(status)) {
        return NextResponse.json({ 
          error: 'Validation failed', 
          fields: { status: `Status must be one of: ${Object.values(STATUSES).join(', ')}` } 
        }, { status: 400 });
      }

      if (status !== issue.status) {
        // Clients can only update status to RESOLVED or CLOSED
        if (user.role === 'CLIENT' && status !== STATUSES.RESOLVED && status !== STATUSES.CLOSED) {
          return NextResponse.json({ error: 'Forbidden: Clients can only mark tickets as RESOLVED or CLOSED' }, { status: 403 });
        }
        updates.status = status;
        timelineMsgs.push(`${user.name} updated status from ${issue.status} to ${status}`);
      }
    }

    // 2. Severity Update Validation
    if (severity) {
      if (user.role === 'CLIENT') {
        return NextResponse.json({ error: 'Forbidden: Only managers can modify issue severity' }, { status: 403 });
      }

      if (!Object.values(SEVERITIES).includes(severity)) {
        return NextResponse.json({ 
          error: 'Validation failed', 
          fields: { severity: `Severity must be one of: ${Object.values(SEVERITIES).join(', ')}` } 
        }, { status: 400 });
      }

      if (severity !== issue.severity) {
        updates.severity = severity;
        timelineMsgs.push(`${user.name} changed severity from ${issue.severity} to ${severity}`);
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ issue });
    }

    // Apply updates
    const updatedIssue = await db.updateIssue(id, updates);

    // Write timeline audit logs
    for (const msg of timelineMsgs) {
      await db.addTimelineEvent({
        issue_id: id,
        type: updates.status ? 'STATUS_CHANGE' : 'SEVERITY_CHANGE',
        message: msg,
        actor_name: user.name,
        actor_role: user.role
      });
    }

    // Send notifications if ticket resolved/closed
    if (updates.status === STATUSES.RESOLVED || updates.status === STATUSES.CLOSED) {
      const message = `Your issue "${issue.title}" has been set to ${updates.status} by ${user.name}.`;
      await db.createNotification(issue.client_id, message);
    }

    return NextResponse.json({ issue: updatedIssue });
  } catch (error: any) {
    console.error('[API_ISSUE_PATCH_EXCEPTION]:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Failed to update issue properties' 
    }, { status: 500 });
  }
}
