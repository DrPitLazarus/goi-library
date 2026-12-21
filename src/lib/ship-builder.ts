export type CrewRole = 'Engineer' | 'Gunner';
export type AvatarClass = 'Pilot' | CrewRole;
export type BuildMode = 'pvp' | 'pve';

export const MAX_BUILD_NAME_LENGTH = 80;
export const MAX_BUILD_DESCRIPTION_LENGTH = 280;
export const OG_TITLE_MAX_CHARS = 42;
export const OG_DESCRIPTION_MAX_CHARS_PER_LINE = 66;
export const OG_DESCRIPTION_MAX_LINES = 2;
export const OG_DESCRIPTION_APPROX_MAX_CHARS =
	OG_DESCRIPTION_MAX_CHARS_PER_LINE * OG_DESCRIPTION_MAX_LINES;

export function truncateEmbedText(str: string, maxLen: number): string {
	const cleaned = str.replace(/\s+/g, ' ').trim();
	if (cleaned.length <= maxLen) return cleaned;
	return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export function wrapEmbedLines(
	text: string,
	maxCharsPerLine: number,
	maxLines: number,
): { lines: string[]; truncated: boolean } {
	const cleaned = text.replace(/\s+/g, ' ').trim();
	if (!cleaned) return { lines: [], truncated: false };
	const words = cleaned.split(' ');
	const lines: string[] = [];
	let current = '';
	let truncated = false;

	for (const word of words) {
		const candidate = current ? `${current} ${word}` : word;
		if (candidate.length <= maxCharsPerLine) {
			current = candidate;
		} else {
			if (current) {
				lines.push(current);
				if (lines.length === maxLines) {
					lines[maxLines - 1] = truncateEmbedText(
						`${lines[maxLines - 1]} ${word}`,
						maxCharsPerLine,
					);
					return { lines, truncated: true };
				}
			}
			if (word.length > maxCharsPerLine) {
				current = truncateEmbedText(word, maxCharsPerLine);
				truncated = true;
			} else {
				current = word;
			}
		}
	}
	if (current && lines.length < maxLines) {
		lines.push(current);
	}
	return { lines, truncated };
}

export function willTitleFitInEmbed(name: string): boolean {
	return name.replace(/\s+/g, ' ').trim().length <= OG_TITLE_MAX_CHARS;
}

export function willDescriptionFitInEmbed(description: string): boolean {
	return !wrapEmbedLines(description, OG_DESCRIPTION_MAX_CHARS_PER_LINE, OG_DESCRIPTION_MAX_LINES)
		.truncated;
}

export const DEFAULT_CREW_ROLES: [CrewRole, CrewRole, CrewRole] = [
	'Gunner',
	'Engineer',
	'Engineer',
];

export const DEFAULT_CLASS_SKILL_SLOTS: Record<AvatarClass, string[]> = {
	Pilot: ['Helm', 'Helm', 'Helm', 'Gun', 'Repair', 'SpecialPilot'],
	Engineer: ['Helm', 'Gun', 'Repair', 'Repair', 'Repair', 'SpecialEngineer'],
	Gunner: ['Helm', 'Gun', 'Gun', 'Gun', 'Repair', 'Repair', 'SpecialGunner'],
};

export function formatGunSize(size: string): string {
	if (size === 'SMALL') return 'Light';
	if (size === 'MEDIUM') return 'Heavy';
	return size;
}

function getSkillSlotRank(slotType: string): number {
	if (slotType === 'Helm') return 0;
	if (slotType === 'Gun') return 1;
	if (slotType === 'Repair') return 2;
	if (slotType.startsWith('Special')) return 3;
	return 4;
}

export function sortSkillSlots(slots: string[]): string[] {
	return slots
		.map((slot, idx) => ({ slot, idx, rank: getSkillSlotRank(slot) }))
		.sort((a, b) => a.rank - b.rank || a.idx - b.idx)
		.map((entry) => entry.slot);
}

export interface ShipBuilderGun {
	id: number;
	name: string;
	nameEn: string;
	size: string;
	range: number;
	minYaw: number;
	maxYaw: number;
	minPitch: number;
	maxPitch: number;
	maxHealth: number;
	clipSize: number;
	cooldownTime: number;
	reloadTime: number;
	directType: string;
	directAmount: number;
	burstType: string;
	burstAmount: number;
	coopOnly: boolean;
}

export interface ShipBuilderSkill {
	id: number;
	name: string;
	nameEn: string;
	type: string;
	coopOnly: boolean;
}

export interface ShipBuilderShipLike {
	id: number;
	isStandardShip?: boolean;
	gunSlots: Array<{ size: string }>;
}

export interface CrewPresetState {
	role: CrewRole;
	skills: Array<number | null>;
}

export interface ShipBuildState {
	shipId: number;
	mode: BuildMode;
	guns: Array<number | null>;
	name: string;
	description: string;
	pilotRole: AvatarClass;
	pilotSkills: Array<number | null>;
	crew: [CrewPresetState, CrewPresetState, CrewPresetState];
}

interface CompactCrewPreset {
	r: 'E' | 'G';
	k?: Array<number | null>;
}

interface CompactShipBuild {
	s: number;
	m?: 'E';
	g?: Array<number | null>;
	n?: string;
	d?: string;
	pr?: 'G' | 'E';
	p?: Array<number | null>;
	c?: CompactCrewPreset[];
}

function bytesToBase64Url(bytes: Uint8Array): string {
	let binary = '';
	for (let i = 0; i < bytes.length; i++) {
		binary += String.fromCharCode(bytes[i]);
	}
	return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function base64UrlToBytes(encoded: string): Uint8Array | null {
	if (!encoded || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
	const paddedLength = Math.ceil(encoded.length / 4) * 4;
	const base64 = encoded.replaceAll('-', '+').replaceAll('_', '/').padEnd(paddedLength, '=');
	try {
		const binary = atob(base64);
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i++) {
			bytes[i] = binary.charCodeAt(i);
		}
		return bytes;
	} catch {
		return null;
	}
}

function hasAnyValue(arr: Array<number | null>): boolean {
	return arr.some((item) => item !== null);
}

export function encodeShipBuild(state: ShipBuildState): string {
	const compact: CompactShipBuild = { s: state.shipId };

	if (state.mode === 'pve') {
		compact.m = 'E';
	}
	if (hasAnyValue(state.guns)) {
		compact.g = state.guns;
	}
	const name = state.name.trim().slice(0, MAX_BUILD_NAME_LENGTH);
	if (name) {
		compact.n = name;
	}
	const description = state.description.trim().slice(0, MAX_BUILD_DESCRIPTION_LENGTH);
	if (description) {
		compact.d = description;
	}
	if (state.pilotRole !== 'Pilot') {
		compact.pr = state.pilotRole === 'Gunner' ? 'G' : 'E';
	}
	if (hasAnyValue(state.pilotSkills)) {
		compact.p = state.pilotSkills;
	}

	const isDefaultCrew = state.crew.every(
		(preset, idx) => preset.role === DEFAULT_CREW_ROLES[idx] && !hasAnyValue(preset.skills),
	);
	if (!isDefaultCrew) {
		compact.c = state.crew.map((preset) => {
			const entry: CompactCrewPreset = { r: preset.role === 'Gunner' ? 'G' : 'E' };
			if (hasAnyValue(preset.skills)) {
				entry.k = preset.skills;
			}
			return entry;
		});
	}

	const json = JSON.stringify(compact);
	const bytes = new TextEncoder().encode(json);
	return bytesToBase64Url(bytes);
}

export function decodeShipBuild(
	encoded: string | null | undefined,
): Partial<ShipBuildState> | null {
	if (!encoded || encoded.length > 4096) return null;
	const bytes = base64UrlToBytes(encoded);
	if (!bytes) return null;

	let parsed: unknown;
	try {
		const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
		parsed = JSON.parse(json);
	} catch {
		return null;
	}

	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
	const obj = parsed as Record<string, unknown>;

	const result: Partial<ShipBuildState> = {};

	if (typeof obj.s === 'number' && Number.isInteger(obj.s) && obj.s > 0) {
		result.shipId = obj.s;
	}

	if (obj.m === 'E' || obj.m === 'pve') {
		result.mode = 'pve';
	} else if (obj.m === 'P' || obj.m === 'pvp') {
		result.mode = 'pvp';
	}

	if (Array.isArray(obj.g)) {
		result.guns = obj.g.map((v) =>
			typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null,
		);
	}

	if (typeof obj.n === 'string') {
		result.name = obj.n.slice(0, MAX_BUILD_NAME_LENGTH);
	}

	if (typeof obj.d === 'string') {
		result.description = obj.d.slice(0, MAX_BUILD_DESCRIPTION_LENGTH);
	}

	if (obj.pr === 'G' || obj.pr === 'Gunner') {
		result.pilotRole = 'Gunner';
	} else if (obj.pr === 'E' || obj.pr === 'Engineer') {
		result.pilotRole = 'Engineer';
	} else if (obj.pr === 'P' || obj.pr === 'Pilot') {
		result.pilotRole = 'Pilot';
	}

	if (Array.isArray(obj.p)) {
		result.pilotSkills = obj.p.map((v) =>
			typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null,
		);
	}

	if (Array.isArray(obj.c)) {
		const crew: [CrewPresetState, CrewPresetState, CrewPresetState] = [
			{ role: DEFAULT_CREW_ROLES[0], skills: [] },
			{ role: DEFAULT_CREW_ROLES[1], skills: [] },
			{ role: DEFAULT_CREW_ROLES[2], skills: [] },
		];
		for (let i = 0; i < 3; i++) {
			const raw = obj.c[i];
			if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
			const rec = raw as Record<string, unknown>;
			const role: CrewRole =
				rec.r === 'G' ? 'Gunner' : rec.r === 'E' ? 'Engineer' : DEFAULT_CREW_ROLES[i];
			const skills = Array.isArray(rec.k)
				? rec.k.map((v) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null))
				: [];
			crew[i] = { role, skills };
		}
		result.crew = crew;
	}

	return result;
}

function sanitizeSkillArray(
	rawSkills: Array<number | null> | undefined,
	slotTypes: string[],
	skillsByType: Record<string, ShipBuilderSkill[]>,
): Array<number | null> {
	return slotTypes.map((slotType, idx) => {
		const candidateId = rawSkills?.[idx] ?? null;
		if (candidateId === null) return null;
		const validSkills = skillsByType[slotType] ?? [];
		return validSkills.some((skill) => skill.id === candidateId) ? candidateId : null;
	});
}

export function hasPveSelection(
	guns: Array<number | null>,
	pilotSkills: Array<number | null>,
	crew: CrewPresetState[],
	gunsById: Map<number, ShipBuilderGun>,
	classSkillSlots: Record<AvatarClass, string[]>,
	skillsByType: Record<string, ShipBuilderSkill[]>,
	pilotRole: AvatarClass = 'Pilot',
): boolean {
	for (const gunId of guns) {
		if (gunId !== null && gunsById.get(gunId)?.coopOnly) {
			return true;
		}
	}

	const checkSkills = (skills: Array<number | null>, slotTypes: string[]) => {
		for (let i = 0; i < skills.length; i++) {
			const skillId = skills[i];
			if (skillId === null) continue;
			const slotType = slotTypes[i] ?? '';
			if (slotType.startsWith('Special')) return true;
			const list = skillsByType[slotType] ?? [];
			if (list.some((skill) => skill.id === skillId && skill.coopOnly)) {
				return true;
			}
		}
		return false;
	};

	if (checkSkills(pilotSkills, classSkillSlots[pilotRole] ?? [])) return true;
	for (const preset of crew) {
		if (checkSkills(preset.skills, classSkillSlots[preset.role] ?? [])) return true;
	}
	return false;
}

export function createEmptyCrewPreset(
	role: CrewRole,
	classSkillSlots: Record<AvatarClass, string[]>,
): CrewPresetState {
	return {
		role,
		skills: (classSkillSlots[role] ?? []).map(() => null),
	};
}

export function createDefaultShipBuild(
	ship: ShipBuilderShipLike,
	classSkillSlots: Record<AvatarClass, string[]>,
): ShipBuildState {
	return {
		shipId: ship.id,
		mode: 'pvp',
		guns: ship.gunSlots.map(() => null),
		name: '',
		description: '',
		pilotRole: 'Pilot',
		pilotSkills: (classSkillSlots.Pilot ?? []).map(() => null),
		crew: [
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[0], classSkillSlots),
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[1], classSkillSlots),
			createEmptyCrewPreset(DEFAULT_CREW_ROLES[2], classSkillSlots),
		],
	};
}

