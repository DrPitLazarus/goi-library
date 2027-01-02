import { d as requireIngestAuth, n as checkWriteRateLimit } from "../chunks/api-security.js";
// src/hooks.server.ts
var MUTATING_METHODS = /* @__PURE__ */ new Set([
	"POST",
	"PUT",
	"PATCH",
	"DELETE"
]);
var READ_METHODS = /* @__PURE__ */ new Set([
	"GET",
	"HEAD",
	"OPTIONS"
]);
function getEffectiveOrigin(request, urlOrigin) {
	const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
	const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
	if (forwardedProto && forwardedHost) return `${forwardedProto}://${forwardedHost}`;
	return urlOrigin;
}
var handle = async ({ resolve, event }) => {
	const isApiRoute = event.url.pathname.startsWith("/api");
	const method = event.request.method.toUpperCase();
	if (!isApiRoute && MUTATING_METHODS.has(method)) {
		const requestOrigin = event.request.headers.get("origin");
		const selfOrigin = getEffectiveOrigin(event.request, event.url.origin);
		if (!requestOrigin || requestOrigin !== selfOrigin && requestOrigin !== event.url.origin) return new Response(`Cross-site ${method} form submissions are forbidden`, { status: 403 });
	}
	if (isApiRoute) {
		if (method === "OPTIONS") return new Response(null, {
			status: 204,
			headers: {
				"Access-Control-Allow-Methods": "GET, OPTIONS",
				"Access-Control-Allow-Origin": "*",
				"Access-Control-Allow-Headers": "Content-Type"
			}
		});
		if (MUTATING_METHODS.has(method)) {
			const isCustomKitRoute = event.url.pathname.startsWith("/api/customkit/");
			if (!isCustomKitRoute) {
				const authError = requireIngestAuth(event.request);
				if (authError) return authError;
			}
			let clientIp = "unknown";
			try {
				clientIp = event.getClientAddress();
			} catch {}
			const rateLimitError = checkWriteRateLimit(clientIp, isCustomKitRoute ? 180 : 60);
			if (rateLimitError) return rateLimitError;
		}
	}
	const response = await resolve(event);
	if (isApiRoute && READ_METHODS.has(method)) response.headers.append("Access-Control-Allow-Origin", "*");
	return response;
};
export { handle };

//# sourceMappingURL=hooks.server.js.map