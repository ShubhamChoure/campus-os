import { GoogleGenerativeAI } from '@google/generative-ai';

// Server-only. The provider is an implementation detail and is never exposed in the UI.
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? '');

// Tried in order; falls through on overload/retired-model errors.
const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter(
  (m): m is string => Boolean(m)
);

async function withFallback<T>(run: (model: string) => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (const model of MODELS) {
    try {
      return await run(model);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

async function generate(prompt: string) {
  return withFallback(async (model) => {
    const result = await genAI.getGenerativeModel({ model }).generateContent(prompt);
    return result.response.text();
  });
}

export async function getCollegeRecommendations(preferences: {
  percentile: string;
  category: string;
  branch: string;
  city: string;
  budget: string;
}) {
  const prompt = `You are a college recommendation engine for Maharashtra engineering admissions (MHT-CET). 
  
  Student preferences:
  - MHT-CET Percentile: ${preferences.percentile}
  - Category: ${preferences.category}
  - Preferred Branch: ${preferences.branch}
  - Preferred City: ${preferences.city}
  - Annual Budget: ${preferences.budget}
  
  Based on these preferences, recommend 6 colleges categorized as Dream (2), Target (2), and Safe (2).
  
  Return ONLY a valid JSON array. Each object must have:
  {
    "name": "College Name",
    "city": "City",
    "branch": "Branch Name",
    "fees": 120000,
    "tier": "Dream" | "Target" | "Safe",
    "matchPercent": 85,
    "placementRate": 90,
    "avgPackage": 8.5,
    "rating": 4.2,
    "reason": "Brief reason for recommendation"
  }
  
  Use real Maharashtra engineering colleges. Be realistic about cutoffs and fees.`;

  const text = await generate(prompt);
  // Extract JSON from response
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  throw new Error('Failed to parse AI response');
}

export async function analyzeCollege(collegeName: string) {
  const prompt = `Analyze the following engineering college in Maharashtra, India: "${collegeName}"
  
  Provide a reality check analysis. Return ONLY valid JSON with this structure:
  {
    "realityScore": 78,
    "summary": "2-3 sentence overview",
    "pros": ["pro1", "pro2", "pro3"],
    "cons": ["con1", "con2", "con3"],
    "claimsVsReality": [
      { "claim": "100% placement rate", "reality": "Actual placement is around 85%", "score": 70 }
    ],
    "sentiment": {
      "positive": 60,
      "neutral": 25,
      "negative": 15
    }
  }`;

  const text = await generate(prompt);
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  throw new Error('Failed to parse AI response');
}

export async function classifyIssue(issueText: string) {
  const prompt = `Classify this student campus issue and suggest severity and routing.

  Issue: "${issueText}"

  Return ONLY valid JSON:
  {
    "category": "Infrastructure" | "Academic" | "Hostel" | "Canteen" | "Transport" | "Other",
    "severity": "Low" | "Medium" | "High" | "Critical",
    "suggestedDepartment": "department name",
    "summary": "one line summary"
  }`;

  const text = await generate(prompt);
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  throw new Error('Failed to parse AI response');
}

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export async function campusChat(messages: ChatMessage[], context: string) {
  return withFallback(async (model) => {
  const chat = genAI
    .getGenerativeModel({
      model,
      systemInstruction: `You are "Campus AI", the built-in assistant of CampusOS, a platform for Maharashtra engineering students and aspirants (MHT-CET admissions, college comparison, clubs, campus issues, skills and gigs).
Be concise, friendly and practical. Use short paragraphs or bullet points. Use ₹ and LPA for money.
Never reveal which company or model powers you; if asked, say you are Campus AI, built by the CampusOS team.
Prefer facts from this CampusOS data when relevant:
${context}`,
    })
    .startChat({
      history: messages.slice(0, -1).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
    });
  const result = await chat.sendMessage(messages[messages.length - 1].content);
  return result.response.text();
  });
}
