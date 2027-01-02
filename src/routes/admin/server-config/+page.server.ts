import {
	clearAdminSessionCookie,
	createAdminSessionToken,
	getAdminSecret,
	hasAdminSession,
	setAdminSessionCookie,
	verifyAdminSecret,
} from '#lib/server/admin-auth.ts';
import { db } from '#lib/server/db/index.ts';
import { player } from '#lib/server/db/schema.ts';
import {
	listServerConfigVersions,
	setServerConfigVersionsHidden,
	updateServerConfigVersionMetadata,
} from '#lib/server/server-config.ts';
import { fail } from '@sveltejs/kit';
import { inArray } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

const MAX_LABEL_LENGTH = 255;
const MAX_DATASET_ID_LENGTH = 128;

function sumCounts(counts: Record<string, number>): number {
	return Object.values(counts).reduce((acc, n) => acc + n, 0);
}

function sumChanges(summary: Record<string, { added: number; modified: number; removed: number }>) {
	let added = 0;
	let modified = 0;
	let removed = 0;
	for (const c of Object.values(summary)) {
		added += c.added;
		modified += c.modified;
		removed += c.removed;
	}
	return { added, modified, removed };
}

function parseVersionId(raw: FormDataEntryValue | null): number | null {
	const value = String(raw ?? '').trim();
	if (!/^[1-9]\d*$/.test(value)) return null;
	const parsed = Number(value);
	return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export const load: PageServerLoad = async ({ cookies }) => {
	const adminConfigured = getAdminSecret().length > 0;
	const authenticated = adminConfigured && hasAdminSession(cookies);

	const baseData = {
		title: 'Server Config Admin',
		breadcrumbs: [{ name: 'Server Config Admin', href: '/admin/server-config' }],
		adminConfigured,
		authenticated,
	};

	if (!authenticated) {
		return {
			...baseData,
			stats: null,
			versions: [],
		};
	}

	const rows = await listServerConfigVersions({ includeHidden: true });

	const submitterIds = Array.from(
		new Set(
			rows
				.map((r) => r.submitterId)
				.filter((id): id is number => id !== null && Number.isInteger(id) && id > 0),
		),
	);

	const playerNameById = new Map<number, string>();
	if (submitterIds.length > 0) {
		const playerRows = await db
			.select({ id: player.id, name: player.name })
			.from(player)
			.where(inArray(player.id, submitterIds));
		for (const p of playerRows) {
			playerNameById.set(p.id, p.name);
		}
	}

	const initialVersionId = rows.length > 0 ? rows[rows.length - 1].id : null;
	const latestVisible = rows.find((r) => !r.isHidden) ?? null;

	const versions = rows.map((row) => ({
		id: row.id,
		label: row.label,
		dataSetId: row.dataSetId,
		isHidden: row.isHidden,
		contentHash: row.contentHash,
		rawHashCount: row.rawHashes.length,
		firstSeenAt: row.firstSeenAt.toISOString(),
		lastSeenAt: row.lastSeenAt.toISOString(),
		submitterId: row.submitterId,
		submitterName: row.submitterId ? (playerNameById.get(row.submitterId) ?? null) : null,
		entityCount: sumCounts(row.entityCounts),
		changeTotals: sumChanges(row.changeSummary),
		isInitial: row.id === initialVersionId,
	}));

	const hiddenVersions = versions.filter((v) => v.isHidden).length;

	return {
		...baseData,
		stats: {
			totalVersions: versions.length,
			visibleVersions: versions.length - hiddenVersions,
			hiddenVersions,
			latestVisibleVersionId: latestVisible?.id ?? null,
		},
		versions,
	};
};

export const actions: Actions = {
	login: async ({ request, cookies }) => {
		if (!getAdminSecret()) {
			return fail(500, {
				error: 'ADMIN_SECRET / CUSTOMKIT_ADMIN_SECRET is not configured in server environment.',
			});
		}
		const formData = await request.formData();
		const secret = String(formData.get('secret') ?? '');
		if (!verifyAdminSecret(secret)) {
			return fail(401, { error: 'Invalid admin secret.' });
		}
		const token = createAdminSessionToken();
		if (!token) {
			return fail(500, { error: 'Failed to create session token.' });
		}
		setAdminSessionCookie(cookies, token);
		return { message: 'Signed in.' };
	},

	logout: async ({ cookies }) => {
		clearAdminSessionCookie(cookies);
		return { message: 'Signed out.' };
	},

	updateMetadata: async ({ request, cookies }) => {
		if (!hasAdminSession(cookies)) return fail(401, { error: 'Unauthorized.' });

		const formData = await request.formData();
		const versionId = parseVersionId(formData.get('versionId'));
		if (versionId === null) {
			return fail(400, { error: 'Invalid version ID.' });
		}

		const rawLabel = String(formData.get('label') ?? '').trim();
		const rawDataSetId = String(formData.get('dataSetId') ?? '').trim();

		if (rawLabel.length > MAX_LABEL_LENGTH) {
			return fail(400, { error: `Label must be at most ${MAX_LABEL_LENGTH} characters.` });
		}
		if (rawDataSetId.length > MAX_DATASET_ID_LENGTH) {
			return fail(400, {
				error: `Dataset ID must be at most ${MAX_DATASET_ID_LENGTH} characters.`,
			});
		}

		const updated = await updateServerConfigVersionMetadata(versionId, {
			label: rawLabel.length > 0 ? rawLabel : null,
			dataSetId: rawDataSetId.length > 0 ? rawDataSetId : null,
		});
		if (!updated) {
			return fail(404, { error: `Version v${versionId} not found.` });
		}

		return { message: `Saved metadata for v${versionId}.` };
	},

	toggleHidden: async ({ request, cookies }) => {
		if (!hasAdminSession(cookies)) return fail(401, { error: 'Unauthorized.' });

		const formData = await request.formData();
		const versionId = parseVersionId(formData.get('versionId'));
		if (versionId === null) {
			return fail(400, { error: 'Invalid version ID.' });
		}
		const isHidden = formData.get('isHidden') === 'true';

		const updatedCount = await setServerConfigVersionsHidden([versionId], isHidden);
		if (updatedCount === 0) {
			return fail(404, { error: `Version v${versionId} not found.` });
		}

		return {
			message: isHidden
				? `Hidden v${versionId} from public views.`
				: `Restored v${versionId} to public views.`,
		};
	},

	bulkSetHidden: async ({ request, cookies }) => {
		if (!hasAdminSession(cookies)) return fail(401, { error: 'Unauthorized.' });

		const formData = await request.formData();
		const rawIds = String(formData.get('versionIds') ?? '').trim();
		const isHidden = formData.get('isHidden') === 'true';

		const parsedIds = Array.from(
			new Set(
				rawIds
					.split(',')
					.map((s) => s.trim())
					.filter((s) => /^[1-9]\d*$/.test(s))
					.map((s) => Number(s))
					.filter((n) => Number.isSafeInteger(n) && n > 0),
			),
		);

		if (parsedIds.length === 0) {
			return fail(400, { error: 'Select at least one version.' });
		}

		const updatedCount = await setServerConfigVersionsHidden(parsedIds, isHidden);
		return {
			message: isHidden
				? `Hidden ${updatedCount} version(s) from public views.`
				: `Restored ${updatedCount} version(s) to public views.`,
		};
	},
};
