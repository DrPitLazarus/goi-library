// src/lib/damage-calculator.ts
var DAMAGE_TYPE_ORDER = [
	"FIRE",
	"HOOK",
	"LIGHTNING",
	"PIERCING",
	"EXPLOSIVE",
	"IMPACT"
];
var TARGET_TYPE_ORDER = [
	"balloon",
	"hull",
	"armor",
	"components"
];
var DAMAGE_TYPE_LABELS = {
	FIRE: "Fire",
	HOOK: "Flechette",
	LIGHTNING: "Shatter",
	PIERCING: "Piercing",
	EXPLOSIVE: "Explosive",
	IMPACT: "Impact"
};
var TARGET_TYPE_LABELS = {
	balloon: "Balloon",
	hull: "Hull",
	armor: "Armor",
	components: "Components"
};
var DAMAGE_MULTIPLIERS = {
	FIRE: {
		balloon: 1.5,
		hull: 1.3,
		armor: .8,
		components: .25
	},
	HOOK: {
		balloon: 1.8,
		hull: .2,
		armor: .25,
		components: 0
	},
	LIGHTNING: {
		balloon: .2,
		hull: .1,
		armor: .2,
		components: 2
	},
	PIERCING: {
		balloon: .2,
		hull: .2,
		armor: 1.5,
		components: .2
	},
	EXPLOSIVE: {
		balloon: .25,
		hull: 1.4,
		armor: .3,
		components: .3
	},
	IMPACT: {
		balloon: 1.8,
		hull: 1.5,
		armor: .8,
		components: .6
	}
};
function getEffectiveTargets(dmgType) {
	return TARGET_TYPE_ORDER.map((target) => ({
		target,
		label: TARGET_TYPE_LABELS[target],
		multiplier: DAMAGE_MULTIPLIERS[dmgType][target]
	})).filter((entry) => entry.multiplier > 1).sort((a, b) => b.multiplier - a.multiplier);
}
var COMPONENT_HP_REFERENCE = [
	{
		name: "Balloon",
		hp: 1200,
		note: "912 HP, 24% DR"
	},
	{
		name: "Light Gun",
		hp: 200
	},
	{
		name: "Heavy Gun",
		hp: 425
	},
	{
		name: "Light Engine",
		hp: 300
	},
	{
		name: "Heavy Engine",
		hp: 525
	}
];
function normalizeDamageType(raw) {
	if (!raw) return null;
	const normalized = raw.trim().toUpperCase();
	if (normalized in DAMAGE_MULTIPLIERS) return normalized;
	return null;
}
function zeroDamageByTarget() {
	return {
		raw: 0,
		balloon: 0,
		hull: 0,
		armor: 0,
		components: 0
	};
}
function scaleDamageByTarget(base, factor) {
	return {
		raw: base.raw * factor,
		balloon: base.balloon * factor,
		hull: base.hull * factor,
		armor: base.armor * factor,
		components: base.components * factor
	};
}
function sumDamageByTarget(a, b) {
	return {
		raw: a.raw + b.raw,
		balloon: a.balloon + b.balloon,
		hull: a.hull + b.hull,
		armor: a.armor + b.armor,
		components: a.components + b.components
	};
}
function sumDamageMetrics(a, b) {
	return {
		perShot: sumDamageByTarget(a.perShot, b.perShot),
		perClip: sumDamageByTarget(a.perClip, b.perClip),
		dps: sumDamageByTarget(a.dps, b.dps),
		dpsWithReload: sumDamageByTarget(a.dpsWithReload, b.dpsWithReload)
	};
}
function computeDamageMetrics(amount, dmgType, clipSize, clipFireTime, cycleTime) {
	const perShot = zeroDamageByTarget();
	if (amount > 0) {
		perShot.raw = amount;
		if (dmgType) for (const target of TARGET_TYPE_ORDER) perShot[target] = amount * DAMAGE_MULTIPLIERS[dmgType][target];
	}
	const perClip = scaleDamageByTarget(perShot, clipSize);
	return {
		perShot,
		perClip,
		dps: clipFireTime > 0 ? scaleDamageByTarget(perClip, 1 / clipFireTime) : zeroDamageByTarget(),
		dpsWithReload: cycleTime > 0 ? scaleDamageByTarget(perClip, 1 / cycleTime) : zeroDamageByTarget()
	};
}
/**
* Computes per-shot, per-clip, burst DPS, and sustained DPS (including reload)
* separately for primary (direct) damage, AoE (burst) damage, and combined total.
*/
function calculateGunDamage(gun, ammo, options = {}) {
	const buffMod = options.buffEnabled ? 1.1 : 1;
	const modifyDamage = ammo?.modifyDamage ?? 0;
	const modifyPrimaryDamage = ammo?.modifyPrimaryDamage ?? 0;
	const modifySecondaryDamage = ammo?.modifySecondaryDamage ?? 0;
	const modifyAmmoCount = ammo?.modifyAmmoCount ?? 0;
	const modifyRateOfFire = ammo?.modifyRateOfFire ?? 0;
	const modifyReloadTime = ammo?.modifyReloadTime ?? 0;
	const projSpeedMult = Math.max(.01, 1 + (ammo?.modifyProjectileSpeed ?? 0));
	const lifetimeMult = Math.max(.01, 1 + (ammo?.modifyLifetime ?? 0));
	const armingMult = Math.max(0, 1 + (ammo?.modifyArmingTime ?? 0));
	const aoeMult = Math.max(0, 1 + (ammo?.modifyAreaOfEffect ?? 0));
	const rofMult = Math.max(.01, 1 + modifyRateOfFire);
	const cooldownTime = gun.cooldownTime > 0 ? gun.cooldownTime / rofMult : 0;
	const rateOfFire = cooldownTime > 0 ? 1 / cooldownTime : 0;
	const warmupTime = Math.max(0, gun.chargeUpTime);
	const clipSize = Math.max(1, Math.round(gun.clipSize * (1 + modifyAmmoCount)));
	const reloadSpeedMult = Math.max(.01, 1 + modifyReloadTime) * buffMod;
	const reloadTime = Math.max(0, gun.reloadTime / reloadSpeedMult);
	const clipFireTime = Math.max((clipSize - 1) * cooldownTime, 1) + warmupTime;
	const cycleTime = clipFireTime + reloadTime;
	const effectiveRange = Math.max(0, gun.range * projSpeedMult * lifetimeMult);
	const effectiveMuzzleSpeed = Math.max(0, gun.muzzleSpeed * projSpeedMult);
	const armingDistance = Math.max(0, effectiveMuzzleSpeed * gun.armingDelay * armingMult);
	const effectiveAoeRadius = Math.max(0, gun.aoeRadius * aoeMult);
	let falloffStartDistance = 0;
	let distanceModifier = 1;
	if (gun.damageFalloff > 0 && effectiveMuzzleSpeed > 0) {
		falloffStartDistance = gun.damageFalloffStart * effectiveMuzzleSpeed;
		const targetDistance = options.targetDistance ?? falloffStartDistance;
		const falloffPerMeter = gun.damageFalloff / effectiveMuzzleSpeed;
		const overIdealRange = Math.max(0, targetDistance - falloffStartDistance);
		distanceModifier = Math.max(0, 1 - falloffPerMeter * overIdealRange);
	}
	let chargeupModifier = 1;
	if (gun.damageAcceleration > 0 && gun.maxDamageModifier > 0) {
		const timeToMaxCharge = gun.maxDamageModifier / gun.damageAcceleration;
		const rampingTime = Math.max(0, Math.min(clipFireTime - warmupTime, timeToMaxCharge));
		const stableDamage = Math.max(0, clipFireTime - rampingTime - warmupTime) * gun.maxDamageModifier;
		const rampingDamage = rampingTime * rampingTime * gun.damageAcceleration / 2;
		chargeupModifier = clipFireTime > 0 ? (stableDamage + rampingDamage) / clipFireTime : 1;
	}
	const baseDirect = gun.directAmountPerProjectile * gun.projectilesPerShot;
	const baseBurst = gun.burstAmountPerProjectile * gun.projectilesPerShot;
	const directMult = (1 + modifyDamage) * (1 + modifyPrimaryDamage);
	const burstMult = (1 + modifyDamage) * (1 + modifySecondaryDamage);
	const combinedMod = buffMod * distanceModifier * chargeupModifier;
	const directDamage = baseDirect * directMult * combinedMod;
	const burstDamage = baseBurst * burstMult * combinedMod;
	const primary = computeDamageMetrics(directDamage, gun.directType, clipSize, clipFireTime, cycleTime);
	const aoe = computeDamageMetrics(burstDamage, gun.burstType, clipSize, clipFireTime, cycleTime);
	const total = sumDamageMetrics(primary, aoe);
	return {
		directDamage,
		burstDamage,
		clipSize,
		rateOfFire,
		cooldownTime,
		reloadTime,
		warmupTime,
		clipFireTime,
		cycleTime,
		effectiveRange,
		effectiveMuzzleSpeed,
		armingDistance,
		effectiveAoeRadius,
		falloffStartDistance,
		distanceModifier,
		chargeupModifier,
		buffModifier: buffMod,
		primary,
		aoe,
		total
	};
}
/**
* Returns the percentage difference of `current` vs `baseline`, or `null` when
* `baseline` is 0 and `current` is non-zero.
*/
function percentDelta(current, baseline) {
	if (baseline === 0) return current === 0 ? 0 : null;
	return (current - baseline) / baseline * 100;
}
export { TARGET_TYPE_LABELS as a, getEffectiveTargets as c, DAMAGE_TYPE_ORDER as i, normalizeDamageType as l, DAMAGE_MULTIPLIERS as n, TARGET_TYPE_ORDER as o, DAMAGE_TYPE_LABELS as r, calculateGunDamage as s, COMPONENT_HP_REFERENCE as t, percentDelta as u };

//# sourceMappingURL=damage-calculator.js.map