import { describe, expect, it } from 'vitest';
import {
	computeSideViewReaches,
	decodeShipBuild,
	DEFAULT_CLASS_SKILL_SLOTS,
	encodeShipBuild,
	formatGunSize,
	sanitizeShipBuild,
	sortSkillSlots,
	type ShipBuilderGun,
	type ShipBuilderShipLike,
	type ShipBuilderSkill,
	type ShipBuildState,
} from './ship-builder.ts';

const MOCK_SHIPS: ShipBuilderShipLike[] = [
	{
		id: 11,
		isStandardShip: true,
		gunSlots: [{ size: 'MEDIUM' }, { size: 'SMALL' }, { size: 'SMALL' }],
	},
	{
		id: 16,
		isStandardShip: true,
		gunSlots: [{ size: 'SMALL' }, { size: 'SMALL' }, { size: 'SMALL' }, { size: 'SMALL' }],
	},
];

const MOCK_GUNS: ShipBuilderGun[] = [
	{
		id: 171,
		name: 'Gatling Gun',
		nameEn: 'Whirlwind Light Gatling Gun',
		size: 'SMALL',
		range: 405,
		minYaw: -50,
		maxYaw: 50,
		minPitch: -25,
		maxPitch: 50,
		maxHealth: 200,
		clipSize: 75,
		cooldownTime: 0.14,
		reloadTime: 5,
		directType: 'PIERCING',
		directAmount: 7.5,
		burstType: 'EXPLOSIVE',
		burstAmount: 10,
		coopOnly: false,
	},
	{
		id: 203,
		name: 'Saja Hwacha',
		nameEn: 'Manticore Heavy Hwacha',
		size: 'MEDIUM',
		range: 750,
		minYaw: -45,
		maxYaw: 45,
		minPitch: -20,
		maxPitch: 35,
		maxHealth: 400,
		clipSize: 20,
		cooldownTime: 0.1,
		reloadTime: 14,
		directType: 'SHATTER',
		directAmount: 15,
		burstType: 'EXPLOSIVE',
		burstAmount: 50,
		coopOnly: false,
	},
	{
		id: 1660,
		name: 'Detonator',
		nameEn: 'Roaring Tiger Heavy Detonator',
		size: 'MEDIUM',
		range: 850,
		minYaw: -40,
		maxYaw: 40,
		minPitch: -20,
		maxPitch: 35,
		maxHealth: 400,
		clipSize: 12,
		cooldownTime: 0.5,
		reloadTime: 10,
		directType: 'EXPLOSIVE',
		directAmount: 40,
		burstType: 'EXPLOSIVE',
		burstAmount: 80,
		coopOnly: true,
	},
];

const MOCK_SKILLS_BY_TYPE: Record<string, ShipBuilderSkill[]> = {
	Helm: [{ id: 10, name: 'kerosene', nameEn: 'Kerosene', type: 'Helm', coopOnly: false }],
	Gun: [{ id: 20, name: 'greased', nameEn: 'Greased Rounds', type: 'Gun', coopOnly: false }],
	Repair: [
		{ id: 0, name: 'pipe_wrench', nameEn: 'Pipe Wrench', type: 'Repair', coopOnly: false },
		{ id: 3, name: 'mallet', nameEn: 'Rubber Mallet', type: 'Repair', coopOnly: false },
	],
	SpecialPilot: [
		{ id: 50, name: 'pilot_ram', nameEn: 'Oversurge Ram', type: 'SpecialPilot', coopOnly: true },
	],
	SpecialGunner: [
		{ id: 58, name: 'gunner_power', nameEn: 'Cataclysm Rounds', type: 'SpecialGunner', coopOnly: true },
	],
	SpecialEngineer: [
		{ id: 62, name: 'engineer_rebuild', nameEn: 'Mechanized Rebuild', type: 'SpecialEngineer', coopOnly: true },
	],
};

