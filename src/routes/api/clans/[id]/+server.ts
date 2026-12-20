import { getClan } from '#lib/server/db/index.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	if (!/^\d+$/.test(params.id)) {
		return Response.json({ success: false, message: 'Invalid clan ID.' }, { status: 400 });
	}
	const clanId = Number(params.id);
	if (!Number.isSafeInteger(clanId)) {
		return Response.json({ success: false, message: 'Invalid clan ID.' }, { status: 400 });
	}

	const results = await getClan(clanId);
	return Response.json(results);
};
