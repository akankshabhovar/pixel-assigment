import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/jwt';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';


// Smart Local Fallback Classify
function localClassify(title: string, desc: string) {
  const content = (title + ' ' + desc).toLowerCase();
  
  let category: 'BUG' | 'FEEDBACK' | 'SUGGESTION' | 'IMPROVEMENT' = 'BUG';
  let severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
  let reasoning = 'Categorized using local keyword heuristics.';

  // Determine Category
  if (content.includes('typo') || content.includes('spelling') || content.includes('grammar') || content.includes('color') || content.includes('font') || content.includes('text update')) {
    category = 'IMPROVEMENT';
    severity = 'LOW';
  } else if (content.includes('suggest') || content.includes('would be nice') || content.includes('could we') || content.includes('feature request') || content.includes('add a button')) {
    category = 'SUGGESTION';
    severity = 'LOW';
  } else if (content.includes('slow') || content.includes('speed') || content.includes('performance') || content.includes('lag') || content.includes('delay')) {
    category = 'FEEDBACK';
    severity = 'MEDIUM';
  } else {
    // Default to BUG if contains error indicators
    category = 'BUG';
    if (content.includes('timeout') || content.includes('504') || content.includes('500') || content.includes('crash') || content.includes('down') || content.includes('payment') || content.includes('gateway') || content.includes('broken')) {
      severity = 'CRITICAL';
    } else if (content.includes('fail') || content.includes('error') || content.includes('not working') || content.includes('cannot')) {
      severity = 'HIGH';
    } else {
      severity = 'MEDIUM';
    }
  }

  return { category, severity, reasoning: reasoning + ` Found indicators matching category ${category} and severity ${severity}.` };
}

// Smart Local Fallback Draft Reply
function localDraftReply(title: string, category: string, severity: string, comments: any[]) {
  let reply = '';
  
  if (category === 'BUG') {
    if (severity === 'CRITICAL' || severity === 'HIGH') {
      reply = `Hi Alice,\n\nThank you for bringing this critical issue to our attention. Our team is actively investigating the "${title}" bug. We understand the severity of this issue and have assigned our senior engineers to diagnose the connection timeouts immediately.\n\nWe will update this timeline as soon as we locate the root cause. Thank you for your patience.`;
    } else {
      reply = `Hi Alice,\n\nThanks for reporting this bug. We've logged the details for "${title}" and will schedule a patch in our upcoming maintenance window. Our team will verify the behavior and update this issue status once a fix is in progress.`;
    }
  } else if (category === 'FEEDBACK' || category === 'IMPROVEMENT') {
    reply = `Hi Alice,\n\nThank you for the suggestion regarding "${title}". We always appreciate user feedback to refine our platforms. I've shared this with our frontend development team to assess how we can optimize this. We will keep you updated on our implementation plans.`;
  } else {
    reply = `Hi Alice,\n\nThanks for submitting this request. We have queued "${title}" into our design backlog. Our product manager will review the requirements and decide how to integrate this suggestion into our future product roadmap.`;
  }

  return { reply };
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    const { action, title, description, category, severity, comments } = body;

    if (!action) {
      return NextResponse.json({ error: 'Missing action parameter' }, { status: 400 });
    }

    const hasGroqKey = !!(GROQ_API_KEY && GROQ_API_KEY !== 'your-groq-api-key');

    // Action 1: Classify Issue
    if (action === 'classify') {
      if (!title || !description) {
        return NextResponse.json({ error: 'Missing title or description' }, { status: 400 });
      }

      if (!hasGroqKey) {
        return NextResponse.json(localClassify(title, description));
      }

      try {
        const response = await fetch(GROQ_API_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              {
                role: 'system',
                content: 'You are an AI issue triage assistant. Analyze the issue title and description and classify it. You must return a JSON object with fields: "category" (must be one of: BUG, FEEDBACK, SUGGESTION, IMPROVEMENT), "severity" (must be one of: LOW, MEDIUM, HIGH, CRITICAL), and "reasoning" (a brief 1-2 sentence explanation of your decision). Do not include any other markdown formatting outside the JSON object.'
              },
              {
                role: 'user',
                content: `Title: ${title}\nDescription: ${description}`
              }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.2
          })
        });

        if (!response.ok) {
          throw new Error(`Groq API returned status ${response.status}`);
        }

        const data = await response.json();
        const content = JSON.parse(data.choices[0].message.content);
        return NextResponse.json(content);
      } catch (err) {
        console.warn('Groq classify request failed, falling back to local analysis:', err);
        return NextResponse.json(localClassify(title, description));
      }
    }

    // Action 2: Draft Manager Reply
    if (action === 'draft_reply') {
      if (!title || !category || !severity) {
        return NextResponse.json({ error: 'Missing issue fields for reply drafting' }, { status: 400 });
      }

      if (!hasGroqKey) {
        return NextResponse.json(localDraftReply(title, category, severity, comments || []));
      }

      try {
        const commentList = (comments || [])
          .map((c: any) => `${c.actor_name} (${c.actor_role}): ${c.message}`)
          .join('\n');

        const response = await fetch(GROQ_API_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              {
                role: 'system',
                content: 'You are a professional support manager replying to a client. Based on the issue details and the history of comments/timeline events, draft a polite, professional, and action-oriented response to the client. Keep the response concise (1-2 paragraphs) and helpful. Return a JSON object with a single field "reply" containing the drafted text. Do not output anything other than this JSON.'
              },
              {
                role: 'user',
                content: `Issue Title: ${title}\nCategory: ${category}\nSeverity: ${severity}\n\nTimeline History:\n${commentList}`
              }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.5
          })
        });

        if (!response.ok) {
          throw new Error(`Groq API returned status ${response.status}`);
        }

        const data = await response.json();
        const content = JSON.parse(data.choices[0].message.content);
        return NextResponse.json(content);
      } catch (err) {
        console.warn('Groq reply drafting failed, falling back to local draft:', err);
        return NextResponse.json(localDraftReply(title, category, severity, comments || []));
      }
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'AI processing error' }, { status: 500 });
  }
}
