import { n as CUSTOMKIT_ADMIN_SECRET, t as ADMIN_SECRET } from "./private.js";
import crypto from "node:crypto";
// src/lib/server/admin-auth.ts
var ADMIN_SESSION_COOKIE = "goi_admin_session";
var LEGACY_CUSTOMKIT_ADMIN_COOKIE = "customkit_admin_session";
function getAdminSecret() {
	return (ADMIN_SECRET ?? process.env.ADMIN_SECRET ?? CUSTOMKIT_ADMIN_SECRET ?? process.env.CUSTOMKIT_ADMIN_SECRET)?.trim() ?? "";
}
function verifyAdminSecret(provided) {
	const secret = getAdminSecret();
	if (!secret || !provided) return false;
	const providedBuf = Buffer.from(provided.trim(), "utf8");
	const secretBuf = Buffer.from(secret, "utf8");
	if (providedBuf.length !== secretBuf.length) return false;
	return crypto.timingSafeEqual(providedBuf, secretBuf);
}
function createAdminSessionToken() {
	const secret = getAdminSecret();
	if (!secret) return null;
	return crypto.createHmac("sha256", secret).update("customkit-admin-session-v1").digest("hex");
}
function verifyAdminSessionToken(token) {
	const expected = createAdminSessionToken();
	if (!expected || !token) return false;
	const a = Buffer.from(token.trim(), "utf8");
	const b = Buffer.from(expected, "utf8");
	if (a.length !== b.length) return false;
	return crypto.timingSafeEqual(a, b);
}
function hasAdminSession(cookies) {
	return verifyAdminSessionToken(cookies.get("goi_admin_session")) || verifyAdminSessionToken(cookies.get("customkit_admin_session"));
}
function setAdminSessionCookie(cookies, token) {
	cookies.set(ADMIN_SESSION_COOKIE, token, {
		path: "/admin",
		httpOnly: true,
		sameSite: "lax",
		secure: true,
		maxAge: 604800
	});
}
function clearAdminSessionCookie(cookies) {
	cookies.delete(ADMIN_SESSION_COOKIE, { path: "/admin" });
	cookies.delete(LEGACY_CUSTOMKIT_ADMIN_COOKIE, { path: "/admin/customkit" });
}
function isAuthorizedAdmin(request) {
	const auth = request.headers.get("authorization")?.trim() ?? "";
	if (!auth.startsWith("Bearer ")) return false;
	return verifyAdminSecret(auth.slice(7));
}
export { isAuthorizedAdmin as a, hasAdminSession as i, createAdminSessionToken as n, setAdminSessionCookie as o, getAdminSecret as r, verifyAdminSecret as s, clearAdminSessionCookie as t };

//# sourceMappingURL=admin-auth.js.map