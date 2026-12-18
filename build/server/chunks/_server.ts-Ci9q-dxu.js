import { G as db, N as player, I as sql } from './db-CXJa_obt.js';
import { a as parseJsonBody, i as isRecord, b as isSafeInt, c as isNonEmptyString, e as isFiniteNumber, f as parseValidDate, d as parseOptionalInt } from './api-security-DXYgUNTE.js';
import { j as json } from './index.js-kKVsl7iS.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

//#region src/routes/api/players/+server.ts
var GET = async () => {
	return json({
		success: false,
		message: "Method not allowed."
	}, { status: 405 });
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const newJson = parsed.data;
	if (!isRecord(newJson)) return json({
		success: false,
		message: "Invalid player payload."
	}, { status: 400 });
	if (!isSafeInt(newJson.Id) || !isNonEmptyString(newJson.Name) || !isSafeInt(newJson.LastKnownClass) || !isSafeInt(newJson.ClanRole) || !isSafeInt(newJson.ProfilePicture) || !isSafeInt(newJson.ClanId) || !isSafeInt(newJson.TitleId) || typeof newJson.Title !== "string" || !isSafeInt(newJson.SkirmishMatches) || !isSafeInt(newJson.AllianceMatches) || !isFiniteNumber(newJson.MatchCompletionRate) || !isSafeInt(newJson.FactionId) || !isRecord(newJson.Ranks) || !isRecord(newJson.PlayedTime) || newJson.Badges === void 0 || newJson.Achievements === void 0 || newJson.Appearance === void 0) return json({
		success: false,
		message: "Missing or invalid player fields."
	}, { status: 400 });
	const lastOnline = parseValidDate(newJson.LastOnline);
	const joinDate = parseValidDate(newJson.JoinDate);
	if (!lastOnline || !joinDate) return json({
		success: false,
		message: "Invalid LastOnline or JoinDate."
	}, { status: 400 });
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
		description: typeof newJson.Description === "string" ? newJson.Description : null,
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
		submitterId: parseOptionalInt(newJson.SubmitterId ?? newJson.submitterId)
	};
	await db.insert(player).values(mappedJson).onConflictDoUpdate({
		target: player.id,
		set: {
			...mappedJson,
			updatedAt: sql`now()`
		}
	});
	return json({ success: true });
};

export { GET, POST };
//# sourceMappingURL=_server.ts-Ci9q-dxu.js.map
