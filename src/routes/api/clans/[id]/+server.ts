import { json } from '@sveltejs/kit';
import { getClan } from '$lib/server/db';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	if (!/^\d+$/.test(params.id)) {
		return json({ success: false, message: 'Invalid clan ID.' }, { status: 400 });
	}
	const clanId = Number(params.id);
	if (!Number.isSafeInteger(clanId)) {
		return json({ success: false, message: 'Invalid clan ID.' }, { status: 400 });
	}

	const results = await getClan(clanId);
	return json(results);
};
