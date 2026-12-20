import type { Handle } from '@sveltejs/kit/hooks';
import { checkWriteRateLimit, requireIngestAuth } from '#lib/server/api-security.ts';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const handle: Handle = async ({ resolve, event }) => {
	const isApiRoute = event.url.pathname.startsWith('/api');
	const method = event.request.method.toUpperCase();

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
			const authError = requireIngestAuth(event.request);
			if (authError) return authError;

			let clientIp = 'unknown';
			try {
				clientIp = event.getClientAddress();
			} catch {
				// Fallback if adapter does not provide a client address.
			}
			const rateLimitError = checkWriteRateLimit(clientIp);
			if (rateLimitError) return rateLimitError;
		}
	}

	const response = await resolve(event);
	if (isApiRoute && READ_METHODS.has(method)) {
		response.headers.append('Access-Control-Allow-Origin', '*');
	}
	return response;
};
