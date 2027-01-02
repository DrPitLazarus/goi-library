import { dev } from '$app/env';
import { ADMIN_SECRET, CUSTOMKIT_ADMIN_SECRET } from '$app/env/private';
import type { Cookies } from '@sveltejs/kit';
import crypto from 'node:crypto';

export const ADMIN_SESSION_COOKIE = 'goi_admin_session';
export const LEGACY_CUSTOMKIT_ADMIN_COOKIE = 'customkit_admin_session';

export function getAdminSecret(): string {
	return (
		(
			ADMIN_SECRET ??
			process.env.ADMIN_SECRET ??
			CUSTOMKIT_ADMIN_SECRET ??
			process.env.CUSTOMKIT_ADMIN_SECRET
		)?.trim() ?? ''
	);
}

export function verifyAdminSecret(provided: string | null | undefined): boolean {
	const secret = getAdminSecret();
	if (!secret || !provided) return false;
	const providedBuf = Buffer.from(provided.trim(), 'utf8');
	const secretBuf = Buffer.from(secret, 'utf8');
	if (providedBuf.length !== secretBuf.length) return false;
	return crypto.timingSafeEqual(providedBuf, secretBuf);
}

export function createAdminSessionToken(): string | null {
	const secret = getAdminSecret();
	if (!secret) return null;
	return crypto.createHmac('sha256', secret).update('customkit-admin-session-v1').digest('hex');
}

export function verifyAdminSessionToken(token: string | null | undefined): boolean {
	const expected = createAdminSessionToken();
	if (!expected || !token) return false;
	const a = Buffer.from(token.trim(), 'utf8');
	const b = Buffer.from(expected, 'utf8');
	if (a.length !== b.length) return false;
	return crypto.timingSafeEqual(a, b);
}

export function hasAdminSession(cookies: Cookies): boolean {
	return (
		verifyAdminSessionToken(cookies.get(ADMIN_SESSION_COOKIE)) ||
		verifyAdminSessionToken(cookies.get(LEGACY_CUSTOMKIT_ADMIN_COOKIE))
	);
}

export function setAdminSessionCookie(cookies: Cookies, token: string): void {
	cookies.set(ADMIN_SESSION_COOKIE, token, {
		path: '/admin',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: 60 * 60 * 24 * 7,
	});
}

export function clearAdminSessionCookie(cookies: Cookies): void {
	cookies.delete(ADMIN_SESSION_COOKIE, { path: '/admin' });
	cookies.delete(LEGACY_CUSTOMKIT_ADMIN_COOKIE, { path: '/admin/customkit' });
}

export function isAuthorizedAdmin(request: Request): boolean {
	const auth = request.headers.get('authorization')?.trim() ?? '';
	if (!auth.startsWith('Bearer ')) return false;
	return verifyAdminSecret(auth.slice(7));
}