describe('ship-builder URL codec', () => {
	it('round-trips a full build including Unicode text', () => {
		const build: ShipBuildState = {
			shipId: 11,
			mode: 'pve',
			guns: [203, 171, null],
			name: 'Brawler ★ Goldfish — 炎',
			description: 'Close-range armor shred & Hwacha volley 🚀',
			pilotSkills: [10, null, null, 20, 3, 50],
			crew: [
				{ role: 'Engineer', skills: [10, 20, 3, null, null, 62] },
				{ role: 'Gunner', skills: [10, 20, null, null, 3, null, 58] },
				{ role: 'Engineer', skills: [null, null, 3, null, null, null] },
			],
		};

		const encoded = encodeShipBuild(build);
		expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);

		const decoded = decodeShipBuild(encoded);
		expect(decoded).toEqual(build);
	});

	it('preserves skill activation ID 0 (Pipe Wrench) across encode, decode, and sanitize', () => {
		const build: ShipBuildState = {
			shipId: 11,
			mode: 'pvp',
			guns: [null, null, null],
			name: '',
			description: '',
			pilotSkills: [null, null, null, null, 0, null],
			crew: [
				{ role: 'Engineer', skills: [null, null, 0, null, null, null] },
				{ role: 'Gunner', skills: [null, null, null, null, 0, null, null] },
				{ role: 'Engineer', skills: [null, null, null, null, null, null] },
			],
		};

		const decoded = decodeShipBuild(encodeShipBuild(build));
		expect(decoded).not.toBeNull();
		const sanitized = sanitizeShipBuild(
			decoded,
			MOCK_SHIPS,
			MOCK_GUNS,
			DEFAULT_CLASS_SKILL_SLOTS,
			MOCK_SKILLS_BY_TYPE,
		);

		expect(sanitized.pilotSkills[4]).toBe(0);
		expect(sanitized.crew[0].skills[2]).toBe(0);
		expect(sanitized.crew[1].skills[4]).toBe(0);
	});

	it('returns null for malformed base64url strings', () => {
		expect(decodeShipBuild('')).toBeNull();
		expect(decodeShipBuild('!!!invalid!!!')).toBeNull();
		expect(decodeShipBuild('eyJub3QiOiJhIHZhbGlkIGJ1aWxk')).toBeNull();
		expect(decodeShipBuild(btoa('not-json').replaceAll('=', ''))).toBeNull();
	});

	it('omits empty defaults for compact links', () => {
		const encoded = encodeShipBuild({
			shipId: 11,
			mode: 'pvp',
			guns: [null, null, null],
			name: '',
			description: '',
			pilotSkills: [null, null, null, null, null, null],
			crew: [
				{ role: 'Gunner', skills: [null, null, null, null, null, null, null] },
				{ role: 'Engineer', skills: [null, null, null, null, null, null] },
				{ role: 'Engineer', skills: [null, null, null, null, null, null] },
			],
		});
		expect(encoded.length).toBeLessThan(16);
		expect(decodeShipBuild(encoded)).toEqual({ shipId: 11 });
	});
});

