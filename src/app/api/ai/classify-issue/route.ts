import { NextRequest, NextResponse } from 'next/server';
import { classifyIssue } from '@/lib/ai';
import { guardAiRequest, sanitizePromptInput } from '@/lib/api-guard';

export async function POST(req: NextRequest) {
  const guard = await guardAiRequest(req);
  if (!guard.ok) return guard.response;

  let body: {
    issueText?: unknown;
    title?: unknown;
    description?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  try {
    const issueText =
      sanitizePromptInput(body?.issueText, 1800) ||
      `${sanitizePromptInput(body?.title, 300)}\n${sanitizePromptInput(body?.description, 1500)}`.trim();

    if (!issueText) {
      return NextResponse.json(
        { success: false, error: 'Issue title or description is required.' },
        { status: 400 }
      );
    }

    const classification = await classifyIssue(issueText);
    return NextResponse.json({ success: true, data: classification });
  } catch (error) {
    console.error('[ai]', error);
    return NextResponse.json(
      { success: false, error: 'Smart triage is temporarily unavailable. Please choose a category manually.' },
      { status: 500 }
    );
  }
}
