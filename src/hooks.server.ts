import { dev } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';
import { checkWriteRateLimit, requireIngestAuth } from '#lib/server/api-security.ts';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getEffectiveOrigin(request: Request, urlOrigin: string): string {
	const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
	const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
	if (forwardedProto && forwardedHost) {
		return `${forwardedProto}://${forwardedHost}`;
	}
	return urlOrigin;
}

export const handle: Handle = async ({ resolve, event }) => {
	const isApiRoute = event.url.pathname.startsWith('/api');
	const method = event.request.method.toUpperCase();

	// Enforce same-origin CSRF protection on all browser page form submissions (e.g. /admin/customkit)
	// while allowing non-browser game-client API uploads/deletes under /api/* (which use token auth, not cookies).
	if (!dev && !isApiRoute && MUTATING_METHODS.has(method)) {
		const requestOrigin = event.request.headers.get('origin');
		const selfOrigin = getEffectiveOrigin(event.request, event.url.origin);
		if (!requestOrigin || (requestOrigin !== selfOrigin && requestOrigin !== event.url.origin)) {
			return new Response(`Cross-site ${method} form submissions are forbidden`, { status: 403 });
		}
	}

	if (isApiRoute) {
		if (method === 'OPTIONS') {
			return new Response(null, {
				status: 204,
				headers: {
					'Access-Control-Allow-Methods': 'GET, OPTIONS',
					'Access-Control-Allow-Origin': '*',
					'Access-Control-Allow-Headers': 'Content-Type',
				},
			});
		}

		if (MUTATING_METHODS.has(method)) {
			// CustomKit endpoints handle their own authentication (X-Steam-Ticket / Bearer admin secret)
			// and /api/customkit/players/models/batch is a public read query.
			const isCustomKitRoute = event.url.pathname.startsWith('/api/customkit/');
			if (!isCustomKitRoute) {
				const authError = requireIngestAuth(event.request);
				if (authError) return authError;
			}

			let clientIp = 'unknown';
			try {
				clientIp = event.getClientAddress();
			} catch {
				// Fallback if adapter does not provide a client address.
			}
			const rateLimitError = checkWriteRateLimit(clientIp, isCustomKitRoute ? 180 : 60);
			if (rateLimitError) return rateLimitError;
		}
	}

	const response = await resolve(event);
	if (isApiRoute && READ_METHODS.has(method)) {
		response.headers.append('Access-Control-Allow-Origin', '*');
	}
	return response;
};
