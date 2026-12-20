import { db } from '#lib/server/db/index.ts';
import {
	isFiniteNumber,
	isNonEmptyString,
	isRecord,
	isSafeInt,
	parseJsonBody,
	parseOptionalInt,
	parseValidDate,
} from '#lib/server/api-security.ts';
import { player } from '#lib/server/db/schema.ts';
import { sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	return Response.json({ success: false, message: 'Method not allowed.' }, { status: 405 });
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;

	const newJson = parsed.data;
	if (!isRecord(newJson)) {
		return Response.json({ success: false, message: 'Invalid player payload.' }, { status: 400 });
	}

	if (
		!isSafeInt(newJson.Id) ||
		!isNonEmptyString(newJson.Name) ||
		!isSafeInt(newJson.LastKnownClass) ||
		!isSafeInt(newJson.ClanRole) ||
		!isSafeInt(newJson.ProfilePicture) ||
		!isSafeInt(newJson.ClanId) ||
		!isSafeInt(newJson.TitleId) ||
		typeof newJson.Title !== 'string' ||
		!isSafeInt(newJson.SkirmishMatches) ||
		!isSafeInt(newJson.AllianceMatches) ||
		!isFiniteNumber(newJson.MatchCompletionRate) ||
		!isSafeInt(newJson.FactionId) ||
		!isRecord(newJson.Ranks) ||
		!isRecord(newJson.PlayedTime) ||
		newJson.Badges === undefined ||
		newJson.Achievements === undefined ||
		newJson.Appearance === undefined
	) {
		return Response.json(
			{ success: false, message: 'Missing or invalid player fields.' },
			{ status: 400 },
		);
	}

	const lastOnline = parseValidDate(newJson.LastOnline);
	const joinDate = parseValidDate(newJson.JoinDate);
	if (!lastOnline || !joinDate) {
		return Response.json(
			{ success: false, message: 'Invalid LastOnline or JoinDate.' },
			{ status: 400 },
		);
	}

	const mappedJson = {
		id: newJson.Id,
		name: newJson.Name,
		lastOnline,
		lastKnownClass: newJson.LastKnownClass,
		clanRole: newJson.ClanRole,
		profilePicture: newJson.ProfilePicture,
		clanId: newJson.ClanId,
		titleId: newJson.TitleId,
		title: newJson.Title,
		description: typeof newJson.Description === 'string' ? newJson.Description : null,
		joinDate,
		skirmishMatches: newJson.SkirmishMatches,
		allianceMatches: newJson.AllianceMatches,
		matchCompletionRate: newJson.MatchCompletionRate,
		factionId: newJson.FactionId,
		ranks: newJson.Ranks,
		playedTime: newJson.PlayedTime,
		badges: newJson.Badges,
		achievements: newJson.Achievements,
		appearance: newJson.Appearance,
		submitterId: parseOptionalInt(newJson.SubmitterId ?? newJson.submitterId),
	};

	await db
		.insert(player)
		.values(mappedJson)
		.onConflictDoUpdate({
			target: player.id,
			set: {
				...mappedJson,
				updatedAt: sql`now()`,
			},
		});

	return Response.json({ success: true });
};