describe('sanitizeShipBuild', () => {
	it('auto-detects PvE mode when decoded mode is omitted and PvE gun or skill is selected', () => {
		const withPveGun = sanitizeShipBuild(
			{ shipId: 11, guns: [1660, null, null] },
			MOCK_SHIPS,
			MOCK_GUNS,
			DEFAULT_CLASS_SKILL_SLOTS,
			MOCK_SKILLS_BY_TYPE,
		);
		expect(withPveGun.mode).toBe('pve');

		const withPveSkill = sanitizeShipBuild(
			{ shipId: 11, pilotSkills: [null, null, null, null, null, 50] },
			MOCK_SHIPS,
			MOCK_GUNS,
			DEFAULT_CLASS_SKILL_SLOTS,
			MOCK_SKILLS_BY_TYPE,
		);
		expect(withPveSkill.mode).toBe('pve');

		const pvpOnly = sanitizeShipBuild(
			{ shipId: 11, guns: [203, 171, null] },
			MOCK_SHIPS,
			MOCK_GUNS,
			DEFAULT_CLASS_SKILL_SLOTS,
			MOCK_SKILLS_BY_TYPE,
		);
		expect(pvpOnly.mode).toBe('pvp');
	});

	it('falls back to first standard ship and drops mismatched gun sizes and skill types', () => {
		const sanitized = sanitizeShipBuild(
			{
				shipId: 9999,
				guns: [171, 203, 171], // slot 0 expects MEDIUM, slot 1 expects SMALL
				name: 'a'.repeat(200),
				description: 'b'.repeat(500),
				pilotSkills: [20, 10, null, 20, 3, 58], // slot 0 expects Helm (not Gun=20), slot 5 expects SpecialPilot (not SpecialGunner=58)
				crew: [
					{ role: 'Engineer', skills: [10, 20, 3, 999, null, 62] },
					{ role: 'Gunner', skills: [10, 20, 3, null, 3, 3, 58] },
					{ role: 'Engineer', skills: [null, null, 3, null, null, 50] },
				],
			},
			MOCK_SHIPS,
			MOCK_GUNS,
			DEFAULT_CLASS_SKILL_SLOTS,
			MOCK_SKILLS_BY_TYPE,
		);

		expect(sanitized.shipId).toBe(11);
		expect(sanitized.guns).toEqual([null, null, 171]);
		expect(sanitized.name).toHaveLength(80);
		expect(sanitized.description).toHaveLength(280);
		expect(sanitized.pilotSkills).toEqual([null, 10, null, 20, 3, null]);
		expect(sanitized.crew[0].skills).toEqual([10, 20, 3, null, null, 62]);
		expect(sanitized.crew[1].skills).toEqual([10, 20, null, null, 3, 3, 58]);
		expect(sanitized.crew[2].skills).toEqual([null, null, 3, null, null, null]);
	});
});

describe('computeSideViewReaches', () => {
	it('handles bow-facing guns', () => {
		const reach = computeSideViewReaches(0, -45, 45);
		expect(reach.forwardReach).toBeCloseTo(1, 5);
		expect(reach.aftReach).toBe(0);
	});

	it('handles stern-facing guns', () => {
		const reach = computeSideViewReaches(180, -45, 45);
		expect(reach.forwardReach).toBe(0);
		expect(reach.aftReach).toBeCloseTo(1, 5);
	});

	it('handles broadside guns symmetrically', () => {
		const reach = computeSideViewReaches(90, -50, 50);
		expect(reach.forwardReach).toBeCloseTo(Math.sin((50 * Math.PI) / 180), 5);
		expect(reach.aftReach).toBeCloseTo(Math.sin((50 * Math.PI) / 180), 5);
	});

	it('handles 360 degree turrets', () => {
		const reach = computeSideViewReaches(0, -180, 180);
		expect(reach.forwardReach).toBe(1);
		expect(reach.aftReach).toBe(1);
	});
});

describe('formatGunSize', () => {
	it('maps SMALL to Light and MEDIUM to Heavy', () => {
		expect(formatGunSize('SMALL')).toBe('Light');
		expect(formatGunSize('MEDIUM')).toBe('Heavy');
		expect(formatGunSize('LARGE')).toBe('LARGE');
	});
});

describe('sortSkillSlots', () => {
	it('orders slots as Helm, Gun, Repair, Special*', () => {
		expect(
			sortSkillSlots(['Repair', 'Repair', 'Repair', 'Helm', 'Gun', 'SpecialEngineer']),
		).toEqual(['Helm', 'Gun', 'Repair', 'Repair', 'Repair', 'SpecialEngineer']);

		expect(
			sortSkillSlots(['Gun', 'Gun', 'Gun', 'Helm', 'Repair', 'SpecialGunner', 'Repair']),
		).toEqual(['Helm', 'Gun', 'Gun', 'Gun', 'Repair', 'Repair', 'SpecialGunner']);
	});
});
