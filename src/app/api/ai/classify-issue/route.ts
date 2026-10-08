import { NextRequest, NextResponse } from 'next/server';
import { classifyIssue } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const { issueText, title, description } = await req.json();
    const classification = await classifyIssue(issueText ?? `${title}\n${description}`);
    return NextResponse.json({ success: true, data: classification });
  } catch (error) {
    console.error('[ai]', error);
    return NextResponse.json(
      { success: false, error: 'Failed to classify issue' },
      { status: 500 }
    );
  }
}
