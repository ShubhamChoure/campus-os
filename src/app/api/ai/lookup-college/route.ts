import { NextRequest, NextResponse } from 'next/server';
import { lookupMaharashtraCollege } from '@/lib/ai';
import { guardAiRequest, sanitizePromptInput } from '@/lib/api-guard';
import { colleges, type College } from '@/lib/data';
import {
  buildFallbackCollegeProfile,
  enrichMaharashtraCollege,
  searchMaharashtraColleges,
  slugifyCollegeId,
} from '@/lib/maharashtra-colleges';

const DEFAULT_IMAGES = [
  'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
];

export async function POST(req: NextRequest) {
  const guard = await guardAiRequest(req);
  if (!guard.ok) return guard.response;

  let body: {
    query?: unknown;
    district?: unknown;
    dteCode?: unknown;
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
    const query = sanitizePromptInput(body?.query, 180);
    const district = sanitizePromptInput(body?.district, 80);
    const dteCode = sanitizePromptInput(body?.dteCode, 10);

    if (query.length < 2 && dteCode.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Please enter a Maharashtra college name or 4-digit DTE code.' },
        { status: 400 }
      );
    }

    const searchKey = query || dteCode;

    // 1. Check exact / strong match in curated statewide catalog first
    const existing = searchMaharashtraColleges(colleges, { query: searchKey });
    const exactMatch = existing.find(
      (c) =>
        (dteCode && c.dteCode === dteCode) ||
        c.dteCode === searchKey ||
        c.name.toLowerCase() === searchKey.toLowerCase() ||
        c.id === searchKey.toLowerCase()
    );
    if (exactMatch) {
      return NextResponse.json({
        success: true,
        source: 'directory',
        data: enrichMaharashtraCollege(exactMatch),
      });
    }

    // 2. Live AI lookup for any Maharashtra college not yet in the curated catalog
    try {
      const aiResult = await lookupMaharashtraCollege({
        query: dteCode ? `${query} (DTE Code ${dteCode})`.trim() : query,
        district: district || undefined,
      });

      const cleanCode = (aiResult.dteCode || dteCode || '').replace(/[^0-9]/g, '').slice(0, 4);
      const id = slugifyCollegeId(aiResult.name || searchKey, cleanCode);
      const seed = id.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

      const college: College = enrichMaharashtraCollege({
        id,
        dteCode: cleanCode || undefined,
        name: aiResult.name?.trim() || searchKey,
        city: aiResult.city?.trim() || district || 'Pune',
        district: aiResult.district?.trim() || district || aiResult.city?.trim() || 'Pune',
        region: aiResult.region,
        university: aiResult.university?.trim(),
        type: aiResult.type,
        branches:
          Array.isArray(aiResult.branches) && aiResult.branches.length > 0
            ? aiResult.branches.slice(0, 8)
            : ['Computer Engineering', 'IT', 'E&TC', 'Mechanical', 'Civil'],
        fees: Math.max(15000, Math.min(600000, Math.round(Number(aiResult.fees) || 110000))),
        rating: Math.max(3.0, Math.min(5.0, Number(Number(aiResult.rating || 4.0).toFixed(1)))),
        realityScore: Math.max(55, Math.min(98, Math.round(Number(aiResult.realityScore) || 75))),
        tier: aiResult.tier,
        placementRate: Math.max(45, Math.min(99, Math.round(Number(aiResult.placementRate) || 74))),
        avgPackage: Math.max(2.5, Math.min(35, Number(Number(aiResult.avgPackage || 4.8).toFixed(1)))),
        highestPackage: Math.max(5, Math.min(200, Number(Number(aiResult.highestPackage || 15).toFixed(1)))),
        campusSize: aiResult.campusSize?.trim() || '12 acres',
        naacGrade: aiResult.naacGrade?.trim() || 'A',
        established: Math.max(1850, Math.min(2026, Math.round(Number(aiResult.established) || 2001))),
        studentCount: Math.max(300, Math.min(15000, Math.round(Number(aiResult.studentCount) || 2000))),
        facultyCount: Math.max(25, Math.min(1000, Math.round(Number(aiResult.facultyCount) || 120))),
        image: DEFAULT_IMAGES[seed % DEFAULT_IMAGES.length],
      });

      return NextResponse.json({
        success: true,
        source: 'ai',
        data: college,
      });
    } catch (aiErr) {
      console.warn('[lookup-college] AI unavailable, using Maharashtra fallback:', aiErr);
      const fallback = buildFallbackCollegeProfile({
        query: searchKey,
        district: district || undefined,
        dteCode: dteCode || undefined,
      });
      return NextResponse.json({
        success: true,
        source: 'fallback',
        data: fallback,
      });
    }
  } catch (error) {
    console.error('[lookup-college]', error);
    return NextResponse.json(
      { success: false, error: 'Could not look up college right now.' },
      { status: 500 }
    );
  }
}