export function sanitizeShipBuild(
	decoded: Partial<ShipBuildState> | null | undefined,
	ships: ShipBuilderShipLike[],
	guns: ShipBuilderGun[],
	classSkillSlots: Record<AvatarClass, string[]>,
	skillsByType: Record<string, ShipBuilderSkill[]>,
): ShipBuildState {
	const fallbackShip = ships.find((s) => s.isStandardShip) ?? ships[0];
	const pilotRole: AvatarClass =
		decoded?.pilotRole === 'Gunner' || decoded?.pilotRole === 'Engineer'
			? decoded.pilotRole
			: 'Pilot';
	if (!fallbackShip) {
		return {
			shipId: 0,
			mode: decoded?.mode ?? 'pvp',
			guns: [],
			name: decoded?.name?.slice(0, MAX_BUILD_NAME_LENGTH) ?? '',
			description: decoded?.description?.slice(0, MAX_BUILD_DESCRIPTION_LENGTH) ?? '',
			pilotRole,
			pilotSkills: (classSkillSlots[pilotRole] ?? []).map(() => null),
			crew: [
				createEmptyCrewPreset(DEFAULT_CREW_ROLES[0], classSkillSlots),
				createEmptyCrewPreset(DEFAULT_CREW_ROLES[1], classSkillSlots),
				createEmptyCrewPreset(DEFAULT_CREW_ROLES[2], classSkillSlots),
			],
		};
	}

	const matchedShip =
		decoded?.shipId !== undefined ? ships.find((s) => s.id === decoded.shipId) : undefined;
	const ship = matchedShip ?? fallbackShip;

	const gunsById = new Map(guns.map((g) => [g.id, g]));
	const sanitizedGuns = ship.gunSlots.map((slot, idx) => {
		const candidateId = decoded?.guns?.[idx] ?? null;
		if (candidateId === null) return null;
		const gun = gunsById.get(candidateId);
		return gun && gun.size === slot.size ? gun.id : null;
	});

	const pilotSkills = sanitizeSkillArray(
		decoded?.pilotSkills,
		classSkillSlots[pilotRole] ?? [],
		skillsByType,
	);

	const crew: [CrewPresetState, CrewPresetState, CrewPresetState] = [0, 1, 2].map((i) => {
		const rawPreset = decoded?.crew?.[i];
		const role: CrewRole =
			rawPreset?.role === 'Gunner' || rawPreset?.role === 'Engineer'
				? rawPreset.role
				: DEFAULT_CREW_ROLES[i];
		return {
			role,
			skills: sanitizeSkillArray(rawPreset?.skills, classSkillSlots[role] ?? [], skillsByType),
		};
	}) as [CrewPresetState, CrewPresetState, CrewPresetState];

	const mode: BuildMode =
		decoded?.mode === 'pve'
			? 'pve'
			: decoded?.mode === 'pvp'
				? 'pvp'
				: hasPveSelection(
							sanitizedGuns,
							pilotSkills,
							crew,
							gunsById,
							classSkillSlots,
							skillsByType,
							pilotRole,
					  )
					? 'pve'
					: 'pvp';

	return {
		shipId: ship.id,
		mode,
		guns: sanitizedGuns,
		name: (decoded?.name ?? '').slice(0, MAX_BUILD_NAME_LENGTH),
		description: (decoded?.description ?? '').slice(0, MAX_BUILD_DESCRIPTION_LENGTH),
		pilotRole,
		pilotSkills,
		crew,
	};
}

