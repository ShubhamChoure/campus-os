import { NextRequest, NextResponse } from 'next/server';
import { getCollegeRecommendations } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const recommendations = await getCollegeRecommendations(body);
    return NextResponse.json({ success: true, data: recommendations });
  } catch (error) {
    console.error('[ai]', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get recommendations' },
      { status: 500 }
    );
  }
}
