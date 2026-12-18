import { r as requireIngestAuth, g as checkWriteRateLimit } from './api-security-DXYgUNTE.js';
import './index.js-kKVsl7iS.js';
import 'node:crypto';

//#region src/hooks.server.ts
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
var handle = async ({ resolve, event }) => {
	const isApiRoute = event.url.pathname.startsWith("/api");
	const method = event.request.method.toUpperCase();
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
			const authError = requireIngestAuth(event.request);
			if (authError) return authError;
			let clientIp = "unknown";
			try {
				clientIp = event.getClientAddress();
			} catch {}
			const rateLimitError = checkWriteRateLimit(clientIp);
			if (rateLimitError) return rateLimitError;
		}
	}
	const response = await resolve(event);
	if (isApiRoute && READ_METHODS.has(method)) response.headers.append("Access-Control-Allow-Origin", "*");
	return response;
};

export { handle };
//# sourceMappingURL=hooks.server-BiaeGYZB.js.map