/**
 * Projects a gun's 3D horizontal yaw sweep `[facingYaw + minYaw, facingYaw + maxYaw]`
 * onto the bow-stern axis for Side View rendering.
 *
 * - `forwardReach`: max `cos(yaw)` in `[0, 1]` (bow direction, 0°).
 * - `aftReach`: max `-cos(yaw)` in `[0, 1]` (stern direction, ±180°).
 */
export function computeSideViewReaches(
	facingYaw: number,
	minYaw: number,
	maxYaw: number,
): { forwardReach: number; aftReach: number } {
	const rawStart = facingYaw + Math.min(minYaw, maxYaw);
	const rawEnd = facingYaw + Math.max(minYaw, maxYaw);
	const sweep = rawEnd - rawStart;

	if (!Number.isFinite(rawStart) || !Number.isFinite(rawEnd)) {
		return { forwardReach: 0, aftReach: 0 };
	}

	if (sweep >= 360) {
		return { forwardReach: 1, aftReach: 1 };
	}

	const toRad = Math.PI / 180;
	let forwardReach = 0;
	let aftReach = 0;

	const considerAngle = (deg: number) => {
		const c = Math.cos(deg * toRad);
		if (c > forwardReach) forwardReach = c;
		if (-c > aftReach) aftReach = -c;
	};

	considerAngle(rawStart);
	considerAngle(rawEnd);

	const firstMultiple = Math.ceil(rawStart / 180) * 180;
	for (let angle = firstMultiple; angle <= rawEnd; angle += 180) {
		considerAngle(angle);
	}

	const clean = (n: number) => (n < 1e-9 ? 0 : Math.min(1, n));
	return { forwardReach: clean(forwardReach), aftReach: clean(aftReach) };
}

