import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { CATEGORIES, SEVERITIES } from '@/lib/constants';
import { getAuthUser } from '@/lib/jwt';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: User session invalid' }, { status: 401 });
    }

    let issues;
    if (user.role === 'CLIENT') {
      issues = await db.getIssues(user.id);
    } else {
      issues = await db.getIssues();
    }

    return NextResponse.json({ issues });
  } catch (error: any) {
    console.error('[API_ISSUES_GET_EXCEPTION]:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Failed to fetch issues queue' 
    }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Session missing' }, { status: 401 });
    }

    
    if (user.role !== 'CLIENT') {
      return NextResponse.json({ error: 'Forbidden: Only clients can report issues' }, { status: 403 });
    }

    // Safely parse body
    let body;
    try {
      body = await request.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { title, description, category, severity, website_id } = body;
    const fieldErrors: Record<string, string> = {};

    // 1. Title Validation
    if (!title || typeof title !== 'string' || title.trim() === '') {
      fieldErrors.title = 'Title is required';
    } else if (title.trim().length < 5) {
      fieldErrors.title = 'Title must be at least 5 characters long';
    } else if (title.length > 100) {
      fieldErrors.title = 'Title cannot exceed 100 characters';
    }

    // 2. Description Validation
    if (!description || typeof description !== 'string' || description.trim() === '') {
      fieldErrors.description = 'Description is required';
    } else if (description.trim().length < 10) {
      fieldErrors.description = 'Description must be at least 10 characters long';
    }

    // 3. Category Validation
    if (!category) {
      fieldErrors.category = 'Category is required';
    } else if (!Object.values(CATEGORIES).includes(category)) {
      fieldErrors.category = `Category must be one of: ${Object.values(CATEGORIES).join(', ')}`;
    }

    // 4. Severity Validation
    if (!severity) {
      fieldErrors.severity = 'Severity is required';
    } else if (!Object.values(SEVERITIES).includes(severity)) {
      fieldErrors.severity = `Severity must be one of: ${Object.values(SEVERITIES).join(', ')}`;
    }

    // 5. Website ID Validation
    if (!website_id || typeof website_id !== 'string') {
      fieldErrors.website_id = 'Website Affected is required';
    }

    // Return field-specific validation errors if present
    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json({ 
        error: 'Validation failed', 
        fields: fieldErrors 
      }, { status: 400 });
    }

    // Verify website ownership/existence in database
    let websites;
    try {
      websites = await db.getWebsites(user.id);
    } catch (dbError: any) {
      throw new Error(`Database connection failed: ${dbError.message}`);
    }

    const hasWebsite = websites.some(w => w.id === website_id);
    if (!hasWebsite) {
      return NextResponse.json({ 
        error: 'Validation failed', 
        fields: { website_id: 'The selected website is not assigned to your account or does not exist' } 
      }, { status: 400 });
    }

    // Create Issue
    const issue = await db.createIssue({
      title: title.trim(),
      description: description.trim(),
      category,
      severity,
      status: 'OPEN',
      website_id,
      client_id: user.id
    });

    // Add Initial Timeline Event
    await db.addTimelineEvent({
      issue_id: issue.id,
      type: 'CREATED',
      message: `${user.name} reported: ${title.trim()}`,
      actor_name: user.name,
      actor_role: 'CLIENT'
    });

    return NextResponse.json({ issue }, { status: 201 });
  } catch (error: any) {
    console.error('[API_ISSUES_POST_EXCEPTION]:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      details: error.message || 'An unexpected error occurred while reporting the issue' 
    }, { status: 500 });
  }
}
