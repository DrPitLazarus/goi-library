import { describe, expect, it } from 'vitest';
import {
	calculateGunDamage,
	getEffectiveTargets,
	normalizeDamageType,
	percentDelta,
	type CalculatorAmmo,
	type CalculatorGun,
} from './damage-calculator.ts';

function makeGun(overrides: Partial<CalculatorGun> = {}): CalculatorGun {
	return {
		id: 1,
		name: 'test_gun',
		nameEn: 'Test Gun',
		descriptionEn: '',
		size: 'SMALL',
		gameType: 'Skirmish',
		isPlayerGun: true,
		clipSize: 5,
		cooldownTime: 1,
		reloadTime: 4,
		range: 600,
		projectilesPerShot: 1,
		projectileNote: null,
		directType: 'PIERCING',
		directAmountPerProjectile: 100,
		burstType: null,
		burstAmountPerProjectile: 0,
		muzzleSpeed: 300,
		armingDelay: 0,
		aoeRadius: 0,
		chargeUpTime: 0,
		damageFalloffStart: 0,
		damageFalloff: 0,
		damageAcceleration: 0,
		maxDamageModifier: 0,
		...overrides,
	};
}

function makeAmmo(overrides: Partial<CalculatorAmmo> = {}): CalculatorAmmo {
	return {
		activationId: 10,
		name: 'test_ammo',
		nameEn: 'Test Ammo',
		descriptionEn: '',
		modifyDamage: 0,
		modifyPrimaryDamage: 0,
		modifySecondaryDamage: 0,
		modifyAmmoCount: 0,
		modifyRateOfFire: 0,
		modifyReloadTime: 0,
		modifyProjectileSpeed: 0,
		modifyLifetime: 0,
		modifyArmingTime: 0,
		modifyAreaOfEffect: 0,
		extraEffects: [],
		...overrides,
	};
}

describe('normalizeDamageType', () => {
	it('normalizes valid types case-insensitively with trimming', () => {
		expect(normalizeDamageType(' piercing ')).toBe('PIERCING');
		expect(normalizeDamageType('explosive')).toBe('EXPLOSIVE');
		expect(normalizeDamageType('FIRE')).toBe('FIRE');
	});

	it('returns null for invalid or empty input', () => {
		expect(normalizeDamageType(null)).toBeNull();
		expect(normalizeDamageType(undefined)).toBeNull();
		expect(normalizeDamageType('')).toBeNull();
		expect(normalizeDamageType('UNKNOWN')).toBeNull();
	});
});

describe('getEffectiveTargets', () => {
	it('returns targets with multiplier > 1 sorted descending', () => {
		expect(getEffectiveTargets('FIRE')).toEqual([
			{ target: 'balloon', label: 'Balloon', multiplier: 1.5 },
			{ target: 'hull', label: 'Hull', multiplier: 1.3 },
		]);
		expect(getEffectiveTargets('PIERCING')).toEqual([
			{ target: 'armor', label: 'Armor', multiplier: 1.5 },
		]);
	});
});

describe('calculateGunDamage', () => {
	it('computes base clip time, cycle time, and target multipliers', () => {
		const result = calculateGunDamage(makeGun());
		expect(result.clipSize).toBe(5);
		expect(result.clipFireTime).toBe(4);
		expect(result.cycleTime).toBe(8);
		expect(result.primary.perShot.raw).toBe(100);
		expect(result.primary.perShot.armor).toBe(150);
		expect(result.primary.perClip.armor).toBe(750);
		expect(result.primary.dps.armor).toBeCloseTo(187.5);
		expect(result.primary.dpsWithReload.armor).toBeCloseTo(93.75);
		expect(result.total.perShot.armor).toBe(150);
	});

	it('applies buff modifier and ammo modifiers', () => {
		const ammo = makeAmmo({
			modifyDamage: 0.2,
			modifyAmmoCount: 0.4,
			modifyRateOfFire: 0.25,
			modifyReloadTime: 0.2,
		});
		const result = calculateGunDamage(makeGun(), ammo, { buffEnabled: true });
		expect(result.buffModifier).toBe(1.1);
		expect(result.clipSize).toBe(7);
		expect(result.directDamage).toBeCloseTo(132);
		expect(result.cooldownTime).toBeCloseTo(0.8);
		expect(result.reloadTime).toBeCloseTo(4 / (1.2 * 1.1));
	});

	it('applies distance falloff past falloff start', () => {
		const gun = makeGun({
			muzzleSpeed: 200,
			damageFalloffStart: 1,
			damageFalloff: 0.5,
		});
		const result = calculateGunDamage(gun, null, { targetDistance: 400 });
		expect(result.falloffStartDistance).toBe(200);
		expect(result.distanceModifier).toBeCloseTo(0.5);
		expect(result.directDamage).toBeCloseTo(50);
	});
});

describe('percentDelta', () => {
	it('computes relative percentage change and handles zero baseline', () => {
		expect(percentDelta(120, 100)).toBeCloseTo(20);
		expect(percentDelta(80, 100)).toBeCloseTo(-20);
		expect(percentDelta(0, 0)).toBe(0);
		expect(percentDelta(10, 0)).toBeNull();
	});
});
