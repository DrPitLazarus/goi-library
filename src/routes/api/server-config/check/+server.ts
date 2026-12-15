import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { checkServerConfigHash } from '$lib/server/server-config';

const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;

export const POST: RequestHandler = async ({ request }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ success: false, message: 'Invalid JSON body.' }, { status: 400 });
	}

	const rawHash =
		body && typeof body === 'object' && 'rawHash' in body ? (body as { rawHash?: unknown }).rawHash : undefined;

	if (typeof rawHash !== 'string' || !SHA256_HEX_RE.test(rawHash)) {
		return json(
			{ success: false, message: 'rawHash must be a 64-character hex SHA-256 string.' },
			{ status: 400 },
		);
	}

	const result = await checkServerConfigHash(rawHash);
	return json({ success: true, ...result });
};
