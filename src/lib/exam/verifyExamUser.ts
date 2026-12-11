import { getAdminAuth } from '@/lib/firebase/firebaseAdmin';

export interface VerifiedExamUser {
  uid: string;
  email: string;
}

export async function verifyExamRequestUser(req: Request): Promise<VerifiedExamUser | null> {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader) return null;

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();
  if (!idToken) return null;

  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email || '',
    };
  } catch {
    return null;
  }
}
