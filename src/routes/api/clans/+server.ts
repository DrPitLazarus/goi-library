import { db, getClanList } from '#lib/server/db/index.ts';
import {
	isNonEmptyString,
	isRecord,
	isSafeInt,
	parseJsonBody,
	parseOptionalInt,
	parsePositiveIntParam,
} from '#lib/server/api-security.ts';
import { clan } from '#lib/server/db/schema.ts';
import { sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const page = parsePositiveIntParam(url.searchParams.get('page'), 1) ?? 1;
	const results = await getClanList(page);
	return Response.json(results);
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;

	const newJson = parsed.data;
	if (
		!isRecord(newJson) ||
		!isSafeInt(newJson.Id) ||
		!isNonEmptyString(newJson.Name) ||
		typeof newJson.Tag !== 'string' ||
		!isSafeInt(newJson.XP) ||
		!isSafeInt(newJson.Commendations) ||
		!isSafeInt(newJson.MemberCount)
	) {
		return Response.json({ success: false, message: 'Invalid clan payload.' }, { status: 400 });
	}

	const mappedJson = {
		id: newJson.Id,
		name: newJson.Name,
		tag: newJson.Tag,
		quote: typeof newJson.Quote === 'string' ? newJson.Quote : null,
		message1: typeof newJson.Message1 === 'string' ? newJson.Message1 : null,
		message2: typeof newJson.Message2 === 'string' ? newJson.Message2 : null,
		message3: typeof newJson.Message3 === 'string' ? newJson.Message3 : null,
		xp: newJson.XP,
		commendations: newJson.Commendations,
		memberCount: newJson.MemberCount,
		submitterId: parseOptionalInt(newJson.SubmitterId ?? newJson.submitterId),
	};

	await db
		.insert(clan)
		.values(mappedJson)
		.onConflictDoUpdate({
			target: clan.id,
			set: {
				...mappedJson,
				updatedAt: sql`now()`,
			},
		});

	return Response.json({ success: true });
};
