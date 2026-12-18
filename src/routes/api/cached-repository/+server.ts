import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { db, getCachedRepository } from '$lib/server/db';
import {
	INGEST_LOCK_IDS,
	isRecord,
	parseJsonBody,
	parseOptionalInt,
} from '$lib/server/api-security';
import { cachedRepository } from '$lib/server/db/schema';
import { desc, sql } from 'drizzle-orm';
import isEqual from 'lodash/isEqual';

const EXPECTED_KEYS = [
	'Muse.Goi2.Entity.FloatConstant',
	'Muse.Goi2.Entity.SystemConfiguration',
	'Muse.Goi2.Entity.Text',
	'Muse.Goi2.Entity.SkillConfig',
	'Muse.Goi2.Entity.Region',
	'Muse.Goi2.Entity.MapGroup',
	'Muse.Goi2.Entity.Item',
	'Muse.Goi2.Entity.ShipModel',
	'Muse.Goi2.Entity.Quest',
	'Muse.Goi2.Entity.AvatarClassSetting',
	'Muse.Goi2.Entity.Reward',
	'Muse.Goi2.Entity.SkillEffectDescriptor',
	'Muse.Goi2.Entity.FactionBase',
	'Muse.Goi2.Entity.WorldLocation',
	'Muse.Goi2.Entity.DifficultyLevel',
	'Muse.Goi2.Entity.ClanLevel',
	'Muse.Goi2.Entity.WorldItem',
] as const;

export const GET: RequestHandler = async () => {
	const result = await getCachedRepository();
	const success = result.length > 0;
	return json({ success, results: result });
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;

	const rawJson = parsed.data;
	if (!isRecord(rawJson) || !isRecord(rawJson.data)) {
		return json({ success: false, message: 'Invalid cached repository payload.' }, { status: 400 });
	}

	const submitterId = parseOptionalInt(rawJson.submitterId) ?? -1;
	const data = { ...rawJson.data };
	delete data['Muse.Goi2.Entity.BadWord']; // Don't want this ;D

	const dataKeys = new Set(Object.keys(data));
	if (!EXPECTED_KEYS.every((key) => dataKeys.has(key))) {
		return json(
			{ success: false, message: 'Error. Missing expected keys.' },
			{ status: 400 },
		);
	}

	const result = await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.CACHED_REPOSITORY})`);

		const currentJson = await tx
			.select()
			.from(cachedRepository)
			.orderBy(desc(cachedRepository.createdAt))
			.limit(1);

		if (currentJson.length > 0 && isEqual(data, currentJson[0].json)) {
			return { success: false, message: 'Current. Database not updated.' };
		}

		await tx.insert(cachedRepository).values({ json: data, submitterId });
		return { success: true, message: 'Outdated. Database updated.' };
	});

	return json(result);
};
