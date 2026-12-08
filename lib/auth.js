import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { verify } from 'otplib';
import { cookies } from 'next/headers';
import { db } from './mongodb';
import { hash } from './security';

const COOKIE = 'ff_admin';
const MAX_AGE = 60 * 60 * 8;
const secure = process.env.NODE_ENV === 'production';

export async function verifyCredentials(username, password) {
  const expected = process.env.ADMIN_USER?.trim();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const plainPass = process.env.ADMIN_PASS;

  if (!expected || !password) return false;

  if (username.trim().toLowerCase() !== expected.toLowerCase()) {
    return false;
  }

  if (passwordHash) {
    if (!/^\$2[aby]\$/.test(passwordHash)) {
      console.error('[AUTH] Password hash format is invalid');
      return false;
    }

    return await bcrypt.compare(password, passwordHash);
  }

  return plainPass ? password === plainPass : false;
}
export async function createSession(username) {
  const token = crypto.randomBytes(48).toString('base64url');
  await (await db()).collection('admin_sessions').insertOne({ tokenHash: hash(token), user: username, role: 'admin', createdAt: new Date(), expiresAt: new Date(Date.now() + MAX_AGE * 1000), revokedAt: null });
  return token;
}
export function setSessionCookie(response, token) { response.cookies.set(COOKIE, token, { httpOnly: true, secure, sameSite: 'strict', path: '/', maxAge: MAX_AGE }); }
export function clearSessionCookies(response) { response.cookies.set(COOKIE, '', { httpOnly: true, secure, sameSite: 'strict', path: '/', maxAge: 0 }); response.cookies.set('ff_csrf', '', { httpOnly: false, secure, sameSite: 'strict', path: '/', maxAge: 0 }); }
export async function getAdminSession() {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  return (await (await db()).collection('admin_sessions').findOne({ tokenHash: hash(token), role: 'admin', revokedAt: null, expiresAt: { $gt: new Date() } })) || null;
}
export async function isAdmin() { return Boolean(await getAdminSession()); }
export async function revokeCurrentSession() {
  const token = cookies().get(COOKIE)?.value;
  if (token) await (await db()).collection('admin_sessions').updateOne({ tokenHash: hash(token), revokedAt: null }, { $set: { revokedAt: new Date() } });
}
