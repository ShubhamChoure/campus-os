import { NextRequest, NextResponse } from 'next/server';
import { campusChat, type ChatMessage } from '@/lib/ai';
import { guardAiRequest, sanitizePromptInput } from '@/lib/api-guard';
import { colleges, clubs, opportunities } from '@/lib/data';
import { searchMaharashtraColleges } from '@/lib/maharashtra-colleges';

const FLAGSHIP_IDS = new Set([
  'coep',
  'vjti',
  'pict',
  'spit-mumbai',
  'ict-mumbai',
  'walchand',
  'vit',
  'pccoe-pune',
  'cummins-pune',
  'djsce-mumbai',
  'rcoem-nagpur',
  'geca-aurangabad',
]);

interface CustomCollegeSummary {
  name?: string;
  city?: string;
  district?: string;
  dteCode?: string;
  fees?: number;
  avgPackage?: number;
  university?: string;
}

function buildDynamicContext(
  latestUserText: string,
  role?: string,
  customColleges?: CustomCollegeSummary[]
): string {
  const matched = latestUserText
    ? searchMaharashtraColleges(colleges, { query: latestUserText }).slice(0, 14)
    : [];

  const selectedMap = new Map<string, (typeof colleges)[number]>();
  for (const c of matched) selectedMap.set(c.id, c);
  for (const c of colleges) {
    if (selectedMap.size >= 20) break;
    if (FLAGSHIP_IDS.has(c.id)) selectedMap.set(c.id, c);
  }

  const sanitizedCustom = Array.isArray(customColleges)
    ? customColleges.slice(0, 8).map((c) => ({
        name: sanitizePromptInput(c?.name, 120),
        city: sanitizePromptInput(c?.city, 60),
        district: sanitizePromptInput(c?.district, 60),
        dte: sanitizePromptInput(c?.dteCode, 10),
        fees: Number.isFinite(Number(c?.fees)) ? Number(c?.fees) : undefined,
        avgLpa: Number.isFinite(Number(c?.avgPackage)) ? Number(c?.avgPackage) : undefined,
        univ: sanitizePromptInput(c?.university, 100),
      }))
    : [];

  return JSON.stringify({
    activeUserRole: sanitizePromptInput(role || 'student', 32),
    coverage: 'All 36 Maharashtra districts and 6 DTE regions (Pune, Mumbai, Nagpur, Nashik, Chhatrapati Sambhajinagar, Amravati)',
    totalCatalogColleges: colleges.length,
    relevantColleges: [...selectedMap.values()].map((c) => ({
      id: c.id,
      dte: c.dteCode,
      name: c.name,
      city: c.city,
      district: c.district,
      region: c.region,
      univ: c.university,
      type: c.type,
      fees: c.fees,
      reality: c.realityScore,
      avgLpa: c.avgPackage,
      naac: c.naacGrade,
    })),
    userAddedColleges: sanitizedCustom,
    clubs: clubs.slice(0, 8).map(({ name, category, nextEvent }) => ({ name, category, nextEvent })),
    opportunities: opportunities.slice(0, 6).map(({ title, reward, type }) => ({ title, reward, type })),
  });
}

export async function POST(req: NextRequest) {
  const guard = await guardAiRequest(req);
  if (!guard.ok) return guard.response;

  let body: {
    messages?: ChatMessage[];
    role?: string;
    customColleges?: CustomCollegeSummary[];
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
    const messages = body?.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ success: false, error: 'No message provided.' }, { status: 400 });
    }
    const validMessages = messages
      .filter(
        (m): m is ChatMessage =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        content: sanitizePromptInput(m.content, 1500),
      }))
      .filter((m) => m.content.length > 0);

    if (validMessages.length === 0) {
      return NextResponse.json({ success: false, error: 'No valid message provided.' }, { status: 400 });
    }

    const recentUserText = validMessages
      .filter((m) => m.role === 'user')
      .slice(-2)
      .map((m) => m.content)
      .join(' ');

    const dynamicContext = buildDynamicContext(recentUserText, body.role, body.customColleges);
    const reply = await campusChat(validMessages.slice(-10), dynamicContext);
    return NextResponse.json({ success: true, data: reply });
  } catch (error) {
    console.error('[ai]', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Smart Nexus AI is temporarily unavailable. Please try again in a moment.',
      },
      { status: 500 }
    );
  }
}
