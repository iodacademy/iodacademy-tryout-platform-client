import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase/firebaseAdmin';
import {
  AUTH_SESSION_COOKIE_NAME,
  AUTH_SESSION_MAX_AGE_SECONDS,
} from '@/lib/auth/sessionConstants';
import { extractBearerToken } from '@/lib/auth/serverAuth';
import { createSessionToken, verifySessionToken } from '@/lib/auth/sessionToken';

export async function GET(req: NextRequest) {
  const rawCookie = req.cookies.get(AUTH_SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(rawCookie);

  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    uid: session.uid,
    email: session.email,
  });
}

export async function POST(req: NextRequest) {
  try {
    let idToken = extractBearerToken(req);

    if (!idToken) {
      try {
        const body = await req.json();
        if (typeof body?.idToken === 'string' && body.idToken.trim()) {
          idToken = body.idToken.trim();
        }
      } catch {
        // Ignore empty or non-JSON body
      }
    }

    if (!idToken) {
      return NextResponse.json({ error: 'Token autentikasi diperlukan.' }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(idToken, true);
    const uid = decoded.uid;
    const email = decoded.email || '';

    const sessionToken = await createSessionToken({ uid, email }, AUTH_SESSION_MAX_AGE_SECONDS);

    const response = NextResponse.json({
      authenticated: true,
      uid,
      email,
    });

    response.cookies.set(AUTH_SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: AUTH_SESSION_MAX_AGE_SECONDS,
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch (error: any) {
    console.error('[AUTH_SESSION] Error:', error?.message || error);
    return NextResponse.json({ error: 'Token autentikasi tidak valid.' }, { status: 401 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}
