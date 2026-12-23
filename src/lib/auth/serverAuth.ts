import { getAdminAuth } from '@/lib/firebase/firebaseAdmin';
import { AUTH_SESSION_COOKIE_NAME } from '@/lib/auth/sessionConstants';
import { verifySessionToken } from '@/lib/auth/sessionToken';

export interface AuthenticatedUser {
  uid: string;
  email: string;
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader) return null;

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

function extractCookieValue(req: Request, cookieName: string): string | null {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const name = trimmed.slice(0, eqIndex).trim();
    if (name === cookieName) {
      const rawValue = trimmed.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }
  return null;
}

/**
 * Authenticates an API request using either a Firebase ID token (Authorization: Bearer ...)
 * or the signed HttpOnly session cookie. Never trusts UID from the request body.
 */
export async function requireAuthenticatedUser(req: Request): Promise<AuthenticatedUser | null> {
  const bearerToken = extractBearerToken(req);

  if (bearerToken) {
    try {
      const decoded = await getAdminAuth().verifyIdToken(bearerToken, true);
      return {
        uid: decoded.uid,
        email: decoded.email || '',
      };
    } catch {
      return null;
    }
  }

  const sessionCookie = extractCookieValue(req, AUTH_SESSION_COOKIE_NAME);
  if (!sessionCookie) {
    return null;
  }

  const verifiedSession = await verifySessionToken(sessionCookie);
  if (!verifiedSession) {
    return null;
  }

  return {
    uid: verifiedSession.uid,
    email: verifiedSession.email,
  };
}
