import { NextRequest, NextResponse } from 'next/server';
import { getCollegeRecommendations } from '@/lib/ai';
import { guardAiRequest, sanitizePromptInput } from '@/lib/api-guard';
import { parseValidPercentile } from '@/lib/helpers';

export async function POST(req: NextRequest) {
  const guard = await guardAiRequest(req);
  if (!guard.ok) return guard.response;

  let body: {
    percentile?: unknown;
    category?: unknown;
    branch?: unknown;
    city?: unknown;
    budget?: unknown;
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
    const rawPercentile = String(body?.percentile ?? '').trim();
    if (!rawPercentile) {
      return NextResponse.json(
        { success: false, error: 'CET percentile is required.' },
        { status: 400 }
      );
    }
    const validPercentile = parseValidPercentile(rawPercentile);
    if (validPercentile === null) {
      return NextResponse.json(
        { success: false, error: 'CET percentile must be a valid number between 0 and 100.' },
        { status: 400 }
      );
    }

    const recommendations = await getCollegeRecommendations({
      percentile: String(validPercentile),
      category: sanitizePromptInput(body.category, 40) || 'OPEN',
      branch: sanitizePromptInput(body.branch, 80),
      city: sanitizePromptInput(body.city, 80),
      budget: sanitizePromptInput(body.budget, 40),
    });
    return NextResponse.json({ success: true, data: recommendations });
  } catch (error) {
    console.error('[ai]', error);
    return NextResponse.json(
      { success: false, error: 'Live AI recommendations are temporarily unavailable. Showing verified directory matches.' },
      { status: 500 }
    );
  }
}
