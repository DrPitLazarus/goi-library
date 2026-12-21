import { describe, expect, it } from 'vitest';
import type { ShipBuilderGun, ShipBuildState } from '#lib/ship-builder.ts';
import type { ShipModelView } from './server-config/ship-models.ts';
import {
	buildShipBuilderOgSvg,
	downsampleRgbaArea,
	OG_HEIGHT,
	OG_WIDTH,
} from './ship-builder-og.ts';

const MOCK_SHIP: ShipModelView = {
	id: 11,
	name: 'small_warship',
	nameEn: 'Goldfish',
	descriptionEn: 'Fast warship.',
	difficulty: 'Hard',
	coopOnly: false,
	isPlayerShip: true,
	crewLimit: 4,
	maxAltitude: 500,
	extentsX: 10,
	extentsY: 20,
	extentsZ: 18,
	massTonnes: 150,
	topSpeed: 42.1,
	acceleration: 3.6,
	turnSpeed: 14,
	turnAcceleration: 13,
	verticalSpeed: 17,
	verticalAcceleration: 3.25,
	hullHealth: 900,
	armorHealth: 431,
	balloonHealth: 1200,
	rebuildRequired: 31,
	engines: [],
	gunSlots: [
		{
			slot: 'gun-slot-1',
			size: 'MEDIUM',
			facingYaw: 0,
			positionX: 0,
			positionY: 0,
			positionZ: 10,
			damageResistance: 0,
		},
		{
			slot: 'gun-slot-2',
			size: 'SMALL',
			facingYaw: 90,
			positionX: 5,
			positionY: 0,
			positionZ: 0,
			damageResistance: 0,
		},
	],
	defaultGunLoadouts: [],
	guns: [],
	parts: [],
};

const MOCK_GUNS: ShipBuilderGun[] = [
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
		directType: 'shatter',
		directAmount: 15,
		burstType: 'explosive',
		burstAmount: 50,
		coopOnly: false,
	},
];

describe('buildShipBuilderOgSvg', () => {
	it('renders Layout C with PvE Team Blue theme, single-line title, 2-line description, large ship portrait without label, gun row, and compact crew rows', () => {
		const build: ShipBuildState = {
			shipId: 11,
			mode: 'pve',
			guns: [203, null],
			name: 'A < B & "C"',
			description:
				'Close-range <brawl> & volley with enough characters to wrap cleanly onto a second description line.',
			pilotRole: 'Pilot',
			pilotSkills: [10, null, null, null, null, null],
			crew: [
				{ role: 'Gunner', skills: [20, null, null, null, null, null, null] },
				{ role: 'Engineer', skills: [0, null, null, null, null, null] },
				{ role: 'Engineer', skills: [3, null, null, null, null, null] },
			],
		};

		const svg = buildShipBuilderOgSvg({
			ship: MOCK_SHIP,
			build,
			guns: MOCK_GUNS,
			versionId: 5,
			icons: {
				ship: 'data:image/png;base64,SHIP',
				guns: { 203: 'data:image/png;base64,GUN203' },
				skills: {
					0: 'data:image/png;base64,SKILL0',
					3: 'data:image/png;base64,SKILL3',
					10: 'data:image/png;base64,SKILL10',
					20: 'data:image/png;base64,SKILL20',
				},
			},
		});

		expect(svg).toContain(`width="${OG_WIDTH}"`);
		expect(svg).toContain(`height="${OG_HEIGHT}"`);
		expect(svg).toContain('>PvE<');
		expect(svg).toContain('#2F617F');
		expect(svg).not.toContain('width="12" height="590"');
		expect(svg).toContain('>GOLDFISH<');
		expect(svg).not.toContain('>Goldfish<');
		expect(svg).toContain('A &lt; B &amp; &quot;C&quot;');
		expect(svg).toContain('Close-range &lt;brawl&gt; &amp; volley');
		expect(svg).toContain('y="172"');
		expect(svg).toContain('y="196"');
		expect(svg).toContain('width="180" height="180"');
		expect(svg).not.toContain('Speed 42.1');
		expect(svg).not.toContain('Hull 900');
		expect(svg).not.toContain('Armor 431');
		expect(svg).toContain('data:image/png;base64,SHIP');
		expect(svg).toContain('data:image/png;base64,GUN203');
		expect(svg).toContain('data:image/png;base64,SKILL0');
		expect(svg).toContain('data:image/png;base64,SKILL10');
		expect(svg).toContain('data:image/png;base64,SKILL20');
		expect(svg).toContain('CREW RECOMMENDATIONS');
		expect(svg).toContain('GUNS OF ICARUS LIBRARY - SHIP BUILDER');
		expect(svg).toContain('>Captain<');
		expect(svg).not.toContain('>Pilot<');
		expect(svg).toContain('>Gunner 1<');
		expect(svg).toContain('>Engineer 2<');
		expect(svg).toContain('>Engineer 3<');
		expect(svg).toContain('v5 · 750m');
		expect(svg).toContain('<path d="M ');
		expect(svg).toContain('<polygon points="');
	});

	it('renders PvP Team Red theme and falls back cleanly when build name and icons are missing', () => {
		const build: ShipBuildState = {
			shipId: 11,
			mode: 'pvp',
			guns: [null, null],
			name: '',
			description: '',
			pilotRole: 'Engineer',
			pilotSkills: [null, null, null, null, null, null],
			crew: [
				{ role: 'Gunner', skills: [null, null, null, null, null, null, null] },
				{ role: 'Engineer', skills: [null, null, null, null, null, null] },
				{ role: 'Engineer', skills: [null, null, null, null, null, null] },
			],
		};

		const svg = buildShipBuilderOgSvg({
			ship: MOCK_SHIP,
			build,
			guns: [],
		});

		expect(svg).toContain('>PvP<');
		expect(svg).toContain('#743535');
		expect(svg).toContain('>Captain<');
		expect(svg).toContain('>Engineer<');
		expect(svg).toContain('Goldfish Build');
		expect(svg).toContain('>1,000m<');
		expect(svg).not.toContain('<script');
	});
});

describe('downsampleRgbaArea', () => {
	it('smoothly averages thin white lines and preserves premultiplied alpha', () => {
		// 4x4 image: row 0 is opaque white, rows 1-3 are opaque black
		const src = new Uint8Array(4 * 4 * 4);
		for (let y = 0; y < 4; y++) {
			for (let x = 0; x < 4; x++) {
				const idx = (y * 4 + x) * 4;
				const v = y === 0 ? 255 : 0;
				src[idx] = v;
				src[idx + 1] = v;
				src[idx + 2] = v;
				src[idx + 3] = 255;
			}
		}

		// Downsample to 2x2: top row averages row 0 (255) & row 1 (0) -> ~128; bottom row -> 0
		const dst = downsampleRgbaArea(src, 4, 4, 2, 2);
		expect(dst[0]).toBe(128);
		expect(dst[1]).toBe(128);
		expect(dst[2]).toBe(128);
		expect(dst[3]).toBe(255);
		expect(dst[(1 * 2 + 0) * 4]).toBe(0);
		expect(dst[(1 * 2 + 0) * 4 + 3]).toBe(255);

		// Premultiplied alpha: 1 opaque white pixel + 1 transparent black pixel -> opaque white at 50% alpha
		const alphaSrc = new Uint8Array([255, 255, 255, 255, 0, 0, 0, 0]);
		const alphaDst = downsampleRgbaArea(alphaSrc, 2, 1, 1, 1);
		expect(Array.from(alphaDst)).toEqual([255, 255, 255, 128]);
	});
});
