import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/utils/supabase/server';

const WINDOW_MS = 60_000;
const GUEST_MAX_REQUESTS = 18;
const AUTH_MAX_REQUESTS = 45;

const bucket = new Map<string, number[]>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local';
}

function getExpectedHost(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-host') ||
    req.headers.get('host') ||
    req.nextUrl.host ||
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();
}

function isSameOrigin(req: NextRequest): boolean {
  const fetchSite = req.headers.get('sec-fetch-site')?.toLowerCase();
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'same-site' && fetchSite !== 'none') {
    return false;
  }

  const expectedHost = getExpectedHost(req);
  if (!expectedHost) return false;

  const origin = req.headers.get('origin');
  const referer = req.headers.get('referer');

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === expectedHost;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refHost = new URL(referer).host.toLowerCase();
      return refHost === expectedHost;
    } catch {
      return false;
    }
  }

  // Reject raw cross-client / anonymous scripted calls with no Origin or Referer
  return false;
}

function checkRateLimit(key: string, limit: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const existing = (bucket.get(key) ?? []).filter((ts) => ts > cutoff);

  if (existing.length >= limit) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    bucket.set(key, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  bucket.set(key, existing);

  // Periodic cleanup to keep memory bounded
  if (bucket.size > 500) {
    for (const [k, timestamps] of bucket.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) bucket.delete(k);
      else bucket.set(k, active);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export async function guardAiRequest(
  req: NextRequest
): Promise<{ ok: true; userId: string | null } | { ok: false; response: NextResponse }> {
  // Check Supabase auth session when configured
  let userId: string | null = null;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    try {
      const cookieStore = await cookies();
      const sb = createClient(cookieStore);
      const { data } = await sb.auth.getUser();
      userId = data.user?.id ?? null;
    } catch {
      userId = null;
    }
  }

  // Enforce same-origin browser request check (blocks external abuse while keeping in-app exploration working)
  if (!isSameOrigin(req)) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Cross-origin or unauthorized API requests are not permitted.' },
        { status: 403 }
      ),
    };
  }

  const key = userId ? `user:${userId}` : `ip:${getClientIp(req)}`;
  const limit = userId ? AUTH_MAX_REQUESTS : GUEST_MAX_REQUESTS;
  const rl = checkRateLimit(key, limit);

  if (!rl.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: `Too many requests. Please wait ${rl.retryAfterSec} seconds before trying again.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rl.retryAfterSec) },
        }
      ),
    };
  }

  return { ok: true, userId };
}

export function sanitizePromptInput(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}
