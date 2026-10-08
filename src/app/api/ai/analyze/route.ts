import { NextRequest, NextResponse } from 'next/server';
import { analyzeCollege } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const { collegeName } = await req.json();
    const analysis = await analyzeCollege(collegeName);
    return NextResponse.json({ success: true, data: analysis });
  } catch (error) {
    console.error('[ai]', error);
    return NextResponse.json(
      { success: false, error: 'Failed to analyze college' },
      { status: 500 }
    );
  }
}
