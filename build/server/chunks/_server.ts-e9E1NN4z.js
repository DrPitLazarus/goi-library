import { q as query, W as between, X as territoryState, Y as gte, G as db, I as sql, M as asc, L as eq, K as desc } from './db-CXJa_obt.js';
import { f as parseValidDate, a as parseJsonBody, i as isRecord, d as parseOptionalInt, b as isSafeInt, I as INGEST_LOCK_IDS } from './api-security-DXYgUNTE.js';
import { j as json } from './index.js-kKVsl7iS.js';
import { i as isEqual } from './isEqual-DUgqtRpP.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';
import './_commonjsHelpers-BFTU3MAI.js';

//#region src/routes/api/territory-states/+server.ts
var WARS = {
	"2025-04-30": {
		start: /* @__PURE__ */ new Date("2025-04-30T00:00:00Z"),
		end: /* @__PURE__ */ new Date("2025-05-30T23:59:59Z")
	},
	"2026-11-05": {
		start: /* @__PURE__ */ new Date("2026-11-05T00:00:00Z"),
		end: null
	}
};
var GET = async ({ url }) => {
	if (url.searchParams.size === 0) {
		const lastSubmissionId = (await query.getTerritoryStateLastSubmissionId()).results[0].submissionId;
		return json(await query.getTerritoryStates(lastSubmissionId));
	}
	const getParam = url.searchParams.get("get");
	if (getParam === "wars") return json({
		success: true,
		wars: Object.entries(WARS).map(([id, w]) => ({
			id,
			start: w.start.toISOString(),
			end: w.end?.toISOString() ?? null
		}))
	});
	const warId = url.searchParams.get("war");
	const fromParam = url.searchParams.get("from");
	const toParam = url.searchParams.get("to");
	if (warId !== null || fromParam !== null) {
		let start;
		let end = null;
		if (warId !== null) {
			const war = WARS[warId];
			if (!war) return json({
				success: false,
				message: "Unknown war ID."
			}, { status: 404 });
			start = war.start;
			end = war.end;
		} else {
			const parsedFrom = parseValidDate(fromParam);
			if (!parsedFrom) return json({
				success: false,
				message: "Invalid \"from\" date."
			}, { status: 400 });
			start = parsedFrom;
			if (toParam !== null && toParam !== "") {
				const parsedTo = parseValidDate(toParam);
				if (!parsedTo) return json({
					success: false,
					message: "Invalid \"to\" date."
				}, { status: 400 });
				end = parsedTo;
			}
		}
		const rangeCondition = end ? between(territoryState.createdAt, start, end) : gte(territoryState.createdAt, start);
		if (getParam === "sids") return json({
			success: true,
			results: await db.selectDistinct({
				day: sql`date(${territoryState.createdAt} AT TIME ZONE 'UTC')`,
				createdAt: territoryState.createdAt,
				submissionId: territoryState.submissionId
			}).from(territoryState).where(rangeCondition).orderBy(asc(territoryState.submissionId))
		});
		if (getParam === "all") return json({
			success: true,
			results: await db.select({
				createdAt: territoryState.createdAt,
				submissionId: territoryState.submissionId,
				territoryId: territoryState.territoryId,
				factionId: territoryState.factionId,
				allianceId: territoryState.allianceId
			}).from(territoryState).where(rangeCondition).orderBy(asc(territoryState.submissionId))
		});
		return json({
			success: false,
			message: "Invalid \"get\" parameter."
		}, { status: 400 });
	}
	const sidParam = url.searchParams.get("sid");
	if (sidParam !== null) {
		if (!/^\d+$/.test(sidParam)) return json({
			success: false,
			message: "Invalid \"sid\" parameter."
		}, { status: 400 });
		const submissionId = Number(sidParam);
		if (!Number.isSafeInteger(submissionId)) return json({
			success: false,
			message: "Invalid \"sid\" parameter."
		}, { status: 400 });
		return json({
			success: true,
			results: await db.select({
				createdAt: territoryState.createdAt,
				submissionId: territoryState.submissionId,
				territoryId: territoryState.territoryId,
				factionId: territoryState.factionId,
				allianceId: territoryState.allianceId
			}).from(territoryState).where(eq(territoryState.submissionId, submissionId))
		});
	}
	return json(null);
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const rawJson = parsed.data;
	if (!isRecord(rawJson) || typeof rawJson.dataString !== "string") return json({
		success: false,
		message: "Invalid data."
	}, { status: 400 });
	const submitterId = parseOptionalInt(rawJson.submitterId);
	const matches = [...rawJson.dataString.matchAll(/(?<factionId>\d+)\((?<allianceId>\d+);(?<territoryIds>\[.*?\]);(?<idk>\[.*?\])/gm)];
	if (matches.length === 0) return json({
		success: false,
		message: "Invalid data."
	}, { status: 400 });
	const transformedJson = [];
	try {
		for (const match of matches) {
			const groups = match.groups;
			if (!groups) return json({
				success: false,
				message: "Invalid data."
			}, { status: 400 });
			const factionId = JSON.parse(groups.factionId);
			const allianceId = JSON.parse(groups.allianceId);
			const territoryIds = JSON.parse(groups.territoryIds);
			if (!isSafeInt(factionId) || !isSafeInt(allianceId) || !Array.isArray(territoryIds)) return json({
				success: false,
				message: "Invalid territory state format."
			}, { status: 400 });
			for (const territoryId of territoryIds) {
				if (!isSafeInt(territoryId)) return json({
					success: false,
					message: "Invalid territory ID."
				}, { status: 400 });
				transformedJson.push({
					territoryId,
					factionId,
					allianceId
				});
			}
		}
	} catch {
		return json({
			success: false,
			message: "Malformed territory dataString."
		}, { status: 400 });
	}
	if (transformedJson.length === 0) return json({
		success: false,
		message: "No territory states found."
	}, { status: 400 });
	transformedJson.sort((a, b) => a.factionId - b.factionId || a.territoryId - b.territoryId);
	return json(await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.TERRITORY_STATES})`);
		const [lastRow] = await tx.select({ submissionId: territoryState.submissionId }).from(territoryState).orderBy(desc(territoryState.submissionId)).limit(1);
		const lastSubmissionId = lastRow?.submissionId ?? 0;
		if (isEqual(transformedJson, await tx.select({
			territoryId: territoryState.territoryId,
			factionId: territoryState.factionId,
			allianceId: territoryState.allianceId
		}).from(territoryState).where(eq(territoryState.submissionId, lastSubmissionId)).orderBy(asc(territoryState.factionId), asc(territoryState.territoryId)))) return {
			success: true,
			message: "Current. Database not updated."
		};
		const rowsToInsert = transformedJson.map((territory) => ({
			...territory,
			submissionId: lastSubmissionId + 1,
			submitterId
		}));
		await tx.insert(territoryState).values(rowsToInsert);
		return { success: true };
	}));
};

export { GET, POST };
//# sourceMappingURL=_server.ts-e9E1NN4z.js.map
