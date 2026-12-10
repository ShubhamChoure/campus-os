import { NextRequest, NextResponse } from 'next/server';
import { analyzeCollege } from '@/lib/ai';
import { guardAiRequest, sanitizePromptInput } from '@/lib/api-guard';

export async function POST(req: NextRequest) {
  const guard = await guardAiRequest(req);
  if (!guard.ok) return guard.response;

  let body: { collegeName?: unknown };
  try {
    body = (await req.json()) as { collegeName?: unknown };
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  try {
    const collegeName = sanitizePromptInput(body?.collegeName, 200);
    if (!collegeName) {
      return NextResponse.json(
        { success: false, error: 'College name is required.' },
        { status: 400 }
      );
    }

    const analysis = await analyzeCollege(collegeName);
    return NextResponse.json({ success: true, data: analysis });
  } catch (error) {
    console.error('[ai]', error);
    return NextResponse.json(
      { success: false, error: 'Unable to run AI reality analysis right now. Please try again shortly.' },
      { status: 500 }
    );
  }
}
