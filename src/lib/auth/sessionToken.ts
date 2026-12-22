export interface SessionTokenPayload {
  uid: string;
  email: string;
  iat: number;
  exp: number;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function getSessionSecretMaterial(): string | null {
  const explicitSecret = process.env.AUTH_SESSION_SECRET?.trim();
  if (explicitSecret) {
    return explicitSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  const devFallback = process.env.FIREBASE_PRIVATE_KEY?.trim();
  return devFallback || null;
}

async function getHmacKey(secretMaterial: string): Promise<CryptoKey> {
  // Hash secret material first so arbitrary-length keys normalize to 256-bit key material
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(`ioda-session-v1:${secretMaterial}`));
  return crypto.subtle.importKey(
    'raw',
    digest,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

/**
 * Signs a session payload using HMAC-SHA256 via Web Crypto (Edge + Node compatible).
 */
export async function createSessionToken(
  user: { uid: string; email: string },
  maxAgeSeconds: number
): Promise<string> {
  const secretMaterial = getSessionSecretMaterial();
  if (!secretMaterial) {
    throw new Error(
      process.env.NODE_ENV === 'production'
        ? 'AUTH_SESSION_SECRET wajib dikonfigurasi di environment production.'
        : 'AUTH_SESSION_SECRET atau FIREBASE_PRIVATE_KEY belum dikonfigurasi.'
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    uid: user.uid,
    email: user.email,
    iat: now,
    exp: now + maxAgeSeconds,
  };

  const encodedPayload = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey(secretMaterial);
  const sigBuffer = await crypto.subtle.sign('HMAC', key, textEncoder.encode(encodedPayload));
  const encodedSig = toBase64Url(new Uint8Array(sigBuffer));

  return `${encodedPayload}.${encodedSig}`;
}

/**
 * Verifies a signed session token. Returns null for missing, malformed, tampered, or expired tokens.
 */
export async function verifySessionToken(token: string | undefined | null): Promise<SessionTokenPayload | null> {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }

  const secretMaterial = getSessionSecretMaterial();
  if (!secretMaterial) {
    return null;
  }

  const [encodedPayload, encodedSig] = parts;
  const sigBytes = fromBase64Url(encodedSig);
  const payloadBytes = fromBase64Url(encodedPayload);

  if (!sigBytes || !payloadBytes) {
    return null;
  }

  try {
    const key = await getHmacKey(secretMaterial);
    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as unknown as BufferSource,
      textEncoder.encode(encodedPayload)
    );

    if (!isValid) {
      return null;
    }

    const parsed = JSON.parse(textDecoder.decode(payloadBytes)) as Partial<SessionTokenPayload>;
    const now = Math.floor(Date.now() / 1000);

    if (
      typeof parsed.uid !== 'string' ||
      !parsed.uid ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= now
    ) {
      return null;
    }

    return {
      uid: parsed.uid,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      iat: typeof parsed.iat === 'number' ? parsed.iat : 0,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