export const SAVED_BUILDS_STORAGE_KEY = 'goi-library:ship-builds:v1';
export const SAVED_BUILDS_EXPORT_VERSION = 1;

export interface SavedShipBuild {
	id: string;
	name: string;
	shipId: number;
	mode: BuildMode;
	encoded: string;
	versionId: number | null;
	savedAt: string;
}

interface SavedBuildsExportEnvelope {
	version: number;
	exportedAt: string;
	builds: SavedShipBuild[];
}

function createSavedBuildId(): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return crypto.randomUUID();
	}
	return `build-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeSavedBuild(raw: unknown): SavedShipBuild | null {
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
	const rec = raw as Record<string, unknown>;
	if (typeof rec.encoded !== 'string' || !rec.encoded.trim()) return null;

	const decoded = decodeShipBuild(rec.encoded.trim());
	if (!decoded || typeof decoded.shipId !== 'number' || decoded.shipId <= 0) return null;

	const id =
		typeof rec.id === 'string' && rec.id.trim().length > 0 ? rec.id.trim() : createSavedBuildId();
	const rawName = typeof rec.name === 'string' ? rec.name.trim() : (decoded.name?.trim() ?? '');
	const name = (rawName || `Ship #${decoded.shipId} Build`).slice(0, MAX_BUILD_NAME_LENGTH);
	const mode: BuildMode =
		rec.mode === 'pve' || rec.mode === 'pvp' ? rec.mode : decoded.mode === 'pve' ? 'pve' : 'pvp';
	const versionId =
		typeof rec.versionId === 'number' && Number.isInteger(rec.versionId) && rec.versionId > 0
			? rec.versionId
			: null;
	const parsedDate =
		typeof rec.savedAt === 'string' && !Number.isNaN(Date.parse(rec.savedAt))
			? new Date(rec.savedAt).toISOString()
			: new Date().toISOString();

	return {
		id,
		name,
		shipId: decoded.shipId,
		mode,
		encoded: rec.encoded.trim(),
		versionId,
		savedAt: parsedDate,
	};
}

