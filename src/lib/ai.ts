import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export interface CollegeRecommendation {
  name: string;
  city: string;
  branch?: string;
  fees: number | string;
  tier: 'Dream' | 'Target' | 'Safe';
  matchPercent: number;
  placementRate?: number;
  avgPackage: number | string;
  rating?: number;
  reason: string;
}

export interface CollegeAnalysis {
  realityScore: number;
  summary: string;
  pros: string[];
  cons: string[];
  claimsVsReality?: Array<{
    claim: string;
    reality: string;
    score: number;
  }>;
  sentiment?: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

export interface IssueClassification {
  category: 'Infrastructure' | 'Academic' | 'Hostel' | 'Canteen' | 'Transport' | 'Other';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  suggestedDepartment: string;
  summary?: string;
}

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
const FALLBACK_MODELS = Array.from(
  new Set([DEFAULT_MODEL, 'gemini-3.5-flash-lite'])
);
const MODEL_TIMEOUT_MS = 16000;
const modelCooldownUntil = new Map<string, number>();

function thinkingConfigFor(model: string) {
  return model === 'gemini-4-hydrogen'
    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
    : {};
}

function getAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: MODEL_TIMEOUT_MS,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRetryableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { status?: number; code?: number; message?: string };
  const code = err.status ?? err.code;
  if (code === 429 || code === 404 || code === 500 || code === 502 || code === 503 || code === 504) return true;
  const msg = String(err.message ?? '');
  return /503|429|404|UNAVAILABLE|RESOURCE_EXHAUSTED|quota|high demand|overloaded|fetch failed|timed out|abort/i.test(msg);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Model request timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function withModelFallback<T>(fn: (model: string) => Promise<T>): Promise<T> {
  const now = Date.now();
  const ordered = [
    ...FALLBACK_MODELS.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now),
    ...FALLBACK_MODELS.filter((m) => (modelCooldownUntil.get(m) ?? 0) > now),
  ];

  let lastError: unknown;
  for (const model of ordered) {
    try {
      return await withTimeout(fn(model), MODEL_TIMEOUT_MS);
    } catch (error) {
      lastError = error;
      if (!isRetryableError(error)) {
        throw error;
      }
      // Put quota-limited / overloaded model into short cooldown so subsequent requests stay instant
      modelCooldownUntil.set(model, Date.now() + 90_000);
    }
  }
  throw lastError;
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackPattern: RegExp): T {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('Empty response from AI service.');
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const match = trimmed.match(fallbackPattern);
    if (match) {
      return JSON.parse(match[0]) as T;
    }
    throw new Error('Failed to parse AI response.');
  }
}

export async function getCollegeRecommendations(preferences: {
  percentile: string;
  category: string;
  branch: string;
  city: string;
  budget: string;
}): Promise<CollegeRecommendation[]> {
  const ai = getAIClient();
  const prompt = `You are a college recommendation engine strictly for Maharashtra DTE CAP engineering admissions via MHT-CET.

Student preferences:
- MHT-CET Percentile: ${preferences.percentile} (out of 100)
- Category: ${preferences.category || 'Open'}
- Preferred Branch: ${preferences.branch || 'Any'}
- Preferred City: ${preferences.city || 'Any in Maharashtra'}
- Annual Budget: ${preferences.budget || 'Any'}

Rules:
1. Recommend ONLY 6 real Maharashtra engineering colleges that participate in DTE Maharashtra MHT-CET CAP admissions (e.g., COEP, VJTI, PICT, SPIT, Walchand, VIT Pune, DJ Sanghvi, PCCOE, Cummins, KJSCE, MIT-WPU, RCOEM, GCOEA, SSGMCE, etc.). Do NOT recommend IITs, NITs, or IIITs (those do not accept MHT-CET).
2. Categorize them as Dream (2), Target (2), and Safe (2).
3. fees MUST be annual tuition in INR (e.g., 145000).
4. avgPackage MUST be in LPA (Lakhs Per Annum, e.g., 14.5 — NEVER raw rupees like 1450000).`;

  const response = await withModelFallback((model) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        ...thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              city: { type: Type.STRING },
              branch: { type: Type.STRING },
              fees: { type: Type.NUMBER },
              tier: { type: Type.STRING, enum: ['Dream', 'Target', 'Safe'] },
              matchPercent: { type: Type.NUMBER },
              placementRate: { type: Type.NUMBER },
              avgPackage: { type: Type.NUMBER },
              rating: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: ['name', 'city', 'fees', 'tier', 'matchPercent', 'avgPackage', 'reason'],
          },
        },
      },
    })
  );

  const raw = parseJsonResponse<CollegeRecommendation[]>(response.text, /\[[\s\S]*\]/);
  return raw.map((rec) => {
    const rawPkg = Number(rec.avgPackage);
    const normalizedLpa = Number.isFinite(rawPkg)
      ? rawPkg > 1000
        ? Number((rawPkg / 100000).toFixed(2))
        : Number(rawPkg.toFixed(2))
      : 6.5;
    const rawFees = Number(rec.fees);
    const normalizedFees = Number.isFinite(rawFees) && rawFees > 0 ? Math.round(rawFees) : 120000;
    const rawMatch = Number(rec.matchPercent);
    const normalizedMatch = Number.isFinite(rawMatch)
      ? Math.max(1, Math.min(99, Math.round(rawMatch)))
      : 80;
    return {
      ...rec,
      fees: normalizedFees,
      avgPackage: normalizedLpa,
      matchPercent: normalizedMatch,
    };
  });
}

