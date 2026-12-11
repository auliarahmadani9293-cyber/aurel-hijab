
import { createHmac, timingSafeEqual } from 'crypto';

const COOKIE_NAME = 'admin_session';
const SESSION_DURATION = 8 * 60 * 60;

function sign(value) {
  const secret = process.env.ADMIN_PASSWORD;

  if (!secret) {
    throw new Error('ADMIN_PASSWORD belum diatur.');
  }

  return createHmac('sha256', secret)
    .update(value)
    .digest('hex');
}

function safeCompare(a, b) {
  const bufferA = Buffer.from(String(a));
  const bufferB = Buffer.from(String(b));

  return (
    bufferA.length === bufferB.length &&
    timingSafeEqual(bufferA, bufferB)
  );
}

export function verifyAdminPassword(password) {
  const correctPassword = process.env.ADMIN_PASSWORD;

  if (!correctPassword || typeof password !== 'string') {
    return false;
  }

  return safeCompare(password, correctPassword);
}

export function createAdminSession() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_DURATION;
  const value = String(expires);
  const signature = sign(value);

  return {
    name: COOKIE_NAME,
    value: `${value}.${signature}`,
    maxAge: SESSION_DURATION
  };
}

export function isAdmin(request) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) return false;

    const [expires, signature] = token.split('.');

    if (!expires || !signature) return false;

    const expiry = Number(expires);

    if (
      !Number.isInteger(expiry) ||
      expiry <= Math.floor(Date.now() / 1000)
    ) {
      return false;
    }

    return safeCompare(signature, sign(expires));
  } catch {
    return false;
  }
}

export { COOKIE_NAME };