function sortSavedBuilds(builds: SavedShipBuild[]): SavedShipBuild[] {
	return [...builds].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
}

export function createSavedBuildEntry(
	state: ShipBuildState,
	shipName: string,
	versionId: number | null,
	now = new Date(),
): SavedShipBuild {
	const name = (state.name.trim() || `${shipName} Build`).slice(0, MAX_BUILD_NAME_LENGTH);
	return {
		id: createSavedBuildId(),
		name,
		shipId: state.shipId,
		mode: state.mode,
		encoded: encodeShipBuild(state),
		versionId,
		savedAt: now.toISOString(),
	};
}

export function parseSavedBuildsJson(raw: string | null | undefined): SavedShipBuild[] {
	if (!raw || !raw.trim()) return [];
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return [];
	}

	let candidates: unknown[] = [];
	if (Array.isArray(parsed)) {
		candidates = parsed;
	} else if (parsed && typeof parsed === 'object') {
		const obj = parsed as Record<string, unknown>;
		if (Array.isArray(obj.builds)) {
			candidates = obj.builds;
		} else if (typeof obj.encoded === 'string') {
			candidates = [obj];
		}
	}

	const byId = new Map<string, SavedShipBuild>();
	for (const item of candidates) {
		const normalized = normalizeSavedBuild(item);
		if (!normalized) continue;
		const existing = byId.get(normalized.id);
		if (!existing || Date.parse(normalized.savedAt) >= Date.parse(existing.savedAt)) {
			byId.set(normalized.id, normalized);
		}
	}

	return sortSavedBuilds(Array.from(byId.values()));
}

