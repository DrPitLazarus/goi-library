export type CrewRole = 'Engineer' | 'Gunner';
export type AvatarClass = 'Pilot' | CrewRole;
export type BuildMode = 'pvp' | 'pve';

export const MAX_BUILD_NAME_LENGTH = 80;
export const MAX_BUILD_DESCRIPTION_LENGTH = 280;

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

export function decodeShipBuild(encoded: string | null | undefined): Partial<ShipBuildState> | null {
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
			const role: CrewRole = rec.r === 'G' ? 'Gunner' : rec.r === 'E' ? 'Engineer' : DEFAULT_CREW_ROLES[i];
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

	if (checkSkills(pilotSkills, classSkillSlots.Pilot ?? [])) return true;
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
	if (!fallbackShip) {
		return {
			shipId: 0,
			mode: decoded?.mode ?? 'pvp',
			guns: [],
			name: decoded?.name?.slice(0, MAX_BUILD_NAME_LENGTH) ?? '',
			description: decoded?.description?.slice(0, MAX_BUILD_DESCRIPTION_LENGTH) ?? '',
			pilotSkills: (classSkillSlots.Pilot ?? []).map(() => null),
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
		classSkillSlots.Pilot ?? [],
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
				: hasPveSelection(sanitizedGuns, pilotSkills, crew, gunsById, classSkillSlots, skillsByType)
					? 'pve'
					: 'pvp';

	return {
		shipId: ship.id,
		mode,
		guns: sanitizedGuns,
		name: (decoded?.name ?? '').slice(0, MAX_BUILD_NAME_LENGTH),
		description: (decoded?.description ?? '').slice(0, MAX_BUILD_DESCRIPTION_LENGTH),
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