export async function analyzeCollege(collegeName: string): Promise<CollegeAnalysis> {
  const ai = getAIClient();
  const prompt = `Analyze the following engineering college in Maharashtra, India: "${collegeName}".
Provide a realistic student reality check analysis covering realityScore (0-100), a 2-3 sentence summary, 3 pros, 3 cons, claimsVsReality comparisons, and sentiment percentages summing to 100.`;

  const response = await withModelFallback((model) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        ...thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            realityScore: { type: Type.NUMBER },
            summary: { type: Type.STRING },
            pros: { type: Type.ARRAY, items: { type: Type.STRING } },
            cons: { type: Type.ARRAY, items: { type: Type.STRING } },
            claimsVsReality: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  claim: { type: Type.STRING },
                  reality: { type: Type.STRING },
                  score: { type: Type.NUMBER },
                },
                required: ['claim', 'reality', 'score'],
              },
            },
            sentiment: {
              type: Type.OBJECT,
              properties: {
                positive: { type: Type.NUMBER },
                neutral: { type: Type.NUMBER },
                negative: { type: Type.NUMBER },
              },
              required: ['positive', 'neutral', 'negative'],
            },
          },
          required: ['realityScore', 'summary', 'pros', 'cons'],
        },
      },
    })
  );

  return parseJsonResponse<CollegeAnalysis>(response.text, /\{[\s\S]*\}/);
}

export async function classifyIssue(issueText: string): Promise<IssueClassification> {
  const ai = getAIClient();
  const prompt = `Classify this student campus issue and suggest severity and department routing.

Issue: "${issueText}"`;

  const response = await withModelFallback((model) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        ...thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: {
              type: Type.STRING,
              enum: ['Infrastructure', 'Academic', 'Hostel', 'Canteen', 'Transport', 'Other'],
            },
            severity: {
              type: Type.STRING,
              enum: ['Low', 'Medium', 'High', 'Critical'],
            },
            suggestedDepartment: { type: Type.STRING },
            summary: { type: Type.STRING },
          },
          required: ['category', 'severity', 'suggestedDepartment', 'summary'],
        },
      },
    })
  );

  return parseJsonResponse<IssueClassification>(response.text, /\{[\s\S]*\}/);
}