export function serializeSavedBuildsExport(builds: SavedShipBuild[], now = new Date()): string {
	const payload: SavedBuildsExportEnvelope = {
		version: SAVED_BUILDS_EXPORT_VERSION,
		exportedAt: now.toISOString(),
		builds: sortSavedBuilds(builds),
	};
	return JSON.stringify(payload, null, 2);
}

export function parseBuildsImportText(
	raw: string,
	shipNameById: Map<number, string>,
	now = new Date(),
): { builds: SavedShipBuild[]; error: string | null } {
	const trimmed = raw.trim();
	if (!trimmed) {
		return { builds: [], error: 'Paste exported JSON, a share link, or a build code first.' };
	}

	// 1. Try JSON export (envelope, array, or single saved build object)
	if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
		const parsed = parseSavedBuildsJson(trimmed);
		if (parsed.length > 0) {
			return { builds: parsed, error: null };
		}
		return { builds: [], error: 'No valid builds found in the JSON input.' };
	}

	// 2. Try extracting ?b=... (and optional ?v=...) from a share URL or query string
	let encoded = trimmed;
	let versionId: number | null = null;
	if (trimmed.includes('b=')) {
		try {
			const url =
				trimmed.startsWith('http://') || trimmed.startsWith('https://')
					? new URL(trimmed)
					: new URL(
							trimmed.startsWith('?')
								? `http://localhost/${trimmed}`
								: `http://localhost${trimmed.startsWith('/') ? '' : '/'}${trimmed}`,
						);
			const bParam = url.searchParams.get('b');
			if (bParam) {
				encoded = bParam;
				const vParam = Number(url.searchParams.get('v'));
				if (Number.isInteger(vParam) && vParam > 0) {
					versionId = vParam;
				}
			}
		} catch {
			// Fall through to raw build code parsing
		}
	}

	// 3. Try raw ?b= base64url code
	const decoded = decodeShipBuild(encoded);
	if (!decoded || typeof decoded.shipId !== 'number' || decoded.shipId <= 0) {
		return {
			builds: [],
			error:
				'Could not parse input. Provide exported JSON, a Ship Builder link, or a valid build code.',
		};
	}

	const fallbackShipName = shipNameById.get(decoded.shipId) ?? `Ship #${decoded.shipId}`;
	const name = (decoded.name?.trim() || `${fallbackShipName} Build`).slice(
		0,
		MAX_BUILD_NAME_LENGTH,
	);
	return {
		builds: [
			{
				id: createSavedBuildId(),
				name,
				shipId: decoded.shipId,
				mode: decoded.mode === 'pve' ? 'pve' : 'pvp',
				encoded,
				versionId,
				savedAt: now.toISOString(),
			},
		],
		error: null,
	};
}

export function mergeSavedBuilds(
	existing: SavedShipBuild[],
	incoming: SavedShipBuild[],
): { merged: SavedShipBuild[]; added: number; updated: number } {
	const byId = new Map<string, SavedShipBuild>();
	for (const item of existing) {
		byId.set(item.id, item);
	}

	let added = 0;
	let updated = 0;
	for (const item of incoming) {
		if (byId.has(item.id)) {
			updated++;
		} else {
			added++;
		}
		byId.set(item.id, item);
	}

	return {
		merged: sortSavedBuilds(Array.from(byId.values())),
		added,
		updated,
	};
}
