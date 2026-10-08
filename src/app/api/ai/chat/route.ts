import { NextRequest, NextResponse } from 'next/server';
import { campusChat, type ChatMessage } from '@/lib/ai';
import { colleges, clubs, opportunities } from '@/lib/data';

const context = JSON.stringify({
  colleges: colleges.map(({ image, ...c }) => c),
  clubs: clubs.map(({ name, category, nextEvent }) => ({ name, category, nextEvent })),
  opportunities: opportunities.map(({ title, reward, type }) => ({ title, reward, type })),
});

export async function POST(req: NextRequest) {
  try {
    const { messages } = (await req.json()) as { messages: ChatMessage[] };
    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ success: false, error: 'No message' }, { status: 400 });
    }
    const reply = await campusChat(messages.slice(-12), context);
    return NextResponse.json({ success: true, data: reply });
  } catch (error) {
    console.error('[ai]', error);
    return NextResponse.json(
      { success: false, error: 'Campus AI is busy right now. Please try again.' },
      { status: 500 }
    );
  }
}
