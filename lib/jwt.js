import { SignJWT, jwtVerify } from 'jose';

const secretValue = process.env.JWT_SECRET || process.env.AUTH_JWT_SECRET;

if (!secretValue) {
  throw new Error('JWT_SECRET is missing. Set it in your environment variables.');
}

const secret = new TextEncoder().encode(secretValue);

export async function signAdminToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret);
}

export async function verifyAdminToken(token) {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch {
    return null;
  }
}