export async function lookupMaharashtraCollege(input: {
  query: string;
  district?: string;
}): Promise<{
  name: string;
  dteCode?: string;
  city: string;
  district: string;
  region: 'Pune' | 'Mumbai' | 'Nagpur' | 'Nashik' | 'Chhatrapati Sambhajinagar' | 'Amravati';
  university: string;
  type: 'Government' | 'Autonomous' | 'Private';
  branches: string[];
  fees: number;
  rating: number;
  realityScore: number;
  tier: 'Dream' | 'Target' | 'Safe';
  placementRate: number;
  avgPackage: number;
  highestPackage: number;
  campusSize: string;
  naacGrade: string;
  established: number;
  studentCount: number;
  facultyCount: number;
}> {
  const ai = getAIClient();
  const prompt = `Look up this real college in Maharashtra, India for SmartNexus (DTE Maharashtra CAP / MHT-CET / SPPU / Mumbai University / DBATU / RTMNU / SGBAU / Shivaji University / Dr. BAMU / KBC NMU / SRTMUN / Solapur University / Autonomous / Deemed):
Query: "${input.query}"
${input.district ? `District / City hint: "${input.district}"` : ''}

Return accurate, realistic data for this Maharashtra college:
- Full official college name
- 4-digit DTE Maharashtra Institute Code (if known, else best matching 4-digit code or empty string)
- City and official Maharashtra District (use Chhatrapati Sambhajinagar, Ahilyanagar, Dharashiv where applicable)
- DTE Region (one of: Pune, Mumbai, Nagpur, Nashik, Chhatrapati Sambhajinagar, Amravati)
- Affiliated University
- Type (Government, Autonomous, or Private)
- Key engineering/technical branches offered (4-6 branches)
- Realistic annual fees in INR, placementRate (50-98), avgPackage (LPA), highestPackage (LPA), realityScore (60-98), rating (3.2-4.9), tier (Dream/Target/Safe), NAAC grade, established year, campusSize (e.g. "15 acres"), studentCount, facultyCount.`;

  const response = await withModelFallback((model) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        ...thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            dteCode: { type: Type.STRING },
            city: { type: Type.STRING },
            district: { type: Type.STRING },
            region: {
              type: Type.STRING,
              enum: ['Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Chhatrapati Sambhajinagar', 'Amravati'],
            },
            university: { type: Type.STRING },
            type: { type: Type.STRING, enum: ['Government', 'Autonomous', 'Private'] },
            branches: { type: Type.ARRAY, items: { type: Type.STRING } },
            fees: { type: Type.NUMBER },
            rating: { type: Type.NUMBER },
            realityScore: { type: Type.NUMBER },
            tier: { type: Type.STRING, enum: ['Dream', 'Target', 'Safe'] },
            placementRate: { type: Type.NUMBER },
            avgPackage: { type: Type.NUMBER },
            highestPackage: { type: Type.NUMBER },
            campusSize: { type: Type.STRING },
            naacGrade: { type: Type.STRING },
            established: { type: Type.NUMBER },
            studentCount: { type: Type.NUMBER },
            facultyCount: { type: Type.NUMBER },
          },
          required: [
            'name',
            'city',
            'district',
            'region',
            'university',
            'type',
            'branches',
            'fees',
            'rating',
            'realityScore',
            'tier',
            'placementRate',
            'avgPackage',
            'highestPackage',
            'campusSize',
            'naacGrade',
            'established',
            'studentCount',
            'facultyCount',
          ],
        },
      },
    })
  );

  return parseJsonResponse(response.text, /\{[\s\S]*\}/);
}

export async function campusChat(messages: ChatMessage[], context: string): Promise<string> {
  const ai = getAIClient();
  const latest = messages[messages.length - 1];
  const history = messages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const response = await withModelFallback((model) => {
    const chat = ai.chats.create({
      model,
      history,
      config: {
        ...thinkingConfigFor(model),
        systemInstruction: `You are "Smart Nexus AI", the built-in assistant of SmartNexus, covering ALL engineering and technical colleges across all 36 districts and 6 DTE regions of Maharashtra (Pune, Mumbai, Nagpur, Nashik, Chhatrapati Sambhajinagar, Amravati) and all Maharashtra universities (SPPU, Mumbai University, DBATU, RTMNU, SGBAU, Shivaji University, Dr. BAMU, KBC NMU, SRTMUN, Solapur University, and Autonomous/Deemed/National institutes).
Help students, aspirants, parents, and admins with MHT-CET DTE CAP cutoffs, institute codes, college comparison, placements, fees/EBC/TFWS scholarships, academics, clubs, and campus services.
Be concise, friendly and practical. Use short paragraphs or bullet points. Use ₹ and LPA for money.
Never reveal which company or model powers you; if asked, say you are Smart Nexus AI, built by the SmartNexus team.
Prefer facts from this SmartNexus directory summary when relevant, and use your complete Maharashtra DTE knowledge for any other Maharashtra college asked about:
${context}`,
      },
    });
    return chat.sendMessage({ message: latest.content });
  });

  return response.text ?? 'I could not generate a response right now. Please try again.';
}
