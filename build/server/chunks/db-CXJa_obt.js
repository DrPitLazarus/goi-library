import { e as error$1, p as private_env } from './index.js-kKVsl7iS.js';
import os from 'os';
import fs from 'fs';
import util from 'util';
import dc from 'diagnostics_channel';
import crypto$1 from 'crypto';
import net from 'net';
import tls from 'tls';
import Stream from 'stream';
import { createHash } from 'node:crypto';

//#region src/lib/damage-calculator.ts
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

class PostgresError extends Error {
  constructor(x) {
    super(typeof x === 'string' ? x : x && x.message);
    this.name = this.constructor.name;
    x && typeof x === 'object' && Object.assign(this, x);
  }

  toJSON() {
    return { ...this, message: this.message }
  }
}

const Errors = {
  connection,
  postgres,
  generic,
  notSupported
};

function connection(code, options, host, port) {
  const address = options.path || host
      , error = Object.assign(
        new Error('write ' + code + ' ' + (options.path || host + ':' + port)),
        { code, errno: code, address },
        options.path ? {} : { port }
      );

  Error.captureStackTrace(error, connection);
  return error
}

function postgres(x) {
  const error = new PostgresError(x);
  Error.captureStackTrace(error, postgres);
  return error
}

function generic(code, message) {
  const error = Object.assign(new Error(code + ': ' + message), { code });
  Error.captureStackTrace(error, generic);
  return error
}

function notSupported(x) {
  const error = Object.assign(new Error(x + ' (B) is not supported'), { code: 'MESSAGE_NOT_SUPPORTED', name: x });
  Error.captureStackTrace(error, notSupported);
  return error
}

function queryError(error, q, debug) {
  if (!error || typeof error !== 'object')
    error = new Error(error);

  if (!q || 'query' in error)
    return error

  const built = q.built;
  Object.defineProperties(error, {
    query: { value: built ? built.text : q.strings[0], enumerable: !!debug, configurable: true, writable: true },
    parameters: { value: built ? built.values : [], enumerable: !!debug, configurable: true, writable: true },
    args: { value: q.args, enumerable: !!debug, configurable: true, writable: true },
    types: { value: built ? built.oids : [], enumerable: !!debug, configurable: true, writable: true }
  });
  return error
}

const number = x => +x
    , bool = x => x === 't'
    , json$1 = x => JSON.parse(x)
    , string = x => x instanceof Date ? serializeDate(x) : Array.isArray(x) ? serializeArray(x, string) : literal(x) ? JSON.stringify(x) : temporal(x) ? serializeTemporal(x) : '' + x
    , literal = x => x !== null && typeof x === 'object' && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);

const temporals = new Map([
  ['Temporal.Instant', [1184, x => years(x.toString())]],
  ['Temporal.ZonedDateTime', [1184, x => years(x.toPlainDateTime().toString({ calendarName: 'never' }) + x.offset)]],
  ['Temporal.PlainDateTime', [1114, x => years(x.toString({ calendarName: 'never' }))]],
  ['Temporal.PlainDate', [1082, x => years(x.toString({ calendarName: 'never' }))]],
  ['Temporal.PlainTime', [1083, x => x.toString()]],
  ['Temporal.Duration', [1186, x => x.sign < 0 ? x.negated().toString().replace(/[\d.]+/g, '-$&') : x.toString()]]
]);

const arrays = {
  16: 1000, 17: 1001, 18: 1002, 19: 1003, 20: 1016, 21: 1005, 22: 1006, 23: 1007, 24: 1008,
  25: 1009, 26: 1028, 27: 1010, 28: 1011, 29: 1012, 30: 1013, 114: 199, 142: 143, 600: 1017,
  601: 1018, 602: 1019, 603: 1020, 604: 1027, 628: 629, 650: 651, 700: 1021, 701: 1022, 718: 719,
  774: 775, 790: 791, 829: 1040, 869: 1041, 1033: 1034, 1042: 1014, 1043: 1015, 1082: 1182,
  1083: 1183, 1114: 1115, 1184: 1185, 1186: 1187, 1266: 1270, 1560: 1561, 1562: 1563, 1700: 1231,
  1790: 2201, 2202: 2207, 2203: 2208, 2204: 2209, 2205: 2210, 2206: 2211, 2249: 2287, 2275: 1263,
  2950: 2951, 2970: 2949, 3220: 3221, 3614: 3643, 3615: 3645, 3734: 3735, 3769: 3770, 3802: 3807,
  3904: 3905, 3906: 3907, 3908: 3909, 3910: 3911, 3912: 3913, 3926: 3927, 4072: 4073, 4089: 4090,
  4096: 4097, 5038: 5039, 5069: 271
};

const types = {
  string: { to: 25, from: null, serialize: string },
  number: { to: 0, from: [21, 23, 26, 700, 701], serialize: string, parse: number },
  json: { to: 114, from: [114, 3802], serialize: x => JSON.stringify(x), parse: json$1 },
  boolean: { to: 16, from: [16], serialize: x => x === true ? 't' : 'f', parse: bool },
  date: { to: 1184, from: [1082, 1114, 1184], serialize: serializeDate, parse: null },
  bytea: { to: 17, from: [17], serialize: x => '\\x' + Buffer.from(x).toString('hex'), parse: parseBytea }
};

function parseBytea(x) {
  if (x.startsWith('\\x'))
    return Buffer.from(x.slice(2), 'hex')

  return Buffer.from(x.replace(/\\(?:\\|[0-3][0-7]{2})/g, escape =>
    escape.length === 2 ? '\\' : String.fromCharCode(parseInt(escape.slice(1), 8))
  ), 'latin1')
}

const dates = { 1082: parseDate, 1114: parseTimestamp, 1184: parseTimestamptz };

const elementsOf = { 1000: 16, 1005: 21, 1007: 23, 1016: 20 };

const readers = {
  16: binaryArray((x, i) => x[i] === 1),
  21: binaryArray((x, i) => (x[i] << 24 | x[i + 1] << 16) >> 16),
  23: binaryArray((x, i) => x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3]),
  20: binaryArray((x, i) => x.readBigInt64BE(i).toString())
};

function bytes(x, i, end) {
  return Buffer.from(x.subarray(i, end))
}

function binaryArray(read) {
  return function(x, i) {
    const dims = int32(x, i);
    if (dims === 0)
      return []

    const sizes = new Array(dims);
    for (let d = 0; d < dims; d++)
      sizes[d] = int32(x, i + 12 + d * 8);

    let at = i + 12 + dims * 8;
    return level(0)

    function level(d) {
      const n = sizes[d]
          , xs = new Array(n);

      if (d < dims - 1) {
        for (let k = 0; k < n; k++)
          xs[k] = level(d + 1);
        return xs
      }

      for (let k = 0; k < n; k++) {
        const length = int32(x, at);
        at += 4;
        if (length === -1) {
          xs[k] = null;
        } else {
          xs[k] = read(x, at);
          at += length;
        }
      }
      return xs
    }
  }
}

function int32(x, i) {
  return x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3]
}

function integer$1(x, i, end) {
  const negative = x[i] === 45;
  let n = 0;
  for (negative && i++; i < end; i++)
    n = n * 10 + x[i] - 48;
  return negative ? -n : n
}

function boolean$1(x, i) {
  return x[i] === 116
}

const latin1 = typeof Buffer.prototype.latin1Slice === 'function'
  ? (x, start, end) => x.latin1Slice(start, end)
  : (x, start, end) => x.toString('latin1', start, end);

function digits$1(x, i, n) {
  let v = 0;
  for (const end = i + n; i < end; i++) {
    const d = x[i] - 48;
    if (d < 0 || d > 9)
      return -1
    v = v * 10 + d;
  }
  return v
}

function clock(x, i, end, zoned) {
  const year = digits$1(x, i, 4);
  if (year < 1000 || x[i + 4] !== 45 || x[i + 7] !== 45)
    return NaN

  const month = digits$1(x, i + 5, 2)
      , day = digits$1(x, i + 8, 2);

  if (end - i === 10)
    return zoned || month < 1 || day < 1 ? NaN : Date.UTC(year, month - 1, day)

  if (x[i + 10] !== 32 || x[i + 13] !== 58 || x[i + 16] !== 58)
    return NaN

  const hour = digits$1(x, i + 11, 2)
      , minute = digits$1(x, i + 14, 2)
      , second = digits$1(x, i + 17, 2);

  let at = i + 19
    , ms = 0;

  if (x[at] === 46) {
    let scale = 100;
    for (at++; at < end && x[at] >= 48 && x[at] <= 57; at++) {
      ms += (x[at] - 48) * scale;
      scale = scale / 10 | 0;
    }
  }

  let offset = 0;
  if (zoned) {
    const sign = x[at];
    if ((sign !== 43 && sign !== 45) || (end - at !== 3 && (end - at !== 6 || x[at + 3] !== 58)))
      return NaN
    offset = digits$1(x, at + 1, 2) * 60 + (end - at === 6 ? digits$1(x, at + 4, 2) : 0);
    if (offset < 0 || digits$1(x, at + 1, 2) < 0 || (end - at === 6 && digits$1(x, at + 4, 2) < 0))
      return NaN
    sign === 45 && (offset = -offset);
    at = end;
  }

  if (at !== end || month < 1 || day < 1 || hour < 0 || minute < 0 || second < 0)
    return NaN

  return Date.UTC(year, month - 1, day, hour, minute, second, ms) - offset * 60000
}

function timestamptz(x, i, end) {
  const t = clock(x, i, end, true);
  return Number.isNaN(t) ? parseTimestamptz(latin1(x, i, end)) : new Date(t)
}

function utcStamp(x, i, end) {
  const t = clock(x, i, end, false);
  return Number.isNaN(t) ? parseDate(latin1(x, i, end)) : new Date(t)
}

const shaped = (is, serialize) => x => is(x) ? serialize(x) : string(x);

const shapedTypes = {
  ...types,
  boolean: { ...types.boolean, serialize: shaped(x => typeof x === 'boolean', types.boolean.serialize) },
  date: { ...types.date, serialize: shaped(x => x instanceof Date || typeof x === 'number', types.date.serialize) },
  bytea: { ...types.bytea, serialize: shaped(x => x instanceof Uint8Array, types.bytea.serialize) }
};

function Types(options = {}) {
  const parsers = {}
      , serializers = {}
      , elements = {}
      , decoders = {}
      , undefinedValue = options.transform && options.transform.undefined;

  Object.entries(arrays).forEach(([oid, array]) => elements[array] = [+oid, +oid === 603 ? ';' : ',']);
  register(options.infer === false ? shapedTypes : types);
  Object.assign(parsers, dates);
  options.infer === false && (parsers[1114] = parseDate);
  const custom = Object.values(options.types || {})
      , named = custom.filter(x => [x.to].concat(x.from || []).some(y => typeof y === 'string'))
      , oids = {}
      , own = new Set();

  register(custom.filter(x => !named.includes(x)));
  custom.forEach(x => [x.to].concat(x.from || []).forEach(oid => own.add(oid)));

  const keys = options.transform && options.transform.json && options.transform.column.to;
  keys && [114, 3802].forEach(oid => own.has(oid) || (serializers[oid] = renamed(serializers[oid], keys)));

  const bases = {};

  return {
    parser, decoder, known, unknown, binary, serializer, load, infer, resolve,
    named: named.length > 0, plain: !custom.some(x => x.serialize), parsers, serializers
  }

  function binary(oid) {
    if (own.has(oid))
      return null

    if (oid === 17)
      return parsers[17] === types.bytea.parse ? bytes : null

    const element = elementsOf[oid];
    return element !== undefined && !own.has(element) && (element !== 20 || !(20 in parsers))
      ? readers[element]
      : null
  }

  function unknown(oids) {
    for (let i = 0; i < oids.length; i++) {
      const oid = oids[i];
      if (oid >= 16384 && !(oid in parsers) && !(oid in serializers) && !(oid in elements) && !(oid in bases))
        return true
    }
    return false
  }

  function known(oid) {
    return oid in serializers || oid in elements
  }

  function resolve(type) {
    return typeof type === 'string' ? oids[type] || 0 : type
  }

  function decoder(oid, parse) {
    return parse === number && (oid === 21 || oid === 23 || oid === 26) ? integer$1
      : parse === bool && oid === 16 ? boolean$1
      : parse === parseTimestamptz && oid === 1184 ? timestamptz
      : parse === parseDate && (oid === 1114 || oid === 1082) ? utcStamp
      : oid in decoders && decoders[oid].parse === parse ? decoders[oid].decode : null
  }

  function register(xs) {
    Object.values(xs).forEach(x => {
      const from = [].concat(x.from || []);
      x.parse && from.forEach(oid => parsers[oid] = x.parse);
      x.parse && x.decode && from.forEach(oid => decoders[oid] = x);
      if (x.serialize) {
        serializers[x.to] = x.serialize;
        from.forEach(oid => serializers[oid] = x.serialize);
      }
    });
  }

  function parser(oid) {
    if (oid in parsers)
      return parsers[oid]

    if (oid in bases)
      return parsers[oid] = parser(bases[oid])

    if (oid in elements) {
      const [element, delimiter] = elements[oid]
          , parse = parser(element);
      return parsers[oid] = x => parseArray(x, parse === identity ? null : parse, delimiter)
    }

    return identity
  }

  function serializer(oid) {
    if (oid in serializers)
      return serializers[oid]

    if (oid in bases)
      return serializers[oid] = serializer(bases[oid])

    if (oid in elements) {
      const [element, delimiter] = elements[oid]
          , serialize = serializer(element);
      return serializers[oid] = xs => Array.isArray(xs) ? serializeArray(xs, serialize, delimiter, undefinedValue) : serialize(xs)
    }

    return string
  }

  function load(run) {
    return Promise.all([fetched(run), named.length && names(run)])
  }

  async function names(run) {
    const wanted = [...new Set(named.flatMap(x => [x.to].concat(x.from || [])).filter(x => typeof x === 'string'))]
        , list = wanted.map(x => '\'' + x.split('.').pop().replace(/'/g, '\'\'') + '\'').join(',')
        , rows = await run(
          'select t.oid::int, t.typarray::int as array, t.typdelim as delimiter, t.typname as name, n.nspname as schema, '
          + 'pg_catalog.pg_type_is_visible(t.oid) as visible from pg_catalog.pg_type t '
          + 'join pg_catalog.pg_namespace n on n.oid = t.typnamespace where t.typname in (' + list + ')'
        )
        , missing = [];
    wanted.forEach(x => {
      const [schema, name] = x.includes('.') ? x.split('.') : [null, x]
          , row = rows.find(r => r.name === name && (schema ? r.schema === schema : r.visible));
      row ? (oids[x] = row.oid, row.array && !(row.array in elements) && (elements[row.array] = [row.oid, row.delimiter])) : missing.push(x);
    });
    if (missing.length) {
      throw Errors.generic('TYPE_NOT_FOUND', missing.length > 1
        ? 'The types ' + missing.join(', ') + ' do not exist'
        : 'The type ' + missing[0] + ' does not exist')
    }
    register(named.map(x => ({ ...x, to: resolve(x.to), from: [].concat(x.from || []).map(resolve) })));
    named.forEach(x => [x.to].concat(x.from || []).forEach(y => own.add(resolve(y))));
  }

  function fetched(run) {
    return run(
      'select oid::int, typelem::int as element, typdelim as delimiter, typbasetype::int as base, typtype as kind '
      + 'from pg_catalog.pg_type where typtype = \'d\' or (typcategory = \'A\' and oid >= 16384)'
    ).then(rows => rows.forEach(({ oid, element, delimiter, base, kind }) => {
      if (oid in parsers || oid in serializers)
        return
      kind === 'd'
        ? bases[oid] = base
        : element && !(oid in elements) && (elements[oid] = [element, delimiter]);
    }))
  }
}

const identity = x => x;
identity.identity = true;

class Parameter {
  constructor(value, type) {
    this.value = value;
    this.type = type;
  }
}

function infer(x) {
  return (
    x instanceof Parameter ? x.type :
    x instanceof Date ? 1184 :
    x instanceof Uint8Array ? 17 :
    temporal(x) ? temporals.get(x[Symbol.toStringTag])[0] :
    (x === true || x === false) ? 16 :
    typeof x === 'bigint' ? 20 :
    Array.isArray(x) ? arrays[infer(x[0])] || 0 :
    0
  )
}

function parseArray(x, parse, delimiter = ',') {
  let i = x[0] === '[' ? x.indexOf('=') + 1 : 0;
  return level()

  function level() {
    const xs = [];
    i++;
    while (i < x.length && x[i] !== '}') {
      if (x[i] === '{') {
        xs.push(level());
      } else if (x[i] === '"') {
        let s = '';
        for (i++; x[i] !== '"'; i++)
          s += x[i] === '\\' ? x[++i] : x[i];
        i++;
        xs.push(parse ? parse(s) : s);
      } else {
        const start = i;
        while (x[i] !== delimiter && x[i] !== '}')
          i++;
        const s = x.slice(start, i);
        xs.push(s === 'NULL' ? null : parse ? parse(s) : s);
      }
      x[i] === delimiter && i++;
    }
    i++;
    return xs
  }
}

function serializeArray(xs, serialize = string, delimiter = ',', undefinedValue) {
  const items = new Array(xs.length);
  for (let i = 0; i < items.length; i++) {
    let x = xs[i];
    const typed = x instanceof Parameter;
    typed && (x = x.value);
    x === undefined && (x = undefinedValue);
    if (x === undefined)
      throw Errors.generic('UNDEFINED_VALUE', 'Undefined values are not allowed')
    items[i] = Array.isArray(x) && !typed
      ? serializeArray(x, serialize, delimiter, undefinedValue)
      : x === null
        ? 'NULL'
        : '"' + ('' + serialize(x)).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
  }
  return '{' + items.join(delimiter) + '}'
}

function serializeDate(x) {
  if (x === Infinity || x === -Infinity)
    return x === Infinity ? 'infinity' : '-infinity'

  if (temporal(x))
    return serializeTemporal(x)

  const date = x instanceof Date ? x : new Date(x)
      , iso = date.toISOString()
      , year = date.getUTCFullYear();

  return year > 0 && year < 10000 ? iso
    : String(year > 0 ? year : 1 - year).padStart(4, '0') + iso.slice(-20) + (year > 0 ? '' : ' BC')
}

function temporal(x) {
  return x !== null && typeof x === 'object' && temporals.has(x[Symbol.toStringTag])
}

function serializeTemporal(x) {
  return temporals.get(x[Symbol.toStringTag])[1](x)
}

function years(iso) {
  const end = iso.indexOf('-', 1)
      , year = +iso.slice(0, end);

  return year > 0 && year < 10000 ? iso
    : String(year > 0 ? year : 1 - year).padStart(4, '0') + iso.slice(end) + (year > 0 ? '' : ' BC')
}

const timestamp$1 = /^(\d{4,})-(\d\d)-(\d\d)(?: (\d\d):(\d\d):(\d\d)(?:\.(\d+))?)?(?:([+-])(\d\d)(?::(\d\d))?(?::(\d\d))?)?( BC)?$/;

function parts(x) {
  const m = x.match(timestamp$1);
  if (!m)
    return null

  const year = m[12] ? 1 - m[1] : +m[1]
      , ms = m[7] ? +(m[7] + '00').slice(0, 3) : 0
      , offset = m[8] ? (m[8] === '-' ? -1 : 1) * ((m[9] * 60 + +(m[10] || 0)) * 60 + +(m[11] || 0)) * 1000 : 0;

  return { year, month: m[2] - 1, day: +m[3], hour: +(m[4] || 0), minute: +(m[5] || 0), second: +(m[6] || 0), ms, offset }
}

function infinite(x) {
  return x === 'infinity' ? Infinity : x === '-infinity' ? -Infinity : null
}

function utc(x) {
  const date = new Date(Date.UTC(2000, x.month, x.day, x.hour, x.minute, x.second, x.ms));
  date.setUTCFullYear(x.year);
  return date
}

function plain$1(x) {
  const n = x.length;
  return x.charCodeAt(0) !== 48 && x.charCodeAt(n - 1) !== 67 && !(x.charCodeAt(n - 3) === 58 && x.charCodeAt(n - 6) === 58)
    && x.charCodeAt(0) !== 45 && x.charCodeAt(0) !== 105
}

function parseTimestamptz(x) {
  if (plain$1(x))
    return new Date(x)

  const p = infinite(x) || parts(x);
  if (!p)
    return new Date(x)

  if (typeof p === 'number')
    return p

  const date = utc(p);
  date.setTime(date.getTime() - p.offset);
  return date
}

function parseDate(x) {
  const p = infinite(x) || parts(x);
  return !p ? new Date(x) : typeof p === 'number' ? p : utc(p)
}

function parseTimestamp(x) {
  const p = infinite(x) || parts(x);
  if (!p || typeof p === 'number')
    return p || new Date(x)

  if (p.year >= 100)
    return new Date(p.year, p.month, p.day, p.hour, p.minute, p.second, p.ms)

  const date = new Date(2000, 0, 1);
  date.setFullYear(p.year, p.month, p.day);
  date.setHours(p.hour, p.minute, p.second, p.ms);
  return date
}

const toCamel = x => {
  let str = x.slice(0, 1);
  for (let i = 1; i < x.length; i++)
    str += x[i] === '_' && i < x.length - 1 ? x[++i].toUpperCase() : x[i];
  return str
};

const toPascal = x => {
  let str = x.slice(0, 1).toUpperCase();
  for (let i = 1; i < x.length; i++)
    str += x[i] === '_' && i < x.length - 1 ? x[++i].toUpperCase() : x[i];
  return str
};

const toKebab = x => x.replace(/_/g, '-');

const fromCamel = x => x.replace(/([A-Z])/g, '_$1').toLowerCase();
const fromPascal = x => (x.slice(0, 1) + x.slice(1).replace(/([A-Z])/g, '_$1')).toLowerCase();
const fromKebab = x => x.replace(/-/g, '_');

function renamed(serialize, fn) {
  return x => serialize(rename(x, fn))
}

function rename(x, fn) {
  if (Array.isArray(x))
    return x.map(x => rename(x, fn))

  if (x === null || typeof x !== 'object' || (Object.getPrototypeOf(x) !== Object.prototype && Object.getPrototypeOf(x) !== null))
    return x

  const out = {};
  for (const k in x)
    Object.hasOwn(x, k) && Object.defineProperty(out, fn(k), { value: rename(x[k], fn), enumerable: true, writable: true, configurable: true });
  return out
}

function createJsonTransform(fn) {
  jsonTransform.keys = true;
  return jsonTransform

  function jsonTransform(x, column) {
    return typeof x === 'object' && x !== null && (column.type === 114 || column.type === 3802)
      ? Array.isArray(x)
        ? x.map(x => jsonTransform(x, column))
        : Object.entries(x).reduce((acc, [k, v]) => Object.assign(acc, { [fn(k)]: jsonTransform(v, column) }), {})
      : x
  }
}

toCamel.column = { from: toCamel };
toCamel.value = { from: createJsonTransform(toCamel) };
fromCamel.column = { to: fromCamel };

const camel = { ...toCamel };
camel.column.to = fromCamel;

toPascal.column = { from: toPascal };
toPascal.value = { from: createJsonTransform(toPascal) };
fromPascal.column = { to: fromPascal };

const pascal = { ...toPascal };
pascal.column.to = fromPascal;

toKebab.column = { from: toKebab };
toKebab.value = { from: createJsonTransform(toKebab) };
fromKebab.column = { to: fromKebab };

const kebab = { ...toKebab };
kebab.column.to = fromKebab;

const isQuery = Symbol('query');

class NotTagged {
  then() { notTagged(); }
  catch() { notTagged(); }
  finally() { notTagged(); }
}

class Identifier extends NotTagged {
  constructor(value) {
    super();
    this.value = value;
  }
}

class Join {
  constructor(separator, items) {
    this.separator = separator;
    this.items = items;
  }
}

const joinStrings = Object.assign(['', ''], { raw: ['', ''] });

class Builder extends NotTagged {
  constructor(first, rest) {
    super();
    this.first = first;
    this.rest = rest;
  }
}

function build(query, options) {
  const values = []
      , oids = []
      , o = { transform: options.transform, infer: options.infer !== false, resolve: options.resolve, values, oids, dynamic: !query.tagged };

  const text = query.tagged
    ? stringify(query, o)
    : (query.args.forEach(x => value(x, o)), '' + query.strings[0]);

  if (values.length >= 65534)
    throw Errors.generic('MAX_PARAMETERS_EXCEEDED', 'Max number of parameters (65534) exceeded')

  return { strings: query.strings, dynamic: o.dynamic, text, values, oids }
}

function stringify(q, o) {
  let string = q.strings[0];

  for (let i = 1; i < q.strings.length; i++)
    string += part(string, q.args[i - 1], o, q.strings[i]) + q.strings[i];

  return string
}

function part(before, x, o, after = '') {
  if (x instanceof Builder || x instanceof Identifier || isFragment(x) || (Array.isArray(x) && isFragment(x[0])))
    o.dynamic = true;

  return isFragment(x) && x.strings === joinStrings ? joined(x.args[0], o, before, after)
    : x instanceof Join ? joined(x, o, '', '')
    : x instanceof Builder ? helper(before, x, o)
    : isFragment(x) ? fragment(x, o)
    : x instanceof Identifier ? x.value
    : Array.isArray(x) && isFragment(x[0]) ? x.reduce((acc, x) => acc + ' ' + fragment(x, o), '')
    : value(x, o)
}

function joined(join, o, before, after) {
  let text = '';
  join.items.forEach((item, i) => {
    i > 0 && (text = spaced(text, fragment(join.separator, o)));
    text = spaced(text, part('', item, o));
  });
  before && text && !/\s$/.test(before) && !/^\s/.test(text) && (text = ' ' + text);
  after && text && !/^\s/.test(after) && !/\s$/.test(text) && (text = text + ' ');
  return text
}

function spaced(a, b) {
  return a && b && !/\s$/.test(a) && !/^\s/.test(b) ? a + ' ' + b : a + b
}

function isFragment(x) {
  return !!x && x[isQuery] === true
}

function fragment(q, o) {
  return q.tagged ? stringify(q, o) : q.strings[0]
}

function value(x, o) {
  let v = x instanceof Parameter ? x.value : x;
  if (v === undefined) {
    v = o.transform.undefined;
    if (v === undefined)
      throw Errors.generic('UNDEFINED_VALUE', 'Undefined values are not allowed')
    x instanceof Parameter || (x = v);
  }
  o.values.push(v);
  o.oids.push(x instanceof Parameter ? o.resolve(x.type) : o.infer ? infer(x) : 0);
  return '$' + o.values.length
}

const builders = {
  values,
  in: (...xs) => {
    const x = values(...xs);
    return x === '()' ? '(null)' : x
  },
  select,
  update,
  insert,
  call
};

function call(first, rest, o) {
  if (first === null || typeof first !== 'object' || Array.isArray(first) || isFragment(first))
    return select(first, rest, o)

  return columns(first, rest).map(x =>
    escapeIdentifier(column(x, o)) + ' => ' + part('values', first[x], o)
  ).join(',')
}

const clauses = Object.assign(Object.create(null), { in: 'in', values: 'values', select: 'select', returning: 'select', set: 'update', distinct: 'select' })
    , stops = new Set([
      'from', 'where', 'on', 'to', 'join', 'group', 'order', 'by', 'having', 'limit', 'offset', 'union',
      'intersect', 'except', 'using', 'with', 'table', 'grant', 'revoke', 'delete', 'update', 'conflict',
      'do', 'nothing', 'window', 'over', 'partition', 'filter', 'lateral', 'cross', 'inner', 'left', 'right',
      'full', 'outer', 'natural', 'into'
    ])
    , operators = new Set([
      'and', 'or', 'not', 'is', 'like', 'ilike', 'between', 'case', 'when', 'then', 'else', 'exists', 'in'
    ])
    , calls = new Set(['left', 'right', 'filter', 'over'])
    , compounds = Object.assign(Object.create(null), { from: ['distinct'], to: ['similar'], group: ['within'], distinct: ['is', 'not'] });

function helper(before, x, o) {
  const kind = context$2(before);
  return kind ? builders[kind](x.first, x.rest, o) : identifiers(typeof x.first === 'string' ? [x.first].concat(x.rest) : x.first, o)
}

function context$2(sql) {
  const words = [];

  let i = sql.length - 1
    , depth = 0
    , bare = true
    , ends = 0
    , expectInsert = false
    , cuts
    , cut
    , spans;

  const dashes = [];
  for (let j = sql.indexOf('--'); j > -1; j = sql.indexOf('--', j + 2))
    dashes.push(j);

  let dash = dashes.length - 1
    , eol = dash > -1 ? sql.indexOf('\n', dashes[dash]) : -1;

  while (i >= 0) {
    const c = sql[i];
    if ((c === '\'' || c === '$') && (spans || (spans = quoted(sql))).has(i)) {
      bare = false;
      i = spans.get(i) - 1;
    } else if (c === ')') {
      depth++;
      bare = false;
      i--;
    } else if (c === '(') {
      if (depth === 0) {
        const word = previous(sql, i - 1);
        if (words.length === 0)
          return word === 'in' || word === 'values' ? word : word && !clauses[word] && !stops.has(word) && !operators.has(word) ? 'call' : 'select'
        return 'select'
      }
      depth--;
      i--;
    } else if (c === '\'' || c === '"') {
      const end = i;
      bare = false;
      i--;
      while (i >= 0 && !(sql[i] === c && sql[i - 1] !== c))
        sql[i] === c ? i -= 2 : i--;
      i--;
      if (sql[i] === '.')
        i--;
      else if (depth === 0 && c === '"' && sql[end + 1] === '.' && words.length)
        words[words.length - 1] = sql.slice(i + 1, end + 1) + words[words.length - 1];
      else if (depth === 0 && c === '"')
        words.push(sql.slice(i + 1, end + 1));
    } else if (isWord(c)) {
      const end = i + 1;
      while (i >= 0 && (isWord(sql[i]) || sql[i] === '.'))
        i--;
      const word = depth === 0 && sql.slice(i + 1, end).toLowerCase();
      if (word && expectInsert)
        return word === 'insert' ? 'insert' : null
      if (word && clauses[word] && (word !== 'in' || bare) && !compound(word, sql, i, end))
        return clauses[word]
      if (word === 'into') {
        if (words.length !== 1 && (words.length !== 3 || words[1] !== 'as'))
          return null
        expectInsert = true;
      }
      if (word === 'insert' && !words.length)
        return 'insert'
      if (word && bare && operators.has(word))
        return null
      if (word === 'end')
        ends++;
      else if (word === 'case' && !ends--)
        return null
      if (word && !expectInsert && stops.has(word) && !(calls.has(word) && following(sql, end) === '(') && !compound(word, sql, i, end))
        return null
      word && words.push(word);
      bare = false;
    } else if (c === '/' && sql[i - 1] === '*') {
      i -= 2;
      for (let n = 1; i > 0 && n;)
        sql[i] === '/' && sql[i - 1] === '*' ? (n++, i -= 2) : sql[i] === '*' && sql[i - 1] === '/' ? (n--, i -= 2) : i--;
    } else if (c === '\n' && dash > -1) {
      if (dashes[dash] > i) {
        while (dashes[dash] > i)
          dash--;
        eol = dash > -1 ? sql.indexOf('\n', dashes[dash]) : -1;
      }
      if (eol === i) {
        const start = sql.lastIndexOf('\n', i - 1) + 1;
        if (cuts || /['"]|\*\//.test(sql.slice(start, i))) {
          cuts || (cuts = comments(sql, i), cut = cuts.length - 1);
          while (cuts[cut] >= i)
            cut--;
          cuts[cut] >= start && (i = cuts[cut]);
        } else {
          i = sql.indexOf('--', start);
        }
      }
      i--;
    } else {
      /\s/.test(c) || (bare = false);
      i--;
    }
  }
  return null
}

function following(sql, i) {
  while (i < sql.length && /\s/.test(sql[i]))
    i++;
  return sql[i]
}

function quoted(sql) {
  const xs = new Map();
  if (/[eE]'|\$\D/.test(sql))
    comments(sql, sql.length, xs);
  return xs
}

const dollar = /\$(?:[A-Za-z_\x80-\uffff][\w\x80-\uffff]*)?\$/y;

function comments(sql, end, spans) {
  const xs = [];
  for (let i = 0, c, n, s, m; i < end; i++) {
    c = sql.charCodeAt(i);
    if (c === 45 && sql.charCodeAt(i + 1) === 45) {
      xs.push(i);
      i = sql.indexOf('\n', i);
      i < 0 && (i = end);
    } else if (c === 39 && (sql[i - 1] === 'e' || sql[i - 1] === 'E') && !isWord(sql[i - 2] || ' ')) {
      for (s = i++; i < end && (sql[i] !== '\'' || sql[i + 1] === '\''); i++)
        (sql[i] === '\\' || sql[i] === '\'') && i++;
      spans && spans.set(i, s - 1);
    } else if (c === 36 && !isWord(sql[i - 1] || ' ') && (dollar.lastIndex = i, m = dollar.exec(sql))) {
      s = i;
      i = sql.indexOf(m[0], i + m[0].length);
      i < 0 ? (i = end) : (i += m[0].length - 1, spans && spans.set(i, s));
    } else if (c === 39 || c === 34) {
      i = sql.indexOf(sql[i], i + 1);
      i < 0 && (i = end);
    } else if (c === 47 && sql.charCodeAt(i + 1) === 42) {
      for (n = 1, i += 2; n && i < end; i++)
        sql.startsWith('/*', i) ? (n++, i++) : sql.startsWith('*/', i) && (n--, i++);
      i--;
    }
  }
  return xs
}

function isWord(x) {
  return x >= 'a' ? x <= 'z' || x >= '\x80' : x >= 'A' ? x <= 'Z' || x === '_' : x >= '0' ? x <= '9' : x === '$'
}

function compound(word, sql, i, end) {
  const x = compounds[word];
  return x && x.includes(previous(sql, i))
    || word === 'with' && /^\s+time\s+zone\b/i.test(sql.slice(end))
}

function previous(sql, i) {
  while (i >= 0 && /\s/.test(sql[i]))
    i--;

  if (sql[i] === '"')
    return '"'

  const end = i + 1;
  while (i >= 0 && (isWord(sql[i]) || sql[i] === '.'))
    i--;

  return sql.slice(i + 1, end).toLowerCase()
}

function valuesBuilder(first, columns, o) {
  return first.map(row =>
    '(' + columns.map(x => part('values', row[x], o)).join(',') + ')'
  ).join(',')
}

function isRow(x) {
  return x !== null && typeof x === 'object' && !isFragment(x)
    && !(x instanceof Date || x instanceof Uint8Array || x instanceof Parameter)
}

function values(first, rest, o) {
  const rows = Array.isArray(first) && first.length > 0 && isRow(first[0])
      , picked = columns(rows ? first[0] : first, rest);

  return valuesBuilder(rows ? first : [first], picked, o)
}

function update(first, rest, o) {
  const picked = columns(first, rest);
  picked.length || empty('update');

  return picked.map(x =>
    escapeIdentifier(column(x, o)) + '=' + part('values', first[x], o)
  )
}

function insert(first, rest, o) {
  if (Array.isArray(first) && !first.length && !rest.length)
    empty('insert');

  if (Array.isArray(first) && first.every(x => typeof x === 'string'))
    return '(' + escapeIdentifiers(first.concat(rest.flat()), o) + ')'

  const picked = columns(Array.isArray(first) ? first[0] || {} : first, rest);
  picked.length || empty('insert');

  return '(' + escapeIdentifiers(picked, o) + ')values' + valuesBuilder(Array.isArray(first) ? first : [first], picked, o)
}

function columns(first, rest) {
  return rest.length ? rest.flat() : Object.keys(first)
}

function empty(x) {
  throw Errors.generic('NO_COLUMNS', 'The ' + x + ' helper got no columns')
}

function identifiers(first, o) {
  return Array.isArray(first)
    ? first.map(x => member(x, o)).join(',')
    : member(first, o)
}

function member(x, o) {
  return isFragment(x) ? fragment(x, o) : x instanceof Identifier ? x.value : escapeIdentifier(column(x, o))
}

function select(first, rest, o) {
  typeof first === 'string' && (first = [first].concat(rest));
  if (Array.isArray(first))
    return identifiers(first, o)

  return columns(first, rest).map(x => {
    const v = first[x];
    return (
      isFragment(v) ? fragment(v, o) :
      v instanceof Identifier ? v.value :
      value(v, o)
    ) + ' as ' + escapeIdentifier(column(x, o))
  }).join(',')
}

function column(x, o) {
  return o.transform.column.to ? o.transform.column.to(x) : x
}

function escapeIdentifiers(xs, o) {
  return xs.map(x => escapeIdentifier(column(x, o))).join(',')
}

function escapeIdentifier(x) {
  return '"' + x.replace(/"/g, '""').replace(/\./g, '"."') + '"'
}

function notTagged() {
  throw Errors.generic('NOT_TAGGED_CALL', 'Query not called as a tagged template literal')
}

const channels = {
  query: tracing('postgres:query'),
  connect: tracing('postgres:connect'),
  transaction: tracing('postgres:transaction'),
  pool: plain('postgres:pool'),
  notice: plain('postgres:notice')
};

const done = Symbol('done');

const now = () => performance.now();

const userName = options => typeof options.user === 'function' ? null : options.user;

function active(t) {
  return !!t && (t.hasSubscribers !== undefined
    ? t.hasSubscribers
    : t.start.hasSubscribers || t.end.hasSubscribers || t.asyncStart.hasSubscribers
      || t.asyncEnd.hasSubscribers || t.error.hasSubscribers)
}

function listened(channel) {
  return !!channel && channel.hasSubscribers
}

function start(t, context, fn) {
  return typeof t.start.runStores === 'function'
    ? t.start.runStores(context, run)
    : (t.start.publish(context), run())

  function run() {
    try {
      return fn()
    } finally {
      t.end.publish(context);
    }
  }
}

function finish(t, context, error, result) {
  if (context[done])
    return

  context[done] = true;

  if (error) {
    context.error = error;
    t.error.publish(context);
  } else {
    context.result = result;
  }

  t.asyncStart.publish(context);
  t.asyncEnd.publish(context);
}

function tracing(name) {
  try {
    return typeof dc.tracingChannel === 'function' ? dc.tracingChannel(name) : null
  } catch (error) {
    return null
  }
}

function plain(name) {
  try {
    return dc.channel(name)
  } catch (error) {
    return null
  }
}

class Result extends Array {
  #count = null
  #state = null
  #command = null
  #columns = null
  #statement = null

  get count() { return this.#count }
  set count(x) { this.#count = x; }
  get state() { return this.#state }
  set state(x) { this.#state = x; }
  get command() { return this.#command }
  set command(x) { this.#command = x; }
  get columns() { return this.#columns }
  set columns(x) { this.#columns = x; }
  get statement() {
    const x = this.#statement;
    return x && x.kind ? (this.#statement = statement(x)) : x
  }

  set statement(x) { this.#statement = x; }

  static get [Symbol.species]() {
    return Array
  }
}

function statement(item) {
  const x = item.statement;
  return {
    name: x ? x.name : '',
    string: x ? x.text : item.text || '',
    types: item.params || (item.entry && item.entry.oids) || (x && x.oids) || [],
    columns: item.columns || []
  }
}

const noop$4 = () => {};

const CLOSE = {};

async function chained(error) {
  await null;
  await null;
  error instanceof Error && Error.captureStackTrace(error, chained);
  throw error
}

let Query$1 = class Query extends Promise {
  constructor(strings, args, handler, options = {}) {
    let resolve
      , reject;

    super((a, b) => {
      resolve = a;
      reject = b;
    });

    this.fulfil = resolve;
    this.fail = reject;

    this[isQuery] = true;
    this.tagged = Array.isArray(strings) && Array.isArray(strings.raw);
    this.strings = strings;
    this.args = args;
    this.handler = handler;
    this.options = options;
    this.untransformed = false;

    this.state = null;
    this.source = null;
    this.active = false;
    this.executed = false;
    this.settled = false;
    this.built = null;
    this.trace = null;
    this.aborts = null;
    this.timer = null;
    this.timedOut = false;
    this.alone = undefined;
    this.cost = undefined;
    this.wire = undefined;
    this.connection = undefined;
    this.onwrite = undefined;
    this.parts = undefined;
    this.isRaw = undefined;
    this.cursorFn = undefined;
    this.cursorRows = undefined;
    this.forEachFn = undefined;
    this.streaming = undefined;
    this.onlyDescribe = undefined;
    this.ownParsers = undefined;
    this.cancelled = undefined;
    this.aborted = undefined;

  }

  static get [Symbol.species]() {
    return Promise
  }

  join(items) {
    const kept = [...items].filter(x => x !== false && x !== null && x !== undefined)
        , joined = new Query(joinStrings, [new Join(this, kept)], this.handler);

    Object.defineProperty(joined, 'length', { value: kept.length });
    return joined
  }

  resolve(x) {
    this.timer && untime(this);
    this.aborts && this.aborts();
    this.active = false;
    this.settled = true;
    this.trace && traced$1(this, null, x);
    this.fulfil(x);
  }

  reject(x) {
    this.timer && untime(this);
    this.timedOut && x && timedOut(x) && (x = late(this, x));
    this.aborts && this.aborts();
    this.active = false;
    this.settled = true;
    this.trace && traced$1(this, x);
    this.fail(x);
  }

  get statement() {
    return this.source && statement(this.source)
  }

  build() {
    return this.built || (this.built = build(this, this.handler.options))
  }

  get text() {
    return this.build().text
  }

  get parameters() {
    return this.build().values
  }

  [util.inspect.custom](depth, options, inspect) {
    if (!this.handler.debug)
      return 'Query {}'

    let x;
    try {
      x = this.build();
    } catch (error) {
      return 'Query { ' + error.message + ' }'
    }
    return 'Query ' + inspect({ text: x.text, parameters: x.values }, options)
  }

  cancel() {
    return this.handler.cancel ? this.handler.cancel(this) : Promise.resolve()
  }

  signal(signal) {
    if (!signal || this.settled)
      return this

    this.aborts && this.aborts();

    if (signal.aborted)
      return (this.cancel().catch(noop$4), this)

    const abort = () => this.cancel().catch(noop$4);
    signal.addEventListener('abort', abort, { once: true });
    this.aborts = () => (this.aborts = null, signal.removeEventListener('abort', abort));
    return this
  }

  transform(transform) {
    this.untransformed = transform === false;
    return this
  }

  simple() {
    this.options.simple = true;
    this.options.prepare = false;
    return this
  }

  async readable() {
    this.simple();
    this.streaming = true;
    return this
  }

  async writable() {
    this.simple();
    this.streaming = true;
    return this
  }

  cursor(rows = 1, fn) {
    this.options.simple = false;
    if (typeof rows === 'function') {
      fn = rows;
      rows = 1;
    }

    this.cursorRows = rows;

    if (typeof fn === 'function')
      return (this.cursorFn = fn, this)

    let prev
      , error = null;

    return {
      [Symbol.asyncIterator]: () => ({
        next: () => {
          if (error) {
            const x = error;
            error = null;
            return chained(x)
          }

          if (this.executed && !this.active)
            return { done: true }

          prev && prev();
          let waiting = true;
          const promise = new Promise((resolve, reject) => {
            this.cursorFn = value => {
              waiting = false;
              resolve({ value, done: false });
              return new Promise(r => prev = r)
            };
            this.fulfil = () => resolve({ done: true });
            this.fail = x => waiting ? reject(x) : error = x;
          });
          this.execute();
          return promise.then(undefined, chained)
        },
        return() {
          prev && prev(CLOSE);
          return { done: true }
        }
      })
    }
  }

  describe() {
    this.options.simple = false;
    this.onlyDescribe = this.options.prepare = true;
    return this
  }

  stream() {
    throw new Error('.stream has been renamed to .forEach')
  }

  forEach(fn) {
    this.forEachFn = fn;
    this.handle();
    return this
  }

  raw() {
    this.isRaw = true;
    return this
  }

  values() {
    this.isRaw = 'values';
    return this
  }

  parsers(parsers) {
    this.ownParsers = parsers || null;
    return this
  }

  handle() {
    if (this.executed)
      return

    this.executed = true;
    queueMicrotask(() => this.run());
  }

  run() {
    active(channels.query)
      ? start(channels.query, this.trace = context$1(this), () => this.handler(this))
      : this.handler(this);
  }

  execute() {
    this.handle();
    return this
  }

  then(fulfilled, rejected) {
    this.handle();
    return super.then(fulfilled, error => chained(error).then(fulfilled, rejected))
  }

  watch(fulfilled, rejected) {
    this.handle();
    return super.then(fulfilled, rejected)
  }

  catch(rejected) {
    this.handle();
    return super.catch(rejected)
  }

  finally(fn) {
    this.handle();
    return super.finally(fn)
  }
};

function untime(q) {
  q.handler.options.timers.clearTimeout(q.timer);
  q.timer = null;
}

function timedOut(x) {
  return x.code === '57014' || (x.code === 'CONNECTION_DESTROYED' && !!x.cause && x.cause.code === 'CANCEL_UNANSWERED')
}

function late(q, error) {
  const x = Errors.generic('QUERY_TIMEOUT', 'The query did not finish within query_timeout (' + q.handler.options.query_timeout + ' seconds)');
  x.cause = error.code === 'CONNECTION_DESTROYED' ? error.cause : error;
  return queryError(x, q, q.handler.debug)
}

function context$1(q) {
  const options = q.handler.options || {};
  let text = null;
  if (q.strings.length) {
    try {
      text = q.text;
    } catch (error) {
      text = null;
    }
  }
  return {
    query: text,
    parameters: undefined,
    database: options.database,
    user: userName(options),
    host: null,
    port: null,
    connection: null,
    statement: null,
    command: null,
    count: null,
    queued: now(),
    sent: null,
    firstByte: null,
    complete: null
  }
}

function traced$1(q, error, result) {
  const x = q.trace;
  q.trace = null;
  x.complete = now();
  if (result && typeof result === 'object' && 'command' in result) {
    x.command = result.command;
    x.count = result.count;
  }
  finish(channels.query, x, error, result);
}

class Out {
  constructor(size) {
    this.size = size;
    this.b = Buffer.allocUnsafe(size);
    this.length = 0;
    this.at = 0;
  }

  type(x) {
    this.fit(5);
    const i = this.at = this.length;
    this.b[i] = x;
    this.length = i + 5;
    return this
  }

  untyped() {
    this.fit(4);
    this.at = this.length;
    this.length += 4;
    return this
  }

  end() {
    this.b.writeInt32BE(this.length - this.at - 1, this.at + 1);
    return this
  }

  endUntyped() {
    this.b.writeInt32BE(this.length - this.at, this.at);
    return this
  }

  str(x) {
    this.fit(x.length * 3 + 1);
    const i = this.length + this.b.write(x, this.length);
    this.b[i] = 0;
    this.length = i + 1;
    return this
  }

  bytes(x) {
    if (typeof x === 'string') {
      this.fit(x.length * 3);
      this.length += this.b.write(x, this.length);
    } else {
      this.fit(x.length);
      this.b.set(x, this.length);
      this.length += x.length;
    }
    return this
  }

  value(x) {
    if (x === null || x === undefined)
      return this.i32(-1)
    const n = this.length;
    this.length = n + 4;
    this.bytes(x);
    this.b.writeInt32BE(this.length - n - 4, n);
    return this
  }

  u8(x) {
    this.fit(1);
    this.b[this.length++] = x;
    return this
  }

  i16(x) {
    this.fit(2);
    this.b.writeInt16BE(x, this.length);
    this.length += 2;
    return this
  }

  u16(x) {
    this.fit(2);
    this.b.writeUInt16BE(x, this.length);
    this.length += 2;
    return this
  }

  i32(x) {
    this.fit(4);
    this.b.writeInt32BE(x, this.length);
    this.length += 4;
    return this
  }

  truncate(n) {
    this.length = n;
    return this
  }

  take() {
    const i = this.length
        , out = i < 4096 ? Buffer.from(this.b.subarray(0, i)) : this.b.subarray(0, i);
    i >= 4096 && (this.b = Buffer.allocUnsafe(this.size));
    this.length = this.at = 0;
    return out
  }

  fit(n) {
    if (this.b.length - this.length >= n)
      return

    const prev = this.b;
    this.b = Buffer.allocUnsafe(Math.max(this.size, prev.length * 2, this.length + n));
    prev.copy(this.b, 0, 0, this.length);
  }
}

function Writer(size = 16384) {
  return new Out(size)
}

const own$1 = Writer(1024);

const S$1 = 83
    , H = 72
    , X = 88
    , c = 99
    , Q = 81
    , p = 112
    , d = 100
    , f = 102
    , D$1 = 68
    , C = 67
    , E$1 = 69
    , P = 80
    , B = 66;

const sync = w => w.type(S$1).end();
const flush = w => w.type(H).end();
const terminate = w => w.type(X).end();
const copyDone = w => w.type(c).end();
const sslRequest = w => w.untyped().i32(80877103).endUntyped();
const query$1 = (w, text) => w.type(Q).str(text).end();
const password = (w, x) => w.type(p).str(x).end();
const saslResponse = (w, x) => w.type(p).bytes(x).end();
const copyData = (w, x) => w.type(d).bytes(x).end();
const copyFail = (w, x) => w.type(f).str(x).end();
const describe = (w, kind, name) => w.type(D$1).u8(kind.charCodeAt(0)).str(name).end();
const close = (w, kind, name) => w.type(C).u8(kind.charCodeAt(0)).str(name).end();
const execute = (w, portal, rows = 0) => w.type(E$1).str(portal).i32(rows).end();
const cancel$1 = (w, pid, secret) => w.untyped().i32(80877102).i32(pid).i32(secret).endUntyped();
const Terminate = one(terminate);
const SSLRequest = one(sslRequest);
const Query = one(query$1);
const Password = one(password);
const SASLResponse = one(saslResponse);
const Cancel = one(cancel$1);
const Startup = one(startup);
const SASL = one(sasl);

function one(fn) {
  return (...xs) => {
    try {
      fn(own$1, ...xs);
    } catch (error) {
      own$1.truncate(0);
      throw error
    }
    return own$1.take()
  }
}

function startup(w, parameters) {
  w.untyped().i32(196608);
  for (const k in parameters)
    parameters[k] && w.str(unbroken(k, k)).str(unbroken(k, '' + parameters[k]));

  return w.u8(0).endUntyped()
}

function unbroken(k, x) {
  if (x.indexOf('\0') !== -1)
    throw Object.assign(new Error('The connection parameter ' + k + ' contains a NUL character'), { code: 'NUL_CHARACTER' })

  return x
}

function sasl(w, mechanism, initial) {
  return w.type(p).str(mechanism).i32(Buffer.byteLength(initial)).bytes(initial).end()
}

function parse$1(w, name, text, oids = []) {
  w.type(P).str(name).str(text).u16(oids.length);
  for (let j = 0; j < oids.length; j++)
    w.i32(oids[j] | 0);

  return w.end()
}

function bind(w, portal, name, values = [], formats = [], resultFormats = []) {
  w.type(B).str(portal).str(name).i16(formats.length);
  for (let j = 0; j < formats.length; j++)
    w.i16(formats[j]);

  w.u16(values.length);
  for (let j = 0; j < values.length; j++)
    w.value(values[j]);

  w.i16(resultFormats.length);
  for (let j = 0; j < resultFormats.length; j++)
    w.i16(resultFormats[j]);

  return w.end()
}

function run(w, portal, name, values, rows, flushing, formats) {
  bind(w, portal, name, values, undefined, formats || undefined);
  execute(w, portal, rows);
  return flushing ? flush(w) : sync(w)
}

const largest = 0x40000000
    , long = new Set([68, 84, 116, 100, 69, 78, 65, 86]);

function Frames(onframe, shared = false, onerror = null) {
  const chunks = []
      , owned = new WeakSet();

  let data = null
    , owning = false
    , at = 0
    , part = null
    , filled = 0
    , paused = false
    , running = false
    , broken = false;

  return {
    push(x) {
      if (broken)
        return

      chunks.push(shared && (paused || owning) ? own(x) : x);
      run();
    },
    paused() {
      return paused
    },
    owns(x) {
      return !shared || owned.has(x)
    },
    own(x) {
      owning = x;
      x && settle();
    },
    pause() {
      paused = true;
      settle();
    },
    resume() {
      paused = false;
      run();
    }
  }

  function own(x) {
    const copy = Buffer.from(x);
    owned.add(copy);
    return copy
  }

  function settle() {
    if (!shared)
      return

    data && at < data.length && !owned.has(data) && (data = own(data.subarray(at)), at = 0);
    for (let i = 0; i < chunks.length; i++)
      owned.has(chunks[i]) || (chunks[i] = own(chunks[i]));
  }

  function run() {
    if (running)
      return

    running = true;
    try {
      while (true) {
        if (broken || paused || !(data && at < data.length || next()))
          break
        part ? fill() : frame();
      }
    } finally {
      running = false;
    }
  }

  function invalid(type, length) {
    if (length >= 4 && (length <= 30000 || length <= largest && long.has(type)))
      return false

    broken = true;
    chunks.length = 0;
    data = part = null;
    at = filled = 0;
    const error = Object.assign(new Error('The server sent a ' + String.fromCharCode(type) + ' message with an invalid length (' + length + ')'), { code: 'PROTOCOL_ERROR' });
    onerror && onerror(error);
    return true
  }

  function next() {
    data = chunks.shift() || null;
    at = 0;
    return data !== null
  }

  function frame() {
    const left = data.length - at;
    if (left < 5)
      return start(5)

    const length = data.readInt32BE(at + 1);
    if (invalid(data[at], length))
      return

    const end = at + 1 + length;
    if (end > data.length)
      return start(end - at)

    const begin = at;
    at = end;
    onframe(data[begin], data, begin, end);
  }

  function start(length) {
    part = Buffer.allocUnsafe(length);
    shared && owned.add(part);
    filled = data.copy(part, 0, at);
    at = data.length;
  }

  function fill() {
    const n = data.copy(part, filled, at, at + part.length - filled);
    filled += n;
    at += n;
    if (filled < part.length)
      return

    if (part.length === 5) {
      const head = part
          , length = head.readInt32BE(1);
      if (invalid(head[0], length))
        return

      part = Buffer.allocUnsafe(1 + length);
      shared && owned.add(part);
      filled = head.copy(part);
      return filled === part.length && done()
    }
    done();
  }

  function done() {
    const x = part;
    part = null;
    onframe(x[0], x, 0, x.length);
  }
}

const errorFields = {
  83: 'severity_local',
  86: 'severity',
  67: 'code',
  77: 'message',
  68: 'detail',
  72: 'hint',
  80: 'position',
  112: 'internal_position',
  113: 'internal_query',
  87: 'where',
  115: 'schema_name',
  116: 'table_name',
  99: 'column_name',
  100: 'data_type_name',
  110: 'constraint_name',
  70: 'file',
  76: 'line',
  82: 'routine'
};

function error(x, start, end) {
  const fields = {};
  for (let i = start + 5; i < end - 1;) {
    const zero = x.indexOf(0, i + 1);
    fields[errorFields[x[i]] || String.fromCharCode(x[i])] = x.toString('utf8', i + 1, zero);
    i = zero + 1;
  }

  fields.severity || (fields.severity = fields.severity_local);
  return fields
}

const text$2 = typeof Buffer.prototype.utf8Slice === 'function'
  ? (x, start, end) => x.utf8Slice(start, end)
  : (x, start, end) => x.toString('utf8', start, end);

const u32 = (x, i) => ((x[i] << 24) | (x[i + 1] << 16) | (x[i + 2] << 8) | x[i + 3]) >>> 0
    , u16 = (x, i) => (x[i] << 8) | x[i + 1]
    , field = (name, table, number, type) => ({ name, table, number, type });

function rowDescription(x, start, end, make = field) {
  const columns = new Array((x[start + 5] << 8) | x[start + 6]);
  for (let i = start + 7, j = 0; j < columns.length; j++) {
    let zero = i;
    while (x[zero] !== 0)
      zero++;
    columns[j] = make(text$2(x, i, zero), u32(x, zero + 1), u16(x, zero + 5), u32(x, zero + 7));
    i = zero + 19;
  }
  return columns
}

function parameterDescription(x, start) {
  const oids = new Array(x.readUInt16BE(start + 5));
  for (let j = 0; j < oids.length; j++)
    oids[j] = x.readUInt32BE(start + 7 + j * 4);

  return oids
}

function digits(x, start, end) {
  let n = 0;
  for (let i = start; i < end; i++)
    n = n * 10 + x[i] - 48;
  return n
}

function word(x, start, end) {
  if (end - start !== 6 || x[start + 2] !== 76 && x[start + 2] !== 83 && x[start + 2] !== 68)
    return text$2(x, start, end)

  const a = x[start]
      , b = x[start + 1]
      , c = x[start + 2]
      , d = x[start + 3]
      , e = x[start + 4]
      , f = x[start + 5];
  return a === 83 && b === 69 && c === 76 && d === 69 && e === 67 && f === 84 ? 'SELECT'
    : a === 73 && b === 78 && c === 83 && d === 69 && e === 82 && f === 84 ? 'INSERT'
    : a === 85 && b === 80 && c === 68 && d === 65 && e === 84 && f === 69 ? 'UPDATE'
    : a === 68 && b === 69 && c === 76 && d === 69 && e === 84 && f === 69 ? 'DELETE'
    : text$2(x, start, end)
}

function commandComplete(x, start, end) {
  const first = start + 5;

  let e = end - 1
    , count = null;

  while (true) {
    let s = e - 1;
    while (s >= first && x[s] >= 48 && x[s] <= 57)
      s--;
    if (s === e - 1 || s < first || x[s] !== 32)
      break
    count === null && (count = e - s > 16 ? +text$2(x, s + 1, e) : digits(x, s + 1, e));
    e = s;
  }

  return { command: word(x, first, e), count }
}

function readyForQuery(x, start) {
  return String.fromCharCode(x[start + 5])
}

function notification(x, start) {
  const zero = x.indexOf(0, start + 9);
  return {
    pid: x.readInt32BE(start + 5),
    channel: x.toString('utf8', start + 9, zero),
    payload: x.toString('utf8', zero + 1, x.indexOf(0, zero + 1))
  }
}

function parameterStatus(x, start) {
  const zero = x.indexOf(0, start + 5);
  return [x.toString('utf8', start + 5, zero), x.toString('utf8', zero + 1, x.indexOf(0, zero + 1))]
}

function backendKeyData(x, start) {
  return { pid: x.readInt32BE(start + 5), secret: x.readInt32BE(start + 9) }
}

const noop$3 = () => {}
    , agent = globalThis.navigator && globalThis.navigator.userAgent || ''
    , workers = agent.startsWith('Cloudflare-Workers')
    , deno = /^Deno\/(\d+)\.(\d+)/.exec(agent || '')
    , onreadSafe = !agent || agent.startsWith('Node.js') || agent.startsWith('Bun') || !!deno && deno[1] * 1000 + +deno[2] >= 2008
    , node = !agent || agent.startsWith('Node.js')
    , contexts = new WeakMap();

async function Socket(options, host, port, track = noop$3) {
  const raw = options.socket
    ? await options.socket(options, host, port)
    : await connect(options, host, port, track);

  return wrap(raw, host)
}

function secureOptions(ssl) {
  return ssl === 'require' || ssl === 'allow' || ssl === 'prefer'
    ? workers ? {} : { rejectUnauthorized: false }
    : typeof ssl === 'object' ? context(ssl) : {}
}

function context(ssl) {
  if (!node || ssl.secureContext || !ssl.ca)
    return ssl

  const values = { ...ssl };
  let last = contexts.get(ssl);
  last && same(values, last.values) || contexts.set(ssl, last = { values, secureContext: tls.createSecureContext(values) });
  return { ...values, secureContext: last.secureContext }
}

function same(a, b) {
  return [...Object.keys(a), ...Object.keys(b)].every(k => a[k] === b[k])
}

const secured = options => !!options.ssl && options.ssl !== 'disable';

const direct = options => secured(options) && options.sslnegotiation === 'direct';

function connect(options, host, port, track) {
  return new Promise((resolve, reject) => {
    const tlsNow = direct(options)
        , plain = !secured(options)
        , reads = (plain || tlsNow) && onreadSafe && options.onread !== false && {
          buffer: Buffer.allocUnsafe(65536),
          callback: (n, b) => socket.ondata(b.subarray(0, n))
        }
        , target = options.path ? { path: options.path } : { port, host }
        , socket = tlsNow
          ? tls.connect({
            ...target,
            servername: net.isIP(host || '') || options.path ? undefined : host,
            ...secureOptions(options.ssl),
            ALPNProtocols: ['postgresql'],
            ...(reads ? { onread: reads } : {})
          })
          : net.connect({ ...target, ...(reads ? { onread: reads } : {}) });
    track(socket);
    socket.shared = !!reads;
    socket.secure = tlsNow;
    socket.ondata = noop$3;
    socket.once('error', reject);
    socket.once(tlsNow ? 'secureConnect' : 'connect', () => {
      socket.off('error', reject);
      socket.setNoDelay(true);
      resolve(socket);
    });
  })
}

function wrap(socket, host) {
  let closed = false
    , failure = null;

  socket.shared && (socket.ondata = data);

  const x = {
    ondata: noop$3,
    ondrain: noop$3,
    onclose: noop$3,
    get raw() { return socket },
    get closed() { return closed },
    get shared() { return !!socket.shared },
    get negotiated() { return !!socket.secure || !!socket.negotiated },
    get serial() { return workers || !!socket.serial },
    certificate() {
      const x = typeof socket.getPeerCertificate === 'function' && socket.getPeerCertificate();
      return x && x.raw || null
    },
    write: data => !closed && socket.write(data),
    upgrade,
    pause: () => socket.pause(),
    resume: () => socket.resume(),
    ref: () => socket.ref && socket.ref(),
    unref: () => socket.unref && socket.unref(),
    end(data) {
      closed || (data ? socket.end(data) : socket.end());
    },
    destroy(error) {
      error && !failure && (failure = error);
      socket.destroy();
    },
    keepAlive(seconds) {
      seconds && socket.setKeepAlive && socket.setKeepAlive(true, 1000 * seconds);
    }
  };

  listen();
  return x

  function listen() {
    socket.on('data', data);
    socket.on('drain', drain);
    socket.on('error', error);
    socket.on('close', close);
  }

  function unlisten() {
    socket.off('data', data);
    socket.off('drain', drain);
    socket.off('error', error);
    socket.off('close', close);
  }

  function data(buffer) { x.ondata(buffer); }
  function drain() { x.ondrain(); }
  function error(err) {
    failure || (failure = err);
    socket.destroy();
    close();
  }

  function close() {
    if (closed)
      return

    closed = true;
    x.onclose(failure);
  }

  function upgrade(options = {}) {
    return new Promise((resolve, reject) => {
      unlisten();
      const secure = tls.connect({
        socket,
        host: host || undefined,
        servername: net.isIP(host || '') ? undefined : host,
        ...options
      });
      const fail = err => {
        secure.off('secureConnect', ready);
        reject(err);
      };
      function ready() {
        secure.off('error', fail);
        socket = secure;
        listen();
        resolve(x);
      }
      secure.once('secureConnect', ready);
      secure.once('error', fail);
    })
  }
}

const R = 82
    , S = 83
    , K = 75
    , E = 69
    , N = 78
    , D = 68
    , Z = 90;

async function open(options, signal = { aborted: false, sockets: new Set() }, first = 0) {
  const hosts = options.path ? [null] : options.host
      , wanted = options.target_session_attrs
      , passes = wanted === 'prefer-standby' ? ['standby', 'any'] : [wanted || 'any'];

  let last;

  for (const want of passes) {
    for (let n = 0; n < hosts.length; n++) {
      const i = (first + n) % hosts.length
          , host = hosts[i]
          , port = options.port[i] || options.port[0]
          , [failed, error, ready] = await traced(options, host, port, signal).then(x => [false, null, x], x => [true, x]);
      if (!failed && fits(want, ready.attributes))
        return (ready.index = i, ready)
      failed || ready.socket.end(Terminate());
      last = failed ? error : Errors.connection('CONNECTION_DESTROYED', options, host, port);
      if (signal.aborted)
        throw last
    }
  }

  throw last
}

function traced(options, host, port, signal) {
  if (!active(channels.connect))
    return attempt(options, host, port, signal)

  const context = {
    host: options.path ? null : host,
    port: options.path ? null : port,
    path: options.path || null,
    database: options.database,
    user: userName(options),
    ssl: secured(options),
    sslnegotiation: options.sslnegotiation || 'postgres'
  };
  let promise;
  start(channels.connect, context, () => promise = attempt(options, host, port, signal));

  return promise.then(ready => {
    finish(channels.connect, context, null, {
      pid: ready.backend.pid,
      status: ready.status,
      readOnly: ready.attributes.readOnly,
      standby: ready.attributes.standby
    });
    return ready
  }, error => {
    finish(channels.connect, context, error);
    throw error
  })
}

function fits(want, { readOnly, standby }) {
  return want === 'any'
      || (want === 'read-write' && !readOnly)
      || (want === 'read-only' && readOnly)
      || (want === 'primary' && !standby)
      || (want === 'standby' && standby)
}

function attempt(options, host, port, signal) {
  const { setTimeout, clearTimeout } = options.timers
      , fail = code => Errors.connection(code, options, host, port);

  return new Promise((resolve, reject) => {
    const timer = options.connect_timeout && setTimeout(() => done(true, fail('CONNECT_TIMEOUT')), options.connect_timeout * 1000);

    let socket = null
      , raw = null
      , settled = false;

    session().then(x => done(false, null, x), e => done(true, e));

    function done(failed, error, ready) {
      if (settled)
        return

      settled = true;
      timer && clearTimeout(timer);
      socket && signal.sockets.delete(socket);
      signal.aborted && !failed && (failed = true, error = fail('CONNECTION_DESTROYED'));

      if (failed) {
        socket ? socket.destroy() : raw && raw.destroy();
        return reject(error)
      }

      ready.socket.onclose = () => {};
      resolve(ready);
    }

    async function session() {
      socket = await Socket(options, host, port, x => raw = x);
      if (settled || signal.aborted)
        return (socket.destroy(), done(true, fail('CONNECTION_DESTROYED')))

      signal.sockets.add(socket);
      socket.onclose = error => done(true, signal.aborted ? fail('CONNECTION_DESTROYED') : error && error.code ? error : fail('CONNECTION_CLOSED'));
      socket.keepAlive(options.keep_alive);
      await negotiate(socket, options);
      const user = typeof options.user === 'function' ? await options.user() : options.user;
      return startup(user, options.database || user)
    }

    function startup(user, database) {
      return new Promise((resolve, reject) => {
        const stored = () => pgpass(options.passfile, options.path ? 'localhost' : host, port, database, user) || ''
            , auth = Auth({ user, pass: options.pass || stored, binding: options.channel_binding, require: options.require_auth, socket })
            , parameters = {}
            , backend = { pid: null, secret: null }
            , frames = Frames(frame, false, reject)
            , rows = [];

        let probing = false
          , status = null
          , authing = Promise.resolve();

        socket.ondata = x => frames.push(x);
        socket.write(Startup({ user, database, client_encoding: 'UTF8', ...options.connection }));

        function frame(type, x, start, end) {
          try {
            type === R ? authenticate(Buffer.from(x.subarray(start, end)))
              : type === S ? (([k, v]) => parameters[k] = v)(parameterStatus(x, start))
              : type === K ? Object.assign(backend, backendKeyData(x, start))
              : type === E ? reject(Errors.postgres(error(x, start, end)))
              : type === N ? notice(error(x, start, end))
              : type === D ? rows.push(x.toString('utf8', start + 11, start + 11 + x.readInt32BE(start + 7)))
              : type === Z && settled(readyForQuery(x, start), Buffer.from(x.subarray(end)));
          } catch (error) {
            reject(error);
          }
        }

        function notice(x) {
          try {
            options.onnotice ? options.onnotice(x) : options.onnotice === false || console.log(x); // eslint-disable-line
          } catch (error) {
          }
        }

        function authenticate(x) {
          authing = authing.then(() => auth(x)).then(reply => reply && socket.write(reply));
          authing.catch(reject);
        }

        function settled(x, rest) {
          authing.then(() => ready(x, rest), () => {});
        }

        function ready(x, rest) {
          if (!auth.authenticated)
            return reject(Errors.generic('AUTHENTICATION_INCOMPLETE', 'The server was ready before it accepted the authentication'))

          status = x;
          const known = 'in_hot_standby' in parameters && 'default_transaction_read_only' in parameters;

          if (options.target_session_attrs && !known && !probing) {
            probing = true;
            return socket.write(Query('show transaction_read_only; select pg_catalog.pg_is_in_recovery()'))
          }

          const later = [];
          frames.pause();
          socket.ondata = x => later.push(Buffer.from(x));
          resolve({
            socket,
            get rest() {
              return later.length ? Buffer.concat([rest, ...later]) : rest
            },
            backend,
            parameters,
            status,
            attributes: {
              readOnly: (known ? parameters.default_transaction_read_only : rows[0]) === 'on',
              standby: known ? parameters.in_hot_standby === 'on' : rows[1] === 't'
            },
            host,
            port,
            cancel: () => cancel(options, host, port, backend)
          });
        }
      })
    }
  })
}

async function negotiate(socket, options) {
  if (!secured(options) || socket.negotiated)
    return

  const ssl = options.ssl
      , tls = secureOptions(ssl);

  if (options.sslnegotiation === 'direct')
    return socket.upgrade({ ...tls, ALPNProtocols: ['postgresql'] })

  const answer = new Promise(r => socket.ondata = x => r(x[0]));
  socket.write(SSLRequest());

  if (await answer === S)
    return socket.upgrade(tls)

  if (ssl !== 'prefer' && ssl !== 'allow')
    throw Errors.generic('SSL_NOT_SUPPORTED', 'The server does not support SSL connections')
}

function cancel(options, host, port, { pid, secret }) {
  const { setTimeout, clearTimeout } = options.timers;

  return new Promise((resolve, reject) => {
    let socket = null
      , raw = null
      , written = false
      , settled = false;

    const limit = options.cancel_timeout || options.connect_timeout
        , timer = limit && setTimeout(() => done(!written && Errors.connection('CONNECT_TIMEOUT', options, host, port)), limit * 1000);

    Socket(options, host, port, x => raw = x).then(async x => {
      socket = x;
      if (settled)
        return socket.destroy()

      await negotiate(socket, options);
      socket.onclose = () => done(null, true);
      written = true;
      socket.end(Cancel(pid, secret));
    }).catch(done);

    function done(error, closed) {
      if (settled)
        return

      settled = true;
      timer && clearTimeout(timer);
      socket ? socket.destroy() : raw && raw.destroy();
      error ? reject(error) : resolve(!!closed);
    }
  })
}

const salted = new Map();

const methods = { 3: 'password', 5: 'md5', 7: 'gss', 9: 'sspi', 10: 'scram-sha-256' }
    , requested = {
      none: 'server did not complete authentication',
      password: 'server requested a cleartext password',
      md5: 'server requested a hashed password',
      gss: 'server requested GSSAPI authentication',
      sspi: 'server requested SSPI authentication',
      'scram-sha-256': 'server requested SASL authentication'
    };

function refuse(require, method) {
  const list = require.split(',').map(x => x.trim())
      , negated = list[0][0] === '!'
      , listed = list.includes(negated ? '!' + method : method);

  if (negated === listed)
    throw Errors.generic('AUTH_METHOD_REFUSED', 'authentication method requirement "' + require + '" failed: ' + requested[method])
}

function Auth({ user, pass, binding = 'prefer', require = null, socket }) {
  let nonce
    , used = null
    , signature
    , verified = true
    , bound = false
    , header = 'n,,';

  respond.authenticated = false;
  return respond

  async function respond(x) {
    const type = x.readInt32BE(5)
        , method = type === 0 ? used === null && 'none' : methods[type];

    require && method && refuse(require, method);
    method && method !== 'none' && (used = method);

    if ((type === 3 || type === 5) && binding === 'require')
      throw unbound('the server asked for ' + (type === 3 ? 'a cleartext' : 'an MD5') + ' password')

    return type === 0 ? ok()
      : type === 3 ? Password(await password())
      : type === 5 ? Password('md5' + md5(Buffer.concat([Buffer.from(md5(await password() + user)), x.subarray(9, 13)])))
      : type === 10 ? start(x)
      : type === 11 ? proceed(x, await password())
      : type === 12 ? finish(x)
      : unsupported(type)
  }

  function start(x) {
    const offered = x.toString('utf8', 9).split('\0')
        , certificate = binding !== 'disable' && socket && socket.certificate && socket.certificate()
        , hash = certificate && endpoint(certificate)
        , plus = !!hash && offered.includes('SCRAM-SHA-256-PLUS');

    if (binding === 'require' && !plus)
      throw unbound(offered.includes('SCRAM-SHA-256-PLUS') ? 'the server certificate could not be hashed for it' : 'the server did not offer it')

    if (!plus && !offered.includes('SCRAM-SHA-256'))
      throw Errors.generic('SASL_MECHANISM_NOT_SUPPORTED', 'The server offered no supported SASL mechanism')

    header = plus ? 'p=tls-server-end-point,,' : hash ? 'y,,' : 'n,,';
    bound = plus ? hash : false;
    nonce = crypto$1.randomBytes(18).toString('base64');
    verified = false;
    return SASL(plus ? 'SCRAM-SHA-256-PLUS' : 'SCRAM-SHA-256', header + 'n=*,r=' + nonce)
  }

  function proceed(x, pass) {
    const res = x.toString('utf8', 9).split(',').reduce((acc, x) => (acc[x[0]] = x.slice(2), acc), {})
        , key = sha256(pass + '\0' + res.s + '\0' + res.i).toString('base64');

    if (!res.r.startsWith(nonce))
      throw Errors.generic('SASL_NONCE_MISMATCH', 'The server nonce does not start with the client nonce')

    if (!salted.has(key)) {
      salted.size >= 64 && salted.delete(salted.keys().next().value);
      salted.set(key, crypto$1.pbkdf2Sync(pass, Buffer.from(res.s, 'base64'), +res.i, 32, 'sha256'));
    }

    const saltedPassword = salted.get(key)
        , clientKey = hmac(saltedPassword, 'Client Key')
        , channel = (bound ? Buffer.concat([Buffer.from(header), bound]) : Buffer.from(header)).toString('base64')
        , auth = 'n=*,r=' + nonce + ',r=' + res.r + ',s=' + res.s + ',i=' + res.i + ',c=' + channel + ',r=' + res.r;

    signature = hmac(hmac(saltedPassword, 'Server Key'), auth).toString('base64');
    return SASLResponse('c=' + channel + ',r=' + res.r + ',p=' + xor(clientKey, hmac(sha256(clientKey), auth)).toString('base64'))
  }

  function finish(x) {
    if (!signature || x.toString('utf8', 9).split('\0', 1)[0].slice(2) !== signature)
      throw Errors.generic('SASL_SIGNATURE_MISMATCH', 'The server did not return the correct signature')

    verified = true;
    return null
  }

  function ok() {
    if (!verified)
      throw Errors.generic('SASL_SIGNATURE_MISMATCH', 'The server ended SCRAM authentication without proving it knows the password')

    if (binding === 'require' && !bound)
      throw unbound('the server authenticated without it')

    respond.authenticated = true;
    return null
  }

  function unsupported(type) {
    throw Errors.generic('AUTH_TYPE_NOT_IMPLEMENTED', 'Authentication type ' + type + ' is not supported')
  }

  function password() {
    return Promise.resolve(typeof pass === 'function' ? pass() : pass)
  }
}

function unbound(reason) {
  return Errors.generic('CHANNEL_BINDING_REQUIRED', 'channel_binding is require, but ' + reason)
}

const signatures = {
  '2a864886f70d010104': 'sha256',
  '2a864886f70d010105': 'sha256',
  '2a864886f70d01010e': 'sha224',
  '2a864886f70d01010b': 'sha256',
  '2a864886f70d01010c': 'sha384',
  '2a864886f70d01010d': 'sha512',
  '2a8648ce3d0401': 'sha256',
  '2a8648ce3d040301': 'sha224',
  '2a8648ce3d040302': 'sha256',
  '2a8648ce3d040303': 'sha384',
  '2a8648ce3d040304': 'sha512',
  '2a8648ce380403': 'sha256',
  '608648016503040302': 'sha256'
};

const digests = {
  '2b0e03021a': 'sha256',
  '608648016503040201': 'sha256',
  '608648016503040202': 'sha384',
  '608648016503040203': 'sha512',
  '608648016503040204': 'sha224'
};

function endpoint(certificate) {
  try {
    const x = Buffer.from(certificate)
        , algorithm = signature(x);
    return algorithm ? crypto$1.createHash(algorithm).update(x).digest() : null
  } catch (_) {
    return null
  }
}

function signature(x) {
  const certificate = der(x, 0)
      , tbs = der(x, certificate.body)
      , algorithm = der(x, tbs.end)
      , oid = der(x, algorithm.body)
      , name = x[oid.start] === 0x06 && x.toString('hex', oid.body, oid.end);

  if (name !== '2a864886f70d01010a')
    return signatures[name]

  if (oid.end >= algorithm.end)
    return 'sha256'

  const params = der(x, oid.end)
      , first = params.body < params.end && der(x, params.body);

  if (!first || x[first.start] !== 0xa0)
    return 'sha256'

  const hash = der(x, der(x, first.body).body);
  return digests[x.toString('hex', hash.body, hash.end)]
}

function der(x, start) {
  let length = x[start + 1]
    , body = start + 2;

  if (length & 0x80) {
    const n = length & 0x7f;
    length = 0;
    for (let i = 0; i < n; i++)
      length = length * 256 + x[body + i];
    body += n;
  }

  if (body + length > x.length)
    throw new Error('Truncated certificate')

  return { start, body, end: body + length }
}

function md5(x) {
  return crypto$1.createHash('md5').update(x).digest('hex')
}

function hmac(key, x) {
  return crypto$1.createHmac('sha256', key).update(x).digest()
}

function sha256(x) {
  return crypto$1.createHash('sha256').update(x).digest()
}

function xor(a, b) {
  const x = Buffer.allocUnsafe(a.length);
  for (let i = 0; i < a.length; i++)
    x[i] = a[i] ^ b[i];
  return x
}

function pgpass(file, host, port, database, user) {
  if (!file)
    return null

  let text;
  try {
    const stat = fs.statSync(file);
    if (!stat.isFile() || (process.platform !== 'win32' && (stat.mode & 0o077)))
      return null
    text = fs.readFileSync(file, 'utf8');
  } catch (_) {
    return null
  }
  const wanted = [host, String(port), database, user];
  for (const line of text.split(/\r?\n/)) {
    const fields = line && line[0] !== '#' ? split$1(line) : [];
    if (fields.length === 5 && wanted.every((x, i) => fields[i] === '*' || fields[i] === x))
      return fields[4]
  }
  return null
}

function split$1(line) {
  const fields = [];
  let field = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '\\' && i + 1 < line.length)
      field += line[++i];
    else if (c === ':' && fields.length < 4)
      fields.push(field), field = '';
    else
      field += c;
  }
  fields.push(field);
  return fields
}

const slow = 100;
const notable = 5;

const text$1 = text$2
    , noop$2 = () => {}
    , ending = /^\s*(commit|end|abort|rollback(?!\s+to\b)|prepare\s+transaction)\b/i
    , limit$1 = 1000
    , refused = 'postgres.js: query could not be built'
    , skip = Symbol('skip')
    , held = Symbol('held')
    , unknown = 100
    , states = new WeakMap()
    , after = 16
    , variety = 16;

let ids = 1
  , compiles = true;

function Connection(ready, options, events) {
  const { socket } = ready
      , timers = options.timers
      , defer = timers.nextTick || process.nextTick
      , { transform } = options
      , sent = []
      , unflushed = []
      , pending = []
      , running = new Set()
      , open = new Set()
      , prepared = new Map()
      , plains = new WeakMap()
      , out = Writer()
      , frames = Frames(frame, socket.shared, error => (connection.fatal = error, socket.destroy()));

  let stash = null
    , heard = timers.now()
    , at = heard
    , rolling = false
    , fence = null
    , drained = null
    , status = ready.status
    , flushing = false
    , closed = null
    , closing = null
    , portals = 0
    , traced = 0
    , epoch = 0;

  const connection = {
    id: ids++,
    host: ready.host,
    port: ready.port,
    backend: ready.backend,
    parameters: ready.parameters,
    prepared,
    sent,
    pending,
    status,
    closed: null,
    closing: false,
    blocker: null,
    cancelling: 0,
    headSince: 0,
    weight: 0,
    heavies: 0,
    notables: 0,
    lease: null,
    loading: false,
    typing: null,
    releasing: false,
    retiring: false,
    retired: null,
    index: 0,
    idleSince: 0,
    idleTimer: null,
    lifeTimer: null,
    fatal: null,
    uncertain: false,
    onended: null,
    send,
    batch,
    simple,
    describe: describe$1,
    local,
    cancel,
    close: close$1,
    destroy,
    go,
    ref: () => socket.ref(),
    unref: () => socket.unref()
  };

  socket.ondata = x => (heard = at = timers.now(), frames.push(x));
  socket.ondrain = ondrain;
  socket.onclose = onclose;
  ready.rest && ready.rest.length && frames.push(ready.rest);
  socket.resume();

  return connection

  function ondrain() {
    const x = drained;
    drained = null;
    x && x();
  }

  function schedule(now) {
    if (now || out.length >= 65536)
      return flush$1()

    flushing || (flushing = true, defer(flush$1));
    return true
  }

  function flush$1() {
    flushing = false;
    unflushed.length && stamp();
    if (closed)
      return (out.take(), true)

    return out.length ? socket.write(out.take()) : true
  }

  function holds(x) {
    return x.describing
      || (x.described && socket.serial && !x.nosync && !x.done)
      || (x.gate && x.learn && !x.error)
      || (!!x.error && !x.done)
      || (x.flushing && !x.synced)
      || (x.streaming && x.open)
      || (x.alone && !x.done)
  }

  function refresh() {
    connection.blocker && !holds(connection.blocker) && (connection.blocker = null);
    release();
  }

  function queue(x) {
    if (closed)
      return settleError(x, copy(closed))

    if (connection.blocker && connection.blocker.streaming && connection.blocker.open)
      return settleError(x, Errors.generic('COPY_IN_PROGRESS', 'You cannot execute queries during copy'))

    x.query && (x.query.state = connection.backend);
    if (fence)
      pending.splice(pending.indexOf(fence), 0, x);
    else if (x.ends && open.size)
      pending.push(fence = x);
    else if (connection.blocker || connection.cancelling || pending.length)
      pending.push(x);
    else
      return (write(x), schedule())

    release();
  }

  function release() {
    while (!connection.blocker && !connection.cancelling && pending.length && pending[0] !== fence)
      write(pending.shift());

    schedule();
  }

  function write(x) {
    if (x.kind === 'local' && sent.length === 0)
      return queueMicrotask(() => settle(x))

    const mark = out.length;
    let result;
    try {
      result = x.write(x);
    } catch (error) {
      x.own = error;
      result = skip;
    }
    if (result === held) {
      out.truncate(mark);
      x.loose = false;
      connection.blocker = sent.find(y => y.gate && holds(y)) || null;
      connection.blocker && connection.blocker.nosync && !connection.blocker.flushed && (connection.blocker.flushed = true, flush(out), schedule());
      return pending.unshift(x)
    }

    if (result === skip) {
      out.truncate(mark);
      x.fresh = null;
      x.parses = [];
      x.portal = '';
      x.describing = x.synced = x.flushing = x.open = false;
      if (x.batch) {
        x.entry = null;
        parse$1(out, '', refused);
        x.parses = [''];
        abort(x);
      } else if (!x.own || x.kind === 'step' || !connection.lease) {
        x.kind = 'local';
        uncost(x);
        x.cost = undefined;
        return sent.length === 0 ? queueMicrotask(() => settle(x)) : sent.push(x)
      } else {
        x.kind = 'simple';
        x.text = refused;
        x.results = [];
        x.entry = null;
        sync$1(x, true);
      }
    }
    x.fresh && register(x.fresh);
    x.portal && x.kind === 'query' && open.add(x);
    x.query && (x.query.active = sent.length === 0);
    x.ends && epoch++;
    x.epoch = epoch;
    options.scheduler && sent.length === 0 && (connection.headSince = timers.now());
    sent.push(x);
    holds(x) && (connection.blocker = x);
    x.trace && wrote(x);
  }

  function sync$1(x, refuse) {
    if (x.synced)
      return

    x.synced = true;
    refuse ? query$1(out, refused) : sync(out);
    schedule();
  }

  function register(entry) {
    const current = prepared.get(entry.name);
    current && prepared.delete(entry.name);
    prepared.set(entry.name, entry);
    entry.owner.entry = entry;
    entry.owner.fresh = null;
    if (prepared.size <= limit$1)
      return

    for (const [name, x] of prepared) {
      if (x.state !== 'parsing') {
        prepared.delete(name);
        close(out, 'S', name);
        return
      }
    }
  }

  function drop(entry) {
    prepared.get(entry.name) === entry && prepared.delete(entry.name);
  }

  function send(query) {
    const { statement } = query.wire
        , x = Exchange('query', query, connection.lease, extended);

    x.statement = statement;
    x.ends = statement.ends === undefined ? (statement.ends = ending.test(statement.text)) : statement.ends;
    options.scheduler && cost(x);
    queue(x);
  }

  function batch(query, parts) {
    const b = {
      query, parts, results: new Array(parts.length), settled: new Array(parts.length).fill(false),
      left: parts.length, error: null, index: -1, aborted: null
    };

    parts.forEach((part, i) => {
      part.resolve = result => batched(b, i, null, result);
      part.reject = error => batched(b, i, error);
      if (b.aborted)
        return batched(b, i, skipped(b.aborted, i))

      const x = Exchange('query', part, connection.lease, extended);
      x.statement = part.wire.statement;
      x.ends = x.statement.ends === undefined ? (x.statement.ends = ending.test(x.statement.text)) : x.statement.ends;
      x.batch = b;
      x.nosync = i < parts.length - 1;
      options.scheduler && cost(x);
      queue(x);
    });
  }

  function batched(b, i, error, result) {
    if (b.settled[i])
      return

    b.settled[i] = true;
    b.left--;
    error
      ? (b.error === null || (i < b.index && !error.skipped)) && (b.error = error, b.index = i)
      : b.results[i] = result;

    if (b.left)
      return

    const { query, parts, results } = b;
    if (b.error) {
      b.error.index = b.index;
      parts.forEach((part, j) => {
        Query$1.prototype.reject.call(part, j === b.index ? b.error : skipped(b.error, b.index));
        part.catch(noop$2);
      });
      return query.reject(b.error)
    }

    parts.forEach((part, j) => Query$1.prototype.resolve.call(part, results[j]));
    query.resolve(results);
  }

  function skipped(error, index) {
    const x = copy(error);
    x.index = index;
    x.skipped = true;
    return x
  }

  function part(x) {
    sent.shift();
    options.scheduler && timed(x);
    x.done = true;
    x.open = false;
    x.trace && traced--;
    connection.blocker === x && (connection.blocker = null);
    settle(x);
    const next = sent[0];
    if (next && next.query) {
      next.query.active = true;
      next.cancel && turn(next);
    }
    release();
  }

  function abort(x) {
    if (x.aborted)
      return

    x.aborted = true;
    const b = x.batch
        , error = x.own || x.error;

    b.aborted = error;
    let synced = !x.nosync && x.synced;
    const at = sent.indexOf(x);
    for (let i = at === -1 ? sent.length : at + 1; i < sent.length;) {
      const y = sent[i];
      if (y.batch === b) {
        sent.splice(i, 1);
        synced = synced || (!y.nosync && y.synced);
        drop(y);
        connection.blocker === y && (connection.blocker = null);
      } else {
        i++;
      }
    }

    for (let i = 0; i < pending.length;) {
      const y = pending[i];
      y.batch === b ? (pending.splice(i, 1), drop(y)) : i++;
    }

    synced || sync(out);
    x.nosync = false;
    x.synced = true;
    schedule();

    function drop(y) {
      y.entry && y.entry.owner === y && y.entry.state === 'parsing' && (y.entry.state = 'stale');
      y.done = true;
      y.trace && traced--;
      uncost(y);
      settleError(y, skipped(error, b.parts.indexOf(y.query)));
    }
  }

  function cost(x) {
    const { query } = x;
    query.cost && !query.cursorFn && !query.streaming && (x.cost = query.cost.est === undefined ? unknown : query.cost.est);
    if (x.cost === undefined)
      return

    connection.weight += x.cost;
    x.cost >= slow && connection.heavies++;
    x.cost >= notable && connection.notables++;
  }

  function uncost(x) {
    if (x.cost === undefined)
      return

    connection.weight -= x.cost;
    x.cost >= slow && connection.heavies--;
    x.cost >= notable && connection.notables--;
  }

  function timed(x) {
    const t = at;

    if (x.cost !== undefined) {
      uncost(x);
      const sample = t - connection.headSince
          , c = x.query.cost;
      c.est = c.est === undefined || sample > c.est ? sample : c.est + (sample - c.est) * 0.1;
      events.ontimed && events.ontimed(sample, t);
    }

    connection.headSince = t;
  }

  function extended(x) {
    const { query } = x
        , { built } = query.wire
        , statement = x.statement
        , name = statement.name
        , current = name ? prepared.get(name) : null;

    if (query.cursorFn) {
      x.rows = query.cursorRows;
      x.portal = transaction() ? 'c' + portals++ : '';
      x.flushing = !x.portal;
    }

    x.streaming = x.open = !!query.streaming;

    if (current && current.state === 'parsing' && current.oids === null && current.owner && !current.owner.error) {
      if (!current.owner.loose)
        throw Errors.generic('STATEMENT_PENDING', 'A statement was used before its description arrived')

      current.owner.gate = true;
      return held
    }

    if (current && current !== x.previous && usable(current, statement)) {
      const b = query.isRaw === true || query.ownParsers ? null : binaries(current);
      x.entry = current;
      x.columns = b ? b.columns : current.columns;
      x.formats = b ? b.formats : null;
      x.values = serialize(current.oids, built, current);
      return run$1(x, name)
    }

    if (x.retried) {
      x.verify = true;
      parse$1(out, '', statement.text, built.oids);
      describe(out, 'S', '');
      flush(out);
      x.describing = true;
      return
    }

    const typed = !inferred(built);
    name && (x.fresh = Entry(name, x, typed ? built.oids : null));
    current && close(out, 'S', name);
    parse(x, name, statement.text, built.oids);
    describe(out, 'S', name);

    if (!typed && !loose(x, built)) {
      flush(out);
      x.describing = true;
      return
    }

    x.learn = true;
    x.values = typed ? serialize(built.oids, built, x.fresh || {}) : untyped(x, built);
    run$1(x, name);
  }

  function binaries(entry) {
    if (entry.binaryOf === entry.columns)
      return entry.binary

    const columns = entry.columns
        , formats = new Array(columns.length);

    let binary = null;
    for (let i = 0; i < columns.length; i++) {
      const decode = events.binary(columns[i].type);
      formats[i] = decode ? 1 : 0;
      decode && ((binary || (binary = columns.slice()))[i] = { ...columns[i], decode });
    }

    entry.binaryOf = columns;
    return entry.binary = binary && { columns: binary, formats }
  }

  function loose(x, built) {
    if (!events.plain || x.query.cursorFn || x.streaming)
      return false

    const { oids, values } = built
        , seen = x.statement.seen.params;
    for (let i = 0; i < oids.length; i++) {
      if (!oids[i] && values[i] !== null && !(seen && typeof values[i] === 'number' && isFinite(values[i])))
        return false
    }
    return x.loose = true
  }

  function untyped(x, built) {
    const { oids, values } = built
        , seen = x.statement.seen.params
        , out = new Array(values.length);

    for (let i = 0; i < values.length; i++) {
      out[i] = values[i] === null ? null
        : oids[i] ? events.serializer(oids[i])(values[i])
        : seen && dated(seen[i]) ? events.serializer(seen[i])(values[i])
        : '' + values[i];
    }

    return out
  }

  function parse(x, name, text, oids) {
    parse$1(out, name, text, oids);
    x.parses.push(name);
  }

  function run$1(x, name) {
    const mark = out.length;
    try {
      x.nosync
        ? (bind(out, x.portal, name, x.values, undefined, x.formats || undefined), execute(out, x.portal, x.rows))
        : run(out, x.portal, name, x.values, x.rows, x.flushing, x.formats);
    } catch (error) {
      out.truncate(mark);
      throw error
    }
    x.flushing || (x.synced = true);
    const oids = x.entry ? x.entry.oids : x.params || (x.loose ? null : x.query.wire.built.oids);
    oids ? debug(x.statement.text, x.values, oids) : (x.later = true);
  }

  function logged(item, oids) {
    item.later && oids && (item.later = false, debug(item.statement.text, item.values, oids));
  }

  function usable(entry, statement) {
    return entry.oids !== null && (entry.state === 'parsing' || (entry.state === 'ready' && entry.version === statement.version))
  }

  function learned(entry, statement) {
    const shape = entry.oids.join() + ':' + entry.columns.map(x => x.type).join();
    if (statement.shape !== shape) {
      statement.shape === undefined || statement.version++;
      statement.shape = shape;
    }
    entry.version = statement.version;
  }

  function inferred(built) {
    for (let i = 0; i < built.oids.length; i++) {
      if (!built.oids[i])
        return true
    }
    return false
  }

  function serialize(oids, built, cache) {
    const serializers = cache.serializers || (cache.serializers = oids.map((x, i) => events.serializer(built.oids[i] || x)))
        , values = built.values
        , out = new Array(values.length);

    for (let i = 0; i < values.length; i++) {
      out[i] = values[i] === null ? null : serializers[i](values[i]);
      out[i] === null || out[i] === undefined || typeof out[i] === 'string' || out[i] instanceof Uint8Array || Buffer.byteLength(out[i]);
    }

    return out
  }

  function transaction() {
    return !!connection.lease && connection.lease.kind === 'transaction'
  }

  function described(x) {
    x.describing = false;
    x.described = true;
    if (x.halted)
      return (x.own = x.halted, sync$1(x, !!connection.lease))

    const { built } = x.query.wire
        , name = x.statement.name
        , params = x.params || []
        , columns = x.columns || [];

    try {
      if (x.verify) {
        const previous = x.previous;
        if (previous && same(previous, params, columns)) {
          if (x.original) {
            x.own = x.original;
            return sync$1(x)
          }
        } else if (previous) {
          stale(previous);
          x.statement.version++;
        }
        x.values = serialize(params, built, {});
        return run$1(x, '')
      }
      const entry = x.entry;
      entry && (entry.oids = params, entry.columns = columns, learned(entry, x.statement));
      x.values = serialize(params, built, entry || {});
      run$1(x, name);
    } catch (error) {
      x.own = error;
      x.batch ? (parse$1(out, '', refused), x.parses.push(''), abort(x)) : sync$1(x, !!connection.lease);
    }
  }

  function same(entry, params, columns) {
    const a = entry.oids || []
        , b = entry.columns;

    return !!b
      && a.length === params.length && params.every((x, i) => x === a[i])
      && b.length === columns.length && columns.every((x, i) => x.type === b[i].type)
  }

  function describe$1(statement, oids, query) {
    return new Promise((resolve, reject) => {
      const x = Exchange('describe', null, connection.lease, x => {
        parse$1(out, '', statement.text, oids);
        describe(out, 'S', '');
        sync$1(x);
      });
      x.for = query || null;
      x.resolve = resolve;
      x.reject = reject;
      queue(x);
    })
  }

  function simple(query, sql) {
    const x = Exchange('simple', query, connection.lease, x => {
      debug(sql, [], []);
      query$1(out, sql);
      x.synced = true;
    });
    x.text = sql;
    x.results = [];
    x.ends = ending.test(sql);
    x.streaming = x.open = !!query.streaming;
    options.scheduler && cost(x);
    queue(x);
  }

  function local(query, error) {
    queue(Exchange('query', query, connection.lease, () => { throw error }));
  }

  function cancel(query) {
    if (query.parts)
      return cancelBatch(query)

    if (stash && sent[0] && sent[0].query === query) {
      sent[0].own = Errors.generic('57014', 'canceling statement due to user request');
      go();
      return Promise.resolve()
    }

    if (running.has(query) || (sent[0] && sent[0].query === query && sent[0].awaiting))
      return (query.aborted = Errors.generic('57014', 'canceling statement due to user request'), Promise.resolve())
    const i = pending.findIndex(x => x.query === query || x.for === query);

    if (i !== -1) {
      const [x] = pending.splice(i, 1);
      x === fence && (fence = null);
      uncost(x);
      settleError(x, Errors.generic('57014', 'canceling statement due to user request'));
      release();
      return Promise.resolve()
    }

    const x = sent.find(x => x.query === query || x.for === query);
    if (!x)
      return Promise.resolve()

    if (x.describing && (x === sent[0] || !query.timedOut))
      return (x.halted = Errors.generic('57014', 'canceling statement due to user request'), x === sent[0] ? cancelling(x) : Promise.resolve())

    if (x === sent[0] && x.completed)
      return (expect(x), Promise.resolve())

    if (x === sent[0] && (query.active || x.for))
      return cancelling(x)

    quiet(x);
    return new Promise((resolve, reject) => x.cancel = { resolve, reject })
  }

  function turn(x) {
    x.silence && (timers.clearTimeout(x.silence), x.silence = null);
    const go = () => {
      x.silence = null;
      if (closed || x.done || sent[0] !== x)
        return x.cancel.resolve()

      if (x.completed)
        return (expect(x), x.cancel.resolve())

      cancelling(x).then(x.cancel.resolve, x.cancel.reject);
    };

    x.query && x.query.timedOut && options.query_timeout
      ? x.silence = timers.setTimeout(go, options.query_timeout * 1000)
      : defer(go);
  }

  function quiet(x) {
    if (!options.cancel_timeout || x.silence)
      return

    const ms = options.cancel_timeout * 1000
        , check = () => {
          x.silence = null;
          const query = x.query || x.for;
          if (closed || x.done || !query || query.settled)
            return

          const idle = timers.now() - heard;
          idle >= ms
            ? destroy(Errors.generic('CANCEL_UNANSWERED', 'The server sent nothing within cancel_timeout (' + options.cancel_timeout + ' seconds) while a canceled query waited, so whether it ran is unknown'))
            : x.silence = timers.setTimeout(check, ms - idle);
        };

    x.silence = timers.setTimeout(check, ms);
  }

  function cancelling(x) {
    expect(x);
    connection.cancelling++;
    return ready.cancel().then(landed, error => {
      landed(true);
      throw error
    })
  }

  function landed(done) {
    connection.cancelling--;
    if (closed)
      return

    if (!done) {
      destroy(Errors.generic(
        'CANCEL_UNANSWERED',
        'The server did not close a cancel request in time, so the connection was closed rather than reused'
      ));
    } else if (!connection.cancelling) {
      release();
      events.onready(connection);
    }
  }

  function expect(x) {
    options.cancel_timeout && !x.unanswered && (x.unanswered = timers.setTimeout(() => unanswered(x), options.cancel_timeout * 1000));
  }

  function unanswered(x) {
    x.unanswered = null;
    const query = x.batch ? x.batch.query : x.query || x.for;
    if (closed || (x.done && !x.batch) || !query || query.settled)
      return

    destroy(Errors.generic(
      'CANCEL_UNANSWERED',
      'The server did not answer within cancel_timeout (' + options.cancel_timeout + ' seconds) after a query was canceled, '
        + 'so whether it ran is unknown'
    ));
  }

  function answered(x) {
    x.silence && (timers.clearTimeout(x.silence), x.silence = null);
    x.unanswered && (!x.batch || x.batch.query.settled) && (timers.clearTimeout(x.unanswered), x.unanswered = null);
  }

  function cancelBatch(query) {
    const x = sent.find(x => x.batch && x.batch.query === query);
    if (x) {
      if (x === sent[0])
        return cancelling(x)

      quiet(x);
      return new Promise((resolve, reject) => x.cancel = { resolve, reject })
    }

    const first = pending.find(x => x.batch && x.batch.query === query);
    if (first) {
      first.own = Errors.generic('57014', 'canceling statement due to user request');
      first.write = () => { throw first.own };
    }
    return Promise.resolve()
  }

  function close$1() {
    closing || (connection.closing = true, closing = new Promise(r => {
      connection.onended = r;
      idle() && terminate();
    }));
    return closing
  }

  function idle() {
    return sent.length === 0 && pending.length === 0
  }

  function terminate() {
    if (closed)
      return connection.onended && connection.onended()

    flush$1();
    socket.end(Terminate());
  }

  function destroy(error) {
    closing || (connection.closing = true, closing = Promise.resolve());
    socket.destroy(error);
  }

  function onclose(error) {
    if (closed)
      return

    out.take();
    connection.blocker = null;
    fence = null;
    connection.notables = 0;
    connection.weight = 0;
    connection.heavies = 0;
    const head = sent[0]
        , failed = head && head.error && head.error.severity === 'FATAL' ? head.error : null
        , fatal = connection.fatal || failed;
    connection.uncertain = !!(fatal && head && head.ends);
    connection.closed = closed = Errors.connection(closing ? 'CONNECTION_DESTROYED' : 'CONNECTION_CLOSED', options, ready.host, ready.port);
    closed.cause = fatal || error || undefined;
    sent.concat(pending).forEach(x => x.cancel && x.cancel.resolve());
    sent.splice(0).forEach(x => {
      x.stream && x.stream.destroy(closed);
      x.own ? settle(x)
        : failed ? settleError(x, x === head ? failed : copy(failed))
        : settleError(x, copy(closed));
    });
    pending.splice(0).forEach(x => x.own ? settle(x) : settleError(x, copy(closed)));
    running.forEach(query => query.settled || query.reject(decorate(query, copy(closed))));
    running.clear();
    open.clear();
    connection.onended && connection.onended();
    events.onclose(connection, closed);
  }

  function decorate(query, error) {
    return queryError(error, query, options.debug)
  }

  function settleError(x, error) {
    answered(x);
    x.kind === 'describe'
      ? x.reject(error)
      : x.query && !x.query.settled && x.query.reject(decorate(x.query, error));
  }

  function debug(text, values, oids) {
    typeof options.debug === 'function' && options.debug(connection.id, text, values, oids);
  }

  function wrote(x) {
    const trace = x.trace;
    traced++;
    trace.query = x.text || x.statement.text;
    trace.statement = x.statement ? x.statement.name : '';
    trace.parameters = options.debug ? x.query.parameters : undefined;
    trace.connection = connection.id;
    trace.host = connection.host;
    trace.port = connection.port;
    unflushed.push(trace);
  }

  function stamp() {
    const at = now();
    for (const trace of unflushed)
      trace.sent = at;
    unflushed.length = 0;
  }

  function first() {
    const x = sent[0];
    x && x.trace && x.trace.firstByte === null && (x.trace.firstByte = now());
  }

  function frame(type, x, start, end) {
    if (!events.typed && stash === null && (type === 84 || type === 116)
      && events.unknown(type === 84 ? rowDescription(x, start, end, oidOf) : parameterDescription(x, start))) {
      stash = { type, x: Buffer.from(x.subarray(start, end)) };
      frames.pause();
      return events.need(connection)
    }

    dispatch(type, x, start, end);
  }

  function go() {
    if (!stash)
      return

    const { type, x } = stash;
    at = timers.now();
    dispatch(type, x, 0, x.length);
    stash = null;
    wake();
  }

  function wake() {
    at = timers.now();
    frames.resume();
  }

  function dispatch(type, x, start, end) {
    traced && first();
    try {
      type === 68 ? DataRow(x, start) :
        type === 100 ? CopyData(x, start, end) :
        type === 90 ? ReadyForQuery(x, start) :
        type === 67 ? CommandComplete(x, start, end) :
        type === 50 ? BindComplete() :
        type === 49 ? ParseComplete() :
        type === 51 ? null :
        type === 116 ? ParameterDescription(x, start) :
        type === 84 ? RowDescription(x, start) :
        type === 110 ? NoData() :
        type === 69 ? ErrorResponse(x, start, end) :
        type === 115 ? PortalSuspended() :
        type === 73 ? EmptyQueryResponse() :
        type === 65 ? NotificationResponse(x, start) :
        type === 78 ? NoticeResponse(x, start, end) :
        type === 83 ? ParameterStatus(x, start) :
        type === 71 ? CopyInResponse() :
        type === 72 ? CopyOutResponse() :
        type === 87 ? CopyBothResponse() :
        type === 99 ? CopyDone() :
        type === 86 ? unsupported('FunctionCallResponse') :
        type === 118 ? unsupported('NegotiateProtocolVersion') :
        null;
    } catch (error) {
      const x = sent[0];
      x ? fail(x, error) : destroy(error);
    }
    connection.blocker && !holds(connection.blocker) && (connection.blocker = null, release());
    out.length && schedule();
  }

  function fail(x, error) {
    x.error = x.error || error;
    x.describing = false;
    x.open = false;
    x.batch ? abort(x) : sync$1(x);
  }

  function unsupported(x) {
    sent[0] && fail(sent[0], Errors.notSupported(x));
  }

  function ParseComplete() {
    const x = sent[0]
        , name = x.parses.shift();

    name && x.entry && x.entry.name === name && x.entry.owner === x && x.entry.state === 'parsing' && (x.entry.state = 'ready');
  }

  function BindComplete() {
    const x = sent[0];
    x.bound = true;
    if (!x.columns && x.entry) {
      x.columns = x.entry.columns;
      x.result.columns = shown(x, x.columns);
    }
  }

  function ParameterDescription(x, start) {
    const item = sent[0];
    item.params = parameterDescription(x, start);
    item.statement && item.statement.seen && (item.statement.seen.params = item.params);
    item.loose && item.entry && item.entry.owner === item && item.entry.oids === null && (item.entry.oids = item.params);
    logged(item, item.params);
  }

  function RowDescription(x, start) {
    received(sent[0], rowDescription(x, start, 0, column));
  }

  function NoData() {
    received(sent[0], []);
  }

  function received(x, columns) {
    if (x.kind === 'simple' && x.result.command !== null) {
      x.results.push(x.result);
      x.result = new Result();
    }
    x.columns = columns;
    x.result.columns = shown(x, columns);
    if (x.learn) {
      x.learn = false;
      x.entry && x.entry.owner === x && (x.entry.columns = columns, learned(x.entry, x.statement));
    }
    x.describing && described(x);
  }

  function column(name, table, number, type) {
    const parser = events.parser(type)
        , x = {
          name: transform.column.from ? transform.column.from(name) : name,
          parser: parser.identity ? null : parser,
          decode: events.decoder(type, parser),
          table,
          number,
          type
        };
    transform.column.from && (x._name = name);
    return x
  }

  function shown(x, columns) {
    if (!x.query || !x.query.untransformed || !columns)
      return columns
    let plain = plains.get(columns);
    plain || plains.set(columns, plain = transform.column.from ? columns.map(c => ({ ...c, name: c._name })) : columns.slice());
    return plain
  }

  function DataRow(x, start) {
    const item = sent[0]
        , { query } = item
        , raw = query.isRaw
        , from = raw !== true && !query.untransformed ? transform.value.from : null
        , shape = item.shaped === item.columns ? item.reader : (item.shaped = item.columns, item.reader = query.ownParsers && raw !== true
          ? Parsed(shown(item, item.columns), query.ownParsers, events.decoder)
          : Rows(shown(item, item.columns)))
        , columns = shape.columns
        , fast = raw !== true && read(shape, !!raw, text$1, from)
        , n = columns.length
        , result = item.result;

    let row;
    if (fast) {
      row = fast(x, start + 7);
    } else {
      row = raw ? new Array(n) : {};
      let i = start + 7;
      for (let j = 0; j < n; j++) {
        const length = (x[i] << 24) | (x[i + 1] << 16) | (x[i + 2] << 8) | x[i + 3]
            , column = columns[j];
        i += 4;
        let value = null;
        if (length !== -1) {
          value = raw === true
            ? Buffer.from(x.subarray(i, i + length))
            : column.decode
              ? column.decode(x, i, i + length)
              : column.parser
                ? column.parser(text$1(x, i, i + length))
                : text$1(x, i, i + length);
          i += length;
        }
        from && (value = from(value, column));
        raw ? row[j] = value : column.name === '__proto__' ? own(row, column.name, value) : row[column.name] = value;
      }
    }

    const out = transform.row.from && !query.untransformed ? transform.row.from(row) : row;
    query.forEachFn
      ? query.forEachFn(out, result)
      : result[result.length] = out;
  }

  function CommandComplete(x, start, end) {
    const item = sent[0]
        , { command, count } = commandComplete(x, start, end)
        , result = item.result;

    result.command = command;
    result.count = count;
    result.state = connection.backend;
    result.statement = item;
    item.query && (item.query.source = item);
    item.kind === 'simple' || (result.columns = result.columns || shown(item, item.columns));

    item.final && (item.stream && Object.assign(item.stream, { count, command }), item.final(), item.final = null);
    item.kind !== 'simple' && (item.completed = true);

    if (item.kind === 'simple') {
      item.results.push(item.result);
      item.result = new Result();
      return
    }

    if (item.rows) {
      item.finished = true;
      item.flushing && sync$1(item);
      if (result.count || result.length)
        (item.last = new Promise(r => r(item.query.cursorFn(result)))).catch(noop$2);
    }

    item.nosync && !item.error && part(item);
  }

  function unsafe(item) {
    const error = () => Errors.generic('UNSAFE_TRANSACTION', 'Only use sql.begin, sql.reserved or max: 1');
    rolling = true;
    item.own = error();
    sent.forEach(x => x.kind !== 'local' && (x.own = error()));
    pending.unshift(Exchange('internal', null, null, x => (query$1(out, 'rollback'), x.synced = true)));
  }

  function EmptyQueryResponse() {
    const item = sent[0];
    item.kind === 'simple' && (item.results.push(item.result), item.result = new Result());
    item.nosync && !item.error && part(item);
  }

  async function PortalSuspended() {
    const item = sent[0];
    if (!item.flushing)
      return (item.suspended = true)

    try {
      item.awaiting = true;
      const next = await item.query.cursorFn(item.result);
      item.awaiting = false;
      item.result = new Result();
      if (closed || item.synced || sent[0] !== item)
        return
      if (item.query.aborted)
        throw item.query.aborted
      next === CLOSE
        ? (close(out, 'P', ''), sync$1(item))
        : (execute(out, '', item.rows), flush(out), schedule());
    } catch (error) {
      item.awaiting = false;
      if (closed || item.synced || sent[0] !== item)
        return
      fail(item, error);
    }

    refresh();
  }

  function ErrorResponse(x, start, end) {
    const item = sent[0]
        , error$1 = Errors.postgres(error(x, start, end));

    if (!item)
      return (connection.fatal = error$1)

    const stream = item.stream;
    item.stream = null;
    stream && timers.setImmediate(() => stream.destroy(error$1));
    item.final && (item.final(error$1), item.final = null);
    fail(item, error$1);
  }

  function ReadyForQuery(x, start) {
    connection.status = status = readyForQuery(x, start);
    frames.own(false);
    const item = sent.shift();
    options.scheduler && timed(item);
    item.done = true;
    item.open = false;
    item.trace && traced--;
    item.kind === 'internal' && (rolling = false);
    status !== 'I' && !rolling && !item.lease && !connection.lease && options.max !== 1 && unsafe(item);
    connection.blocker === item && (connection.blocker = null);
    settle(item);
    item.entry && item.entry.owner === item && (item.entry.owner = null);
    while (sent.length && sent[0].kind === 'local')
      settle(sent.shift());
    release();

    const next = sent[0];
    if (next && next.query) {
      next.query.active = true;
      next.cancel && turn(next);
    }

    closing && idle() && terminate();
    events.onready(connection);
  }

  function settle(x) {
    answered(x);
    settling(x);
    x.batch && answered(x);
  }

  function settling(x) {
    if (x.kind === 'internal')
      return

    if (x.kind === 'describe') {
      return x.error
        ? x.reject(x.error)
        : x.resolve({ params: x.params || [], columns: x.columns })
    }

    const { query } = x
        , cursor = x.origin || (x.portal ? x : null);

    cursor && (x.own || x.error || !x.suspended) && unfence(cursor);

    if (x.own)
      return query.reject(decorate(query, x.own))

    if (x.error)
      return failed(x)

    if (x.suspended)
      return suspended(x)

    x.last
      ? x.last.then(() => query.settled || finish(x), error => query.settled || query.reject(decorate(query, error)))
      : query.settled || finish(x);
  }

  function unfence(cursor) {
    if (!open.delete(cursor) || open.size || !fence)
      return
    fence = null;
    release();
  }

  function failed(x) {
    const entry = x.kind === 'query' ? x.entry : null;
    const parsing = x.fresh || (entry && entry.owner === x && entry.state === 'parsing');

    if (x.error.code === '42P05' && x.kind === 'query' && x.statement.name && parsing) {
      entry && drop(entry);
      x.statement.name += '_';
      return retryable(x) ? again(x, null) : settleError(x, x.error)
    }

    if (!entry)
      return settleError(x, x.error)

    if (entry.owner === x && entry.state === 'parsing')
      return (drop(entry), settleError(x, x.error))

    if (x.bound)
      return settleError(x, x.error)

    if (x.error.code === '26000') {
      drop(entry);
      return retryable(x) ? again(x, null) : settleError(x, x.error)
    }

    if (retryable(x))
      return again(x, x.error)

    stale(entry);
    settleError(x, x.error);
  }

  function stale(entry) {
    prepared.get(entry.name) === entry && (entry.state = 'stale');
  }

  function retryable(x) {
    return !x.retried
        && !x.batch
        && !x.cancel
        && !x.query.cancelled
        && !x.query.cursorFn
        && !x.streaming
        && x.lease === connection.lease
        && status === 'I'
        && !closing
        && (sent.length === 0 || (!x.lease && options.max !== 1))
  }

  function again(x, original) {
    const retry = Exchange('query', x.query, x.lease, extended);
    retry.statement = x.statement;
    retry.ends = x.ends;
    retry.retried = true;
    retry.original = original;
    retry.previous = x.entry;
    retry.trace = x.trace;
    retry.cost = x.cost;

    if (sent.length)
      return queue(retry)

    pending.unshift(retry);
    release();
  }

  function suspended(x) {
    const cursor = x.origin || x
        , { query } = x;

    running.add(query);

    new Promise(r => r(query.cursorFn(x.result))).then(next => {
      running.delete(query);
      if (query.settled)
        return unfence(cursor)
      queue(step(cursor, next === CLOSE || !!query.aborted, query.aborted || null));
    }, error => {
      running.delete(query);
      if (query.settled)
        return unfence(cursor)
      queue(step(cursor, true, error));
    });
  }

  function step(cursor, end, failure) {
    const x = Exchange('step', cursor.query, cursor.lease, stepped);
    x.origin = cursor;
    x.statement = cursor.statement;
    x.entry = cursor.entry;
    x.columns = cursor.columns;
    x.portal = cursor.portal;
    x.rows = cursor.rows;
    x.end = end;
    x.failure = failure;
    return x
  }

  function stepped(x) {
    const cursor = x.origin;

    if (connection.lease !== cursor.lease || cursor.epoch !== epoch) {
      if (x.failure)
        throw x.failure
      if (!x.end)
        throw outlived()
      return skip
    }

    x.own = x.failure;
    x.end ? close(out, 'P', x.portal) : execute(out, x.portal, x.rows);
    sync$1(x);
  }

  function outlived() {
    return Errors.generic('UNSAFE_TRANSACTION', 'The cursor outlived its transaction')
  }

  function finish(x) {
    const { query } = x;

    if (x.kind === 'simple') {
      x.result.command !== null && x.results.push(x.result);
      const results = x.results;
      return query.resolve(results.length > 1 ? results : results[0] || x.result)
    }

    query.resolve(x.result);
  }

  function NotificationResponse(x, start) {
    const { pid, channel, payload } = notification(x, start);
    events.onnotify && guard(events.onnotify, channel, payload, pid);
  }

  function guard(fn, ...xs) {
    try {
      fn(...xs);
    } catch (error) {
    }
  }

  function NoticeResponse(x, start, end) {
    const notice = error(x, start, end);
    listened(channels.notice) && channels.notice.publish({
      notice,
      connection: connection.id,
      host: connection.host,
      port: connection.port,
      database: options.database
    });
    options.onnotice
      ? guard(options.onnotice, notice)
      : options.onnotice === false || console.log(notice); // eslint-disable-line
  }

  function ParameterStatus(x, start) {
    const [k, v] = parameterStatus(x, start);
    connection.parameters[k] = v;
    events.onparameter && guard(events.onparameter, k, v);
  }

  function writeData(chunk, callback) {
    const mark = out.length;
    try {
      copyData(out, chunk);
    } catch (error) {
      out.truncate(mark);
      return callback(error)
    }
    flush$1() ? callback() : (drained = callback);
  }

  function writable(item) {
    return {
      autoDestroy: true,
      write(chunk, encoding, callback) {
        writeData(chunk, callback);
      },
      destroy(error, callback) {
        callback(error);
        item.stream = null;
        if (!item.copied && !closed && !item.error) {
          copyFail(out, (error || 'The COPY stream was destroyed') + '');
          item.copied = true;
          item.open = false;
          schedule(true);
          refresh();
        }
      },
      final(callback) {
        copyDone(out);
        item.copied = true;
        item.open = false;
        item.final = callback;
        schedule(true);
        refresh();
      }
    }
  }

  function CopyInResponse() {
    const item = sent[0];
    item.stream = new Stream.Writable(writable(item));
    item.query.resolve(item.stream);
  }

  function readable(item) {
    return () => {
      item.wanted = true;

      if (!frames.paused())
        return

      wake();
      frames.paused() || socket.resume();
    }
  }

  function abandoned(item) {
    return (error, callback) => {
      callback(error);
      if (!item.stream)
        return

      item.stream = null;
      if (frames.paused()) {
        wake();
        frames.paused() || socket.resume();
      }
    }
  }

  function CopyOutResponse() {
    const item = sent[0];
    item.stream = new Stream.Readable({ read: readable(item), destroy: abandoned(item) });
    item.open = false;
    frames.own(true);
    item.query.resolve(item.stream);
  }

  function CopyBothResponse() {
    const item = sent[0];
    item.stream = new Stream.Duplex({ ...writable(item), read: readable(item) });
    frames.own(true);
    item.query.resolve(item.stream);
  }

  function CopyData(x, start, end) {
    const item = sent[0];

    if (!item.stream)
      return

    item.wanted = false;
    if (!item.stream.push(frames.owns(x) ? x.subarray(start + 5, end) : Buffer.from(x.subarray(start + 5, end))) && !item.wanted) {
      frames.pause();
      socket.pause();
    }
  }

  function CopyDone() {
    frames.own(false);
    const item = sent[0];
    item.stream && item.stream.push(null);
    item.stream = null;
  }
}

function oidOf(name, table, number, type) {
  return type
}

function copy(error) {
  const x = Object.create(Object.getPrototypeOf(error), Object.getOwnPropertyDescriptors(error));
  Object.defineProperty(x, 'stack', { value: error.stack, writable: true, configurable: true })
  ;['query', 'parameters', 'args', 'types'].forEach(k => delete x[k]);
  return x
}

function key(name) {
  const x = JSON.stringify(String(name));
  return name === '__proto__' ? '[' + x + ']' : x
}

function own(row, name, value) {
  Object.defineProperty(row, name, { value, writable: true, enumerable: true, configurable: true });
}

function Exchange(kind, query, lease, write) {
  return {
    kind,
    query,
    lease,
    write,
    trace: query && query.trace || null,
    statement: null,
    text: '',
    entry: null,
    fresh: null,
    previous: null,
    parses: [],
    values: null,
    params: null,
    columns: null,
    shaped: null,
    reader: null,
    result: new Result(),
    results: null,
    origin: null,
    portal: '',
    rows: 0,
    end: false,
    failure: null,
    flushing: false,
    streaming: false,
    open: false,
    alone: !!(query && query.alone),
    describing: false,
    learn: false,
    batch: null,
    nosync: false,
    aborted: false,
    flushed: false,
    loose: false,
    gate: false,
    later: false,
    formats: null,
    verify: false,
    synced: false,
    bound: false,
    suspended: false,
    finished: false,
    done: false,
    ends: false,
    epoch: 0,
    retried: false,
    original: null,
    error: null,
    own: null,
    cancel: null,
    halted: null,
    unanswered: null,
    silence: null,
    completed: false,
    for: null,
    stream: null,
    copied: false,
    wanted: false,
    final: null,
    resolve: null,
    reject: null,
    cost: undefined
  }
}

function dated(oid) {
  return oid === 1184 || oid === 1114 || oid === 1082
}

function Entry(name, owner, oids) {
  return { name, owner, oids, columns: null, serializers: null, binary: null, binaryOf: null, state: 'parsing', version: -1 }
}

function Rows(columns) {
  let state = states.get(columns);
  if (state === undefined) {
    state = {
      columns,
      seen: 0,
      object: null,
      array: null,
      variants: null,
      compilable: compiles && columns.length <= 512 && !columns.some(x => String(x.name) === '__proto__')
    };
    states.set(columns, state);
  }
  return state
}

function Parsed(columns, parsers, decoder) {
  const state = Rows(columns)
      , list = columns.map(typeof parsers === 'function'
        ? (c, i) => parsers(c, i) || null
        : c => c.type in parsers ? parsers[c.type] || null : c.parser
      );

  if (list.every((x, i) => x === columns[i].parser))
    return state

  const variants = state.variants || (state.variants = [])
      , found = variants.find(v => v.list.every((x, i) => x === list[i]));

  if (found)
    return found.state

  const variant = { list, state: Rows(columns.map((c, i) => list[i] === c.parser ? c : { ...c, parser: list[i], decode: list[i] && decoder(c.type, list[i]) })) };
  variants.length === variety && variants.shift();
  variants.push(variant);
  return variant.state
}

function read(state, array, text, from) {
  const key = array ? 'array' : 'object';

  if (state[key] !== null)
    return state[key]

  if (!state.compilable || ++state.seen < after)
    return null

  try {
    return state[key] = compile(state.columns, array, text, from)
  } catch (_) {
    compiles = state.compilable = false;
    return null
  }
}

function compile(columns, array, text, from) {
  const locals = []
      , body = ['let l = 0']
      , at = 'x, i, i + l';

  columns.forEach((c, j) => {
    c.decode
      ? locals.push('d' + j + ' = c[' + j + '].decode')
      : c.parser && locals.push('p' + j + ' = c[' + j + '].parser');
    const value = c.decode ? 'd' + j + '(' + at + ')' : c.parser ? 'p' + j + '(text(' + at + '))' : 'text(' + at + ')';
    body.push(
      'l = (x[i] << 24) | (x[i + 1] << 16) | (x[i + 2] << 8) | x[i + 3]',
      'i += 4',
      'let v' + j + ' = null',
      'l !== -1 && (v' + j + ' = ' + value + ', i += l)',
      from ? 'v' + j + ' = from(v' + j + ', c[' + j + '])' : ''
    );
  });

  body.push(array
    ? 'return [' + columns.map((c, j) => 'v' + j).join(',') + ']'
    : 'return {' + columns.map((c, j) => key(c.name) + ':v' + j).join(',') + '}'
  );

  return new Function('c', 'text', 'from', // eslint-disable-line
    (locals.length ? 'const ' + locals.join(', ') + '\n' : '') +
    'return function row(x, i) {\n' + body.filter(Boolean).join('\n') + '\n}'
  )(columns, text, from)
}

const begins = /\bbegin\b/i
    , noop$1 = () => {}
    , starts = /\bstart\b/gi
    , transaction = /^transaction\b/i;

function Pool(options, types) {
  const { setTimeout, clearTimeout, now } = options.timers
      , statements = Statements(options.scheduler)
      , connections = new Set()
      , list = []
      , waiting = Queue()
      , events = {
        parser: types.parser,
        decoder: types.decoder,
        binary: types.binary,
        serializer: types.serializer,
        plain: types.plain,
        onready,
        onclose,
        onnotify: options.onnotify,
        onparameter,
        ontimed,
        typed: options.fetch_types === false,
        unknown: oids => !typesLoaded && types.unknown(oids),
        need
      }
      , work = { fast: 0, slow: 0, at: 0 };

  const signal = { aborted: false, sockets: new Set() }
      , replacing = []
      , eager = types.named || !!options.eager_types
      , paused = new Set();

  let opening = 0
    , ending = null
    , used = false
    , endTimer = null
    , retries = 0
    , failingSince = null
    , nextAttempt = 0
    , retryTimer = null
    , typesLoaded = options.fetch_types === false
    , typesError = null
    , typesFailed = 0
    , failure = null
    , typesLoading = false
    , retryTypes = null
    , typeRetries = 0
    , typesFailing = null;

  const pool = {
    query,
    lease,
    withdraw,
    cancel,
    end,
    close,
    stats() {
      return {
        connections: connections.size,
        opening,
        idle: [...connections].filter(x => inflight(x) === 0 && !x.lease).length,
        leased: [...connections].filter(x => x.lease).length,
        waiting: waiting.length
      }
    }
  };

  return pool

  function query(q, lease) {
    options.query_timeout && !q.timer && !q.settled && !q.cursorFn && !q.streaming && deadline(q);

    if (ending && !lease)
      return q.reject(queryError(Errors.connection('CONNECTION_ENDED', options, options.host[0], options.port[0]), q, options.debug))

    if (q.parts)
      return batch(q, lease)

    let built;
    try {
      built = q.build();
    } catch (error) {
      return unbuilt(q, error, lease)
    }

    const free = !lease && options.max !== 1;

    if (q.options.simple && !built.values.length) {
      const known = (free || options.scheduler) && statements.known(built.text);
      q.alone = free && alone(known);
      options.scheduler && (q.cost = known);
      return place({ q, simple: built.text, exclusive: !!q.streaming || q.alone }, lease)
    }

    if (q.onlyDescribe)
      return describeOnly(q, built, lease)

    const statement = statements.get(built, options.prepare && q.options.prepare !== false);
    q.alone = free && alone(statement.live ? statement : statements.known(built.text));
    q.wire = { statement, built };
    options.scheduler && (q.cost = statement.cost);
    place({ q, statement, typed: !typesLoaded && unknown(built.oids), exclusive: !!q.cursorFn || !!q.streaming || q.alone }, lease);
  }

  function unknown(oids) {
    for (let i = 0; i < oids.length; i++) {
      if (oids[i] && !types.known(oids[i]))
        return true
    }
    return false
  }

  function deadline(q) {
    q.timer = setTimeout(() => {
      q.timer = null;
      q.settled || (q.timedOut = true, cancel(q).catch(noop$1));
    }, options.query_timeout * 1000);
  }

  function batch(q, lease) {
    const parts = q.parts;
    if (!parts.length)
      return q.resolve([])

    for (let i = 0; i < parts.length; i++) {
      try {
        parts[i].build();
      } catch (error) {
        error && typeof error === 'object' && (error.index = i);
        return unbuilt(q, error, lease)
      }
    }

    parts.forEach(x => {
      const built = x.built;
      x.wire = { statement: statements.get(built, options.prepare && x.options.prepare !== false), built };
    });

    const run = c => (q.connection = c, c.batch(q, parts), q.onwrite && q.onwrite());
    place({ q, run, typed: !typesLoaded && parts.some(x => unknown(x.built.oids)) }, lease);
  }

  function describeOnly(q, built, lease) {
    const statement = { name: '', text: built.text, oids: built.oids, columns: null }
        , run = c => (q.connection = c, c.describe(statement, built.oids, q).then(
          ({ params, columns }) => q.resolve({ string: built.text, types: params, name: '', columns }),
          error => q.reject(queryError(error, q, options.debug))
        ), q.onwrite && q.onwrite());
    lease ? run(lease.connection) : place({ run, q, reject: error => q.reject(queryError(error, q, options.debug)) });
  }

  function unbuilt(q, error, lease) {
    error = queryError(error, q, options.debug);
    if (!lease || lease.released || lease.connection.closed)
      return q.reject(error)

    q.connection = lease.connection;
    lease.connection.local(q, error);
    q.onwrite && q.onwrite();
  }

  function place(job, lease) {
    used = true;
    const missing = !lease && retype();

    if (missing)
      return reject(job, missing)

    if (job.q && job.q.cancelled)
      return job.q.reject(queryError(Errors.generic('57014', 'canceling statement due to user request'), job.q, options.debug))

    if (lease) {
      return lease.connection.closed ? job.q.reject(queryError(lease.connection.closed, job.q, options.debug))
        : lease.released ? job.q.reject(queryError(ended(lease), job.q, options.debug))
        : run(lease.connection, job)
    }

    if (signal.aborted)
      return reject(job, Errors.connection('CONNECTION_DESTROYED', options, options.host[0], options.port[0]))

    if (failingFast())
      return reject(job, copy(failure.error))

    const c = waiting.length === 0 && pick(job);
    if (c)
      return run(c, job)

    waiting.push(wait(job));
    drain();
  }

  function wait(job) {
    if (!options.queue_timeout)
      return job

    job.timer = setTimeout(() => {
      job.timer = null;
      waiting.remove(x => x === job) && reject(job, Errors.generic(
        'QUEUE_TIMEOUT', 'Waited more than ' + options.queue_timeout + ' seconds for a connection'
      ));
    }, options.queue_timeout * 1000);
    typeof job.timer.unref === 'function' && job.timer.unref();
    return job
  }

  function started(job) {
    job.timer && (clearTimeout(job.timer), job.timer = null);
  }

  function run(c, job) {
    started(job);
    hold(c);

    if (job.run)
      return job.run(c)

    job.q.connection = c;
    job.simple !== undefined
      ? c.simple(job.q, job.simple)
      : c.send(job.q);
    job.q.onwrite && job.q.onwrite();
  }

  function drain() {
    while (waiting.length) {
      const job = waiting.peek()
          , c = pick(job);

      if (!c && !copying(job))
        break

      waiting.shift();
      !c ? reject(job, Errors.generic('COPY_IN_PROGRESS', 'You cannot execute queries during copy'))
        : job.lease ? grant(c, job)
        : run(c, job);
    }
    waiting.length && listened(channels.pool) && event('wait', null, { waiting: waiting.length });
    grow();
  }

  function plain(job) {
    return !!job.q && !job.lease && !job.exclusive && !job.run
  }

  function copying(job) {
    if (!job.q || connections.size + opening < options.max || connections.size === 0)
      return false

    for (let i = 0; i < list.length; i++) {
      const x = list[i].blocker;
      if (!(x && x.streaming && x.open))
        return false
    }
    return true
  }

  function pick(job) {
    const statement = job.statement
        , any = !statement || !statement.name
        , pipelined = !job.lease && !job.exclusive;

    if (!typesLoaded && (eager ? job.lease || job.typed : job.typed))
      return (eager || need(), null)

    let best = null
      , load = 0
      , free = false
      , soon = false
      , notables = false;

    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      c.loading && !c.closed && (soon = true);
      c.notables > 0 && (notables = true);
      const n = usable(c) ? inflight(c) : -1;
      if (n === 0 || (n === 1 && typing(c))) {
        if (any || c.prepared.has(statement.name))
          return c
        free || (best = c, load = n, free = true);
      } else if (n > 0 && pipelined && n < options.max_pipeline && (!best || n < load)) {
        best = c;
        load = n;
      }
    }

    if (free)
      return best

    if (soon || (connections.size + opening < options.max && !failingSince))
      return null

    best && options.scheduler && job.q && (notables || needed(job)) && (best = scheduled(job) || best);
    return best && opening && inflight(best) >= Math.ceil(waiting.length / (opening + 1))
      ? null
      : best
  }

  function needed(job) {
    return !job.q.cost || job.q.cost.est === undefined || job.q.cost.est >= notable
  }

  function scheduled(job) {
    const t = now()
        , e = job.q.cost ? job.q.cost.est : undefined;

    if (e === undefined || e < slow)
      return soonest(t, Infinity, false)

    let heavy = 0;
    for (let i = 0; i < list.length; i++)
      list[i].heavies > 0 && inflight(list[i]) && heavy++;

    decay(t);
    const reserve = Math.max(1, Math.min(Math.ceil(work.fast / 2000 * 1.5) + 1, connections.size - Math.ceil(work.slow / 2000)));
    return heavy < connections.size - reserve
      ? soonest(t, Infinity, false)
      : soonest(t, 2 * e, true) || soonest(t, Infinity, false)
  }

  function soonest(t, most, heavy) {
    let best = null
      , value = Infinity
      , ties = 0;

    for (let i = 0; i < list.length; i++) {
      const c = list[i]
          , v = usable(c) && inflight(c) < options.max_pipeline && (!heavy || c.heavies > 0) ? backlog(c, t) : Infinity;
      if (v <= most && v < value)
        (best = c, value = v, ties = 1);
      else if (v <= most && v === value && v !== Infinity && Math.random() * ++ties < 1)
        best = c;
    }

    return best
  }

  function ontimed(sample, t) {
    decay(t);
    sample < slow ? work.fast += sample : work.slow += sample;
  }

  function decay(t) {
    const d = Math.exp((work.at - t) / 2000);
    work.fast *= d;
    work.slow *= d;
    work.at = t;
  }

  function grow() {
    if (ending && waiting.length === 0)
      return

    if (failingSince !== null) {
      if (opening || !waiting.length || retryTimer || [...connections].some(x => x.loading))
        return
      const wait = nextAttempt - now();
      return wait > 0
        ? (retryTimer = setTimeout(() => (retryTimer = null, grow()), wait))
        : connect()
    }

    let loading = 0;
    for (const c of connections)
      c.loading && loading++;

    const wanted = Math.max(
      Math.min(waiting.length - opening - loading, options.max - connections.size - opening),
      used && !ending ? Math.min(options.min, options.max) - connections.size - opening : 0
    );

    for (let i = 0; i < wanted; i++)
      connect();
  }

  function connect() {
    opening++;
    retryTimer && (clearTimeout(retryTimer), retryTimer = null)
    ;(options.open || open)(options, signal, replacing.length ? replacing.shift() : 0).then(opened, failed);
  }

  function copy(error) {
    if (!error || typeof error !== 'object')
      return error

    const x = Object.create(Object.getPrototypeOf(error), Object.getOwnPropertyDescriptors(error));
    Object.defineProperty(x, 'stack', { value: error.stack, writable: true, configurable: true })
    ;['query', 'parameters', 'args', 'types'].forEach(k => delete x[k]);
    return x
  }

  function failingFast() {
    return !!failure && retries > 1 && opening === 0 && now() < nextAttempt && stuck()
  }

  function stuck() {
    for (const c of connections) {
      if (!c.lease)
        return false
    }
    return true
  }

  function opened(ready) {
    opening--;

    if (signal.aborted || (ending && waiting.length === 0)) {
      ready.socket.destroy();
      return finishing()
    }

    Object.entries(ready.parameters).forEach(([k, v]) => onparameter(k, v));
    const c = Connection(ready, options, events);
    c.index = ready.index || 0;
    connections.add(c);
    list.push(c);
    lifetime(c);
    listened(channels.pool) && event('open', c);
    typesLoaded || !eager || (typesLoading ? (c.loading = true) : loadTypes(c));
    c.loading || c.typing || (eager && typesLoading) || recovered();
    drain();
  }

  function recovered() {
    retries = 0;
    failingSince = null;
    failure = null;
  }

  function need(c) {
    c && paused.add(c);
    if (typesLoaded)
      return resume()

    if (typesLoading)
      return

    typesLoading = true;
    const idle = [...connections].find(x => !paused.has(x) && usable(x) && inflight(x) === 0);
    idle
      ? fetched(types.load(runner(idle)))
      : (options.open || open)(options, signal, 0).then(ready => {
        const c = Connection(ready, options, { ...events, onready: () => {}, onclose: () => {}, onparameter: () => {}, ontimed: () => {}, need: () => {} });
        fetched(types.load(runner(c)).finally(() => c.close()));
      }, error => fetched(Promise.reject(error)));
  }

  function fetched(loading) {
    let failure = null;
    loading.then(() => typesLoaded = true, error => answered(error) ? typesLoaded = true : failure = error).then(() => {
      typesLoading = false;
      events.typed = typesLoaded;
      if (typesLoaded) {
        typeRetries = 0;
        typesFailing = null;
        return resume()
      }

      typesFailing === null && (typesFailing = now());
      typeRetries++;
      if (options.connect_timeout && now() - typesFailing >= options.connect_timeout * 1000) {
        typeRetries = 0;
        typesFailing = null;
        return [...paused].forEach(x => {
          paused.delete(x);
          x.destroy(failure || Errors.connection('CONNECTION_CLOSED', options, x.host, x.port));
        })
      }

      const wait = 1000 * (typeof options.backoff === 'function' ? options.backoff(typeRetries) : options.backoff);
      paused.size && (retryTypes = setTimeout(() => (retryTypes = null, need()), wait));
    });
  }

  function answered(error) {
    return error instanceof PostgresError && !/^(08|57P)/.test(error.code)
  }

  function resume() {
    const xs = [...paused];
    paused.clear();
    xs.forEach(x => x.closed || x.go());
    drain();
  }

  function runner(c) {
    return text => new Promise((resolve, reject) => {
      const q = new Query$1([text], [], Object.assign(() => {}, { options }), { simple: true });
      q.executed = true;
      q.watch(resolve, reject);
      bound(c, q);
      c.simple(q, text);
    })
  }

  function bound(c, q) {
    if (!options.query_timeout)
      return

    const timer = setTimeout(() => q.settled || c.cancel(q).catch(noop$1), options.query_timeout * 1000);
    q.watch(() => clearTimeout(timer), () => clearTimeout(timer));
  }

  function retype() {
    if (!typesError)
      return null

    if (now() - typesFailed < 1000)
      return copy(typesError)

    typesError = null;
    connections.forEach(x => x.loading = true)
    ;[...connections].some(x => !x.closed && (loadTypes(x), true));
    return null
  }

  function loadTypes(c) {
    hold(c);
    typesLoading = true;
    c.loading = types.named;
    c.typing = null;
    types.load(text => new Promise((resolve, reject) => {
      const q = new Query$1([text], [], Object.assign(() => {}, { options }), { simple: true });
      q.executed = true;
      q.watch(resolve, reject);
      types.named || (c.typing = q);
      bound(c, q);
      c.simple(q, text);
    })).then(() => typesLoaded = true, error => answered(error)
      ? typesLoaded = true
      : error && error.code === 'TYPE_NOT_FOUND' && (typesError = error, typesFailed = now())
    ).then(() => {
      typesLoading = false;
      events.typed = typesLoaded;
      c.typing = null;
      connections.forEach(x => x.loading = !typesLoaded && !typesError)
      ;(typesLoaded || typesError) && recovered();
      typesError
        ? waiting.take().forEach(job => reject(job, copy(typesError)))
        : typesLoaded || [...connections].some(x => !x.closed && !x.typing && (loadTypes(x), true));
      drain();
    });
  }

  function failed(error) {
    opening--;
    if (signal.aborted)
      return finishing()

    attempted(error);
    ending ? finishing() : grow();
  }

  function attempted(error) {
    failingSince === null && (failingSince = now());
    retries++;
    nextAttempt = now() + 1000 * (typeof options.backoff === 'function' ? options.backoff(retries) : options.backoff);

    const transient = !!error && (error.code === 'CONNECTION_CLOSED' || error.code === '53300')
        , expired = options.connect_timeout && now() - failingSince >= options.connect_timeout * 1000;

    failure = !transient || expired ? { error } : null;
    stuck() && opening === 0 && (failure || ending) && waiting.take().forEach((job, i) => reject(job, i ? copy(error) : error));
  }

  function reject(job, error) {
    started(job);
    job.lease ? job.reject(error) : job.q ? job.q.reject(queryError(error, job.q, options.debug)) : job.reject(error);
  }

  function lifetime(c) {
    const life = typeof options.max_lifetime === 'function' ? options.max_lifetime() : options.max_lifetime;
    life && (c.lifeTimer = unref(setTimeout(() => {
      c.retiring = true;
      inflight(c) === 0 && !c.lease && c.close();
    }, life * 1000)));
    idle(c);
  }

  function event(name, c, extra) {
    channels.pool.publish({
      event: name,
      connection: c ? c.id : null,
      host: c ? c.host : null,
      port: c ? c.port : null,
      database: options.database,
      stats: pool.stats(),
      ...extra
    });
  }

  function idle(c) {
    listened(channels.pool) && event('idle', c);
    if (inflight(c) || c.lease)
      return

    options.unref_sockets && !c.loading && waiting.length === 0 && c.unref();
    if (!options.idle_timeout)
      return

    c.idleSince = now();
    c.idleTimer || (c.idleTimer = unref(setTimeout(() => idled(c), options.idle_timeout * 1000)));
  }

  function hold(c) {
    options.unref_sockets && c.ref();
  }

  function unref(timer) {
    options.unref_sockets && timer && typeof timer.unref === 'function' && timer.unref();
    return timer
  }

  function idled(c) {
    c.idleTimer = null;
    if (inflight(c) || c.lease || c.closed)
      return

    if (connections.size <= options.min)
      return

    const left = options.idle_timeout * 1000 - (now() - c.idleSince);
    left >= 1
      ? c.idleTimer = unref(setTimeout(() => idled(c), left))
      : c.close();
  }

  function onready(c) {
    if (c.releasing) {
      if (inflight(c))
        return

      c.releasing = false;
      if (c.status !== 'I')
        return c.close()
    }
    if (inflight(c) === 0 && !c.lease && (c.retiring || (ending && waiting.length === 0)))
      return c.close()

    idle(c);
    while (waiting.length > connections.size + opening && usable(c) && inflight(c) < options.max_pipeline && plain(waiting.peek()))
      run(c, waiting.shift());

    waiting.length && !c.lease && inflight(c) < options.max_pipeline && drain();
    ending && waiting.length === 0 && finishing();
  }

  function onclose(c, error) {
    connections.delete(c) && list.splice(list.indexOf(c), 1)
    ;(c.loading || c.typing) && !signal.aborted && attempted(copy(error));
    paused.delete(c);
    ending || replacing.push((c.index + 1) % (options.path ? 1 : options.host.length));
    replacing.length > options.max && replacing.shift();
    c.retired && c.retired.forEach(r => r());
    c.idleTimer && clearTimeout(c.idleTimer);
    c.lifeTimer && clearTimeout(c.lifeTimer);
    c.lease && c.lease.onclose && c.lease.onclose(
      error.cause && error.cause.severity === 'FATAL' && !c.uncertain ? error.cause
      : error.code === 'CONNECTION_DESTROYED' ? Errors.connection('CONNECTION_CLOSED', options, c.host, c.port)
      : error
    );
    options.onclose && options.onclose(c.id, error);
    listened(channels.pool) && event('close', c, { error });
    connections.size === 0 && opening === 0 && statements.clear();
    drain();
    ending && finishing();
  }

  function onparameter(k, v) {
    options.parameters[k] !== v && (options.parameters[k] = v, options.onparameter && options.onparameter(k, v));
  }

  async function lease(kind, handle) {
    used = true;
    await 1;
    if (handle && handle.cancelled)
      throw withdrawn(kind)

    if (ending)
      throw Errors.connection('CONNECTION_ENDED', options, options.host[0], options.port[0])

    if (failingFast())
      throw copy(failure.error)

    const missing = retype();
    if (missing)
      throw missing

    return new Promise((resolve, reject) => {
      const job = wait({ lease: true, kind, resolve, reject, queued: listened(channels.pool) ? now() : 0 });
      handle && (handle.job = job);
      waiting.push(job);
      drain();
    })
  }

  function grant(c, job) {
    started(job);
    hold(c);
    c.idleTimer && (clearTimeout(c.idleTimer), c.idleTimer = null);
    let chain = Promise.resolve()
      , released = false
      , lost;

    const closed = new Promise((_, reject) => lost = reject);
    closed.catch(() => {});

    const x = {
      kind: job.kind,
      error: null,
      connection: c,
      closed,
      released: false,
      send(q) {
        if (c.closed)
          return q.reject(queryError(c.closed, q, options.debug))

        if (released)
          return q.reject(queryError(ended(x), q, options.debug))

        chain = chain.then(() => new Promise(resolve => {
          q.onwrite = resolve;
          q.watch(resolve, resolve);
          query(q, x);
        }));
      },
      release() {
        if (released)
          return
        x.released = released = true;
        c.lease === x && (c.lease = null);
        listened(channels.pool) && event('release', c, { kind: job.kind });
        if (c.closed)
          return

        if (inflight(c))
          return (c.releasing = true)

        c.status === 'I' ? onready(c) : c.close();
      },
      onclose(error) {
        x.error = error;
        lost(error);
      }
    };

    c.lease = x;
    listened(channels.pool) && event('lease', c, { kind: job.kind, waited: job.queued ? now() - job.queued : 0 });
    job.resolve(x);
  }

  function ended(lease) {
    return Errors.generic('UNSAFE_TRANSACTION', 'The ' + lease.kind + ' has ended')
  }

  function withdraw(handle) {
    handle.cancelled = true;
    const job = handle.job;
    job && waiting.remove(x => x === job) && reject(job, withdrawn(job.kind));
    return Promise.resolve()
  }

  function withdrawn(kind) {
    return Errors.generic('57014', 'canceling the ' + kind + ' waiting for a connection due to user request')
  }

  function cancel(q) {
    if (waiting.remove(x => x.q === q && (started(x), true))) {
      q.reject(queryError(Errors.generic('57014', 'canceling statement due to user request'), q, options.debug));
      return Promise.resolve()
    }

    if (q.connection)
      return q.connection.cancel(q)

    q.cancelled = true;
    return Promise.resolve()
  }

  function end({ timeout = null } = {}) {
    if (ending)
      return ending

    ending = new Promise(resolve => {
      pool.ended = resolve;
      timeout !== null && (endTimer = setTimeout(destroy, timeout * 1000));
      retryTimer && (clearTimeout(retryTimer), retryTimer = null);
      Promise.resolve().then(finishing);
    });

    return ending
  }

  function finishing() {
    if (!pool.ended)
      return

    if (waiting.length === 0)
      connections.forEach(c => inflight(c) === 0 && !c.lease && c.close());

    if (connections.size === 0 && opening === 0 && waiting.length) {
      const error = Errors.connection('CONNECTION_ENDED', options, options.host[0], options.port[0]);
      waiting.take().forEach(job => reject(job, error));
    }

    if (connections.size === 0 && (opening === 0 || signal.aborted) && waiting.length === 0) {
      endTimer && clearTimeout(endTimer);
      retryTimer && clearTimeout(retryTimer);
      retryTypes && clearTimeout(retryTypes);
      const resolve = pool.ended;
      pool.ended = null;
      resolve();
    }
  }

  function destroy() {
    endTimer = null;
    signal.aborted = true;
    signal.sockets.forEach(x => x.destroy());
    const error = Errors.connection('CONNECTION_DESTROYED', options, options.host[0], options.port[0]);
    waiting.take().forEach(job => reject(job, error));
    connections.forEach(c => c.destroy());
    connections.size === 0 && finishing();
  }

  function close() {
    used = false;
    return Promise.all([...connections].map(c => c.lease
      ? new Promise(r => (c.retiring = true, (c.retired || (c.retired = [])).push(r)))
      : c.close()
    ))
  }
}

class Waiting {
  constructor() {
    this.xs = [];
    this.head = 0;
  }

  get length() {
    return this.xs.length - this.head
  }

  push(x) {
    return this.xs.push(x)
  }

  peek() {
    return this.xs[this.head]
  }

  shift() {
    const xs = this.xs
        , x = xs[this.head];
    xs[this.head++] = undefined;
    this.head === xs.length
      ? (this.xs = [], this.head = 0)
      : this.head > 1024 && this.head * 2 > xs.length && (this.xs = xs.slice(this.head), this.head = 0);
    return x
  }

  take() {
    const all = this.xs.slice(this.head);
    this.xs = [];
    this.head = 0;
    return all
  }

  remove(fn) {
    for (let i = this.head; i < this.xs.length; i++) {
      if (fn(this.xs[i]))
        return (this.xs.splice(i, 1), true)
    }
    return false
  }
}

function Queue() {
  return new Waiting()
}

const limit = 2000;

function alone(x) {
  return x.alone === undefined
    ? x.alone = opens(x.text)
    : x.alone
}

function opens(text) {
  if (begins.test(text))
    return true

  starts.lastIndex = 0;
  let match;
  while ((match = starts.exec(text))) {
    const from = match.index + 5;
    let i = from;
    while (true) {
      while (i < text.length && /\s/.test(text[i]))
        i++;

      if (text[i] !== '/' || text[i + 1] !== '*')
        break

      const end = text.indexOf('*/', i + 2);
      if (end === -1)
        return false

      i = end + 2;
    }

    if (i > from && transaction.test(text.slice(i, i + 12)))
      return true

    starts.lastIndex = Math.max(starts.lastIndex, i);
  }

  return false
}

function Statements(scheduler) {
  const prefix = Math.random().toString(36).slice(2, 10)
      , map = new Map()
      , templates = new WeakMap();

  let counter = 1
    , clock = 0;

  const texts = new Map();

  return { get, clear, known }

  function known(text) {
    let x = texts.get(text);
    if (x)
      return x

    texts.set(text, x = { text, est: undefined, alone: undefined, params: undefined });
    texts.size > limit && texts.delete(texts.keys().next().value);
    return x
  }

  function get(built, prepare) {
    if (!prepare)
      return unnamed(built.text)

    const tagged = !built.dynamic && (templates.get(built.strings) || set(built.strings))
        , oids = built.oids;

    if (tagged && tagged.last && tagged.last.live && same(tagged.oids, oids))
      return (tagged.last.used = clock++, tagged.last)

    const types = oids.join()
        , cached = tagged && tagged.map.get(types);

    if (cached && cached.live)
      return (cached.used = clock++, tagged.oids = oids, tagged.last = cached)

    const key = types + '\0' + built.text;
    let statement = map.get(key);
    statement ? statement.used = clock++ : statement = add(key, built.text);
    tagged && (tagged.map.set(types, statement), tagged.oids = oids, tagged.last = statement);
    return statement
  }

  function same(a, b) {
    if (a.length !== b.length)
      return false

    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i])
        return false
    }

    return true
  }

  function unnamed(text) {
    return {
      key: null, live: false, name: '', text, ends: undefined, shape: undefined, version: 0, used: 0,
      cost: scheduler ? known(text) : null, seen: known(text)
    }
  }

  function add(key, text) {
    const statement = {
      key, live: true, name: prefix + counter++, text, ends: undefined, shape: undefined, version: 0, used: clock++,
      cost: { est: undefined }, alone: undefined, seen: known(text)
    };
    map.set(key, statement);
    map.size > limit && evict();
    return statement
  }

  function evict() {
    let oldest = null;
    for (const x of map.values())
      (!oldest || x.used < oldest.used) && (oldest = x);
    oldest.live = false;
    map.delete(oldest.key);
  }

  function set(strings) {
    const x = { map: new Map(), oids: null, last: null };
    templates.set(strings, x);
    return x
  }

  function clear() {
    map.forEach(x => x.live = false);
    map.clear();
  }
}

function inflight(c) {
  return c.sent.length + c.pending.length
}

function typing(c) {
  return !!c.typing && !c.typing.settled
}

function exclusive(c) {
  const x = c.blocker;
  return x !== null && !!(x.flushing || x.streaming || x.alone)
}

function usable(c) {
  return !c.closed && !c.closing && !c.cancelling && !c.lease && !c.releasing && !c.retiring && !c.loading && !exclusive(c)
}

function backlog(c, t) {
  const sent = c.sent;
  if (sent.length === 0)
    return c.pending.length === 0 ? (c.weight = 0, c.heavies = 0, 0) : c.weight

  const e = sent[0].cost || 0
      , elapsed = t - c.headSince;
  return c.weight - e + (elapsed < e ? e - elapsed : elapsed)
}

const noop = () => {}
    , statusInterval = 10000
    , epoch = BigInt(Date.UTC(2000, 0, 1)) * 1000n;

const lsnToString = x => (x >> 32n).toString(16).toUpperCase() + '/' + (x & 0xFFFFFFFFn).toString(16).toUpperCase();

function Subscribe(postgres, options) {
  const subscribers = new Map()
      , persistent = !!options.slot
      , slot = options.slot || 'postgresjs_' + Math.random().toString(36).slice(2)
      , state = {}
      , timers = options.timers;

  let connection
    , current = null
    , ended = false
    , retries = 0;

  const sql = subscribe.sql = postgres({
    ...options,
    query_timeout: 0,
    transform: { column: {}, value: {}, row: {} },
    max: 1,
    idle_timeout: null,
    max_lifetime: null,
    connection: {
      ...options.connection,
      replication: 'database'
    },
    onclose: () => {
      current && current.stop();
      current = null;
      state.pid = state.secret = undefined;
      ended || restart();
    },
    no_subscribe: true,
    eager_types: true
  });

  const end = sql.end
      , close = sql.close;

  sql.end = async() => {
    ended = true;
    current && await current.finish();
    return end()
  };

  sql.close = async() => {
    current && await current.finish();
    return close()
  };

  return subscribe

  async function subscribe(event, fn, onsubscribe = noop, onerror) {
    event = parseEvent(event);

    connection || (connection = init());

    const subscriber = { fn, onsubscribe, onerror };
    const fns = subscribers.has(event)
      ? subscribers.get(event).add(subscriber)
      : subscribers.set(event, new Set([subscriber])).get(event);

    const unsubscribe = () => {
      fns.delete(subscriber);
      fns.size === 0 && subscribers.delete(event);
    };

    return connection.then(() => {
      onsubscribe();
      return { unsubscribe, state, sql }
    }, error => {
      unsubscribe();
      connection = null;
      throw error
    })
  }

  function restart() {
    const delay = Math.min(100 * 2 ** retries++, 10000);
    connection = new Promise(r => timers.setTimeout(r, retries === 1 ? 0 : delay)).then(() => ended || init()).then(
      x => {
        retries = 0;
        ended || subscribers.forEach(event => event.forEach(({ onsubscribe }) => onsubscribe()));
        return x
      },
      error => {
        report(error);
        ended || restart();
      }
    );
    connection.catch(noop);
  }

  async function init() {
    if (!options.publications)
      throw new Error('Missing publication names')

    await sql.unsafe(`CREATE_REPLICATION_SLOT ${ slot }${ persistent ? '' : ' TEMPORARY' } LOGICAL pgoutput NOEXPORT_SNAPSHOT`).catch(error => {
      if (!persistent || error.code !== '42710')
        throw error
    });

    const query = sql.unsafe(`START_REPLICATION SLOT ${ slot } LOGICAL 0/0 (proto_version '1', publication_names '${ options.publications }')`);
    query.watch(null, noop);
    const stream = await query.writable();
    current = Stream(stream);
    state.pid = query.state && query.state.pid;
    state.secret = query.state && query.state.secret;
    return current
  }

  function Stream(stream) {
    const relations = {};
    let acked = 0n
      , received = 0n
      , transaction = null
      , queue = null
      , failed = false
      , stopped = false
      , timer = timers.setTimeout(tick, statusInterval)
      , soon = null;

    stream.on('data', data);
    stream.on('error', error => failed || report(error));
    stream.on('close', () => {
      const unexpected = !stopped;
      stop();
      unexpected && close();
    });

    return { stop, finish }

    function data(x) {
      if (x[0] === 0x77) {
        received = max(received, x.readBigUInt64BE(9));
        parse(x.subarray(25), relations, sql.options.parsers, message, options.transform);
      } else if (x[0] === 0x6b) {
        received = max(received, x.readBigUInt64BE(1));
        idle() && (acked = max(acked, received));
        x[17] && status();
      }
    }

    function message(kind, x, info) {
      if (kind === 'begin')
        return transaction = { lsn: x.lsn, end: null, time: x.time, xid: x.xid }

      if (kind === 'commit') {
        const done = transaction;
        done.end = x.end;
        transaction = null;
        return run(() => commit(done))
      }

      const at = transaction || {};
      info.lsn = at.lsn && lsnToString(at.lsn);
      info.time = at.time;
      info.xid = at.xid;
      run(() => handle(x, info));
    }

    function run(fn) {
      if (failed || stopped)
        return

      if (queue) {
        queue = queue.then(() => failed || stopped ? null : fn());
        return
      }

      const result = fn();
      if (result && typeof result.then === 'function') {
        queue = result;
        stream.pause();
        drain();
      }
    }

    function drain() {
      const at = queue;
      at.then(() => {
        if (queue !== at)
          return queue && drain()

        queue = null;
        stopped || failed || stream.resume();
      }, noop);
    }

    function commit(done) {
      acked = max(acked, done.end);
      persistent && !soon && (soon = timers.setImmediate(() => (soon = null, status())));
    }

    function handle(row, info) {
      const path = info.relation.schema + '.' + info.relation.table
          , key = row && info.relation.keys.length ? '=' + info.relation.keys.map(x => row[x.name]) : ''
          , pending = [];

      call(pending, '*', row, info);
      call(pending, '*:' + path, row, info);
      key && call(pending, '*:' + path + key, row, info);
      call(pending, info.command, row, info);
      call(pending, info.command + ':' + path, row, info);
      key && call(pending, info.command + ':' + path + key, row, info);
      return pending.length ? Promise.all(pending) : null
    }

    function call(pending, event, row, info) {
      subscribers.has(event) && subscribers.get(event).forEach(subscriber => {
        let result;
        try {
          result = subscriber.fn(row, info, event);
        } catch (error) {
          return fail(error, subscriber)
        }
        result && typeof result.then === 'function' && pending.push(result.catch(error => fail(error, subscriber)));
      });
    }

    function fail(error, subscriber) {
      report(error, subscriber);
      if (!persistent || failed)
        return

      failed = true;
      queue = null;
      stop();
      stream.destroy(new Error('A subscriber failed, so the transaction is delivered again'));
      close();
    }

    function idle() {
      return !transaction && !queue
    }

    function tick() {
      timer = null;
      if (stopped)
        return

      status();
      timer = timers.setTimeout(tick, statusInterval);
    }

    function status() {
      if (stopped || stream.destroyed || !stream.writable)
        return

      const x = Buffer.alloc(34);
      x[0] = 0x72;
      x.writeBigUInt64BE(acked, 1);
      x.writeBigUInt64BE(acked, 9);
      x.writeBigUInt64BE(acked, 17);
      x.writeBigInt64BE(BigInt(Date.now()) * 1000n - epoch, 25);
      stream.write(x);
    }

    async function finish() {
      queue && await queue.catch(noop);
      if (!failed) {
        idle() && (acked = max(acked, received));
        status();
      }
      stop();
      stream.destroyed || await new Promise(r => (stream.once('close', r), stream.end()));
    }

    function stop() {
      if (stopped)
        return

      stopped = true;
      timer && timers.clearTimeout(timer);
      soon && timers.clearImmediate(soon);
      timer = soon = null;
    }
  }

  function report(error, subscriber) {
    const handlers = subscriber
      ? [subscriber.onerror]
      : [...subscribers.values()].flatMap(x => [...x].map(x => x.onerror));

    const listeners = handlers.filter(Boolean);
    listeners.length
      ? listeners.forEach(fn => fn(error))
      : console.error('postgres.js: logical replication error', error); // eslint-disable-line
  }
}

function max(a, b) {
  return a > b ? a : b
}

function Time(x) {
  return new Date(Date.UTC(2000, 0, 1) + Number(x / 1000n))
}

function parse(x, relations, parsers, message, transform) {
  const type = x[0];
  if (type === 82) {
    let i = 1;
    const r = relations[x.readUInt32BE(i)] = {
      schema: x.toString('utf8', i += 4, i = x.indexOf(0, i)) || 'pg_catalog',
      table: x.toString('utf8', i + 1, i = x.indexOf(0, i + 1)),
      columns: Array(x.readUInt16BE(i += 2)),
      keys: []
    };
    i += 2;

    let columnIndex = 0
      , column;

    while (i < x.length) {
      column = r.columns[columnIndex++] = {
        key: x[i++],
        name: transform.column.from
          ? transform.column.from(x.toString('utf8', i, i = x.indexOf(0, i)))
          : x.toString('utf8', i, i = x.indexOf(0, i)),
        type: x.readUInt32BE(i += 1),
        parser: parsers[x.readUInt32BE(i)],
        atttypmod: x.readUInt32BE(i += 4)
      };

      column.key && r.keys.push(column);
      i += 4;
    }
  } else if (type === 66) {
    message('begin', { lsn: x.readBigUInt64BE(1), time: Time(x.readBigInt64BE(9)), xid: x.readUInt32BE(17) });
  } else if (type === 67) {
    message('commit', { lsn: x.readBigUInt64BE(2), end: x.readBigUInt64BE(10) });
  } else if (type === 73) {
    const relation = relations[x.readUInt32BE(1)];
    message('change', tuples(x, relation.columns, 8, transform).row, { command: 'insert', relation });
  } else if (type === 68) {
    let i = 1;
    const relation = relations[x.readUInt32BE(i)];
    i += 4;
    const key = x[i] === 75;
    message('change', key || x[i] === 79
      ? tuples(x, relation.columns, i += 3, transform).row
      : null
    , { command: 'delete', relation, key });
  } else if (type === 85) {
    let i = 1;
    const relation = relations[x.readUInt32BE(i)];
    i += 4;
    const key = x[i] === 75;
    const xs = key || x[i] === 79
      ? tuples(x, relation.columns, i += 3, transform)
      : null;

    xs && (i = xs.i);

    const { row } = tuples(x, relation.columns, i + 3, transform);
    message('change', row, { command: 'update', relation, key, old: xs && xs.row });
  } else if (type === 84) {
    const count = x.readUInt32BE(1)
        , flags = x[5];
    for (let i = 0; i < count; i++) {
      message('change', null, {
        command: 'truncate',
        relation: relations[x.readUInt32BE(6 + i * 4)],
        cascade: (flags & 1) === 1,
        restartIdentity: (flags & 2) === 2
      });
    }
  }
}

function tuples(x, columns, xi, transform) {
  let type
    , column
    , value;

  const row = {};
  for (let i = 0; i < columns.length; i++) {
    type = x[xi++];
    column = columns[i];
    value = type === 110
      ? null
      : type === 117
        ? undefined
        : column.parser(x.toString('utf8', xi + 4, xi += 4 + x.readUInt32BE(xi)));

    value = transform.value.from ? transform.value.from(value, column) : value;
    column.name === '__proto__' ? own(row, column.name, value) : row[column.name] = value;
  }

  return { i: xi, row: transform.row.from ? transform.row.from(row) : row }
}

function parseEvent(x) {
  const [, command, path, key] = x.match(/^(\*|insert|update|delete|truncate)?:?([^.]+?\.?[^=]+)?=?(.+)?/i);

  return (command ? command.toLowerCase() : '*')
       + (path ? ':' + (path.indexOf('.') === -1 ? 'public.' + path : path) : '')
       + (key ? '=' + key : '')
}

function largeObject(sql, oid, mode = 0x00020000 | 0x00040000) {
  return new Promise(async(resolve, reject) => {
    await sql.begin(async sql => {
      let finish
        , fail;
      !oid && ([{ oid }] = await sql`select lo_creat(-1) as oid`);
      const [{ fd }] = await sql`select lo_open(${ oid }, ${ mode }) as fd`;

      const lo = {
        writable,
        readable,
        close     : () => sql`select lo_close(${ fd })`.then(finish, error => (fail(error), Promise.reject(error))),
        tell      : () => sql`select lo_tell64(${ fd })`,
        read      : (x) => sql`select loread(${ fd }, ${ x }) as data`,
        write     : (x) => sql`select lowrite(${ fd }, ${ x })`,
        truncate  : (x) => sql`select lo_truncate64(${ fd }, ${ x })`,
        seek      : (x, whence = 0) => sql`select lo_lseek64(${ fd }, ${ x }, ${ whence })`,
        size      : () => sql`
          select
            lo_lseek64(${ fd }, location, 0) as position,
            seek.size
          from (
            select
              lo_lseek64($1, 0, 2) as size,
              tell.location
            from (select lo_tell64($1) as location) tell
          ) seek
        `
      };

      resolve(lo);

      return new Promise((resolve, reject) => (finish = resolve, fail = reject))

      async function readable({
        highWaterMark = 2048 * 8,
        start = 0,
        end = Infinity
      } = {}) {
        let max = end - start;
        start && await lo.seek(start);

        return new Stream.Readable({
          highWaterMark,
          read(size) {
            const l = Math.min(size, max);
            max -= l;
            lo.read(l).then(([{ data }]) => {
              data.length && this.push(data);
              if (data.length < l || max === 0)
                this.push(null);
            }, error => this.destroy(error));
          }
        })
      }

      async function writable({
        highWaterMark = 2048 * 8,
        start = 0
      } = {}) {
        start && await lo.seek(start);

        return new Stream.Writable({
          highWaterMark,
          write(chunk, encoding, callback) {
            lo.write(chunk).then(() => callback(), callback);
          }
        })
      }
    }).catch(reject);
  })
}

Object.assign(Postgres, {
  PostgresError,
  toPascal,
  pascal,
  toCamel,
  camel,
  toKebab,
  kebab,
  fromPascal,
  fromCamel,
  fromKebab,
  BigInt: {
    to: 20,
    from: [20],
    parse: x => BigInt(x),
    serialize: x => x.toString()
  }
});

function Postgres(a, b) {
  const options = parseOptions(a, b)
      , types = options.shared_types || Types(options)
      , pool = Pool(options, types)
      , subscribe = options.no_subscribe || Subscribe(Postgres, { ...options, shared_types: types })
      , listener = Listen(options);

  if (types.named && options.fetch_types === false)
    throw Errors.generic('TYPE_NOT_FOUND', 'Custom types given by name need fetch_types to look them up')

  options.resolve = types.resolve;
  options.parsers = view(types.parsers, types.parser);
  options.serializers = view(types.serializers, types.serializer);

  const sql = Sql(handler);

  Object.defineProperties(sql, {
    parameters: { get: () => options.parameters, enumerable: true },
    stats: { get: () => pool.stats(), enumerable: true }
  });

  Object.assign(sql, {
    largeObject: largeObject.bind(null, sql),
    subscribe,
    CLOSE,
    END: CLOSE,
    PostgresError,
    options,
    reserve,
    listen: listener.listen,
    begin,
    close,
    end
  });

  Symbol.asyncDispose && (sql[Symbol.asyncDispose] = () => end());

  return sql

  function handler(q) {
    pool.query(q);
  }

  function Sql(handler) {
    handler.debug = options.debug;
    handler.options = options;
    handler.cancel = handler.cancel || pool.cancel;

    const typed = (value, type) => new Parameter(value, type);

    Object.entries(options.types).forEach(([name, type]) => typed[name] = x => new Parameter(x, type.to));

    Object.assign(sql, {
      types: typed,
      typed,
      unsafe,
      identifier: (...parts) => {
        if (!parts.length)
          throw Errors.generic('NO_PARTS', 'sql.identifier needs at least one part')

        return new Identifier(parts.map(identifier).join('.'))
      },
      batch,
      notify,
      array,
      json,
      file
    });

    return sql

    function sql(strings, ...args) {
      return Array.isArray(strings) && Array.isArray(strings.raw)
        ? new Query$1(strings, args, handler)
        : typeof strings === 'string' && !args.length
          ? new Identifier(escapeIdentifier(options.transform.column.to ? options.transform.column.to(strings) : strings))
          : new Builder(strings, args)
    }

    function unsafe(string, args = [], options = {}) {
      arguments.length === 2 && !Array.isArray(args) && (options = args, args = []);
      return new Query$1([string], args, handler, {
        prepare: false,
        ...options,
        simple: 'simple' in options ? options.simple : args.length === 0
      })
    }

    function batch(queries) {
      if (!Array.isArray(queries))
        throw Errors.generic('BATCH_NOT_ARRAY', 'sql.batch takes an array of queries')

      const seen = new Set();
      queries.forEach((x, i) => {
        if (!(x instanceof Query$1))
          throw Errors.generic('BATCH_NOT_QUERY', 'Item ' + i + ' of the batch is not a query')
        if (x.executed)
          throw Errors.generic('BATCH_EXECUTED', 'Item ' + i + ' of the batch has already run')
        if (seen.has(x))
          throw Errors.generic('BATCH_EXECUTED', 'Item ' + i + ' of the batch is listed twice')
        seen.add(x);
        if (x.cursorFn || x.cursorRows || x.streaming || x.forEachFn || x.onlyDescribe || !x.strings.length)
          throw Errors.generic('BATCH_UNSUPPORTED', 'Item ' + i + ' of the batch is a cursor, stream, forEach, describe, file or batch')
      });

      const q = new Query$1([], [], handler, {});
      q.parts = queries;
      queries.forEach(x => (x.executed = true, x.cancel = () => q.cancel()));
      return q
    }

    async function notify(channel, payload) {
      return await sql`select pg_notify(${ channel }, ${ '' + payload })`
    }

    function file(path, args = [], options = {}) {
      arguments.length === 2 && !Array.isArray(args) && (options = args, args = []);
      const fileHandler = query => fs.readFile(path, 'utf8', (err, string) => {
        if (err)
          return query.reject(err)
        query.strings = [string];
        handler(query);
      });
      Object.assign(fileHandler, handler);
      return new Query$1([], args, fileHandler, {
        ...options,
        simple: 'simple' in options ? options.simple : args.length === 0
      })
    }
  }

  function json(x) {
    return new Parameter(x, 3802)
  }

  function array() {
    throw Errors.generic('ARRAY_REMOVED', 'sql.array() is removed in v4, pass the array as it is')
  }

  function reserve() {
    const handle = {};
    return cancellable(pool.lease('reserve', handle).then(lease => {
      const reserved = Sql(Object.assign(q => lease.send(q), { cancel: pool.cancel }));
      reserved.release = () => lease.release();
      Symbol.dispose && (reserved[Symbol.dispose] = reserved.release);
      Symbol.asyncDispose && (reserved[Symbol.asyncDispose] = async() => reserved.release());
      return reserved
    }, chained), handle)
  }

  function cancellable(promise, handle) {
    promise.cancel = () => pool.withdraw(handle);
    promise.signal = signal => {
      if (!signal)
        return promise

      if (signal.aborted)
        return (promise.cancel(), promise)

      const abort = () => promise.cancel()
          , remove = () => signal.removeEventListener('abort', abort);
      signal.addEventListener('abort', abort, { once: true });
      promise.then(remove, remove);
      return promise
    };
    return promise
  }

  function begin(mode, fn) {
    !fn && (fn = mode, mode = '');
    const handle = {};
    if (!active(channels.transaction))
      return cancellable(transaction(mode, fn, null, handle), handle)

    const context = {
      mode,
      database: options.database,
      user: userName(options),
      connection: null,
      host: null,
      port: null,
      outcome: null
    };
    let promise;
    start(channels.transaction, context, () => promise = transaction(mode, fn, context, handle));

    return cancellable(promise.then(
      result => (finish(channels.transaction, context, null, result), result),
      error => {
        finish(channels.transaction, context, error);
        throw error
      }
    ), handle)
  }

  async function transaction(mode, fn, context, handle) {
    const lease = await pool.lease('transaction', handle).catch(chained);

    let savepoints = 0
      , prepare = null;

    context && Object.assign(context, {
      connection: lease.connection.id,
      host: lease.connection.host,
      port: lease.connection.port
    });

    try {
      await control(lease, 'begin ' + mode.replace(/[^a-z ]/ig, ''));
      return await new Promise((resolve, reject) => {
        scope(fn).then(resolve, reject);
        lease.closed.then(null, reject);
      })
    } finally {
      lease.release();
    }

    async function scope(fn, name, inside, above = () => false, outer = () => false) {
      let uncaught
        , result
        , rolled = null
        , after = null
        , ending = false;

      if (above())
        throw rolledBack()

      const stopped = () => !!rolled || above()
          , over = () => ending || outer()
          , scoped = Sql(Object.assign(q => {
            if (stopped())
              return q.reject(after || (after = rolledBack()))
            if (over())
              return q.reject(Errors.generic('UNSAFE_TRANSACTION', 'The transaction has ended'))
            q.watch(null, e => uncaught || (uncaught = e));
            lease.send(q);
          }, { cancel: pool.cancel }));

      scoped.savepoint = savepoint;
      scoped.begin = nested;
      scoped.rollback = () => rolled || (rolled = control(lease, name ? 'rollback to ' + identifier(name) : 'rollback').then(() => {}));
      scoped.prepare = x => {
        if (inside)
          throw Errors.generic('NESTED_TRANSACTION_MODE', 'A nested transaction can not be prepared, only the outermost one')
        prepare = x.replace(/[^a-z0-9$\-_. ]/gi, '');
      };

      name && await control(lease, 'savepoint ' + identifier(name));
      try {
        result = await new Promise((resolve, reject) => {
          const x = fn(scoped);
          Promise.resolve(Array.isArray(x) ? Promise.all(x) : x).then(resolve, reject);
        });
        if (uncaught && !stopped())
          throw uncaught
        if (lease.connection.closed)
          throw lease.error || lease.connection.closed
      } catch (error) {
        ending = true;
        context && !name && (context.outcome = 'rollback');
        stopped()
          ? rolled && await rolled.catch(() => {})
          : lease.connection.closed || await control(lease, name ? 'rollback to ' + identifier(name) : 'rollback');
        throw error instanceof PostgresError && error.code === '25P02' && uncaught || error
      }

      if (stopped()) {
        rolled && await rolled;
        context && !name && (context.outcome = 'rollback');

        if (after)
          throw after

        return result
      }

      if (!name) {
        ending = true;
        const done = await control(lease, prepare ? 'prepare transaction \'' + prepare.replace(/'/g, '\'\'') + '\'' : 'commit');
        context && (context.outcome = prepare ? 'prepare' : done.command === 'COMMIT' ? 'commit' : 'rollback');

        if (!prepare && done.command !== 'COMMIT')
          throw Errors.generic('TRANSACTION_ROLLED_BACK', 'The server rolled back the transaction instead of committing it')
      }

      return result

      function savepoint(name, fn) {
        if (Array.isArray(name) && Array.isArray(name.raw))
          return savepoint(sql => sql.apply(sql, arguments))

        arguments.length === 1 && (fn = name, name = null);
        return scope(fn, 's' + savepoints++ + (name ? '_' + name : ''), false, stopped, over)
      }

      async function nested(inner, fn) {
        !fn && (fn = inner, inner = '');

        if (normal(inner) && normal(inner) !== normal(mode))
          throw Errors.generic('NESTED_TRANSACTION_MODE', 'A nested transaction runs in a savepoint, which can not change the transaction mode')

        return scope(fn, 's' + savepoints++, true, stopped, over)
      }
    }
  }

  function rolledBack() {
    return Errors.generic('TRANSACTION_ROLLED_BACK', 'The query was not sent, the transaction was rolled back with sql.rollback()')
  }

  function normal(x) {
    return (x || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim()
  }

  function identifier(x) {
    return '"' + x.replace(/"/g, '""') + '"'
  }

  function control(lease, text) {
    const q = new Query$1([text], [], Object.assign(q => lease.send(q), { options, cancel: pool.cancel }), { simple: true });
    return q.execute()
  }

  async function end(options) {
    await Promise.all([
      listener.end(),
      subscribe.sql ? subscribe.sql.end({ timeout: 0 }) : null
    ]);
    return pool.end(options)
  }

  function close() {
    return pool.close()
  }
}

function Listen(options) {
  const channels = new Map();
  let sql = null
    , closing = null
    , alive = null
    , open = false;

  return {
    listen,
    end: () => {
      release();
      channels.forEach(channel => channel.timer && options.timers.clearTimeout(channel.timer));
      return closing || (sql ? (closing = sql.end({ timeout: 0 })) : Promise.resolve())
    }
  }

  function connection() {
    return sql || (sql = Postgres({
      ...options,
      query_timeout: 0,
      max: 1,
      idle_timeout: null,
      max_lifetime: null,
      unref_sockets: true,
      fetch_types: false,
      types: {},
      no_subscribe: true,
      onclose(id, error) {
        open = false;
        if (closing)
          return

        channels.forEach(channel => failed(channel, error));
        channels.forEach((channel, name) => relisten(channel, name));
      },
      onnotify(channel, payload) {
        channels.has(channel) && [...channels.get(channel).listeners].forEach(l => l.fn(payload));
      }
    }))
  }

  function failed(channel, error) {
    channel.listeners.forEach(l => l.onerror && l.onerror(error));
  }

  function relisten(channel, name, retries = 0) {
    const listeners = [...channel.listeners];
    channel.timer = null;
    channel.result = start(name);
    channel.result.then(result => {
      open = true;
      if (!channels.has(name))
        return sql`unlisten ${ sql.identifier(name) }`.catch(() => {})

      Object.assign(channel.state, result.state);
      listeners.forEach(l => channel.listeners.has(l) && l.onlisten && l.onlisten());
    }, error => {
      if (closing || channels.get(name) !== channel)
        return

      failed(channel, error);
      retries++;
      const seconds = typeof options.backoff === 'function' ? options.backoff(retries) : options.backoff;
      channel.timer = options.timers.setTimeout(() => !closing && channels.get(name) === channel && relisten(channel, name, retries), seconds * 1000);
    });
  }

  function hold() {
    alive || (alive = setInterval(() => {}, 1 << 30));
  }

  function release() {
    alive && (clearInterval(alive), alive = null);
  }

  function start(name) {
    const x = connection();
    return x`listen ${ x.identifier(name) }`
  }

  async function listen(name, fn, onlisten, onerror) {
    const listener = { fn, onlisten, onerror };
    if (!channels.has(name))
      channels.set(name, { listeners: new Set(), result: start(name), state: {} });

    const channel = channels.get(name);
    channel.listeners.add(listener);
    hold();
    let result;
    try {
      result = await channel.result;
    } catch (error) {
      channel.listeners.delete(listener);
      channel.listeners.size || channels.delete(name);
      channels.size || release();
      throw error
    }
    open = true;
    Object.assign(channel.state, result.state);
    listener.onlisten && listener.onlisten();

    return { state: channel.state, unlisten }

    async function unlisten() {
      if (!channel.listeners.delete(listener) || channel.listeners.size)
        return

      if (channels.get(name) === channel) {
        channels.delete(name);
        channel.timer && options.timers.clearTimeout(channel.timer);
      }
      channels.size || release();
      const x = sql;

      if (closing || !x || !open)
        return

      await x`unlisten ${ x.identifier(name) }`.catch(() => {});
    }
  }
}

function parseOptions(a, b) {
  if (a && a.shared)
    return a

  const env = process.env
      , o = (!a || typeof a === 'string' ? b : a) || {}
      , url = parseUrl(a)
      , query = [...url.url.searchParams].reduce((a, [b, c]) => (a[b] = c, a), {})
      , targets = hosts(o, query, url, env)
      , port = o.port || query.port || env.PGPORT || 5432
      , user = o.user || o.username || query.user || url.url.username || env.PGUSERNAME || env.PGUSER || osUsername();

  o.no_prepare && (o.prepare = false);
  query.sslmode && (query.ssl = query.sslmode, delete query.sslmode);
  'timeout' in o && (console.log('The timeout option is deprecated, use idle_timeout instead'), o.idle_timeout = o.timeout); // eslint-disable-line
  const files = certificates(query);

  const ints = [
    'idle_timeout', 'connect_timeout', 'max_lifetime', 'max_pipeline', 'backoff', 'keep_alive', 'max', 'min',
    'queue_timeout', 'query_timeout', 'cancel_timeout'
  ];
  const defaults = {
    max             : globalThis.Cloudflare ? 3 : 10,
    min             : 0,
    ssl             : false,
    sslnegotiation  : null,
    channel_binding : 'prefer',
    require_auth    : null,
    idle_timeout    : null,
    connect_timeout : 30,
    queue_timeout   : 0,
    query_timeout   : 0,
    cancel_timeout  : 5,
    max_lifetime    : max_lifetime,
    max_pipeline    : 100,
    scheduler       : true,
    backoff         : backoff,
    keep_alive      : 60,
    prepare         : true,
    debug           : false,
    fetch_types     : true,
    infer           : false,
    publications    : 'alltables',
    slot            : null,
    target_session_attrs: null
  };

  const options = {
    host            : targets.map(x => x[0]),
    port            : ports(port, targets, o.port || query.port),
    path            : o.path || targets[0][0].indexOf('/') > -1 && targets[0][0] + '/.s.PGSQL.' + (targets[0][1] || String(port).split(',')[0]),
    database        : o.database || o.db || query.dbname || (url.url.pathname || '').slice(1) || env.PGDATABASE || (typeof user === 'function' ? null : user),
    user            : user,
    pass            : o.pass || o.password || query.password || url.url.password || env.PGPASSWORD || '',
    ...Object.entries(defaults).reduce(
      (acc, [k, d]) => {
        const fromEnv = k === 'ssl' && env.PGSSLMODE || env['PG' + k.toUpperCase()];
        const raw = k in query ? query[k] : fromEnv;
        const value = k in o && o[k] !== undefined
          ? o[k]
          : k in query || fromEnv
            ? (raw === 'disable' || raw === 'false' ? false : raw)
            : d;
        acc[k] = typeof value === 'string' && ints.includes(k)
          ? +value
          : value;
        return acc
      },
      {}
    ),
    connection      : {
      application_name: env.PGAPPNAME || 'postgres.js',
      ...o.connection,
      ...Object.entries(query).reduce((acc, [k, v]) => (k in defaults || ['host', 'port', 'user', 'password', 'dbname'].includes(k) || (acc[k] = v), acc), {})
    },
    types           : o.types || {},
    target_session_attrs: tsa(o, url.url, env),
    channel_binding : binding(o, url.url, env),
    require_auth    : requireAuth(o, url.url, env),
    onnotice        : o.onnotice,
    onnotify        : o.onnotify,
    onclose         : o.onclose,
    onparameter     : o.onparameter,
    socket          : o.socket,
    onread          : o.onread !== false,
    open            : o.open,
    no_subscribe    : o.no_subscribe,
    unref_sockets   : !!o.unref_sockets,
    passfile        : passfile(env),
    shared_types    : o.shared_types,
    eager_types     : !!o.eager_types,
    transform       : parseTransform(o.transform || { undefined: undefined }),
    parameters      : {},
    shared          : { retries: 0 },
    timers          : o.timers || {
      setTimeout,
      clearTimeout,
      setImmediate,
      clearImmediate,
      now: () => performance.now()
    }
  };

  options.ssl = withCertificates(options.ssl, files);
  options.infer = options.infer === true || options.infer === 'true';
  options.max === 1 && (options.scheduler = false);
  options.max_pipeline >= 1 || (options.max_pipeline = 1);
  return options
}

function certificates(query) {
  const { sslrootcert, sslcert, sslkey } = query
      , files = {};

  delete query.sslrootcert;
  delete query.sslcert;
  delete query.sslkey;
  sslrootcert === 'system' && (query.ssl = 'verify-full');
  sslrootcert && sslrootcert !== 'system' && (files.ca = fs.readFileSync(sslrootcert));
  sslcert && (files.cert = fs.readFileSync(sslcert));
  sslkey && (files.key = fs.readFileSync(sslkey));
  Object.keys(files).length && !query.ssl && (query.ssl = process.env.PGSSLMODE || process.env.PGSSL || 'require');
  return files
}

function withCertificates(ssl, files) {
  if (!ssl || ssl === 'disable' || !Object.keys(files).length)
    return ssl

  return typeof ssl === 'object' ? { ...files, ...ssl }
    : ssl === true || ssl === 'true' || ssl === 'verify-full' ? files
    : files.ca ? { ...files, checkServerIdentity: () => undefined }
    : { ...files, rejectUnauthorized: false }
}

function tsa(o, url, env) {
  const x = o.target_session_attrs || url.searchParams.get('target_session_attrs') || env.PGTARGETSESSIONATTRS;
  if (!x || ['read-write', 'read-only', 'primary', 'standby', 'prefer-standby'].includes(x))
    return x

  throw new Error('target_session_attrs ' + x + ' is not supported')
}

function binding(o, url, env) {
  const x = o.channel_binding || url.searchParams.get('channel_binding') || env.PGCHANNELBINDING || 'prefer';
  if (['disable', 'prefer', 'require'].includes(x))
    return x

  throw new Error('channel_binding ' + x + ' is not supported')
}

const authMethods = ['password', 'md5', 'gss', 'sspi', 'scram-sha-256', 'none'];

function requireAuth(o, url, env) {
  const x = o.require_auth || url.searchParams.get('require_auth') || env.PGREQUIREAUTH || null;
  if (!x)
    return null

  const methods = x.split(',').map(x => x.trim())
      , negated = methods[0][0] === '!';
  if (methods.every(m => (m[0] === '!') === negated && authMethods.includes(negated ? m.slice(1) : m)))
    return x

  throw new Error('require_auth ' + x + ' is not supported')
}

function backoff(retries) {
  return (0.5 + Math.random() / 2) * Math.min(3 ** retries / 100, 20)
}

function max_lifetime() {
  return 60 * (30 + Math.random() * 30)
}

function parseTransform(x) {
  const value = typeof x.value === 'function' ? x.value : x.value && x.value.from;
  return {
    undefined: x.undefined,
    json: x.json === true || (x.json === false ? false : undefined),
    column: {
      from: typeof x.column === 'function' ? x.column : x.column && x.column.from,
      to: x.column && x.column.to
    },
    value: {
      from: x.json === false && value && value.keys ? undefined : value,
      to: x.value && x.value.to
    },
    row: {
      from: typeof x.row === 'function' ? x.row : x.row && x.row.from,
      to: x.row && x.row.to
    }
  }
}

function parseUrl(url) {
  if (!url || typeof url !== 'string')
    return { url: { searchParams: new Map() }, targets: [] }

  const rest = url.slice(url.indexOf('://') + 3)
      , end = rest.search(/[/?]/)
      , authority = end === -1 ? rest : rest.slice(0, end)
      , at = authority.lastIndexOf('@')
      , userinfo = at === -1 ? '' : authority.slice(0, at)
      , colon = userinfo.indexOf(':')
      , tail = new URL('postgres://x' + (end === -1 ? '' : rest.slice(end)));

  return {
    url: {
      username: decode(colon === -1 ? userinfo : userinfo.slice(0, colon)),
      password: colon === -1 ? '' : decode(userinfo.slice(colon + 1)),
      pathname: decode(tail.pathname),
      searchParams: tail.searchParams
    },
    targets: authority.slice(at + 1) ? split(authority.slice(at + 1), decode) : []
  }
}

function decode(x) {
  try {
    return decodeURIComponent(x)
  } catch (_) {
    return x
  }
}

function ports(port, targets, given) {
  if (Array.isArray(port))
    return port

  const list = String(port).split(',').map(x => +x);
  if (list.length > 1 && list.length !== targets.length)
    throw new Error('could not match ' + list.length + ' port numbers to ' + targets.length + ' hosts')

  return targets.map((x, i) => {
    const p = list.length > 1 ? list[i] : list[0];
    return given ? p : x[1] || p
  })
}

function hosts(o, query, url, env) {
  const given = o.hostname || o.host || query.host;
  if (given)
    return Array.isArray(given) ? given.map(x => [x, null]) : split(given)

  if (url.targets.some(([x]) => x))
    return url.targets

  return split(env.PGHOST || 'localhost').map(([x, p], i) => [x, p || (url.targets[i] && url.targets[i][1]) || null])
}

function split(x, decoded = x => x) {
  return x.split(',').filter(Boolean).map(x => {
    const m = x.match(/^\[([^\]]*)\](?::(\d*))?$/) || x.match(/^([^:]*)(?::(\d*))?$/) || [x, x];
    return [decoded(m[1]), m[2] ? +m[2] : null]
  })
}

function passfile(env) {
  try {
    return env.PGPASSFILE || (process.platform === 'win32'
      ? (env.APPDATA || '') + '\\postgresql\\pgpass.conf'
      : os.homedir() + '/.pgpass')
  } catch (_) {
    return null
  }
}

function osUsername() {
  try {
    return os.userInfo().username
  } catch (_) {
    return process.env.USERNAME || process.env.USER || process.env.LOGNAME
  }
}

function view(known, get) {
  return new Proxy(known, {
    get: (x, oid) => typeof oid === 'symbol' ? x[oid] : get(+oid)
  })
}

const entityKind = Symbol.for("drizzle:entityKind");
function is(value, type) {
  if (!value || typeof value !== "object") {
    return false;
  }
  if (value instanceof type) {
    return true;
  }
  if (!Object.prototype.hasOwnProperty.call(type, entityKind)) {
    throw new Error(
      `Class "${type.name ?? "<unknown>"}" doesn't look like a Drizzle entity. If this is incorrect and the class is provided by Drizzle, please report this as a bug.`
    );
  }
  let cls = Object.getPrototypeOf(value).constructor;
  if (cls) {
    while (cls) {
      if (entityKind in cls && cls[entityKind] === type[entityKind]) {
        return true;
      }
      cls = Object.getPrototypeOf(cls);
    }
  }
  return false;
}

class ConsoleLogWriter {
  static [entityKind] = "ConsoleLogWriter";
  write(message) {
    console.log(message);
  }
}
class DefaultLogger {
  static [entityKind] = "DefaultLogger";
  writer;
  constructor(config) {
    this.writer = config?.writer ?? new ConsoleLogWriter();
  }
  logQuery(query, params) {
    const stringifiedParams = params.map((p) => {
      try {
        return JSON.stringify(p);
      } catch {
        return String(p);
      }
    });
    const paramsStr = stringifiedParams.length ? ` -- params: [${stringifiedParams.join(", ")}]` : "";
    this.writer.write(`Query: ${query}${paramsStr}`);
  }
}
class NoopLogger {
  static [entityKind] = "NoopLogger";
  logQuery() {
  }
}

class QueryPromise {
  static [entityKind] = "QueryPromise";
  [Symbol.toStringTag] = "QueryPromise";
  catch(onRejected) {
    return this.then(void 0, onRejected);
  }
  finally(onFinally) {
    return this.then(
      (value) => {
        onFinally?.();
        return value;
      },
      (reason) => {
        onFinally?.();
        throw reason;
      }
    );
  }
  then(onFulfilled, onRejected) {
    return this.execute().then(onFulfilled, onRejected);
  }
}

class Column {
  constructor(table, config) {
    this.table = table;
    this.config = config;
    this.name = config.name;
    this.keyAsName = config.keyAsName;
    this.notNull = config.notNull;
    this.default = config.default;
    this.defaultFn = config.defaultFn;
    this.onUpdateFn = config.onUpdateFn;
    this.hasDefault = config.hasDefault;
    this.primary = config.primaryKey;
    this.isUnique = config.isUnique;
    this.uniqueName = config.uniqueName;
    this.uniqueType = config.uniqueType;
    this.dataType = config.dataType;
    this.columnType = config.columnType;
    this.generated = config.generated;
    this.generatedIdentity = config.generatedIdentity;
  }
  static [entityKind] = "Column";
  name;
  keyAsName;
  primary;
  notNull;
  default;
  defaultFn;
  onUpdateFn;
  hasDefault;
  isUnique;
  uniqueName;
  uniqueType;
  dataType;
  columnType;
  enumValues = void 0;
  generated = void 0;
  generatedIdentity = void 0;
  config;
  mapFromDriverValue(value) {
    return value;
  }
  mapToDriverValue(value) {
    return value;
  }
  // ** @internal */
  shouldDisableInsert() {
    return this.config.generated !== void 0 && this.config.generated.type !== "byDefault";
  }
}

class ColumnBuilder {
  static [entityKind] = "ColumnBuilder";
  config;
  constructor(name, dataType, columnType) {
    this.config = {
      name,
      keyAsName: name === "",
      notNull: false,
      default: void 0,
      hasDefault: false,
      primaryKey: false,
      isUnique: false,
      uniqueName: void 0,
      uniqueType: void 0,
      dataType,
      columnType,
      generated: void 0
    };
  }
  /**
   * Changes the data type of the column. Commonly used with `json` columns. Also, useful for branded types.
   *
   * @example
   * ```ts
   * const users = pgTable('users', {
   * 	id: integer('id').$type<UserId>().primaryKey(),
   * 	details: json('details').$type<UserDetails>().notNull(),
   * });
   * ```
   */
  $type() {
    return this;
  }
  /**
   * Adds a `not null` clause to the column definition.
   *
   * Affects the `select` model of the table - columns *without* `not null` will be nullable on select.
   */
  notNull() {
    this.config.notNull = true;
    return this;
  }
  /**
   * Adds a `default <value>` clause to the column definition.
   *
   * Affects the `insert` model of the table - columns *with* `default` are optional on insert.
   *
   * If you need to set a dynamic default value, use {@link $defaultFn} instead.
   */
  default(value) {
    this.config.default = value;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Adds a dynamic default value to the column.
   * The function will be called when the row is inserted, and the returned value will be used as the column value.
   *
   * **Note:** This value does not affect the `drizzle-kit` behavior, it is only used at runtime in `drizzle-orm`.
   */
  $defaultFn(fn) {
    this.config.defaultFn = fn;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Alias for {@link $defaultFn}.
   */
  $default = this.$defaultFn;
  /**
   * Adds a dynamic update value to the column.
   * The function will be called when the row is updated, and the returned value will be used as the column value if none is provided.
   * If no `default` (or `$defaultFn`) value is provided, the function will be called when the row is inserted as well, and the returned value will be used as the column value.
   *
   * **Note:** This value does not affect the `drizzle-kit` behavior, it is only used at runtime in `drizzle-orm`.
   */
  $onUpdateFn(fn) {
    this.config.onUpdateFn = fn;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Alias for {@link $onUpdateFn}.
   */
  $onUpdate = this.$onUpdateFn;
  /**
   * Adds a `primary key` clause to the column definition. This implicitly makes the column `not null`.
   *
   * In SQLite, `integer primary key` implicitly makes the column auto-incrementing.
   */
  primaryKey() {
    this.config.primaryKey = true;
    this.config.notNull = true;
    return this;
  }
  /** @internal Sets the name of the column to the key within the table definition if a name was not given. */
  setName(name) {
    if (this.config.name !== "") return;
    this.config.name = name;
  }
}

const TableName = Symbol.for("drizzle:Name");

class ForeignKeyBuilder {
  static [entityKind] = "PgForeignKeyBuilder";
  /** @internal */
  reference;
  /** @internal */
  _onUpdate = "no action";
  /** @internal */
  _onDelete = "no action";
  constructor(config, actions) {
    this.reference = () => {
      const { name, columns, foreignColumns } = config();
      return { name, columns, foreignTable: foreignColumns[0].table, foreignColumns };
    };
    if (actions) {
      this._onUpdate = actions.onUpdate;
      this._onDelete = actions.onDelete;
    }
  }
  onUpdate(action) {
    this._onUpdate = action === void 0 ? "no action" : action;
    return this;
  }
  onDelete(action) {
    this._onDelete = action === void 0 ? "no action" : action;
    return this;
  }
  /** @internal */
  build(table) {
    return new ForeignKey(table, this);
  }
}
class ForeignKey {
  constructor(table, builder) {
    this.table = table;
    this.reference = builder.reference;
    this.onUpdate = builder._onUpdate;
    this.onDelete = builder._onDelete;
  }
  static [entityKind] = "PgForeignKey";
  reference;
  onUpdate;
  onDelete;
  getName() {
    const { name, columns, foreignColumns } = this.reference();
    const columnNames = columns.map((column) => column.name);
    const foreignColumnNames = foreignColumns.map((column) => column.name);
    const chunks = [
      this.table[TableName],
      ...columnNames,
      foreignColumns[0].table[TableName],
      ...foreignColumnNames
    ];
    return name ?? `${chunks.join("_")}_fk`;
  }
}
function foreignKey(config) {
  function mappedConfig() {
    const { name, columns, foreignColumns } = config;
    return {
      name,
      columns,
      foreignColumns
    };
  }
  return new ForeignKeyBuilder(mappedConfig);
}

function iife(fn, ...args) {
  return fn(...args);
}

function uniqueKeyName(table, columns) {
  return `${table[TableName]}_${columns.join("_")}_unique`;
}

function parsePgArrayValue(arrayString, startFrom, inQuotes) {
  for (let i = startFrom; i < arrayString.length; i++) {
    const char = arrayString[i];
    if (char === "\\") {
      i++;
      continue;
    }
    if (char === '"') {
      return [arrayString.slice(startFrom, i).replace(/\\/g, ""), i + 1];
    }
    if (inQuotes) {
      continue;
    }
    if (char === "," || char === "}") {
      return [arrayString.slice(startFrom, i).replace(/\\/g, ""), i];
    }
  }
  return [arrayString.slice(startFrom).replace(/\\/g, ""), arrayString.length];
}
function parsePgNestedArray(arrayString, startFrom = 0) {
  const result = [];
  let i = startFrom;
  let lastCharIsComma = false;
  while (i < arrayString.length) {
    const char = arrayString[i];
    if (char === ",") {
      if (lastCharIsComma || i === startFrom) {
        result.push("");
      }
      lastCharIsComma = true;
      i++;
      continue;
    }
    lastCharIsComma = false;
    if (char === "\\") {
      i += 2;
      continue;
    }
    if (char === '"') {
      const [value2, startFrom2] = parsePgArrayValue(arrayString, i + 1, true);
      result.push(value2);
      i = startFrom2;
      continue;
    }
    if (char === "}") {
      return [result, i + 1];
    }
    if (char === "{") {
      const [value2, startFrom2] = parsePgNestedArray(arrayString, i + 1);
      result.push(value2);
      i = startFrom2;
      continue;
    }
    const [value, newStartFrom] = parsePgArrayValue(arrayString, i, false);
    result.push(value);
    i = newStartFrom;
  }
  return [result, i];
}
function parsePgArray(arrayString) {
  const [result] = parsePgNestedArray(arrayString, 1);
  return result;
}
function makePgArray(array) {
  return `{${array.map((item) => {
    if (Array.isArray(item)) {
      return makePgArray(item);
    }
    if (typeof item === "string") {
      return `"${item.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    }
    return `${item}`;
  }).join(",")}}`;
}

class PgColumnBuilder extends ColumnBuilder {
  foreignKeyConfigs = [];
  static [entityKind] = "PgColumnBuilder";
  array(size) {
    return new PgArrayBuilder(this.config.name, this, size);
  }
  references(ref, actions = {}) {
    this.foreignKeyConfigs.push({ ref, actions });
    return this;
  }
  unique(name, config) {
    this.config.isUnique = true;
    this.config.uniqueName = name;
    this.config.uniqueType = config?.nulls;
    return this;
  }
  generatedAlwaysAs(as) {
    this.config.generated = {
      as,
      type: "always",
      mode: "stored"
    };
    return this;
  }
  /** @internal */
  buildForeignKeys(column, table) {
    return this.foreignKeyConfigs.map(({ ref, actions }) => {
      return iife(
        (ref2, actions2) => {
          const builder = new ForeignKeyBuilder(() => {
            const foreignColumn = ref2();
            return { columns: [column], foreignColumns: [foreignColumn] };
          });
          if (actions2.onUpdate) {
            builder.onUpdate(actions2.onUpdate);
          }
          if (actions2.onDelete) {
            builder.onDelete(actions2.onDelete);
          }
          return builder.build(table);
        },
        ref,
        actions
      );
    });
  }
  /** @internal */
  buildExtraConfigColumn(table) {
    return new ExtraConfigColumn(table, this.config);
  }
}
class PgColumn extends Column {
  constructor(table, config) {
    if (!config.uniqueName) {
      config.uniqueName = uniqueKeyName(table, [config.name]);
    }
    super(table, config);
    this.table = table;
  }
  static [entityKind] = "PgColumn";
}
class ExtraConfigColumn extends PgColumn {
  static [entityKind] = "ExtraConfigColumn";
  getSQLType() {
    return this.getSQLType();
  }
  indexConfig = {
    order: this.config.order ?? "asc",
    nulls: this.config.nulls ?? "last",
    opClass: this.config.opClass
  };
  defaultConfig = {
    order: "asc",
    nulls: "last",
    opClass: void 0
  };
  asc() {
    this.indexConfig.order = "asc";
    return this;
  }
  desc() {
    this.indexConfig.order = "desc";
    return this;
  }
  nullsFirst() {
    this.indexConfig.nulls = "first";
    return this;
  }
  nullsLast() {
    this.indexConfig.nulls = "last";
    return this;
  }
  /**
   * ### PostgreSQL documentation quote
   *
   * > An operator class with optional parameters can be specified for each column of an index.
   * The operator class identifies the operators to be used by the index for that column.
   * For example, a B-tree index on four-byte integers would use the int4_ops class;
   * this operator class includes comparison functions for four-byte integers.
   * In practice the default operator class for the column's data type is usually sufficient.
   * The main point of having operator classes is that for some data types, there could be more than one meaningful ordering.
   * For example, we might want to sort a complex-number data type either by absolute value or by real part.
   * We could do this by defining two operator classes for the data type and then selecting the proper class when creating an index.
   * More information about operator classes check:
   *
   * ### Useful links
   * https://www.postgresql.org/docs/current/sql-createindex.html
   *
   * https://www.postgresql.org/docs/current/indexes-opclass.html
   *
   * https://www.postgresql.org/docs/current/xindex.html
   *
   * ### Additional types
   * If you have the `pg_vector` extension installed in your database, you can use the
   * `vector_l2_ops`, `vector_ip_ops`, `vector_cosine_ops`, `vector_l1_ops`, `bit_hamming_ops`, `bit_jaccard_ops`, `halfvec_l2_ops`, `sparsevec_l2_ops` options, which are predefined types.
   *
   * **You can always specify any string you want in the operator class, in case Drizzle doesn't have it natively in its types**
   *
   * @param opClass
   * @returns
   */
  op(opClass) {
    this.indexConfig.opClass = opClass;
    return this;
  }
}
class IndexedColumn {
  static [entityKind] = "IndexedColumn";
  constructor(name, keyAsName, type, indexConfig) {
    this.name = name;
    this.keyAsName = keyAsName;
    this.type = type;
    this.indexConfig = indexConfig;
  }
  name;
  keyAsName;
  type;
  indexConfig;
}
class PgArrayBuilder extends PgColumnBuilder {
  static [entityKind] = "PgArrayBuilder";
  constructor(name, baseBuilder, size) {
    super(name, "array", "PgArray");
    this.config.baseBuilder = baseBuilder;
    this.config.size = size;
  }
  /** @internal */
  build(table) {
    const baseColumn = this.config.baseBuilder.build(table);
    return new PgArray(
      table,
      this.config,
      baseColumn
    );
  }
}
class PgArray extends PgColumn {
  constructor(table, config, baseColumn, range) {
    super(table, config);
    this.baseColumn = baseColumn;
    this.range = range;
    this.size = config.size;
  }
  size;
  static [entityKind] = "PgArray";
  getSQLType() {
    return `${this.baseColumn.getSQLType()}[${typeof this.size === "number" ? this.size : ""}]`;
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      value = parsePgArray(value);
    }
    return value.map((v) => this.baseColumn.mapFromDriverValue(v));
  }
  mapToDriverValue(value, isNestedArray = false) {
    const a = value.map(
      (v) => v === null ? null : is(this.baseColumn, PgArray) ? this.baseColumn.mapToDriverValue(v, true) : this.baseColumn.mapToDriverValue(v)
    );
    if (isNestedArray) return a;
    return makePgArray(a);
  }
}

const isPgEnumSym = Symbol.for("drizzle:isPgEnum");
function isPgEnum(obj) {
  return !!obj && typeof obj === "function" && isPgEnumSym in obj && obj[isPgEnumSym] === true;
}

class Subquery {
  static [entityKind] = "Subquery";
  constructor(sql, fields, alias, isWith = false, usedTables = []) {
    this._ = {
      brand: "Subquery",
      sql,
      selectedFields: fields,
      alias,
      isWith,
      usedTables
    };
  }
  // getSQL(): SQL<unknown> {
  // 	return new SQL([this]);
  // }
}
class WithSubquery extends Subquery {
  static [entityKind] = "WithSubquery";
}

const tracer = {
  startActiveSpan(name, fn) {
    {
      return fn();
    }
  }
};

const ViewBaseConfig = Symbol.for("drizzle:ViewBaseConfig");

const Schema = Symbol.for("drizzle:Schema");
const Columns = Symbol.for("drizzle:Columns");
const ExtraConfigColumns = Symbol.for("drizzle:ExtraConfigColumns");
const OriginalName = Symbol.for("drizzle:OriginalName");
const BaseName = Symbol.for("drizzle:BaseName");
const IsAlias = Symbol.for("drizzle:IsAlias");
const ExtraConfigBuilder = Symbol.for("drizzle:ExtraConfigBuilder");
const IsDrizzleTable = Symbol.for("drizzle:IsDrizzleTable");
class Table {
  static [entityKind] = "Table";
  /** @internal */
  static Symbol = {
    Name: TableName,
    Schema,
    OriginalName,
    Columns,
    ExtraConfigColumns,
    BaseName,
    IsAlias,
    ExtraConfigBuilder
  };
  /**
   * @internal
   * Can be changed if the table is aliased.
   */
  [TableName];
  /**
   * @internal
   * Used to store the original name of the table, before any aliasing.
   */
  [OriginalName];
  /** @internal */
  [Schema];
  /** @internal */
  [Columns];
  /** @internal */
  [ExtraConfigColumns];
  /**
   *  @internal
   * Used to store the table name before the transformation via the `tableCreator` functions.
   */
  [BaseName];
  /** @internal */
  [IsAlias] = false;
  /** @internal */
  [IsDrizzleTable] = true;
  /** @internal */
  [ExtraConfigBuilder] = void 0;
  constructor(name, schema, baseName) {
    this[TableName] = this[OriginalName] = name;
    this[Schema] = schema;
    this[BaseName] = baseName;
  }
}
function getTableName(table) {
  return table[TableName];
}
function getTableUniqueName(table) {
  return `${table[Schema] ?? "public"}.${table[TableName]}`;
}

function isSQLWrapper(value) {
  return value !== null && value !== void 0 && typeof value.getSQL === "function";
}
function mergeQueries(queries) {
  const result = { sql: "", params: [] };
  for (const query of queries) {
    result.sql += query.sql;
    result.params.push(...query.params);
    if (query.typings?.length) {
      if (!result.typings) {
        result.typings = [];
      }
      result.typings.push(...query.typings);
    }
  }
  return result;
}
class StringChunk {
  static [entityKind] = "StringChunk";
  value;
  constructor(value) {
    this.value = Array.isArray(value) ? value : [value];
  }
  getSQL() {
    return new SQL([this]);
  }
}
class SQL {
  constructor(queryChunks) {
    this.queryChunks = queryChunks;
    for (const chunk of queryChunks) {
      if (is(chunk, Table)) {
        const schemaName = chunk[Table.Symbol.Schema];
        this.usedTables.push(
          schemaName === void 0 ? chunk[Table.Symbol.Name] : schemaName + "." + chunk[Table.Symbol.Name]
        );
      }
    }
  }
  static [entityKind] = "SQL";
  /** @internal */
  decoder = noopDecoder;
  shouldInlineParams = false;
  /** @internal */
  usedTables = [];
  append(query) {
    this.queryChunks.push(...query.queryChunks);
    return this;
  }
  toQuery(config) {
    return tracer.startActiveSpan("drizzle.buildSQL", (span) => {
      const query = this.buildQueryFromSourceParams(this.queryChunks, config);
      span?.setAttributes({
        "drizzle.query.text": query.sql,
        "drizzle.query.params": JSON.stringify(query.params)
      });
      return query;
    });
  }
  buildQueryFromSourceParams(chunks, _config) {
    const config = Object.assign({}, _config, {
      inlineParams: _config.inlineParams || this.shouldInlineParams,
      paramStartIndex: _config.paramStartIndex || { value: 0 }
    });
    const {
      casing,
      escapeName,
      escapeParam,
      prepareTyping,
      inlineParams,
      paramStartIndex
    } = config;
    return mergeQueries(chunks.map((chunk) => {
      if (is(chunk, StringChunk)) {
        return { sql: chunk.value.join(""), params: [] };
      }
      if (is(chunk, Name)) {
        return { sql: escapeName(chunk.value), params: [] };
      }
      if (chunk === void 0) {
        return { sql: "", params: [] };
      }
      if (Array.isArray(chunk)) {
        const result = [new StringChunk("(")];
        for (const [i, p] of chunk.entries()) {
          result.push(p);
          if (i < chunk.length - 1) {
            result.push(new StringChunk(", "));
          }
        }
        result.push(new StringChunk(")"));
        return this.buildQueryFromSourceParams(result, config);
      }
      if (is(chunk, SQL)) {
        return this.buildQueryFromSourceParams(chunk.queryChunks, {
          ...config,
          inlineParams: inlineParams || chunk.shouldInlineParams
        });
      }
      if (is(chunk, Table)) {
        const schemaName = chunk[Table.Symbol.Schema];
        const tableName = chunk[Table.Symbol.Name];
        return {
          sql: schemaName === void 0 || chunk[IsAlias] ? escapeName(tableName) : escapeName(schemaName) + "." + escapeName(tableName),
          params: []
        };
      }
      if (is(chunk, Column)) {
        const columnName = casing.getColumnCasing(chunk);
        if (_config.invokeSource === "indexes") {
          return { sql: escapeName(columnName), params: [] };
        }
        const schemaName = chunk.table[Table.Symbol.Schema];
        return {
          sql: chunk.table[IsAlias] || schemaName === void 0 ? escapeName(chunk.table[Table.Symbol.Name]) + "." + escapeName(columnName) : escapeName(schemaName) + "." + escapeName(chunk.table[Table.Symbol.Name]) + "." + escapeName(columnName),
          params: []
        };
      }
      if (is(chunk, View)) {
        const schemaName = chunk[ViewBaseConfig].schema;
        const viewName = chunk[ViewBaseConfig].name;
        return {
          sql: schemaName === void 0 || chunk[ViewBaseConfig].isAlias ? escapeName(viewName) : escapeName(schemaName) + "." + escapeName(viewName),
          params: []
        };
      }
      if (is(chunk, Param)) {
        if (is(chunk.value, Placeholder)) {
          return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
        }
        const mappedValue = chunk.value === null ? null : chunk.encoder.mapToDriverValue(chunk.value);
        if (is(mappedValue, SQL)) {
          return this.buildQueryFromSourceParams([mappedValue], config);
        }
        if (inlineParams) {
          return { sql: this.mapInlineParam(mappedValue, config), params: [] };
        }
        let typings = ["none"];
        if (prepareTyping) {
          typings = [prepareTyping(chunk.encoder)];
        }
        return { sql: escapeParam(paramStartIndex.value++, mappedValue), params: [mappedValue], typings };
      }
      if (is(chunk, Placeholder)) {
        return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
      }
      if (is(chunk, SQL.Aliased) && chunk.fieldAlias !== void 0) {
        return { sql: escapeName(chunk.fieldAlias), params: [] };
      }
      if (is(chunk, Subquery)) {
        if (chunk._.isWith) {
          return { sql: escapeName(chunk._.alias), params: [] };
        }
        return this.buildQueryFromSourceParams([
          new StringChunk("("),
          chunk._.sql,
          new StringChunk(") "),
          new Name(chunk._.alias)
        ], config);
      }
      if (isPgEnum(chunk)) {
        if (chunk.schema) {
          return { sql: escapeName(chunk.schema) + "." + escapeName(chunk.enumName), params: [] };
        }
        return { sql: escapeName(chunk.enumName), params: [] };
      }
      if (isSQLWrapper(chunk)) {
        if (chunk.shouldOmitSQLParens?.()) {
          return this.buildQueryFromSourceParams([chunk.getSQL()], config);
        }
        return this.buildQueryFromSourceParams([
          new StringChunk("("),
          chunk.getSQL(),
          new StringChunk(")")
        ], config);
      }
      if (inlineParams) {
        return { sql: this.mapInlineParam(chunk, config), params: [] };
      }
      return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
    }));
  }
  mapInlineParam(chunk, { escapeString }) {
    if (chunk === null) {
      return "null";
    }
    if (typeof chunk === "number" || typeof chunk === "boolean") {
      return chunk.toString();
    }
    if (typeof chunk === "string") {
      return escapeString(chunk);
    }
    if (typeof chunk === "object") {
      const mappedValueAsString = chunk.toString();
      if (mappedValueAsString === "[object Object]") {
        return escapeString(JSON.stringify(chunk));
      }
      return escapeString(mappedValueAsString);
    }
    throw new Error("Unexpected param value: " + chunk);
  }
  getSQL() {
    return this;
  }
  as(alias) {
    if (alias === void 0) {
      return this;
    }
    return new SQL.Aliased(this, alias);
  }
  mapWith(decoder) {
    this.decoder = typeof decoder === "function" ? { mapFromDriverValue: decoder } : decoder;
    return this;
  }
  inlineParams() {
    this.shouldInlineParams = true;
    return this;
  }
  /**
   * This method is used to conditionally include a part of the query.
   *
   * @param condition - Condition to check
   * @returns itself if the condition is `true`, otherwise `undefined`
   */
  if(condition) {
    return condition ? this : void 0;
  }
}
class Name {
  constructor(value) {
    this.value = value;
  }
  static [entityKind] = "Name";
  brand;
  getSQL() {
    return new SQL([this]);
  }
}
function isDriverValueEncoder(value) {
  return typeof value === "object" && value !== null && "mapToDriverValue" in value && typeof value.mapToDriverValue === "function";
}
const noopDecoder = {
  mapFromDriverValue: (value) => value
};
const noopEncoder = {
  mapToDriverValue: (value) => value
};
({
  ...noopDecoder,
  ...noopEncoder
});
class Param {
  /**
   * @param value - Parameter value
   * @param encoder - Encoder to convert the value to a driver parameter
   */
  constructor(value, encoder = noopEncoder) {
    this.value = value;
    this.encoder = encoder;
  }
  static [entityKind] = "Param";
  brand;
  getSQL() {
    return new SQL([this]);
  }
}
function sql(strings, ...params) {
  const queryChunks = [];
  if (params.length > 0 || strings.length > 0 && strings[0] !== "") {
    queryChunks.push(new StringChunk(strings[0]));
  }
  for (const [paramIndex, param2] of params.entries()) {
    queryChunks.push(param2, new StringChunk(strings[paramIndex + 1]));
  }
  return new SQL(queryChunks);
}
((sql2) => {
  function empty() {
    return new SQL([]);
  }
  sql2.empty = empty;
  function fromList(list) {
    return new SQL(list);
  }
  sql2.fromList = fromList;
  function raw(str) {
    return new SQL([new StringChunk(str)]);
  }
  sql2.raw = raw;
  function join(chunks, separator) {
    const result = [];
    for (const [i, chunk] of chunks.entries()) {
      if (i > 0 && separator !== void 0) {
        result.push(separator);
      }
      result.push(chunk);
    }
    return new SQL(result);
  }
  sql2.join = join;
  function identifier(value) {
    return new Name(value);
  }
  sql2.identifier = identifier;
  function placeholder2(name2) {
    return new Placeholder(name2);
  }
  sql2.placeholder = placeholder2;
  function param2(value, encoder) {
    return new Param(value, encoder);
  }
  sql2.param = param2;
})(sql || (sql = {}));
((SQL2) => {
  class Aliased {
    constructor(sql2, fieldAlias) {
      this.sql = sql2;
      this.fieldAlias = fieldAlias;
    }
    static [entityKind] = "SQL.Aliased";
    /** @internal */
    isSelectionField = false;
    getSQL() {
      return this.sql;
    }
    /** @internal */
    clone() {
      return new Aliased(this.sql, this.fieldAlias);
    }
  }
  SQL2.Aliased = Aliased;
})(SQL || (SQL = {}));
class Placeholder {
  constructor(name2) {
    this.name = name2;
  }
  static [entityKind] = "Placeholder";
  getSQL() {
    return new SQL([this]);
  }
}
function fillPlaceholders(params, values) {
  return params.map((p) => {
    if (is(p, Placeholder)) {
      if (!(p.name in values)) {
        throw new Error(`No value for placeholder "${p.name}" was provided`);
      }
      return values[p.name];
    }
    if (is(p, Param) && is(p.value, Placeholder)) {
      if (!(p.value.name in values)) {
        throw new Error(`No value for placeholder "${p.value.name}" was provided`);
      }
      return p.encoder.mapToDriverValue(values[p.value.name]);
    }
    return p;
  });
}
const IsDrizzleView = Symbol.for("drizzle:IsDrizzleView");
class View {
  static [entityKind] = "View";
  /** @internal */
  [ViewBaseConfig];
  /** @internal */
  [IsDrizzleView] = true;
  constructor({ name: name2, schema, selectedFields, query }) {
    this[ViewBaseConfig] = {
      name: name2,
      originalName: name2,
      schema,
      selectedFields,
      query,
      isExisting: !query,
      isAlias: false
    };
  }
  getSQL() {
    return new SQL([this]);
  }
}
Column.prototype.getSQL = function() {
  return new SQL([this]);
};
Table.prototype.getSQL = function() {
  return new SQL([this]);
};
Subquery.prototype.getSQL = function() {
  return new SQL([this]);
};

class ColumnAliasProxyHandler {
  constructor(table) {
    this.table = table;
  }
  static [entityKind] = "ColumnAliasProxyHandler";
  get(columnObj, prop) {
    if (prop === "table") {
      return this.table;
    }
    return columnObj[prop];
  }
}
class TableAliasProxyHandler {
  constructor(alias, replaceOriginalName) {
    this.alias = alias;
    this.replaceOriginalName = replaceOriginalName;
  }
  static [entityKind] = "TableAliasProxyHandler";
  get(target, prop) {
    if (prop === Table.Symbol.IsAlias) {
      return true;
    }
    if (prop === Table.Symbol.Name) {
      return this.alias;
    }
    if (this.replaceOriginalName && prop === Table.Symbol.OriginalName) {
      return this.alias;
    }
    if (prop === ViewBaseConfig) {
      return {
        ...target[ViewBaseConfig],
        name: this.alias,
        isAlias: true
      };
    }
    if (prop === Table.Symbol.Columns) {
      const columns = target[Table.Symbol.Columns];
      if (!columns) {
        return columns;
      }
      const proxiedColumns = {};
      Object.keys(columns).map((key) => {
        proxiedColumns[key] = new Proxy(
          columns[key],
          new ColumnAliasProxyHandler(new Proxy(target, this))
        );
      });
      return proxiedColumns;
    }
    const value = target[prop];
    if (is(value, Column)) {
      return new Proxy(value, new ColumnAliasProxyHandler(new Proxy(target, this)));
    }
    return value;
  }
}
function aliasedTable(table, tableAlias) {
  return new Proxy(table, new TableAliasProxyHandler(tableAlias, false));
}
function aliasedTableColumn(column, tableAlias) {
  return new Proxy(
    column,
    new ColumnAliasProxyHandler(new Proxy(column.table, new TableAliasProxyHandler(tableAlias, false)))
  );
}
function mapColumnsInAliasedSQLToAlias(query, alias) {
  return new SQL.Aliased(mapColumnsInSQLToAlias(query.sql, alias), query.fieldAlias);
}
function mapColumnsInSQLToAlias(query, alias) {
  return sql.join(query.queryChunks.map((c) => {
    if (is(c, Column)) {
      return aliasedTableColumn(c, alias);
    }
    if (is(c, SQL)) {
      return mapColumnsInSQLToAlias(c, alias);
    }
    if (is(c, SQL.Aliased)) {
      return mapColumnsInAliasedSQLToAlias(c, alias);
    }
    return c;
  }));
}

class SelectionProxyHandler {
  static [entityKind] = "SelectionProxyHandler";
  config;
  constructor(config) {
    this.config = { ...config };
  }
  get(subquery, prop) {
    if (prop === "_") {
      return {
        ...subquery["_"],
        selectedFields: new Proxy(
          subquery._.selectedFields,
          this
        )
      };
    }
    if (prop === ViewBaseConfig) {
      return {
        ...subquery[ViewBaseConfig],
        selectedFields: new Proxy(
          subquery[ViewBaseConfig].selectedFields,
          this
        )
      };
    }
    if (typeof prop === "symbol") {
      return subquery[prop];
    }
    const columns = is(subquery, Subquery) ? subquery._.selectedFields : is(subquery, View) ? subquery[ViewBaseConfig].selectedFields : subquery;
    const value = columns[prop];
    if (is(value, SQL.Aliased)) {
      if (this.config.sqlAliasedBehavior === "sql" && !value.isSelectionField) {
        return value.sql;
      }
      const newValue = value.clone();
      newValue.isSelectionField = true;
      return newValue;
    }
    if (is(value, SQL)) {
      if (this.config.sqlBehavior === "sql") {
        return value;
      }
      throw new Error(
        `You tried to reference "${prop}" field from a subquery, which is a raw SQL field, but it doesn't have an alias declared. Please add an alias to the field using ".as('alias')" method.`
      );
    }
    if (is(value, Column)) {
      if (this.config.alias) {
        return new Proxy(
          value,
          new ColumnAliasProxyHandler(
            new Proxy(
              value.table,
              new TableAliasProxyHandler(this.config.alias, this.config.replaceOriginalName ?? false)
            )
          )
        );
      }
      return value;
    }
    if (typeof value !== "object" || value === null) {
      return value;
    }
    return new Proxy(value, new SelectionProxyHandler(this.config));
  }
}

function mapResultRow(columns, row, joinsNotNullableMap) {
  const nullifyMap = {};
  const result = columns.reduce(
    (result2, { path, field }, columnIndex) => {
      let decoder;
      if (is(field, Column)) {
        decoder = field;
      } else if (is(field, SQL)) {
        decoder = field.decoder;
      } else if (is(field, Subquery)) {
        decoder = field._.sql.decoder;
      } else {
        decoder = field.sql.decoder;
      }
      let node = result2;
      for (const [pathChunkIndex, pathChunk] of path.entries()) {
        if (pathChunkIndex < path.length - 1) {
          if (!(pathChunk in node)) {
            node[pathChunk] = {};
          }
          node = node[pathChunk];
        } else {
          const rawValue = row[columnIndex];
          const value = node[pathChunk] = rawValue === null ? null : decoder.mapFromDriverValue(rawValue);
          if (joinsNotNullableMap && is(field, Column) && path.length === 2) {
            const objectName = path[0];
            if (!(objectName in nullifyMap)) {
              nullifyMap[objectName] = value === null ? getTableName(field.table) : false;
            } else if (typeof nullifyMap[objectName] === "string" && nullifyMap[objectName] !== getTableName(field.table)) {
              nullifyMap[objectName] = false;
            }
          }
        }
      }
      return result2;
    },
    {}
  );
  if (joinsNotNullableMap && Object.keys(nullifyMap).length > 0) {
    for (const [objectName, tableName] of Object.entries(nullifyMap)) {
      if (typeof tableName === "string" && !joinsNotNullableMap[tableName]) {
        result[objectName] = null;
      }
    }
  }
  return result;
}
function orderSelectedFields(fields, pathPrefix) {
  return Object.entries(fields).reduce((result, [name, field]) => {
    if (typeof name !== "string") {
      return result;
    }
    const newPath = pathPrefix ? [...pathPrefix, name] : [name];
    if (is(field, Column) || is(field, SQL) || is(field, SQL.Aliased) || is(field, Subquery)) {
      result.push({ path: newPath, field });
    } else if (is(field, Table)) {
      result.push(...orderSelectedFields(field[Table.Symbol.Columns], newPath));
    } else {
      result.push(...orderSelectedFields(field, newPath));
    }
    return result;
  }, []);
}
function haveSameKeys(left, right) {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) {
    return false;
  }
  for (const [index, key] of leftKeys.entries()) {
    if (key !== rightKeys[index]) {
      return false;
    }
  }
  return true;
}
function mapUpdateSet(table, values) {
  const entries = Object.entries(values).filter(([, value]) => value !== void 0).map(([key, value]) => {
    if (is(value, SQL) || is(value, Column)) {
      return [key, value];
    } else {
      return [key, new Param(value, table[Table.Symbol.Columns][key])];
    }
  });
  if (entries.length === 0) {
    throw new Error("No values to set");
  }
  return Object.fromEntries(entries);
}
function applyMixins(baseClass, extendedClasses) {
  for (const extendedClass of extendedClasses) {
    for (const name of Object.getOwnPropertyNames(extendedClass.prototype)) {
      if (name === "constructor") continue;
      Object.defineProperty(
        baseClass.prototype,
        name,
        Object.getOwnPropertyDescriptor(extendedClass.prototype, name) || /* @__PURE__ */ Object.create(null)
      );
    }
  }
}
function getTableColumns(table) {
  return table[Table.Symbol.Columns];
}
function getTableLikeName(table) {
  return is(table, Subquery) ? table._.alias : is(table, View) ? table[ViewBaseConfig].name : is(table, SQL) ? void 0 : table[Table.Symbol.IsAlias] ? table[Table.Symbol.Name] : table[Table.Symbol.BaseName];
}
function getColumnNameAndConfig(a, b) {
  return {
    name: typeof a === "string" && a.length > 0 ? a : "",
    config: typeof a === "object" ? a : b
  };
}
function isConfig(data) {
  if (typeof data !== "object" || data === null) return false;
  if (data.constructor.name !== "Object") return false;
  if ("logger" in data) {
    const type = typeof data["logger"];
    if (type !== "boolean" && (type !== "object" || typeof data["logger"]["logQuery"] !== "function") && type !== "undefined") return false;
    return true;
  }
  if ("schema" in data) {
    const type = typeof data["schema"];
    if (type !== "object" && type !== "undefined") return false;
    return true;
  }
  if ("casing" in data) {
    const type = typeof data["casing"];
    if (type !== "string" && type !== "undefined") return false;
    return true;
  }
  if ("mode" in data) {
    if (data["mode"] !== "default" || data["mode"] !== "planetscale" || data["mode"] !== void 0) return false;
    return true;
  }
  if ("connection" in data) {
    const type = typeof data["connection"];
    if (type !== "string" && type !== "object" && type !== "undefined") return false;
    return true;
  }
  if ("client" in data) {
    const type = typeof data["client"];
    if (type !== "object" && type !== "function" && type !== "undefined") return false;
    return true;
  }
  if (Object.keys(data).length === 0) return true;
  return false;
}
typeof TextDecoder === "undefined" ? null : new TextDecoder();

class PgIntColumnBaseBuilder extends PgColumnBuilder {
  static [entityKind] = "PgIntColumnBaseBuilder";
  generatedAlwaysAsIdentity(sequence) {
    if (sequence) {
      const { name, ...options } = sequence;
      this.config.generatedIdentity = {
        type: "always",
        sequenceName: name,
        sequenceOptions: options
      };
    } else {
      this.config.generatedIdentity = {
        type: "always"
      };
    }
    this.config.hasDefault = true;
    this.config.notNull = true;
    return this;
  }
  generatedByDefaultAsIdentity(sequence) {
    if (sequence) {
      const { name, ...options } = sequence;
      this.config.generatedIdentity = {
        type: "byDefault",
        sequenceName: name,
        sequenceOptions: options
      };
    } else {
      this.config.generatedIdentity = {
        type: "byDefault"
      };
    }
    this.config.hasDefault = true;
    this.config.notNull = true;
    return this;
  }
}

class PgBigInt53Builder extends PgIntColumnBaseBuilder {
  static [entityKind] = "PgBigInt53Builder";
  constructor(name) {
    super(name, "number", "PgBigInt53");
  }
  /** @internal */
  build(table) {
    return new PgBigInt53(table, this.config);
  }
}
class PgBigInt53 extends PgColumn {
  static [entityKind] = "PgBigInt53";
  getSQLType() {
    return "bigint";
  }
  mapFromDriverValue(value) {
    if (typeof value === "number") {
      return value;
    }
    return Number(value);
  }
}
class PgBigInt64Builder extends PgIntColumnBaseBuilder {
  static [entityKind] = "PgBigInt64Builder";
  constructor(name) {
    super(name, "bigint", "PgBigInt64");
  }
  /** @internal */
  build(table) {
    return new PgBigInt64(
      table,
      this.config
    );
  }
}
class PgBigInt64 extends PgColumn {
  static [entityKind] = "PgBigInt64";
  getSQLType() {
    return "bigint";
  }
  // eslint-disable-next-line unicorn/prefer-native-coercion-functions
  mapFromDriverValue(value) {
    return BigInt(value);
  }
}
function bigint(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (config.mode === "number") {
    return new PgBigInt53Builder(name);
  }
  return new PgBigInt64Builder(name);
}

class PgBigSerial53Builder extends PgColumnBuilder {
  static [entityKind] = "PgBigSerial53Builder";
  constructor(name) {
    super(name, "number", "PgBigSerial53");
    this.config.hasDefault = true;
    this.config.notNull = true;
  }
  /** @internal */
  build(table) {
    return new PgBigSerial53(
      table,
      this.config
    );
  }
}
class PgBigSerial53 extends PgColumn {
  static [entityKind] = "PgBigSerial53";
  getSQLType() {
    return "bigserial";
  }
  mapFromDriverValue(value) {
    if (typeof value === "number") {
      return value;
    }
    return Number(value);
  }
}
class PgBigSerial64Builder extends PgColumnBuilder {
  static [entityKind] = "PgBigSerial64Builder";
  constructor(name) {
    super(name, "bigint", "PgBigSerial64");
    this.config.hasDefault = true;
  }
  /** @internal */
  build(table) {
    return new PgBigSerial64(
      table,
      this.config
    );
  }
}
class PgBigSerial64 extends PgColumn {
  static [entityKind] = "PgBigSerial64";
  getSQLType() {
    return "bigserial";
  }
  // eslint-disable-next-line unicorn/prefer-native-coercion-functions
  mapFromDriverValue(value) {
    return BigInt(value);
  }
}
function bigserial(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (config.mode === "number") {
    return new PgBigSerial53Builder(name);
  }
  return new PgBigSerial64Builder(name);
}

class PgBooleanBuilder extends PgColumnBuilder {
  static [entityKind] = "PgBooleanBuilder";
  constructor(name) {
    super(name, "boolean", "PgBoolean");
  }
  /** @internal */
  build(table) {
    return new PgBoolean(table, this.config);
  }
}
class PgBoolean extends PgColumn {
  static [entityKind] = "PgBoolean";
  getSQLType() {
    return "boolean";
  }
}
function boolean(name) {
  return new PgBooleanBuilder(name ?? "");
}

class PgCharBuilder extends PgColumnBuilder {
  static [entityKind] = "PgCharBuilder";
  constructor(name, config) {
    super(name, "string", "PgChar");
    this.config.length = config.length;
    this.config.enumValues = config.enum;
  }
  /** @internal */
  build(table) {
    return new PgChar(
      table,
      this.config
    );
  }
}
class PgChar extends PgColumn {
  static [entityKind] = "PgChar";
  length = this.config.length;
  enumValues = this.config.enumValues;
  getSQLType() {
    return this.length === void 0 ? `char` : `char(${this.length})`;
  }
}
function char(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgCharBuilder(name, config);
}

class PgCidrBuilder extends PgColumnBuilder {
  static [entityKind] = "PgCidrBuilder";
  constructor(name) {
    super(name, "string", "PgCidr");
  }
  /** @internal */
  build(table) {
    return new PgCidr(table, this.config);
  }
}
class PgCidr extends PgColumn {
  static [entityKind] = "PgCidr";
  getSQLType() {
    return "cidr";
  }
}
function cidr(name) {
  return new PgCidrBuilder(name ?? "");
}

class PgCustomColumnBuilder extends PgColumnBuilder {
  static [entityKind] = "PgCustomColumnBuilder";
  constructor(name, fieldConfig, customTypeParams) {
    super(name, "custom", "PgCustomColumn");
    this.config.fieldConfig = fieldConfig;
    this.config.customTypeParams = customTypeParams;
  }
  /** @internal */
  build(table) {
    return new PgCustomColumn(
      table,
      this.config
    );
  }
}
class PgCustomColumn extends PgColumn {
  static [entityKind] = "PgCustomColumn";
  sqlName;
  mapTo;
  mapFrom;
  constructor(table, config) {
    super(table, config);
    this.sqlName = config.customTypeParams.dataType(config.fieldConfig);
    this.mapTo = config.customTypeParams.toDriver;
    this.mapFrom = config.customTypeParams.fromDriver;
  }
  getSQLType() {
    return this.sqlName;
  }
  mapFromDriverValue(value) {
    return typeof this.mapFrom === "function" ? this.mapFrom(value) : value;
  }
  mapToDriverValue(value) {
    return typeof this.mapTo === "function" ? this.mapTo(value) : value;
  }
}
function customType(customTypeParams) {
  return (a, b) => {
    const { name, config } = getColumnNameAndConfig(a, b);
    return new PgCustomColumnBuilder(name, config, customTypeParams);
  };
}

class PgDateColumnBaseBuilder extends PgColumnBuilder {
  static [entityKind] = "PgDateColumnBaseBuilder";
  defaultNow() {
    return this.default(sql`now()`);
  }
}

class PgDateBuilder extends PgDateColumnBaseBuilder {
  static [entityKind] = "PgDateBuilder";
  constructor(name) {
    super(name, "date", "PgDate");
  }
  /** @internal */
  build(table) {
    return new PgDate(table, this.config);
  }
}
class PgDate extends PgColumn {
  static [entityKind] = "PgDate";
  getSQLType() {
    return "date";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") return new Date(value);
    return value;
  }
  mapToDriverValue(value) {
    return value.toISOString();
  }
}
class PgDateStringBuilder extends PgDateColumnBaseBuilder {
  static [entityKind] = "PgDateStringBuilder";
  constructor(name) {
    super(name, "string", "PgDateString");
  }
  /** @internal */
  build(table) {
    return new PgDateString(
      table,
      this.config
    );
  }
}
class PgDateString extends PgColumn {
  static [entityKind] = "PgDateString";
  getSQLType() {
    return "date";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") return value;
    return value.toISOString().slice(0, -14);
  }
}
function date(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (config?.mode === "date") {
    return new PgDateBuilder(name);
  }
  return new PgDateStringBuilder(name);
}

class PgDoublePrecisionBuilder extends PgColumnBuilder {
  static [entityKind] = "PgDoublePrecisionBuilder";
  constructor(name) {
    super(name, "number", "PgDoublePrecision");
  }
  /** @internal */
  build(table) {
    return new PgDoublePrecision(
      table,
      this.config
    );
  }
}
class PgDoublePrecision extends PgColumn {
  static [entityKind] = "PgDoublePrecision";
  getSQLType() {
    return "double precision";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      return Number.parseFloat(value);
    }
    return value;
  }
}
function doublePrecision(name) {
  return new PgDoublePrecisionBuilder(name ?? "");
}

class PgInetBuilder extends PgColumnBuilder {
  static [entityKind] = "PgInetBuilder";
  constructor(name) {
    super(name, "string", "PgInet");
  }
  /** @internal */
  build(table) {
    return new PgInet(table, this.config);
  }
}
class PgInet extends PgColumn {
  static [entityKind] = "PgInet";
  getSQLType() {
    return "inet";
  }
}
function inet(name) {
  return new PgInetBuilder(name ?? "");
}

class PgIntegerBuilder extends PgIntColumnBaseBuilder {
  static [entityKind] = "PgIntegerBuilder";
  constructor(name) {
    super(name, "number", "PgInteger");
  }
  /** @internal */
  build(table) {
    return new PgInteger(table, this.config);
  }
}
class PgInteger extends PgColumn {
  static [entityKind] = "PgInteger";
  getSQLType() {
    return "integer";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      return Number.parseInt(value);
    }
    return value;
  }
}
function integer(name) {
  return new PgIntegerBuilder(name ?? "");
}

class PgIntervalBuilder extends PgColumnBuilder {
  static [entityKind] = "PgIntervalBuilder";
  constructor(name, intervalConfig) {
    super(name, "string", "PgInterval");
    this.config.intervalConfig = intervalConfig;
  }
  /** @internal */
  build(table) {
    return new PgInterval(table, this.config);
  }
}
class PgInterval extends PgColumn {
  static [entityKind] = "PgInterval";
  fields = this.config.intervalConfig.fields;
  precision = this.config.intervalConfig.precision;
  getSQLType() {
    const fields = this.fields ? ` ${this.fields}` : "";
    const precision = this.precision ? `(${this.precision})` : "";
    return `interval${fields}${precision}`;
  }
}
function interval(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgIntervalBuilder(name, config);
}

class PgJsonBuilder extends PgColumnBuilder {
  static [entityKind] = "PgJsonBuilder";
  constructor(name) {
    super(name, "json", "PgJson");
  }
  /** @internal */
  build(table) {
    return new PgJson(table, this.config);
  }
}
class PgJson extends PgColumn {
  static [entityKind] = "PgJson";
  constructor(table, config) {
    super(table, config);
  }
  getSQLType() {
    return "json";
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  }
}
function json(name) {
  return new PgJsonBuilder(name ?? "");
}

class PgJsonbBuilder extends PgColumnBuilder {
  static [entityKind] = "PgJsonbBuilder";
  constructor(name) {
    super(name, "json", "PgJsonb");
  }
  /** @internal */
  build(table) {
    return new PgJsonb(table, this.config);
  }
}
class PgJsonb extends PgColumn {
  static [entityKind] = "PgJsonb";
  constructor(table, config) {
    super(table, config);
  }
  getSQLType() {
    return "jsonb";
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  }
}
function jsonb(name) {
  return new PgJsonbBuilder(name ?? "");
}

class PgLineBuilder extends PgColumnBuilder {
  static [entityKind] = "PgLineBuilder";
  constructor(name) {
    super(name, "array", "PgLine");
  }
  /** @internal */
  build(table) {
    return new PgLineTuple(
      table,
      this.config
    );
  }
}
class PgLineTuple extends PgColumn {
  static [entityKind] = "PgLine";
  getSQLType() {
    return "line";
  }
  mapFromDriverValue(value) {
    const [a, b, c] = value.slice(1, -1).split(",");
    return [Number.parseFloat(a), Number.parseFloat(b), Number.parseFloat(c)];
  }
  mapToDriverValue(value) {
    return `{${value[0]},${value[1]},${value[2]}}`;
  }
}
class PgLineABCBuilder extends PgColumnBuilder {
  static [entityKind] = "PgLineABCBuilder";
  constructor(name) {
    super(name, "json", "PgLineABC");
  }
  /** @internal */
  build(table) {
    return new PgLineABC(
      table,
      this.config
    );
  }
}
class PgLineABC extends PgColumn {
  static [entityKind] = "PgLineABC";
  getSQLType() {
    return "line";
  }
  mapFromDriverValue(value) {
    const [a, b, c] = value.slice(1, -1).split(",");
    return { a: Number.parseFloat(a), b: Number.parseFloat(b), c: Number.parseFloat(c) };
  }
  mapToDriverValue(value) {
    return `{${value.a},${value.b},${value.c}}`;
  }
}
function line(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (!config?.mode || config.mode === "tuple") {
    return new PgLineBuilder(name);
  }
  return new PgLineABCBuilder(name);
}

class PgMacaddrBuilder extends PgColumnBuilder {
  static [entityKind] = "PgMacaddrBuilder";
  constructor(name) {
    super(name, "string", "PgMacaddr");
  }
  /** @internal */
  build(table) {
    return new PgMacaddr(table, this.config);
  }
}
class PgMacaddr extends PgColumn {
  static [entityKind] = "PgMacaddr";
  getSQLType() {
    return "macaddr";
  }
}
function macaddr(name) {
  return new PgMacaddrBuilder(name ?? "");
}

class PgMacaddr8Builder extends PgColumnBuilder {
  static [entityKind] = "PgMacaddr8Builder";
  constructor(name) {
    super(name, "string", "PgMacaddr8");
  }
  /** @internal */
  build(table) {
    return new PgMacaddr8(table, this.config);
  }
}
class PgMacaddr8 extends PgColumn {
  static [entityKind] = "PgMacaddr8";
  getSQLType() {
    return "macaddr8";
  }
}
function macaddr8(name) {
  return new PgMacaddr8Builder(name ?? "");
}

class PgNumericBuilder extends PgColumnBuilder {
  static [entityKind] = "PgNumericBuilder";
  constructor(name, precision, scale) {
    super(name, "string", "PgNumeric");
    this.config.precision = precision;
    this.config.scale = scale;
  }
  /** @internal */
  build(table) {
    return new PgNumeric(table, this.config);
  }
}
class PgNumeric extends PgColumn {
  static [entityKind] = "PgNumeric";
  precision;
  scale;
  constructor(table, config) {
    super(table, config);
    this.precision = config.precision;
    this.scale = config.scale;
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") return value;
    return String(value);
  }
  getSQLType() {
    if (this.precision !== void 0 && this.scale !== void 0) {
      return `numeric(${this.precision}, ${this.scale})`;
    } else if (this.precision === void 0) {
      return "numeric";
    } else {
      return `numeric(${this.precision})`;
    }
  }
}
class PgNumericNumberBuilder extends PgColumnBuilder {
  static [entityKind] = "PgNumericNumberBuilder";
  constructor(name, precision, scale) {
    super(name, "number", "PgNumericNumber");
    this.config.precision = precision;
    this.config.scale = scale;
  }
  /** @internal */
  build(table) {
    return new PgNumericNumber(
      table,
      this.config
    );
  }
}
class PgNumericNumber extends PgColumn {
  static [entityKind] = "PgNumericNumber";
  precision;
  scale;
  constructor(table, config) {
    super(table, config);
    this.precision = config.precision;
    this.scale = config.scale;
  }
  mapFromDriverValue(value) {
    if (typeof value === "number") return value;
    return Number(value);
  }
  mapToDriverValue = String;
  getSQLType() {
    if (this.precision !== void 0 && this.scale !== void 0) {
      return `numeric(${this.precision}, ${this.scale})`;
    } else if (this.precision === void 0) {
      return "numeric";
    } else {
      return `numeric(${this.precision})`;
    }
  }
}
class PgNumericBigIntBuilder extends PgColumnBuilder {
  static [entityKind] = "PgNumericBigIntBuilder";
  constructor(name, precision, scale) {
    super(name, "bigint", "PgNumericBigInt");
    this.config.precision = precision;
    this.config.scale = scale;
  }
  /** @internal */
  build(table) {
    return new PgNumericBigInt(
      table,
      this.config
    );
  }
}
class PgNumericBigInt extends PgColumn {
  static [entityKind] = "PgNumericBigInt";
  precision;
  scale;
  constructor(table, config) {
    super(table, config);
    this.precision = config.precision;
    this.scale = config.scale;
  }
  mapFromDriverValue = BigInt;
  mapToDriverValue = String;
  getSQLType() {
    if (this.precision !== void 0 && this.scale !== void 0) {
      return `numeric(${this.precision}, ${this.scale})`;
    } else if (this.precision === void 0) {
      return "numeric";
    } else {
      return `numeric(${this.precision})`;
    }
  }
}
function numeric(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  const mode = config?.mode;
  return mode === "number" ? new PgNumericNumberBuilder(name, config?.precision, config?.scale) : mode === "bigint" ? new PgNumericBigIntBuilder(name, config?.precision, config?.scale) : new PgNumericBuilder(name, config?.precision, config?.scale);
}

class PgPointTupleBuilder extends PgColumnBuilder {
  static [entityKind] = "PgPointTupleBuilder";
  constructor(name) {
    super(name, "array", "PgPointTuple");
  }
  /** @internal */
  build(table) {
    return new PgPointTuple(
      table,
      this.config
    );
  }
}
class PgPointTuple extends PgColumn {
  static [entityKind] = "PgPointTuple";
  getSQLType() {
    return "point";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      const [x, y] = value.slice(1, -1).split(",");
      return [Number.parseFloat(x), Number.parseFloat(y)];
    }
    return [value.x, value.y];
  }
  mapToDriverValue(value) {
    return `(${value[0]},${value[1]})`;
  }
}
class PgPointObjectBuilder extends PgColumnBuilder {
  static [entityKind] = "PgPointObjectBuilder";
  constructor(name) {
    super(name, "json", "PgPointObject");
  }
  /** @internal */
  build(table) {
    return new PgPointObject(
      table,
      this.config
    );
  }
}
class PgPointObject extends PgColumn {
  static [entityKind] = "PgPointObject";
  getSQLType() {
    return "point";
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      const [x, y] = value.slice(1, -1).split(",");
      return { x: Number.parseFloat(x), y: Number.parseFloat(y) };
    }
    return value;
  }
  mapToDriverValue(value) {
    return `(${value.x},${value.y})`;
  }
}
function point(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (!config?.mode || config.mode === "tuple") {
    return new PgPointTupleBuilder(name);
  }
  return new PgPointObjectBuilder(name);
}

function hexToBytes(hex) {
  const bytes = [];
  for (let c = 0; c < hex.length; c += 2) {
    bytes.push(Number.parseInt(hex.slice(c, c + 2), 16));
  }
  return new Uint8Array(bytes);
}
function bytesToFloat64(bytes, offset) {
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  for (let i = 0; i < 8; i++) {
    view.setUint8(i, bytes[offset + i]);
  }
  return view.getFloat64(0, true);
}
function parseEWKB(hex) {
  const bytes = hexToBytes(hex);
  let offset = 0;
  const byteOrder = bytes[offset];
  offset += 1;
  const view = new DataView(bytes.buffer);
  const geomType = view.getUint32(offset, byteOrder === 1);
  offset += 4;
  if (geomType & 536870912) {
    view.getUint32(offset, byteOrder === 1);
    offset += 4;
  }
  if ((geomType & 65535) === 1) {
    const x = bytesToFloat64(bytes, offset);
    offset += 8;
    const y = bytesToFloat64(bytes, offset);
    offset += 8;
    return [x, y];
  }
  throw new Error("Unsupported geometry type");
}

class PgGeometryBuilder extends PgColumnBuilder {
  static [entityKind] = "PgGeometryBuilder";
  constructor(name) {
    super(name, "array", "PgGeometry");
  }
  /** @internal */
  build(table) {
    return new PgGeometry(
      table,
      this.config
    );
  }
}
class PgGeometry extends PgColumn {
  static [entityKind] = "PgGeometry";
  getSQLType() {
    return "geometry(point)";
  }
  mapFromDriverValue(value) {
    return parseEWKB(value);
  }
  mapToDriverValue(value) {
    return `point(${value[0]} ${value[1]})`;
  }
}
class PgGeometryObjectBuilder extends PgColumnBuilder {
  static [entityKind] = "PgGeometryObjectBuilder";
  constructor(name) {
    super(name, "json", "PgGeometryObject");
  }
  /** @internal */
  build(table) {
    return new PgGeometryObject(
      table,
      this.config
    );
  }
}
class PgGeometryObject extends PgColumn {
  static [entityKind] = "PgGeometryObject";
  getSQLType() {
    return "geometry(point)";
  }
  mapFromDriverValue(value) {
    const parsed = parseEWKB(value);
    return { x: parsed[0], y: parsed[1] };
  }
  mapToDriverValue(value) {
    return `point(${value.x} ${value.y})`;
  }
}
function geometry(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (!config?.mode || config.mode === "tuple") {
    return new PgGeometryBuilder(name);
  }
  return new PgGeometryObjectBuilder(name);
}

class PgRealBuilder extends PgColumnBuilder {
  static [entityKind] = "PgRealBuilder";
  constructor(name, length) {
    super(name, "number", "PgReal");
    this.config.length = length;
  }
  /** @internal */
  build(table) {
    return new PgReal(table, this.config);
  }
}
class PgReal extends PgColumn {
  static [entityKind] = "PgReal";
  constructor(table, config) {
    super(table, config);
  }
  getSQLType() {
    return "real";
  }
  mapFromDriverValue = (value) => {
    if (typeof value === "string") {
      return Number.parseFloat(value);
    }
    return value;
  };
}
function real(name) {
  return new PgRealBuilder(name ?? "");
}

class PgSerialBuilder extends PgColumnBuilder {
  static [entityKind] = "PgSerialBuilder";
  constructor(name) {
    super(name, "number", "PgSerial");
    this.config.hasDefault = true;
    this.config.notNull = true;
  }
  /** @internal */
  build(table) {
    return new PgSerial(table, this.config);
  }
}
class PgSerial extends PgColumn {
  static [entityKind] = "PgSerial";
  getSQLType() {
    return "serial";
  }
}
function serial(name) {
  return new PgSerialBuilder(name ?? "");
}

class PgSmallIntBuilder extends PgIntColumnBaseBuilder {
  static [entityKind] = "PgSmallIntBuilder";
  constructor(name) {
    super(name, "number", "PgSmallInt");
  }
  /** @internal */
  build(table) {
    return new PgSmallInt(table, this.config);
  }
}
class PgSmallInt extends PgColumn {
  static [entityKind] = "PgSmallInt";
  getSQLType() {
    return "smallint";
  }
  mapFromDriverValue = (value) => {
    if (typeof value === "string") {
      return Number(value);
    }
    return value;
  };
}
function smallint(name) {
  return new PgSmallIntBuilder(name ?? "");
}

class PgSmallSerialBuilder extends PgColumnBuilder {
  static [entityKind] = "PgSmallSerialBuilder";
  constructor(name) {
    super(name, "number", "PgSmallSerial");
    this.config.hasDefault = true;
    this.config.notNull = true;
  }
  /** @internal */
  build(table) {
    return new PgSmallSerial(
      table,
      this.config
    );
  }
}
class PgSmallSerial extends PgColumn {
  static [entityKind] = "PgSmallSerial";
  getSQLType() {
    return "smallserial";
  }
}
function smallserial(name) {
  return new PgSmallSerialBuilder(name ?? "");
}

class PgTextBuilder extends PgColumnBuilder {
  static [entityKind] = "PgTextBuilder";
  constructor(name, config) {
    super(name, "string", "PgText");
    this.config.enumValues = config.enum;
  }
  /** @internal */
  build(table) {
    return new PgText(table, this.config);
  }
}
class PgText extends PgColumn {
  static [entityKind] = "PgText";
  enumValues = this.config.enumValues;
  getSQLType() {
    return "text";
  }
}
function text(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgTextBuilder(name, config);
}

class PgTimeBuilder extends PgDateColumnBaseBuilder {
  constructor(name, withTimezone, precision) {
    super(name, "string", "PgTime");
    this.withTimezone = withTimezone;
    this.precision = precision;
    this.config.withTimezone = withTimezone;
    this.config.precision = precision;
  }
  static [entityKind] = "PgTimeBuilder";
  /** @internal */
  build(table) {
    return new PgTime(table, this.config);
  }
}
class PgTime extends PgColumn {
  static [entityKind] = "PgTime";
  withTimezone;
  precision;
  constructor(table, config) {
    super(table, config);
    this.withTimezone = config.withTimezone;
    this.precision = config.precision;
  }
  getSQLType() {
    const precision = this.precision === void 0 ? "" : `(${this.precision})`;
    return `time${precision}${this.withTimezone ? " with time zone" : ""}`;
  }
}
function time(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgTimeBuilder(name, config.withTimezone ?? false, config.precision);
}

class PgTimestampBuilder extends PgDateColumnBaseBuilder {
  static [entityKind] = "PgTimestampBuilder";
  constructor(name, withTimezone, precision) {
    super(name, "date", "PgTimestamp");
    this.config.withTimezone = withTimezone;
    this.config.precision = precision;
  }
  /** @internal */
  build(table) {
    return new PgTimestamp(table, this.config);
  }
}
class PgTimestamp extends PgColumn {
  static [entityKind] = "PgTimestamp";
  withTimezone;
  precision;
  constructor(table, config) {
    super(table, config);
    this.withTimezone = config.withTimezone;
    this.precision = config.precision;
  }
  getSQLType() {
    const precision = this.precision === void 0 ? "" : ` (${this.precision})`;
    return `timestamp${precision}${this.withTimezone ? " with time zone" : ""}`;
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") return new Date(this.withTimezone ? value : value + "+0000");
    return value;
  }
  mapToDriverValue = (value) => {
    return value.toISOString();
  };
}
class PgTimestampStringBuilder extends PgDateColumnBaseBuilder {
  static [entityKind] = "PgTimestampStringBuilder";
  constructor(name, withTimezone, precision) {
    super(name, "string", "PgTimestampString");
    this.config.withTimezone = withTimezone;
    this.config.precision = precision;
  }
  /** @internal */
  build(table) {
    return new PgTimestampString(
      table,
      this.config
    );
  }
}
class PgTimestampString extends PgColumn {
  static [entityKind] = "PgTimestampString";
  withTimezone;
  precision;
  constructor(table, config) {
    super(table, config);
    this.withTimezone = config.withTimezone;
    this.precision = config.precision;
  }
  getSQLType() {
    const precision = this.precision === void 0 ? "" : `(${this.precision})`;
    return `timestamp${precision}${this.withTimezone ? " with time zone" : ""}`;
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") return value;
    const shortened = value.toISOString().slice(0, -1).replace("T", " ");
    if (this.withTimezone) {
      const offset = value.getTimezoneOffset();
      const sign = offset <= 0 ? "+" : "-";
      return `${shortened}${sign}${Math.floor(Math.abs(offset) / 60).toString().padStart(2, "0")}`;
    }
    return shortened;
  }
}
function timestamp(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  if (config?.mode === "string") {
    return new PgTimestampStringBuilder(name, config.withTimezone ?? false, config.precision);
  }
  return new PgTimestampBuilder(name, config?.withTimezone ?? false, config?.precision);
}

class PgUUIDBuilder extends PgColumnBuilder {
  static [entityKind] = "PgUUIDBuilder";
  constructor(name) {
    super(name, "string", "PgUUID");
  }
  /**
   * Adds `default gen_random_uuid()` to the column definition.
   */
  defaultRandom() {
    return this.default(sql`gen_random_uuid()`);
  }
  /** @internal */
  build(table) {
    return new PgUUID(table, this.config);
  }
}
class PgUUID extends PgColumn {
  static [entityKind] = "PgUUID";
  getSQLType() {
    return "uuid";
  }
}
function uuid(name) {
  return new PgUUIDBuilder(name ?? "");
}

class PgVarcharBuilder extends PgColumnBuilder {
  static [entityKind] = "PgVarcharBuilder";
  constructor(name, config) {
    super(name, "string", "PgVarchar");
    this.config.length = config.length;
    this.config.enumValues = config.enum;
  }
  /** @internal */
  build(table) {
    return new PgVarchar(
      table,
      this.config
    );
  }
}
class PgVarchar extends PgColumn {
  static [entityKind] = "PgVarchar";
  length = this.config.length;
  enumValues = this.config.enumValues;
  getSQLType() {
    return this.length === void 0 ? `varchar` : `varchar(${this.length})`;
  }
}
function varchar(a, b = {}) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgVarcharBuilder(name, config);
}

class PgBinaryVectorBuilder extends PgColumnBuilder {
  static [entityKind] = "PgBinaryVectorBuilder";
  constructor(name, config) {
    super(name, "string", "PgBinaryVector");
    this.config.dimensions = config.dimensions;
  }
  /** @internal */
  build(table) {
    return new PgBinaryVector(
      table,
      this.config
    );
  }
}
class PgBinaryVector extends PgColumn {
  static [entityKind] = "PgBinaryVector";
  dimensions = this.config.dimensions;
  getSQLType() {
    return `bit(${this.dimensions})`;
  }
}
function bit(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgBinaryVectorBuilder(name, config);
}

class PgHalfVectorBuilder extends PgColumnBuilder {
  static [entityKind] = "PgHalfVectorBuilder";
  constructor(name, config) {
    super(name, "array", "PgHalfVector");
    this.config.dimensions = config.dimensions;
  }
  /** @internal */
  build(table) {
    return new PgHalfVector(
      table,
      this.config
    );
  }
}
class PgHalfVector extends PgColumn {
  static [entityKind] = "PgHalfVector";
  dimensions = this.config.dimensions;
  getSQLType() {
    return `halfvec(${this.dimensions})`;
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
  mapFromDriverValue(value) {
    return value.slice(1, -1).split(",").map((v) => Number.parseFloat(v));
  }
}
function halfvec(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgHalfVectorBuilder(name, config);
}

class PgSparseVectorBuilder extends PgColumnBuilder {
  static [entityKind] = "PgSparseVectorBuilder";
  constructor(name, config) {
    super(name, "string", "PgSparseVector");
    this.config.dimensions = config.dimensions;
  }
  /** @internal */
  build(table) {
    return new PgSparseVector(
      table,
      this.config
    );
  }
}
class PgSparseVector extends PgColumn {
  static [entityKind] = "PgSparseVector";
  dimensions = this.config.dimensions;
  getSQLType() {
    return `sparsevec(${this.dimensions})`;
  }
}
function sparsevec(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgSparseVectorBuilder(name, config);
}

class PgVectorBuilder extends PgColumnBuilder {
  static [entityKind] = "PgVectorBuilder";
  constructor(name, config) {
    super(name, "array", "PgVector");
    this.config.dimensions = config.dimensions;
  }
  /** @internal */
  build(table) {
    return new PgVector(
      table,
      this.config
    );
  }
}
class PgVector extends PgColumn {
  static [entityKind] = "PgVector";
  dimensions = this.config.dimensions;
  getSQLType() {
    return `vector(${this.dimensions})`;
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
  mapFromDriverValue(value) {
    return value.slice(1, -1).split(",").map((v) => Number.parseFloat(v));
  }
}
function vector(a, b) {
  const { name, config } = getColumnNameAndConfig(a, b);
  return new PgVectorBuilder(name, config);
}

function getPgColumnBuilders() {
  return {
    bigint,
    bigserial,
    boolean,
    char,
    cidr,
    customType,
    date,
    doublePrecision,
    inet,
    integer,
    interval,
    json,
    jsonb,
    line,
    macaddr,
    macaddr8,
    numeric,
    point,
    geometry,
    real,
    serial,
    smallint,
    smallserial,
    text,
    time,
    timestamp,
    uuid,
    varchar,
    bit,
    halfvec,
    sparsevec,
    vector
  };
}

const InlineForeignKeys = Symbol.for("drizzle:PgInlineForeignKeys");
const EnableRLS = Symbol.for("drizzle:EnableRLS");
class PgTable extends Table {
  static [entityKind] = "PgTable";
  /** @internal */
  static Symbol = Object.assign({}, Table.Symbol, {
    InlineForeignKeys,
    EnableRLS
  });
  /**@internal */
  [InlineForeignKeys] = [];
  /** @internal */
  [EnableRLS] = false;
  /** @internal */
  [Table.Symbol.ExtraConfigBuilder] = void 0;
  /** @internal */
  [Table.Symbol.ExtraConfigColumns] = {};
}
function pgTableWithSchema(name, columns, extraConfig, schema, baseName = name) {
  const rawTable = new PgTable(name, schema, baseName);
  const parsedColumns = typeof columns === "function" ? columns(getPgColumnBuilders()) : columns;
  const builtColumns = Object.fromEntries(
    Object.entries(parsedColumns).map(([name2, colBuilderBase]) => {
      const colBuilder = colBuilderBase;
      colBuilder.setName(name2);
      const column = colBuilder.build(rawTable);
      rawTable[InlineForeignKeys].push(...colBuilder.buildForeignKeys(column, rawTable));
      return [name2, column];
    })
  );
  const builtColumnsForExtraConfig = Object.fromEntries(
    Object.entries(parsedColumns).map(([name2, colBuilderBase]) => {
      const colBuilder = colBuilderBase;
      colBuilder.setName(name2);
      const column = colBuilder.buildExtraConfigColumn(rawTable);
      return [name2, column];
    })
  );
  const table = Object.assign(rawTable, builtColumns);
  table[Table.Symbol.Columns] = builtColumns;
  table[Table.Symbol.ExtraConfigColumns] = builtColumnsForExtraConfig;
  if (extraConfig) {
    table[PgTable.Symbol.ExtraConfigBuilder] = extraConfig;
  }
  return Object.assign(table, {
    enableRLS: () => {
      table[PgTable.Symbol.EnableRLS] = true;
      return table;
    }
  });
}
const pgTable = (name, columns, extraConfig) => {
  return pgTableWithSchema(name, columns, extraConfig, void 0);
};

class IndexBuilderOn {
  constructor(unique, name) {
    this.unique = unique;
    this.name = name;
  }
  static [entityKind] = "PgIndexBuilderOn";
  on(...columns) {
    return new IndexBuilder(
      columns.map((it) => {
        if (is(it, SQL)) {
          return it;
        }
        it = it;
        const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
        it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
        return clonedIndexedColumn;
      }),
      this.unique,
      false,
      this.name
    );
  }
  onOnly(...columns) {
    return new IndexBuilder(
      columns.map((it) => {
        if (is(it, SQL)) {
          return it;
        }
        it = it;
        const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
        it.indexConfig = it.defaultConfig;
        return clonedIndexedColumn;
      }),
      this.unique,
      true,
      this.name
    );
  }
  /**
   * Specify what index method to use. Choices are `btree`, `hash`, `gist`, `spgist`, `gin`, `brin`, or user-installed access methods like `bloom`. The default method is `btree.
   *
   * If you have the `pg_vector` extension installed in your database, you can use the `hnsw` and `ivfflat` options, which are predefined types.
   *
   * **You can always specify any string you want in the method, in case Drizzle doesn't have it natively in its types**
   *
   * @param method The name of the index method to be used
   * @param columns
   * @returns
   */
  using(method, ...columns) {
    return new IndexBuilder(
      columns.map((it) => {
        if (is(it, SQL)) {
          return it;
        }
        it = it;
        const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
        it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
        return clonedIndexedColumn;
      }),
      this.unique,
      true,
      this.name,
      method
    );
  }
}
class IndexBuilder {
  static [entityKind] = "PgIndexBuilder";
  /** @internal */
  config;
  constructor(columns, unique, only, name, method = "btree") {
    this.config = {
      name,
      columns,
      unique,
      only,
      method
    };
  }
  concurrently() {
    this.config.concurrently = true;
    return this;
  }
  with(obj) {
    this.config.with = obj;
    return this;
  }
  where(condition) {
    this.config.where = condition;
    return this;
  }
  /** @internal */
  build(table) {
    return new Index(this.config, table);
  }
}
class Index {
  static [entityKind] = "PgIndex";
  config;
  constructor(config, table) {
    this.config = { ...config, table };
  }
}
function index(name) {
  return new IndexBuilderOn(false, name);
}

function primaryKey(...config) {
  if (config[0].columns) {
    return new PrimaryKeyBuilder(config[0].columns, config[0].name);
  }
  return new PrimaryKeyBuilder(config);
}
class PrimaryKeyBuilder {
  static [entityKind] = "PgPrimaryKeyBuilder";
  /** @internal */
  columns;
  /** @internal */
  name;
  constructor(columns, name) {
    this.columns = columns;
    this.name = name;
  }
  /** @internal */
  build(table) {
    return new PrimaryKey(table, this.columns, this.name);
  }
}
class PrimaryKey {
  constructor(table, columns, name) {
    this.table = table;
    this.columns = columns;
    this.name = name;
  }
  static [entityKind] = "PgPrimaryKey";
  columns;
  name;
  getName() {
    return this.name ?? `${this.table[PgTable.Symbol.Name]}_${this.columns.map((column) => column.name).join("_")}_pk`;
  }
}

function toSnakeCase(input) {
  const words = input.replace(/['\u2019]/g, "").match(/[\da-z]+|[A-Z]+(?![a-z])|[A-Z][\da-z]+/g) ?? [];
  return words.map((word) => word.toLowerCase()).join("_");
}
function toCamelCase(input) {
  const words = input.replace(/['\u2019]/g, "").match(/[\da-z]+|[A-Z]+(?![a-z])|[A-Z][\da-z]+/g) ?? [];
  return words.reduce((acc, word, i) => {
    const formattedWord = i === 0 ? word.toLowerCase() : `${word[0].toUpperCase()}${word.slice(1)}`;
    return acc + formattedWord;
  }, "");
}
function noopCase(input) {
  return input;
}
class CasingCache {
  static [entityKind] = "CasingCache";
  /** @internal */
  cache = {};
  cachedTables = {};
  convert;
  constructor(casing) {
    this.convert = casing === "snake_case" ? toSnakeCase : casing === "camelCase" ? toCamelCase : noopCase;
  }
  getColumnCasing(column) {
    if (!column.keyAsName) return column.name;
    const schema = column.table[Table.Symbol.Schema] ?? "public";
    const tableName = column.table[Table.Symbol.OriginalName];
    const key = `${schema}.${tableName}.${column.name}`;
    if (!this.cache[key]) {
      this.cacheTable(column.table);
    }
    return this.cache[key];
  }
  cacheTable(table) {
    const schema = table[Table.Symbol.Schema] ?? "public";
    const tableName = table[Table.Symbol.OriginalName];
    const tableKey = `${schema}.${tableName}`;
    if (!this.cachedTables[tableKey]) {
      for (const column of Object.values(table[Table.Symbol.Columns])) {
        const columnKey = `${tableKey}.${column.name}`;
        this.cache[columnKey] = this.convert(column.name);
      }
      this.cachedTables[tableKey] = true;
    }
  }
  clearCache() {
    this.cache = {};
    this.cachedTables = {};
  }
}

class DrizzleError extends Error {
  static [entityKind] = "DrizzleError";
  constructor({ message, cause }) {
    super(message);
    this.name = "DrizzleError";
    this.cause = cause;
  }
}
class DrizzleQueryError extends Error {
  constructor(query, params, cause) {
    super(`Failed query: ${query}
params: ${params}`);
    this.query = query;
    this.params = params;
    this.cause = cause;
    Error.captureStackTrace(this, DrizzleQueryError);
    if (cause) this.cause = cause;
  }
}
class TransactionRollbackError extends DrizzleError {
  static [entityKind] = "TransactionRollbackError";
  constructor() {
    super({ message: "Rollback" });
  }
}

function bindIfParam(value, column) {
  if (isDriverValueEncoder(column) && !isSQLWrapper(value) && !is(value, Param) && !is(value, Placeholder) && !is(value, Column) && !is(value, Table) && !is(value, View)) {
    return new Param(value, column);
  }
  return value;
}
const eq = (left, right) => {
  return sql`${left} = ${bindIfParam(right, left)}`;
};
const ne = (left, right) => {
  return sql`${left} <> ${bindIfParam(right, left)}`;
};
function and(...unfilteredConditions) {
  const conditions = unfilteredConditions.filter(
    (c) => c !== void 0
  );
  if (conditions.length === 0) {
    return void 0;
  }
  if (conditions.length === 1) {
    return new SQL(conditions);
  }
  return new SQL([
    new StringChunk("("),
    sql.join(conditions, new StringChunk(" and ")),
    new StringChunk(")")
  ]);
}
function or(...unfilteredConditions) {
  const conditions = unfilteredConditions.filter(
    (c) => c !== void 0
  );
  if (conditions.length === 0) {
    return void 0;
  }
  if (conditions.length === 1) {
    return new SQL(conditions);
  }
  return new SQL([
    new StringChunk("("),
    sql.join(conditions, new StringChunk(" or ")),
    new StringChunk(")")
  ]);
}
function not(condition) {
  return sql`not ${condition}`;
}
const gt = (left, right) => {
  return sql`${left} > ${bindIfParam(right, left)}`;
};
const gte = (left, right) => {
  return sql`${left} >= ${bindIfParam(right, left)}`;
};
const lt = (left, right) => {
  return sql`${left} < ${bindIfParam(right, left)}`;
};
const lte = (left, right) => {
  return sql`${left} <= ${bindIfParam(right, left)}`;
};
function inArray(column, values) {
  if (Array.isArray(values)) {
    if (values.length === 0) {
      return sql`false`;
    }
    return sql`${column} in ${values.map((v) => bindIfParam(v, column))}`;
  }
  return sql`${column} in ${bindIfParam(values, column)}`;
}
function notInArray(column, values) {
  if (Array.isArray(values)) {
    if (values.length === 0) {
      return sql`true`;
    }
    return sql`${column} not in ${values.map((v) => bindIfParam(v, column))}`;
  }
  return sql`${column} not in ${bindIfParam(values, column)}`;
}
function isNull(value) {
  return sql`${value} is null`;
}
function isNotNull(value) {
  return sql`${value} is not null`;
}
function exists(subquery) {
  return sql`exists ${subquery}`;
}
function notExists(subquery) {
  return sql`not exists ${subquery}`;
}
function between(column, min, max) {
  return sql`${column} between ${bindIfParam(min, column)} and ${bindIfParam(
    max,
    column
  )}`;
}
function notBetween(column, min, max) {
  return sql`${column} not between ${bindIfParam(
    min,
    column
  )} and ${bindIfParam(max, column)}`;
}
function like(column, value) {
  return sql`${column} like ${value}`;
}
function notLike(column, value) {
  return sql`${column} not like ${value}`;
}
function ilike(column, value) {
  return sql`${column} ilike ${value}`;
}
function notIlike(column, value) {
  return sql`${column} not ilike ${value}`;
}

function asc(column) {
  return sql`${column} asc`;
}
function desc(column) {
  return sql`${column} desc`;
}

class Relation {
  constructor(sourceTable, referencedTable, relationName) {
    this.sourceTable = sourceTable;
    this.referencedTable = referencedTable;
    this.relationName = relationName;
    this.referencedTableName = referencedTable[Table.Symbol.Name];
  }
  static [entityKind] = "Relation";
  referencedTableName;
  fieldName;
}
class Relations {
  constructor(table, config) {
    this.table = table;
    this.config = config;
  }
  static [entityKind] = "Relations";
}
class One extends Relation {
  constructor(sourceTable, referencedTable, config, isNullable) {
    super(sourceTable, referencedTable, config?.relationName);
    this.config = config;
    this.isNullable = isNullable;
  }
  static [entityKind] = "One";
  withFieldName(fieldName) {
    const relation = new One(
      this.sourceTable,
      this.referencedTable,
      this.config,
      this.isNullable
    );
    relation.fieldName = fieldName;
    return relation;
  }
}
class Many extends Relation {
  constructor(sourceTable, referencedTable, config) {
    super(sourceTable, referencedTable, config?.relationName);
    this.config = config;
  }
  static [entityKind] = "Many";
  withFieldName(fieldName) {
    const relation = new Many(
      this.sourceTable,
      this.referencedTable,
      this.config
    );
    relation.fieldName = fieldName;
    return relation;
  }
}
function getOperators() {
  return {
    and,
    between,
    eq,
    exists,
    gt,
    gte,
    ilike,
    inArray,
    isNull,
    isNotNull,
    like,
    lt,
    lte,
    ne,
    not,
    notBetween,
    notExists,
    notLike,
    notIlike,
    notInArray,
    or,
    sql
  };
}
function getOrderByOperators() {
  return {
    sql,
    asc,
    desc
  };
}
function extractTablesRelationalConfig(schema, configHelpers) {
  if (Object.keys(schema).length === 1 && "default" in schema && !is(schema["default"], Table)) {
    schema = schema["default"];
  }
  const tableNamesMap = {};
  const relationsBuffer = {};
  const tablesConfig = {};
  for (const [key, value] of Object.entries(schema)) {
    if (is(value, Table)) {
      const dbName = getTableUniqueName(value);
      const bufferedRelations = relationsBuffer[dbName];
      tableNamesMap[dbName] = key;
      tablesConfig[key] = {
        tsName: key,
        dbName: value[Table.Symbol.Name],
        schema: value[Table.Symbol.Schema],
        columns: value[Table.Symbol.Columns],
        relations: bufferedRelations?.relations ?? {},
        primaryKey: bufferedRelations?.primaryKey ?? []
      };
      for (const column of Object.values(
        value[Table.Symbol.Columns]
      )) {
        if (column.primary) {
          tablesConfig[key].primaryKey.push(column);
        }
      }
      const extraConfig = value[Table.Symbol.ExtraConfigBuilder]?.(value[Table.Symbol.ExtraConfigColumns]);
      if (extraConfig) {
        for (const configEntry of Object.values(extraConfig)) {
          if (is(configEntry, PrimaryKeyBuilder)) {
            tablesConfig[key].primaryKey.push(...configEntry.columns);
          }
        }
      }
    } else if (is(value, Relations)) {
      const dbName = getTableUniqueName(value.table);
      const tableName = tableNamesMap[dbName];
      const relations2 = value.config(
        configHelpers(value.table)
      );
      let primaryKey;
      for (const [relationName, relation] of Object.entries(relations2)) {
        if (tableName) {
          const tableConfig = tablesConfig[tableName];
          tableConfig.relations[relationName] = relation;
        } else {
          if (!(dbName in relationsBuffer)) {
            relationsBuffer[dbName] = {
              relations: {},
              primaryKey
            };
          }
          relationsBuffer[dbName].relations[relationName] = relation;
        }
      }
    }
  }
  return { tables: tablesConfig, tableNamesMap };
}
function createOne(sourceTable) {
  return function one(table, config) {
    return new One(
      sourceTable,
      table,
      config,
      config?.fields.reduce((res, f) => res && f.notNull, true) ?? false
    );
  };
}
function createMany(sourceTable) {
  return function many(referencedTable, config) {
    return new Many(sourceTable, referencedTable, config);
  };
}
function normalizeRelation(schema, tableNamesMap, relation) {
  if (is(relation, One) && relation.config) {
    return {
      fields: relation.config.fields,
      references: relation.config.references
    };
  }
  const referencedTableTsName = tableNamesMap[getTableUniqueName(relation.referencedTable)];
  if (!referencedTableTsName) {
    throw new Error(
      `Table "${relation.referencedTable[Table.Symbol.Name]}" not found in schema`
    );
  }
  const referencedTableConfig = schema[referencedTableTsName];
  if (!referencedTableConfig) {
    throw new Error(`Table "${referencedTableTsName}" not found in schema`);
  }
  const sourceTable = relation.sourceTable;
  const sourceTableTsName = tableNamesMap[getTableUniqueName(sourceTable)];
  if (!sourceTableTsName) {
    throw new Error(
      `Table "${sourceTable[Table.Symbol.Name]}" not found in schema`
    );
  }
  const reverseRelations = [];
  for (const referencedTableRelation of Object.values(
    referencedTableConfig.relations
  )) {
    if (relation.relationName && relation !== referencedTableRelation && referencedTableRelation.relationName === relation.relationName || !relation.relationName && referencedTableRelation.referencedTable === relation.sourceTable) {
      reverseRelations.push(referencedTableRelation);
    }
  }
  if (reverseRelations.length > 1) {
    throw relation.relationName ? new Error(
      `There are multiple relations with name "${relation.relationName}" in table "${referencedTableTsName}"`
    ) : new Error(
      `There are multiple relations between "${referencedTableTsName}" and "${relation.sourceTable[Table.Symbol.Name]}". Please specify relation name`
    );
  }
  if (reverseRelations[0] && is(reverseRelations[0], One) && reverseRelations[0].config) {
    return {
      fields: reverseRelations[0].config.references,
      references: reverseRelations[0].config.fields
    };
  }
  throw new Error(
    `There is not enough information to infer relation "${sourceTableTsName}.${relation.fieldName}"`
  );
}
function createTableRelationsHelpers(sourceTable) {
  return {
    one: createOne(sourceTable),
    many: createMany(sourceTable)
  };
}
function mapRelationalRow(tablesConfig, tableConfig, row, buildQueryResultSelection, mapColumnValue = (value) => value) {
  const result = {};
  for (const [
    selectionItemIndex,
    selectionItem
  ] of buildQueryResultSelection.entries()) {
    if (selectionItem.isJson) {
      const relation = tableConfig.relations[selectionItem.tsKey];
      const rawSubRows = row[selectionItemIndex];
      const subRows = typeof rawSubRows === "string" ? JSON.parse(rawSubRows) : rawSubRows;
      result[selectionItem.tsKey] = is(relation, One) ? subRows && mapRelationalRow(
        tablesConfig,
        tablesConfig[selectionItem.relationTableTsKey],
        subRows,
        selectionItem.selection,
        mapColumnValue
      ) : subRows.map(
        (subRow) => mapRelationalRow(
          tablesConfig,
          tablesConfig[selectionItem.relationTableTsKey],
          subRow,
          selectionItem.selection,
          mapColumnValue
        )
      );
    } else {
      const value = mapColumnValue(row[selectionItemIndex]);
      const field = selectionItem.field;
      let decoder;
      if (is(field, Column)) {
        decoder = field;
      } else if (is(field, SQL)) {
        decoder = field.decoder;
      } else {
        decoder = field.sql.decoder;
      }
      result[selectionItem.tsKey] = value === null ? null : decoder.mapFromDriverValue(value);
    }
  }
  return result;
}

function count(expression) {
  return sql`count(${sql.raw("*")})`.mapWith(Number);
}
function sum(expression) {
  return sql`sum(${expression})`.mapWith(String);
}

class PgViewBase extends View {
  static [entityKind] = "PgViewBase";
}

class PgDialect {
  static [entityKind] = "PgDialect";
  /** @internal */
  casing;
  constructor(config) {
    this.casing = new CasingCache(config?.casing);
  }
  async migrate(migrations, session, config) {
    const migrationsTable = typeof config === "string" ? "__drizzle_migrations" : config.migrationsTable ?? "__drizzle_migrations";
    const migrationsSchema = typeof config === "string" ? "drizzle" : config.migrationsSchema ?? "drizzle";
    const migrationTableCreate = sql`
			CREATE TABLE IF NOT EXISTS ${sql.identifier(migrationsSchema)}.${sql.identifier(migrationsTable)} (
				id SERIAL PRIMARY KEY,
				hash text NOT NULL,
				created_at bigint
			)
		`;
    await session.execute(sql`CREATE SCHEMA IF NOT EXISTS ${sql.identifier(migrationsSchema)}`);
    await session.execute(migrationTableCreate);
    const dbMigrations = await session.all(
      sql`select id, hash, created_at from ${sql.identifier(migrationsSchema)}.${sql.identifier(migrationsTable)} order by created_at desc limit 1`
    );
    const lastDbMigration = dbMigrations[0];
    await session.transaction(async (tx) => {
      for await (const migration of migrations) {
        if (!lastDbMigration || Number(lastDbMigration.created_at) < migration.folderMillis) {
          for (const stmt of migration.sql) {
            await tx.execute(sql.raw(stmt));
          }
          await tx.execute(
            sql`insert into ${sql.identifier(migrationsSchema)}.${sql.identifier(migrationsTable)} ("hash", "created_at") values(${migration.hash}, ${migration.folderMillis})`
          );
        }
      }
    });
  }
  escapeName(name) {
    return `"${name.replace(/"/g, '""')}"`;
  }
  escapeParam(num) {
    return `$${num + 1}`;
  }
  escapeString(str) {
    return `'${str.replace(/'/g, "''")}'`;
  }
  buildWithCTE(queries) {
    if (!queries?.length) return void 0;
    const withSqlChunks = [sql`with `];
    for (const [i, w] of queries.entries()) {
      withSqlChunks.push(sql`${sql.identifier(w._.alias)} as (${w._.sql})`);
      if (i < queries.length - 1) {
        withSqlChunks.push(sql`, `);
      }
    }
    withSqlChunks.push(sql` `);
    return sql.join(withSqlChunks);
  }
  buildDeleteQuery({ table, where, returning, withList }) {
    const withSql = this.buildWithCTE(withList);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: true })}` : void 0;
    const whereSql = where ? sql` where ${where}` : void 0;
    return sql`${withSql}delete from ${table}${whereSql}${returningSql}`;
  }
  buildUpdateSet(table, set) {
    const tableColumns = table[Table.Symbol.Columns];
    const columnNames = Object.keys(tableColumns).filter(
      (colName) => set[colName] !== void 0 || tableColumns[colName]?.onUpdateFn !== void 0
    );
    const setSize = columnNames.length;
    return sql.join(columnNames.flatMap((colName, i) => {
      const col = tableColumns[colName];
      const onUpdateFnResult = col.onUpdateFn?.();
      const value = set[colName] ?? (is(onUpdateFnResult, SQL) ? onUpdateFnResult : sql.param(onUpdateFnResult, col));
      const res = sql`${sql.identifier(this.casing.getColumnCasing(col))} = ${value}`;
      if (i < setSize - 1) {
        return [res, sql.raw(", ")];
      }
      return [res];
    }));
  }
  buildUpdateQuery({ table, set, where, returning, withList, from, joins }) {
    const withSql = this.buildWithCTE(withList);
    const tableName = table[PgTable.Symbol.Name];
    const tableSchema = table[PgTable.Symbol.Schema];
    const origTableName = table[PgTable.Symbol.OriginalName];
    const alias = tableName === origTableName ? void 0 : tableName;
    const tableSql = sql`${tableSchema ? sql`${sql.identifier(tableSchema)}.` : void 0}${sql.identifier(origTableName)}${alias && sql` ${sql.identifier(alias)}`}`;
    const setSql = this.buildUpdateSet(table, set);
    const fromSql = from && sql.join([sql.raw(" from "), this.buildFromTable(from)]);
    const joinsSql = this.buildJoins(joins);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: !from })}` : void 0;
    const whereSql = where ? sql` where ${where}` : void 0;
    return sql`${withSql}update ${tableSql} set ${setSql}${fromSql}${joinsSql}${whereSql}${returningSql}`;
  }
  /**
   * Builds selection SQL with provided fields/expressions
   *
   * Examples:
   *
   * `select <selection> from`
   *
   * `insert ... returning <selection>`
   *
   * If `isSingleTable` is true, then columns won't be prefixed with table name
   */
  buildSelection(fields, { isSingleTable = false } = {}) {
    const columnsLen = fields.length;
    const chunks = fields.flatMap(({ field }, i) => {
      const chunk = [];
      if (is(field, SQL.Aliased) && field.isSelectionField) {
        chunk.push(sql.identifier(field.fieldAlias));
      } else if (is(field, SQL.Aliased) || is(field, SQL)) {
        const query = is(field, SQL.Aliased) ? field.sql : field;
        if (isSingleTable) {
          chunk.push(
            new SQL(
              query.queryChunks.map((c) => {
                if (is(c, PgColumn)) {
                  return sql.identifier(this.casing.getColumnCasing(c));
                }
                return c;
              })
            )
          );
        } else {
          chunk.push(query);
        }
        if (is(field, SQL.Aliased)) {
          chunk.push(sql` as ${sql.identifier(field.fieldAlias)}`);
        }
      } else if (is(field, Column)) {
        if (isSingleTable) {
          chunk.push(sql.identifier(this.casing.getColumnCasing(field)));
        } else {
          chunk.push(field);
        }
      } else if (is(field, Subquery)) {
        const entries = Object.entries(field._.selectedFields);
        if (entries.length === 1) {
          const entry = entries[0][1];
          const fieldDecoder = is(entry, SQL) ? entry.decoder : is(entry, Column) ? { mapFromDriverValue: (v) => entry.mapFromDriverValue(v) } : entry.sql.decoder;
          if (fieldDecoder) {
            field._.sql.decoder = fieldDecoder;
          }
        }
        chunk.push(field);
      }
      if (i < columnsLen - 1) {
        chunk.push(sql`, `);
      }
      return chunk;
    });
    return sql.join(chunks);
  }
  buildJoins(joins) {
    if (!joins || joins.length === 0) {
      return void 0;
    }
    const joinsArray = [];
    for (const [index, joinMeta] of joins.entries()) {
      if (index === 0) {
        joinsArray.push(sql` `);
      }
      const table = joinMeta.table;
      const lateralSql = joinMeta.lateral ? sql` lateral` : void 0;
      const onSql = joinMeta.on ? sql` on ${joinMeta.on}` : void 0;
      if (is(table, PgTable)) {
        const tableName = table[PgTable.Symbol.Name];
        const tableSchema = table[PgTable.Symbol.Schema];
        const origTableName = table[PgTable.Symbol.OriginalName];
        const alias = tableName === origTableName ? void 0 : joinMeta.alias;
        joinsArray.push(
          sql`${sql.raw(joinMeta.joinType)} join${lateralSql} ${tableSchema ? sql`${sql.identifier(tableSchema)}.` : void 0}${sql.identifier(origTableName)}${alias && sql` ${sql.identifier(alias)}`}${onSql}`
        );
      } else if (is(table, View)) {
        const viewName = table[ViewBaseConfig].name;
        const viewSchema = table[ViewBaseConfig].schema;
        const origViewName = table[ViewBaseConfig].originalName;
        const alias = viewName === origViewName ? void 0 : joinMeta.alias;
        joinsArray.push(
          sql`${sql.raw(joinMeta.joinType)} join${lateralSql} ${viewSchema ? sql`${sql.identifier(viewSchema)}.` : void 0}${sql.identifier(origViewName)}${alias && sql` ${sql.identifier(alias)}`}${onSql}`
        );
      } else {
        joinsArray.push(
          sql`${sql.raw(joinMeta.joinType)} join${lateralSql} ${table}${onSql}`
        );
      }
      if (index < joins.length - 1) {
        joinsArray.push(sql` `);
      }
    }
    return sql.join(joinsArray);
  }
  buildFromTable(table) {
    if (is(table, Table) && table[Table.Symbol.IsAlias]) {
      let fullName = sql`${sql.identifier(table[Table.Symbol.OriginalName])}`;
      if (table[Table.Symbol.Schema]) {
        fullName = sql`${sql.identifier(table[Table.Symbol.Schema])}.${fullName}`;
      }
      return sql`${fullName} ${sql.identifier(table[Table.Symbol.Name])}`;
    }
    return table;
  }
  buildSelectQuery({
    withList,
    fields,
    fieldsFlat,
    where,
    having,
    table,
    joins,
    orderBy,
    groupBy,
    limit,
    offset,
    lockingClause,
    distinct,
    setOperators
  }) {
    const fieldsList = fieldsFlat ?? orderSelectedFields(fields);
    for (const f of fieldsList) {
      if (is(f.field, Column) && getTableName(f.field.table) !== (is(table, Subquery) ? table._.alias : is(table, PgViewBase) ? table[ViewBaseConfig].name : is(table, SQL) ? void 0 : getTableName(table)) && !((table2) => joins?.some(
        ({ alias }) => alias === (table2[Table.Symbol.IsAlias] ? getTableName(table2) : table2[Table.Symbol.BaseName])
      ))(f.field.table)) {
        const tableName = getTableName(f.field.table);
        throw new Error(
          `Your "${f.path.join("->")}" field references a column "${tableName}"."${f.field.name}", but the table "${tableName}" is not part of the query! Did you forget to join it?`
        );
      }
    }
    const isSingleTable = !joins || joins.length === 0;
    const withSql = this.buildWithCTE(withList);
    let distinctSql;
    if (distinct) {
      distinctSql = distinct === true ? sql` distinct` : sql` distinct on (${sql.join(distinct.on, sql`, `)})`;
    }
    const selection = this.buildSelection(fieldsList, { isSingleTable });
    const tableSql = this.buildFromTable(table);
    const joinsSql = this.buildJoins(joins);
    const whereSql = where ? sql` where ${where}` : void 0;
    const havingSql = having ? sql` having ${having}` : void 0;
    let orderBySql;
    if (orderBy && orderBy.length > 0) {
      orderBySql = sql` order by ${sql.join(orderBy, sql`, `)}`;
    }
    let groupBySql;
    if (groupBy && groupBy.length > 0) {
      groupBySql = sql` group by ${sql.join(groupBy, sql`, `)}`;
    }
    const limitSql = typeof limit === "object" || typeof limit === "number" && limit >= 0 ? sql` limit ${limit}` : void 0;
    const offsetSql = offset ? sql` offset ${offset}` : void 0;
    const lockingClauseSql = sql.empty();
    if (lockingClause) {
      const clauseSql = sql` for ${sql.raw(lockingClause.strength)}`;
      if (lockingClause.config.of) {
        clauseSql.append(
          sql` of ${sql.join(
            Array.isArray(lockingClause.config.of) ? lockingClause.config.of : [lockingClause.config.of],
            sql`, `
          )}`
        );
      }
      if (lockingClause.config.noWait) {
        clauseSql.append(sql` nowait`);
      } else if (lockingClause.config.skipLocked) {
        clauseSql.append(sql` skip locked`);
      }
      lockingClauseSql.append(clauseSql);
    }
    const finalQuery = sql`${withSql}select${distinctSql} ${selection} from ${tableSql}${joinsSql}${whereSql}${groupBySql}${havingSql}${orderBySql}${limitSql}${offsetSql}${lockingClauseSql}`;
    if (setOperators.length > 0) {
      return this.buildSetOperations(finalQuery, setOperators);
    }
    return finalQuery;
  }
  buildSetOperations(leftSelect, setOperators) {
    const [setOperator, ...rest] = setOperators;
    if (!setOperator) {
      throw new Error("Cannot pass undefined values to any set operator");
    }
    if (rest.length === 0) {
      return this.buildSetOperationQuery({ leftSelect, setOperator });
    }
    return this.buildSetOperations(
      this.buildSetOperationQuery({ leftSelect, setOperator }),
      rest
    );
  }
  buildSetOperationQuery({
    leftSelect,
    setOperator: { type, isAll, rightSelect, limit, orderBy, offset }
  }) {
    const leftChunk = sql`(${leftSelect.getSQL()}) `;
    const rightChunk = sql`(${rightSelect.getSQL()})`;
    let orderBySql;
    if (orderBy && orderBy.length > 0) {
      const orderByValues = [];
      for (const singleOrderBy of orderBy) {
        if (is(singleOrderBy, PgColumn)) {
          orderByValues.push(sql.identifier(singleOrderBy.name));
        } else if (is(singleOrderBy, SQL)) {
          for (let i = 0; i < singleOrderBy.queryChunks.length; i++) {
            const chunk = singleOrderBy.queryChunks[i];
            if (is(chunk, PgColumn)) {
              singleOrderBy.queryChunks[i] = sql.identifier(chunk.name);
            }
          }
          orderByValues.push(sql`${singleOrderBy}`);
        } else {
          orderByValues.push(sql`${singleOrderBy}`);
        }
      }
      orderBySql = sql` order by ${sql.join(orderByValues, sql`, `)} `;
    }
    const limitSql = typeof limit === "object" || typeof limit === "number" && limit >= 0 ? sql` limit ${limit}` : void 0;
    const operatorChunk = sql.raw(`${type} ${isAll ? "all " : ""}`);
    const offsetSql = offset ? sql` offset ${offset}` : void 0;
    return sql`${leftChunk}${operatorChunk}${rightChunk}${orderBySql}${limitSql}${offsetSql}`;
  }
  buildInsertQuery({ table, values: valuesOrSelect, onConflict, returning, withList, select, overridingSystemValue_ }) {
    const valuesSqlList = [];
    const columns = table[Table.Symbol.Columns];
    const colEntries = Object.entries(columns).filter(([_, col]) => !col.shouldDisableInsert());
    const insertOrder = colEntries.map(
      ([, column]) => sql.identifier(this.casing.getColumnCasing(column))
    );
    if (select) {
      const select2 = valuesOrSelect;
      if (is(select2, SQL)) {
        valuesSqlList.push(select2);
      } else {
        valuesSqlList.push(select2.getSQL());
      }
    } else {
      const values = valuesOrSelect;
      valuesSqlList.push(sql.raw("values "));
      for (const [valueIndex, value] of values.entries()) {
        const valueList = [];
        for (const [fieldName, col] of colEntries) {
          const colValue = value[fieldName];
          if (colValue === void 0 || is(colValue, Param) && colValue.value === void 0) {
            if (col.defaultFn !== void 0) {
              const defaultFnResult = col.defaultFn();
              const defaultValue = is(defaultFnResult, SQL) ? defaultFnResult : sql.param(defaultFnResult, col);
              valueList.push(defaultValue);
            } else if (!col.default && col.onUpdateFn !== void 0) {
              const onUpdateFnResult = col.onUpdateFn();
              const newValue = is(onUpdateFnResult, SQL) ? onUpdateFnResult : sql.param(onUpdateFnResult, col);
              valueList.push(newValue);
            } else {
              valueList.push(sql`default`);
            }
          } else {
            valueList.push(colValue);
          }
        }
        valuesSqlList.push(valueList);
        if (valueIndex < values.length - 1) {
          valuesSqlList.push(sql`, `);
        }
      }
    }
    const withSql = this.buildWithCTE(withList);
    const valuesSql = sql.join(valuesSqlList);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: true })}` : void 0;
    const onConflictSql = onConflict ? sql` on conflict ${onConflict}` : void 0;
    const overridingSql = overridingSystemValue_ === true ? sql`overriding system value ` : void 0;
    return sql`${withSql}insert into ${table} ${insertOrder} ${overridingSql}${valuesSql}${onConflictSql}${returningSql}`;
  }
  buildRefreshMaterializedViewQuery({ view, concurrently, withNoData }) {
    const concurrentlySql = concurrently ? sql` concurrently` : void 0;
    const withNoDataSql = withNoData ? sql` with no data` : void 0;
    return sql`refresh materialized view${concurrentlySql} ${view}${withNoDataSql}`;
  }
  prepareTyping(encoder) {
    if (is(encoder, PgJsonb) || is(encoder, PgJson)) {
      return "json";
    } else if (is(encoder, PgNumeric)) {
      return "decimal";
    } else if (is(encoder, PgTime)) {
      return "time";
    } else if (is(encoder, PgTimestamp) || is(encoder, PgTimestampString)) {
      return "timestamp";
    } else if (is(encoder, PgDate) || is(encoder, PgDateString)) {
      return "date";
    } else if (is(encoder, PgUUID)) {
      return "uuid";
    } else {
      return "none";
    }
  }
  sqlToQuery(sql2, invokeSource) {
    return sql2.toQuery({
      casing: this.casing,
      escapeName: this.escapeName,
      escapeParam: this.escapeParam,
      escapeString: this.escapeString,
      prepareTyping: this.prepareTyping,
      invokeSource
    });
  }
  // buildRelationalQueryWithPK({
  // 	fullSchema,
  // 	schema,
  // 	tableNamesMap,
  // 	table,
  // 	tableConfig,
  // 	queryConfig: config,
  // 	tableAlias,
  // 	isRoot = false,
  // 	joinOn,
  // }: {
  // 	fullSchema: Record<string, unknown>;
  // 	schema: TablesRelationalConfig;
  // 	tableNamesMap: Record<string, string>;
  // 	table: PgTable;
  // 	tableConfig: TableRelationalConfig;
  // 	queryConfig: true | DBQueryConfig<'many', true>;
  // 	tableAlias: string;
  // 	isRoot?: boolean;
  // 	joinOn?: SQL;
  // }): BuildRelationalQueryResult<PgTable, PgColumn> {
  // 	// For { "<relation>": true }, return a table with selection of all columns
  // 	if (config === true) {
  // 		const selectionEntries = Object.entries(tableConfig.columns);
  // 		const selection: BuildRelationalQueryResult<PgTable, PgColumn>['selection'] = selectionEntries.map((
  // 			[key, value],
  // 		) => ({
  // 			dbKey: value.name,
  // 			tsKey: key,
  // 			field: value as PgColumn,
  // 			relationTableTsKey: undefined,
  // 			isJson: false,
  // 			selection: [],
  // 		}));
  // 		return {
  // 			tableTsKey: tableConfig.tsName,
  // 			sql: table,
  // 			selection,
  // 		};
  // 	}
  // 	// let selection: BuildRelationalQueryResult<PgTable, PgColumn>['selection'] = [];
  // 	// let selectionForBuild = selection;
  // 	const aliasedColumns = Object.fromEntries(
  // 		Object.entries(tableConfig.columns).map(([key, value]) => [key, aliasedTableColumn(value, tableAlias)]),
  // 	);
  // 	const aliasedRelations = Object.fromEntries(
  // 		Object.entries(tableConfig.relations).map(([key, value]) => [key, aliasedRelation(value, tableAlias)]),
  // 	);
  // 	const aliasedFields = Object.assign({}, aliasedColumns, aliasedRelations);
  // 	let where, hasUserDefinedWhere;
  // 	if (config.where) {
  // 		const whereSql = typeof config.where === 'function' ? config.where(aliasedFields, operators) : config.where;
  // 		where = whereSql && mapColumnsInSQLToAlias(whereSql, tableAlias);
  // 		hasUserDefinedWhere = !!where;
  // 	}
  // 	where = and(joinOn, where);
  // 	// const fieldsSelection: { tsKey: string; value: PgColumn | SQL.Aliased; isExtra?: boolean }[] = [];
  // 	let joins: Join[] = [];
  // 	let selectedColumns: string[] = [];
  // 	// Figure out which columns to select
  // 	if (config.columns) {
  // 		let isIncludeMode = false;
  // 		for (const [field, value] of Object.entries(config.columns)) {
  // 			if (value === undefined) {
  // 				continue;
  // 			}
  // 			if (field in tableConfig.columns) {
  // 				if (!isIncludeMode && value === true) {
  // 					isIncludeMode = true;
  // 				}
  // 				selectedColumns.push(field);
  // 			}
  // 		}
  // 		if (selectedColumns.length > 0) {
  // 			selectedColumns = isIncludeMode
  // 				? selectedColumns.filter((c) => config.columns?.[c] === true)
  // 				: Object.keys(tableConfig.columns).filter((key) => !selectedColumns.includes(key));
  // 		}
  // 	} else {
  // 		// Select all columns if selection is not specified
  // 		selectedColumns = Object.keys(tableConfig.columns);
  // 	}
  // 	// for (const field of selectedColumns) {
  // 	// 	const column = tableConfig.columns[field]! as PgColumn;
  // 	// 	fieldsSelection.push({ tsKey: field, value: column });
  // 	// }
  // 	let initiallySelectedRelations: {
  // 		tsKey: string;
  // 		queryConfig: true | DBQueryConfig<'many', false>;
  // 		relation: Relation;
  // 	}[] = [];
  // 	// let selectedRelations: BuildRelationalQueryResult<PgTable, PgColumn>['selection'] = [];
  // 	// Figure out which relations to select
  // 	if (config.with) {
  // 		initiallySelectedRelations = Object.entries(config.with)
  // 			.filter((entry): entry is [typeof entry[0], NonNullable<typeof entry[1]>] => !!entry[1])
  // 			.map(([tsKey, queryConfig]) => ({ tsKey, queryConfig, relation: tableConfig.relations[tsKey]! }));
  // 	}
  // 	const manyRelations = initiallySelectedRelations.filter((r) =>
  // 		is(r.relation, Many)
  // 		&& (schema[tableNamesMap[r.relation.referencedTable[Table.Symbol.Name]]!]?.primaryKey.length ?? 0) > 0
  // 	);
  // 	// If this is the last Many relation (or there are no Many relations), we are on the innermost subquery level
  // 	const isInnermostQuery = manyRelations.length < 2;
  // 	const selectedExtras: {
  // 		tsKey: string;
  // 		value: SQL.Aliased;
  // 	}[] = [];
  // 	// Figure out which extras to select
  // 	if (isInnermostQuery && config.extras) {
  // 		const extras = typeof config.extras === 'function'
  // 			? config.extras(aliasedFields, { sql })
  // 			: config.extras;
  // 		for (const [tsKey, value] of Object.entries(extras)) {
  // 			selectedExtras.push({
  // 				tsKey,
  // 				value: mapColumnsInAliasedSQLToAlias(value, tableAlias),
  // 			});
  // 		}
  // 	}
  // 	// Transform `fieldsSelection` into `selection`
  // 	// `fieldsSelection` shouldn't be used after this point
  // 	// for (const { tsKey, value, isExtra } of fieldsSelection) {
  // 	// 	selection.push({
  // 	// 		dbKey: is(value, SQL.Aliased) ? value.fieldAlias : tableConfig.columns[tsKey]!.name,
  // 	// 		tsKey,
  // 	// 		field: is(value, Column) ? aliasedTableColumn(value, tableAlias) : value,
  // 	// 		relationTableTsKey: undefined,
  // 	// 		isJson: false,
  // 	// 		isExtra,
  // 	// 		selection: [],
  // 	// 	});
  // 	// }
  // 	let orderByOrig = typeof config.orderBy === 'function'
  // 		? config.orderBy(aliasedFields, orderByOperators)
  // 		: config.orderBy ?? [];
  // 	if (!Array.isArray(orderByOrig)) {
  // 		orderByOrig = [orderByOrig];
  // 	}
  // 	const orderBy = orderByOrig.map((orderByValue) => {
  // 		if (is(orderByValue, Column)) {
  // 			return aliasedTableColumn(orderByValue, tableAlias) as PgColumn;
  // 		}
  // 		return mapColumnsInSQLToAlias(orderByValue, tableAlias);
  // 	});
  // 	const limit = isInnermostQuery ? config.limit : undefined;
  // 	const offset = isInnermostQuery ? config.offset : undefined;
  // 	// For non-root queries without additional config except columns, return a table with selection
  // 	if (
  // 		!isRoot
  // 		&& initiallySelectedRelations.length === 0
  // 		&& selectedExtras.length === 0
  // 		&& !where
  // 		&& orderBy.length === 0
  // 		&& limit === undefined
  // 		&& offset === undefined
  // 	) {
  // 		return {
  // 			tableTsKey: tableConfig.tsName,
  // 			sql: table,
  // 			selection: selectedColumns.map((key) => ({
  // 				dbKey: tableConfig.columns[key]!.name,
  // 				tsKey: key,
  // 				field: tableConfig.columns[key] as PgColumn,
  // 				relationTableTsKey: undefined,
  // 				isJson: false,
  // 				selection: [],
  // 			})),
  // 		};
  // 	}
  // 	const selectedRelationsWithoutPK:
  // 	// Process all relations without primary keys, because they need to be joined differently and will all be on the same query level
  // 	for (
  // 		const {
  // 			tsKey: selectedRelationTsKey,
  // 			queryConfig: selectedRelationConfigValue,
  // 			relation,
  // 		} of initiallySelectedRelations
  // 	) {
  // 		const normalizedRelation = normalizeRelation(schema, tableNamesMap, relation);
  // 		const relationTableName = relation.referencedTable[Table.Symbol.Name];
  // 		const relationTableTsName = tableNamesMap[relationTableName]!;
  // 		const relationTable = schema[relationTableTsName]!;
  // 		if (relationTable.primaryKey.length > 0) {
  // 			continue;
  // 		}
  // 		const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
  // 		const joinOn = and(
  // 			...normalizedRelation.fields.map((field, i) =>
  // 				eq(
  // 					aliasedTableColumn(normalizedRelation.references[i]!, relationTableAlias),
  // 					aliasedTableColumn(field, tableAlias),
  // 				)
  // 			),
  // 		);
  // 		const builtRelation = this.buildRelationalQueryWithoutPK({
  // 			fullSchema,
  // 			schema,
  // 			tableNamesMap,
  // 			table: fullSchema[relationTableTsName] as PgTable,
  // 			tableConfig: schema[relationTableTsName]!,
  // 			queryConfig: selectedRelationConfigValue,
  // 			tableAlias: relationTableAlias,
  // 			joinOn,
  // 			nestedQueryRelation: relation,
  // 		});
  // 		const field = sql`${sql.identifier(relationTableAlias)}.${sql.identifier('data')}`.as(selectedRelationTsKey);
  // 		joins.push({
  // 			on: sql`true`,
  // 			table: new Subquery(builtRelation.sql as SQL, {}, relationTableAlias),
  // 			alias: relationTableAlias,
  // 			joinType: 'left',
  // 			lateral: true,
  // 		});
  // 		selectedRelations.push({
  // 			dbKey: selectedRelationTsKey,
  // 			tsKey: selectedRelationTsKey,
  // 			field,
  // 			relationTableTsKey: relationTableTsName,
  // 			isJson: true,
  // 			selection: builtRelation.selection,
  // 		});
  // 	}
  // 	const oneRelations = initiallySelectedRelations.filter((r): r is typeof r & { relation: One } =>
  // 		is(r.relation, One)
  // 	);
  // 	// Process all One relations with PKs, because they can all be joined on the same level
  // 	for (
  // 		const {
  // 			tsKey: selectedRelationTsKey,
  // 			queryConfig: selectedRelationConfigValue,
  // 			relation,
  // 		} of oneRelations
  // 	) {
  // 		const normalizedRelation = normalizeRelation(schema, tableNamesMap, relation);
  // 		const relationTableName = relation.referencedTable[Table.Symbol.Name];
  // 		const relationTableTsName = tableNamesMap[relationTableName]!;
  // 		const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
  // 		const relationTable = schema[relationTableTsName]!;
  // 		if (relationTable.primaryKey.length === 0) {
  // 			continue;
  // 		}
  // 		const joinOn = and(
  // 			...normalizedRelation.fields.map((field, i) =>
  // 				eq(
  // 					aliasedTableColumn(normalizedRelation.references[i]!, relationTableAlias),
  // 					aliasedTableColumn(field, tableAlias),
  // 				)
  // 			),
  // 		);
  // 		const builtRelation = this.buildRelationalQueryWithPK({
  // 			fullSchema,
  // 			schema,
  // 			tableNamesMap,
  // 			table: fullSchema[relationTableTsName] as PgTable,
  // 			tableConfig: schema[relationTableTsName]!,
  // 			queryConfig: selectedRelationConfigValue,
  // 			tableAlias: relationTableAlias,
  // 			joinOn,
  // 		});
  // 		const field = sql`case when ${sql.identifier(relationTableAlias)} is null then null else json_build_array(${
  // 			sql.join(
  // 				builtRelation.selection.map(({ field }) =>
  // 					is(field, SQL.Aliased)
  // 						? sql`${sql.identifier(relationTableAlias)}.${sql.identifier(field.fieldAlias)}`
  // 						: is(field, Column)
  // 						? aliasedTableColumn(field, relationTableAlias)
  // 						: field
  // 				),
  // 				sql`, `,
  // 			)
  // 		}) end`.as(selectedRelationTsKey);
  // 		const isLateralJoin = is(builtRelation.sql, SQL);
  // 		joins.push({
  // 			on: isLateralJoin ? sql`true` : joinOn,
  // 			table: is(builtRelation.sql, SQL)
  // 				? new Subquery(builtRelation.sql, {}, relationTableAlias)
  // 				: aliasedTable(builtRelation.sql, relationTableAlias),
  // 			alias: relationTableAlias,
  // 			joinType: 'left',
  // 			lateral: is(builtRelation.sql, SQL),
  // 		});
  // 		selectedRelations.push({
  // 			dbKey: selectedRelationTsKey,
  // 			tsKey: selectedRelationTsKey,
  // 			field,
  // 			relationTableTsKey: relationTableTsName,
  // 			isJson: true,
  // 			selection: builtRelation.selection,
  // 		});
  // 	}
  // 	let distinct: PgSelectConfig['distinct'];
  // 	let tableFrom: PgTable | Subquery = table;
  // 	// Process first Many relation - each one requires a nested subquery
  // 	const manyRelation = manyRelations[0];
  // 	if (manyRelation) {
  // 		const {
  // 			tsKey: selectedRelationTsKey,
  // 			queryConfig: selectedRelationQueryConfig,
  // 			relation,
  // 		} = manyRelation;
  // 		distinct = {
  // 			on: tableConfig.primaryKey.map((c) => aliasedTableColumn(c as PgColumn, tableAlias)),
  // 		};
  // 		const normalizedRelation = normalizeRelation(schema, tableNamesMap, relation);
  // 		const relationTableName = relation.referencedTable[Table.Symbol.Name];
  // 		const relationTableTsName = tableNamesMap[relationTableName]!;
  // 		const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
  // 		const joinOn = and(
  // 			...normalizedRelation.fields.map((field, i) =>
  // 				eq(
  // 					aliasedTableColumn(normalizedRelation.references[i]!, relationTableAlias),
  // 					aliasedTableColumn(field, tableAlias),
  // 				)
  // 			),
  // 		);
  // 		const builtRelationJoin = this.buildRelationalQueryWithPK({
  // 			fullSchema,
  // 			schema,
  // 			tableNamesMap,
  // 			table: fullSchema[relationTableTsName] as PgTable,
  // 			tableConfig: schema[relationTableTsName]!,
  // 			queryConfig: selectedRelationQueryConfig,
  // 			tableAlias: relationTableAlias,
  // 			joinOn,
  // 		});
  // 		const builtRelationSelectionField = sql`case when ${
  // 			sql.identifier(relationTableAlias)
  // 		} is null then '[]' else json_agg(json_build_array(${
  // 			sql.join(
  // 				builtRelationJoin.selection.map(({ field }) =>
  // 					is(field, SQL.Aliased)
  // 						? sql`${sql.identifier(relationTableAlias)}.${sql.identifier(field.fieldAlias)}`
  // 						: is(field, Column)
  // 						? aliasedTableColumn(field, relationTableAlias)
  // 						: field
  // 				),
  // 				sql`, `,
  // 			)
  // 		})) over (partition by ${sql.join(distinct.on, sql`, `)}) end`.as(selectedRelationTsKey);
  // 		const isLateralJoin = is(builtRelationJoin.sql, SQL);
  // 		joins.push({
  // 			on: isLateralJoin ? sql`true` : joinOn,
  // 			table: isLateralJoin
  // 				? new Subquery(builtRelationJoin.sql as SQL, {}, relationTableAlias)
  // 				: aliasedTable(builtRelationJoin.sql as PgTable, relationTableAlias),
  // 			alias: relationTableAlias,
  // 			joinType: 'left',
  // 			lateral: isLateralJoin,
  // 		});
  // 		// Build the "from" subquery with the remaining Many relations
  // 		const builtTableFrom = this.buildRelationalQueryWithPK({
  // 			fullSchema,
  // 			schema,
  // 			tableNamesMap,
  // 			table,
  // 			tableConfig,
  // 			queryConfig: {
  // 				...config,
  // 				where: undefined,
  // 				orderBy: undefined,
  // 				limit: undefined,
  // 				offset: undefined,
  // 				with: manyRelations.slice(1).reduce<NonNullable<typeof config['with']>>(
  // 					(result, { tsKey, queryConfig: configValue }) => {
  // 						result[tsKey] = configValue;
  // 						return result;
  // 					},
  // 					{},
  // 				),
  // 			},
  // 			tableAlias,
  // 		});
  // 		selectedRelations.push({
  // 			dbKey: selectedRelationTsKey,
  // 			tsKey: selectedRelationTsKey,
  // 			field: builtRelationSelectionField,
  // 			relationTableTsKey: relationTableTsName,
  // 			isJson: true,
  // 			selection: builtRelationJoin.selection,
  // 		});
  // 		// selection = builtTableFrom.selection.map((item) =>
  // 		// 	is(item.field, SQL.Aliased)
  // 		// 		? { ...item, field: sql`${sql.identifier(tableAlias)}.${sql.identifier(item.field.fieldAlias)}` }
  // 		// 		: item
  // 		// );
  // 		// selectionForBuild = [{
  // 		// 	dbKey: '*',
  // 		// 	tsKey: '*',
  // 		// 	field: sql`${sql.identifier(tableAlias)}.*`,
  // 		// 	selection: [],
  // 		// 	isJson: false,
  // 		// 	relationTableTsKey: undefined,
  // 		// }];
  // 		// const newSelectionItem: (typeof selection)[number] = {
  // 		// 	dbKey: selectedRelationTsKey,
  // 		// 	tsKey: selectedRelationTsKey,
  // 		// 	field,
  // 		// 	relationTableTsKey: relationTableTsName,
  // 		// 	isJson: true,
  // 		// 	selection: builtRelationJoin.selection,
  // 		// };
  // 		// selection.push(newSelectionItem);
  // 		// selectionForBuild.push(newSelectionItem);
  // 		tableFrom = is(builtTableFrom.sql, PgTable)
  // 			? builtTableFrom.sql
  // 			: new Subquery(builtTableFrom.sql, {}, tableAlias);
  // 	}
  // 	if (selectedColumns.length === 0 && selectedRelations.length === 0 && selectedExtras.length === 0) {
  // 		throw new DrizzleError(`No fields selected for table "${tableConfig.tsName}" ("${tableAlias}")`);
  // 	}
  // 	let selection: BuildRelationalQueryResult<PgTable, PgColumn>['selection'];
  // 	function prepareSelectedColumns() {
  // 		return selectedColumns.map((key) => ({
  // 			dbKey: tableConfig.columns[key]!.name,
  // 			tsKey: key,
  // 			field: tableConfig.columns[key] as PgColumn,
  // 			relationTableTsKey: undefined,
  // 			isJson: false,
  // 			selection: [],
  // 		}));
  // 	}
  // 	function prepareSelectedExtras() {
  // 		return selectedExtras.map((item) => ({
  // 			dbKey: item.value.fieldAlias,
  // 			tsKey: item.tsKey,
  // 			field: item.value,
  // 			relationTableTsKey: undefined,
  // 			isJson: false,
  // 			selection: [],
  // 		}));
  // 	}
  // 	if (isRoot) {
  // 		selection = [
  // 			...prepareSelectedColumns(),
  // 			...prepareSelectedExtras(),
  // 		];
  // 	}
  // 	if (hasUserDefinedWhere || orderBy.length > 0) {
  // 		tableFrom = new Subquery(
  // 			this.buildSelectQuery({
  // 				table: is(tableFrom, PgTable) ? aliasedTable(tableFrom, tableAlias) : tableFrom,
  // 				fields: {},
  // 				fieldsFlat: selectionForBuild.map(({ field }) => ({
  // 					path: [],
  // 					field: is(field, Column) ? aliasedTableColumn(field, tableAlias) : field,
  // 				})),
  // 				joins,
  // 				distinct,
  // 			}),
  // 			{},
  // 			tableAlias,
  // 		);
  // 		selectionForBuild = selection.map((item) =>
  // 			is(item.field, SQL.Aliased)
  // 				? { ...item, field: sql`${sql.identifier(tableAlias)}.${sql.identifier(item.field.fieldAlias)}` }
  // 				: item
  // 		);
  // 		joins = [];
  // 		distinct = undefined;
  // 	}
  // 	const result = this.buildSelectQuery({
  // 		table: is(tableFrom, PgTable) ? aliasedTable(tableFrom, tableAlias) : tableFrom,
  // 		fields: {},
  // 		fieldsFlat: selectionForBuild.map(({ field }) => ({
  // 			path: [],
  // 			field: is(field, Column) ? aliasedTableColumn(field, tableAlias) : field,
  // 		})),
  // 		where,
  // 		limit,
  // 		offset,
  // 		joins,
  // 		orderBy,
  // 		distinct,
  // 	});
  // 	return {
  // 		tableTsKey: tableConfig.tsName,
  // 		sql: result,
  // 		selection,
  // 	};
  // }
  buildRelationalQueryWithoutPK({
    fullSchema,
    schema,
    tableNamesMap,
    table,
    tableConfig,
    queryConfig: config,
    tableAlias,
    nestedQueryRelation,
    joinOn
  }) {
    let selection = [];
    let limit, offset, orderBy = [], where;
    const joins = [];
    if (config === true) {
      const selectionEntries = Object.entries(tableConfig.columns);
      selection = selectionEntries.map(([key, value]) => ({
        dbKey: value.name,
        tsKey: key,
        field: aliasedTableColumn(value, tableAlias),
        relationTableTsKey: void 0,
        isJson: false,
        selection: []
      }));
    } else {
      const aliasedColumns = Object.fromEntries(
        Object.entries(tableConfig.columns).map(([key, value]) => [key, aliasedTableColumn(value, tableAlias)])
      );
      if (config.where) {
        const whereSql = typeof config.where === "function" ? config.where(aliasedColumns, getOperators()) : config.where;
        where = whereSql && mapColumnsInSQLToAlias(whereSql, tableAlias);
      }
      const fieldsSelection = [];
      let selectedColumns = [];
      if (config.columns) {
        let isIncludeMode = false;
        for (const [field, value] of Object.entries(config.columns)) {
          if (value === void 0) {
            continue;
          }
          if (field in tableConfig.columns) {
            if (!isIncludeMode && value === true) {
              isIncludeMode = true;
            }
            selectedColumns.push(field);
          }
        }
        if (selectedColumns.length > 0) {
          selectedColumns = isIncludeMode ? selectedColumns.filter((c) => config.columns?.[c] === true) : Object.keys(tableConfig.columns).filter((key) => !selectedColumns.includes(key));
        }
      } else {
        selectedColumns = Object.keys(tableConfig.columns);
      }
      for (const field of selectedColumns) {
        const column = tableConfig.columns[field];
        fieldsSelection.push({ tsKey: field, value: column });
      }
      let selectedRelations = [];
      if (config.with) {
        selectedRelations = Object.entries(config.with).filter((entry) => !!entry[1]).map(([tsKey, queryConfig]) => ({ tsKey, queryConfig, relation: tableConfig.relations[tsKey] }));
      }
      let extras;
      if (config.extras) {
        extras = typeof config.extras === "function" ? config.extras(aliasedColumns, { sql }) : config.extras;
        for (const [tsKey, value] of Object.entries(extras)) {
          fieldsSelection.push({
            tsKey,
            value: mapColumnsInAliasedSQLToAlias(value, tableAlias)
          });
        }
      }
      for (const { tsKey, value } of fieldsSelection) {
        selection.push({
          dbKey: is(value, SQL.Aliased) ? value.fieldAlias : tableConfig.columns[tsKey].name,
          tsKey,
          field: is(value, Column) ? aliasedTableColumn(value, tableAlias) : value,
          relationTableTsKey: void 0,
          isJson: false,
          selection: []
        });
      }
      let orderByOrig = typeof config.orderBy === "function" ? config.orderBy(aliasedColumns, getOrderByOperators()) : config.orderBy ?? [];
      if (!Array.isArray(orderByOrig)) {
        orderByOrig = [orderByOrig];
      }
      orderBy = orderByOrig.map((orderByValue) => {
        if (is(orderByValue, Column)) {
          return aliasedTableColumn(orderByValue, tableAlias);
        }
        return mapColumnsInSQLToAlias(orderByValue, tableAlias);
      });
      limit = config.limit;
      offset = config.offset;
      for (const {
        tsKey: selectedRelationTsKey,
        queryConfig: selectedRelationConfigValue,
        relation
      } of selectedRelations) {
        const normalizedRelation = normalizeRelation(schema, tableNamesMap, relation);
        const relationTableName = getTableUniqueName(relation.referencedTable);
        const relationTableTsName = tableNamesMap[relationTableName];
        const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
        const joinOn2 = and(
          ...normalizedRelation.fields.map(
            (field2, i) => eq(
              aliasedTableColumn(normalizedRelation.references[i], relationTableAlias),
              aliasedTableColumn(field2, tableAlias)
            )
          )
        );
        const builtRelation = this.buildRelationalQueryWithoutPK({
          fullSchema,
          schema,
          tableNamesMap,
          table: fullSchema[relationTableTsName],
          tableConfig: schema[relationTableTsName],
          queryConfig: is(relation, One) ? selectedRelationConfigValue === true ? { limit: 1 } : { ...selectedRelationConfigValue, limit: 1 } : selectedRelationConfigValue,
          tableAlias: relationTableAlias,
          joinOn: joinOn2,
          nestedQueryRelation: relation
        });
        const field = sql`${sql.identifier(relationTableAlias)}.${sql.identifier("data")}`.as(selectedRelationTsKey);
        joins.push({
          on: sql`true`,
          table: new Subquery(builtRelation.sql, {}, relationTableAlias),
          alias: relationTableAlias,
          joinType: "left",
          lateral: true
        });
        selection.push({
          dbKey: selectedRelationTsKey,
          tsKey: selectedRelationTsKey,
          field,
          relationTableTsKey: relationTableTsName,
          isJson: true,
          selection: builtRelation.selection
        });
      }
    }
    if (selection.length === 0) {
      throw new DrizzleError({ message: `No fields selected for table "${tableConfig.tsName}" ("${tableAlias}")` });
    }
    let result;
    where = and(joinOn, where);
    if (nestedQueryRelation) {
      let field = sql`json_build_array(${sql.join(
        selection.map(
          ({ field: field2, tsKey, isJson }) => isJson ? sql`${sql.identifier(`${tableAlias}_${tsKey}`)}.${sql.identifier("data")}` : is(field2, SQL.Aliased) ? field2.sql : field2
        ),
        sql`, `
      )})`;
      if (is(nestedQueryRelation, Many)) {
        field = sql`coalesce(json_agg(${field}${orderBy.length > 0 ? sql` order by ${sql.join(orderBy, sql`, `)}` : void 0}), '[]'::json)`;
      }
      const nestedSelection = [{
        dbKey: "data",
        tsKey: "data",
        field: field.as("data"),
        isJson: true,
        relationTableTsKey: tableConfig.tsName,
        selection
      }];
      const needsSubquery = limit !== void 0 || offset !== void 0 || orderBy.length > 0;
      if (needsSubquery) {
        result = this.buildSelectQuery({
          table: aliasedTable(table, tableAlias),
          fields: {},
          fieldsFlat: [{
            path: [],
            field: sql.raw("*")
          }],
          where,
          limit,
          offset,
          orderBy,
          setOperators: []
        });
        where = void 0;
        limit = void 0;
        offset = void 0;
        orderBy = [];
      } else {
        result = aliasedTable(table, tableAlias);
      }
      result = this.buildSelectQuery({
        table: is(result, PgTable) ? result : new Subquery(result, {}, tableAlias),
        fields: {},
        fieldsFlat: nestedSelection.map(({ field: field2 }) => ({
          path: [],
          field: is(field2, Column) ? aliasedTableColumn(field2, tableAlias) : field2
        })),
        joins,
        where,
        limit,
        offset,
        orderBy,
        setOperators: []
      });
    } else {
      result = this.buildSelectQuery({
        table: aliasedTable(table, tableAlias),
        fields: {},
        fieldsFlat: selection.map(({ field }) => ({
          path: [],
          field: is(field, Column) ? aliasedTableColumn(field, tableAlias) : field
        })),
        joins,
        where,
        limit,
        offset,
        orderBy,
        setOperators: []
      });
    }
    return {
      tableTsKey: tableConfig.tsName,
      sql: result,
      selection
    };
  }
}

class TypedQueryBuilder {
  static [entityKind] = "TypedQueryBuilder";
  /** @internal */
  getSelectedFields() {
    return this._.selectedFields;
  }
}

class PgSelectBuilder {
  static [entityKind] = "PgSelectBuilder";
  fields;
  session;
  dialect;
  withList = [];
  distinct;
  constructor(config) {
    this.fields = config.fields;
    this.session = config.session;
    this.dialect = config.dialect;
    if (config.withList) {
      this.withList = config.withList;
    }
    this.distinct = config.distinct;
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  /**
   * Specify the table, subquery, or other target that you're
   * building a select query against.
   *
   * {@link https://www.postgresql.org/docs/current/sql-select.html#SQL-FROM | Postgres from documentation}
   */
  from(source) {
    const isPartialSelect = !!this.fields;
    const src = source;
    let fields;
    if (this.fields) {
      fields = this.fields;
    } else if (is(src, Subquery)) {
      fields = Object.fromEntries(
        Object.keys(src._.selectedFields).map((key) => [key, src[key]])
      );
    } else if (is(src, PgViewBase)) {
      fields = src[ViewBaseConfig].selectedFields;
    } else if (is(src, SQL)) {
      fields = {};
    } else {
      fields = getTableColumns(src);
    }
    return new PgSelectBase({
      table: src,
      fields,
      isPartialSelect,
      session: this.session,
      dialect: this.dialect,
      withList: this.withList,
      distinct: this.distinct
    }).setToken(this.authToken);
  }
}
class PgSelectQueryBuilderBase extends TypedQueryBuilder {
  static [entityKind] = "PgSelectQueryBuilder";
  _;
  config;
  joinsNotNullableMap;
  tableName;
  isPartialSelect;
  session;
  dialect;
  cacheConfig = void 0;
  usedTables = /* @__PURE__ */ new Set();
  constructor({ table, fields, isPartialSelect, session, dialect, withList, distinct }) {
    super();
    this.config = {
      withList,
      table,
      fields: { ...fields },
      distinct,
      setOperators: []
    };
    this.isPartialSelect = isPartialSelect;
    this.session = session;
    this.dialect = dialect;
    this._ = {
      selectedFields: fields,
      config: this.config
    };
    this.tableName = getTableLikeName(table);
    this.joinsNotNullableMap = typeof this.tableName === "string" ? { [this.tableName]: true } : {};
    for (const item of extractUsedTable(table)) this.usedTables.add(item);
  }
  /** @internal */
  getUsedTables() {
    return [...this.usedTables];
  }
  createJoin(joinType, lateral) {
    return (table, on) => {
      const baseTableName = this.tableName;
      const tableName = getTableLikeName(table);
      for (const item of extractUsedTable(table)) this.usedTables.add(item);
      if (typeof tableName === "string" && this.config.joins?.some((join) => join.alias === tableName)) {
        throw new Error(`Alias "${tableName}" is already used in this query`);
      }
      if (!this.isPartialSelect) {
        if (Object.keys(this.joinsNotNullableMap).length === 1 && typeof baseTableName === "string") {
          this.config.fields = {
            [baseTableName]: this.config.fields
          };
        }
        if (typeof tableName === "string" && !is(table, SQL)) {
          const selection = is(table, Subquery) ? table._.selectedFields : is(table, View) ? table[ViewBaseConfig].selectedFields : table[Table.Symbol.Columns];
          this.config.fields[tableName] = selection;
        }
      }
      if (typeof on === "function") {
        on = on(
          new Proxy(
            this.config.fields,
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          )
        );
      }
      if (!this.config.joins) {
        this.config.joins = [];
      }
      this.config.joins.push({ on, table, joinType, alias: tableName, lateral });
      if (typeof tableName === "string") {
        switch (joinType) {
          case "left": {
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
          case "right": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "cross":
          case "inner": {
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "full": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
        }
      }
      return this;
    };
  }
  /**
   * Executes a `left join` operation by adding another table to the current query.
   *
   * Calling this method associates each row of the table with the corresponding row from the joined table, if a match is found. If no matching row exists, it sets all columns of the joined table to null.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#left-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User; pets: Pet | null; }[] = await db.select()
   *   .from(users)
   *   .leftJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number | null; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .leftJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  leftJoin = this.createJoin("left", false);
  /**
   * Executes a `left join lateral` operation by adding subquery to the current query.
   *
   * A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
   *
   * Calling this method associates each row of the table with the corresponding row from the joined table, if a match is found. If no matching row exists, it sets all columns of the joined table to null.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#left-join-lateral}
   *
   * @param table the subquery to join.
   * @param on the `on` clause.
   */
  leftJoinLateral = this.createJoin("left", true);
  /**
   * Executes a `right join` operation by adding another table to the current query.
   *
   * Calling this method associates each row of the joined table with the corresponding row from the main table, if a match is found. If no matching row exists, it sets all columns of the main table to null.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#right-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User | null; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .rightJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number | null; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .rightJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  rightJoin = this.createJoin("right", false);
  /**
   * Executes an `inner join` operation, creating a new table by combining rows from two tables that have matching values.
   *
   * Calling this method retrieves rows that have corresponding entries in both joined tables. Rows without matching entries in either table are excluded, resulting in a table that includes only matching pairs.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#inner-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .innerJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .innerJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  innerJoin = this.createJoin("inner", false);
  /**
   * Executes an `inner join lateral` operation, creating a new table by combining rows from two queries that have matching values.
   *
   * A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
   *
   * Calling this method retrieves rows that have corresponding entries in both joined tables. Rows without matching entries in either table are excluded, resulting in a table that includes only matching pairs.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#inner-join-lateral}
   *
   * @param table the subquery to join.
   * @param on the `on` clause.
   */
  innerJoinLateral = this.createJoin("inner", true);
  /**
   * Executes a `full join` operation by combining rows from two tables into a new table.
   *
   * Calling this method retrieves all rows from both main and joined tables, merging rows with matching values and filling in `null` for non-matching columns.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#full-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User | null; pets: Pet | null; }[] = await db.select()
   *   .from(users)
   *   .fullJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number | null; petId: number | null; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .fullJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  fullJoin = this.createJoin("full", false);
  /**
   * Executes a `cross join` operation by combining rows from two tables into a new table.
   *
   * Calling this method retrieves all rows from both main and joined tables, merging all rows from each table.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#cross-join}
   *
   * @param table the table to join.
   *
   * @example
   *
   * ```ts
   * // Select all users, each user with every pet
   * const usersWithPets: { user: User; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .crossJoin(pets)
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .crossJoin(pets)
   * ```
   */
  crossJoin = this.createJoin("cross", false);
  /**
   * Executes a `cross join lateral` operation by combining rows from two queries into a new table.
   *
   * A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
   *
   * Calling this method retrieves all rows from both main and joined queries, merging all rows from each query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#cross-join-lateral}
   *
   * @param table the query to join.
   */
  crossJoinLateral = this.createJoin("cross", true);
  createSetOperator(type, isAll) {
    return (rightSelection) => {
      const rightSelect = typeof rightSelection === "function" ? rightSelection(getPgSetOperators()) : rightSelection;
      if (!haveSameKeys(this.getSelectedFields(), rightSelect.getSelectedFields())) {
        throw new Error(
          "Set operator error (union / intersect / except): selected fields are not the same or are in a different order"
        );
      }
      this.config.setOperators.push({ type, isAll, rightSelect });
      return this;
    };
  }
  /**
   * Adds `union` set operator to the query.
   *
   * Calling this method will combine the result sets of the `select` statements and remove any duplicate rows that appear across them.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#union}
   *
   * @example
   *
   * ```ts
   * // Select all unique names from customers and users tables
   * await db.select({ name: users.name })
   *   .from(users)
   *   .union(
   *     db.select({ name: customers.name }).from(customers)
   *   );
   * // or
   * import { union } from 'drizzle-orm/pg-core'
   *
   * await union(
   *   db.select({ name: users.name }).from(users),
   *   db.select({ name: customers.name }).from(customers)
   * );
   * ```
   */
  union = this.createSetOperator("union", false);
  /**
   * Adds `union all` set operator to the query.
   *
   * Calling this method will combine the result-set of the `select` statements and keep all duplicate rows that appear across them.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#union-all}
   *
   * @example
   *
   * ```ts
   * // Select all transaction ids from both online and in-store sales
   * await db.select({ transaction: onlineSales.transactionId })
   *   .from(onlineSales)
   *   .unionAll(
   *     db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
   *   );
   * // or
   * import { unionAll } from 'drizzle-orm/pg-core'
   *
   * await unionAll(
   *   db.select({ transaction: onlineSales.transactionId }).from(onlineSales),
   *   db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
   * );
   * ```
   */
  unionAll = this.createSetOperator("union", true);
  /**
   * Adds `intersect` set operator to the query.
   *
   * Calling this method will retain only the rows that are present in both result sets and eliminate duplicates.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect}
   *
   * @example
   *
   * ```ts
   * // Select course names that are offered in both departments A and B
   * await db.select({ courseName: depA.courseName })
   *   .from(depA)
   *   .intersect(
   *     db.select({ courseName: depB.courseName }).from(depB)
   *   );
   * // or
   * import { intersect } from 'drizzle-orm/pg-core'
   *
   * await intersect(
   *   db.select({ courseName: depA.courseName }).from(depA),
   *   db.select({ courseName: depB.courseName }).from(depB)
   * );
   * ```
   */
  intersect = this.createSetOperator("intersect", false);
  /**
   * Adds `intersect all` set operator to the query.
   *
   * Calling this method will retain only the rows that are present in both result sets including all duplicates.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect-all}
   *
   * @example
   *
   * ```ts
   * // Select all products and quantities that are ordered by both regular and VIP customers
   * await db.select({
   *   productId: regularCustomerOrders.productId,
   *   quantityOrdered: regularCustomerOrders.quantityOrdered
   * })
   * .from(regularCustomerOrders)
   * .intersectAll(
   *   db.select({
   *     productId: vipCustomerOrders.productId,
   *     quantityOrdered: vipCustomerOrders.quantityOrdered
   *   })
   *   .from(vipCustomerOrders)
   * );
   * // or
   * import { intersectAll } from 'drizzle-orm/pg-core'
   *
   * await intersectAll(
   *   db.select({
   *     productId: regularCustomerOrders.productId,
   *     quantityOrdered: regularCustomerOrders.quantityOrdered
   *   })
   *   .from(regularCustomerOrders),
   *   db.select({
   *     productId: vipCustomerOrders.productId,
   *     quantityOrdered: vipCustomerOrders.quantityOrdered
   *   })
   *   .from(vipCustomerOrders)
   * );
   * ```
   */
  intersectAll = this.createSetOperator("intersect", true);
  /**
   * Adds `except` set operator to the query.
   *
   * Calling this method will retrieve all unique rows from the left query, except for the rows that are present in the result set of the right query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#except}
   *
   * @example
   *
   * ```ts
   * // Select all courses offered in department A but not in department B
   * await db.select({ courseName: depA.courseName })
   *   .from(depA)
   *   .except(
   *     db.select({ courseName: depB.courseName }).from(depB)
   *   );
   * // or
   * import { except } from 'drizzle-orm/pg-core'
   *
   * await except(
   *   db.select({ courseName: depA.courseName }).from(depA),
   *   db.select({ courseName: depB.courseName }).from(depB)
   * );
   * ```
   */
  except = this.createSetOperator("except", false);
  /**
   * Adds `except all` set operator to the query.
   *
   * Calling this method will retrieve all rows from the left query, except for the rows that are present in the result set of the right query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#except-all}
   *
   * @example
   *
   * ```ts
   * // Select all products that are ordered by regular customers but not by VIP customers
   * await db.select({
   *   productId: regularCustomerOrders.productId,
   *   quantityOrdered: regularCustomerOrders.quantityOrdered,
   * })
   * .from(regularCustomerOrders)
   * .exceptAll(
   *   db.select({
   *     productId: vipCustomerOrders.productId,
   *     quantityOrdered: vipCustomerOrders.quantityOrdered,
   *   })
   *   .from(vipCustomerOrders)
   * );
   * // or
   * import { exceptAll } from 'drizzle-orm/pg-core'
   *
   * await exceptAll(
   *   db.select({
   *     productId: regularCustomerOrders.productId,
   *     quantityOrdered: regularCustomerOrders.quantityOrdered
   *   })
   *   .from(regularCustomerOrders),
   *   db.select({
   *     productId: vipCustomerOrders.productId,
   *     quantityOrdered: vipCustomerOrders.quantityOrdered
   *   })
   *   .from(vipCustomerOrders)
   * );
   * ```
   */
  exceptAll = this.createSetOperator("except", true);
  /** @internal */
  addSetOperators(setOperators) {
    this.config.setOperators.push(...setOperators);
    return this;
  }
  /**
   * Adds a `where` clause to the query.
   *
   * Calling this method will select only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#filtering}
   *
   * @param where the `where` clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be selected.
   *
   * ```ts
   * // Select all cars with green color
   * await db.select().from(cars).where(eq(cars.color, 'green'));
   * // or
   * await db.select().from(cars).where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Select all BMW cars with a green color
   * await db.select().from(cars).where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Select all cars with the green or blue color
   * await db.select().from(cars).where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    if (typeof where === "function") {
      where = where(
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
        )
      );
    }
    this.config.where = where;
    return this;
  }
  /**
   * Adds a `having` clause to the query.
   *
   * Calling this method will select only those rows that fulfill a specified condition. It is typically used with aggregate functions to filter the aggregated data based on a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#aggregations}
   *
   * @param having the `having` clause.
   *
   * @example
   *
   * ```ts
   * // Select all brands with more than one car
   * await db.select({
   * 	brand: cars.brand,
   * 	count: sql<number>`cast(count(${cars.id}) as int)`,
   * })
   *   .from(cars)
   *   .groupBy(cars.brand)
   *   .having(({ count }) => gt(count, 1));
   * ```
   */
  having(having) {
    if (typeof having === "function") {
      having = having(
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
        )
      );
    }
    this.config.having = having;
    return this;
  }
  groupBy(...columns) {
    if (typeof columns[0] === "function") {
      const groupBy = columns[0](
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "alias", sqlBehavior: "sql" })
        )
      );
      this.config.groupBy = Array.isArray(groupBy) ? groupBy : [groupBy];
    } else {
      this.config.groupBy = columns;
    }
    return this;
  }
  orderBy(...columns) {
    if (typeof columns[0] === "function") {
      const orderBy = columns[0](
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "alias", sqlBehavior: "sql" })
        )
      );
      const orderByArray = Array.isArray(orderBy) ? orderBy : [orderBy];
      if (this.config.setOperators.length > 0) {
        this.config.setOperators.at(-1).orderBy = orderByArray;
      } else {
        this.config.orderBy = orderByArray;
      }
    } else {
      const orderByArray = columns;
      if (this.config.setOperators.length > 0) {
        this.config.setOperators.at(-1).orderBy = orderByArray;
      } else {
        this.config.orderBy = orderByArray;
      }
    }
    return this;
  }
  /**
   * Adds a `limit` clause to the query.
   *
   * Calling this method will set the maximum number of rows that will be returned by this query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#limit--offset}
   *
   * @param limit the `limit` clause.
   *
   * @example
   *
   * ```ts
   * // Get the first 10 people from this query.
   * await db.select().from(people).limit(10);
   * ```
   */
  limit(limit) {
    if (this.config.setOperators.length > 0) {
      this.config.setOperators.at(-1).limit = limit;
    } else {
      this.config.limit = limit;
    }
    return this;
  }
  /**
   * Adds an `offset` clause to the query.
   *
   * Calling this method will skip a number of rows when returning results from this query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#limit--offset}
   *
   * @param offset the `offset` clause.
   *
   * @example
   *
   * ```ts
   * // Get the 10th-20th people from this query.
   * await db.select().from(people).offset(10).limit(10);
   * ```
   */
  offset(offset) {
    if (this.config.setOperators.length > 0) {
      this.config.setOperators.at(-1).offset = offset;
    } else {
      this.config.offset = offset;
    }
    return this;
  }
  /**
   * Adds a `for` clause to the query.
   *
   * Calling this method will specify a lock strength for this query that controls how strictly it acquires exclusive access to the rows being queried.
   *
   * See docs: {@link https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE}
   *
   * @param strength the lock strength.
   * @param config the lock configuration.
   */
  for(strength, config = {}) {
    this.config.lockingClause = { strength, config };
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildSelectQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  as(alias) {
    const usedTables = [];
    usedTables.push(...extractUsedTable(this.config.table));
    if (this.config.joins) {
      for (const it of this.config.joins) usedTables.push(...extractUsedTable(it.table));
    }
    return new Proxy(
      new Subquery(this.getSQL(), this.config.fields, alias, false, [...new Set(usedTables)]),
      new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
    );
  }
  /** @internal */
  getSelectedFields() {
    return new Proxy(
      this.config.fields,
      new SelectionProxyHandler({ alias: this.tableName, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
    );
  }
  $dynamic() {
    return this;
  }
  $withCache(config) {
    this.cacheConfig = config === void 0 ? { config: {}, enable: true, autoInvalidate: true } : config === false ? { enable: false } : { enable: true, autoInvalidate: true, ...config };
    return this;
  }
}
class PgSelectBase extends PgSelectQueryBuilderBase {
  static [entityKind] = "PgSelect";
  /** @internal */
  _prepare(name) {
    const { session, config, dialect, joinsNotNullableMap, authToken, cacheConfig, usedTables } = this;
    if (!session) {
      throw new Error("Cannot execute a query on a query builder. Please use a database instance instead.");
    }
    const { fields } = config;
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      const fieldsList = orderSelectedFields(fields);
      const query = session.prepareQuery(dialect.sqlToQuery(this.getSQL()), fieldsList, name, true, void 0, {
        type: "select",
        tables: [...usedTables]
      }, cacheConfig);
      query.joinsNotNullableMap = joinsNotNullableMap;
      return query.setToken(authToken);
    });
  }
  /**
   * Create a prepared statement for this query. This allows
   * the database to remember this query for the given session
   * and call it by name, rather than specifying the full query.
   *
   * {@link https://www.postgresql.org/docs/current/sql-prepare.html | Postgres prepare documentation}
   */
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(placeholderValues, this.authToken);
    });
  };
}
applyMixins(PgSelectBase, [QueryPromise]);
function createSetOperator(type, isAll) {
  return (leftSelect, rightSelect, ...restSelects) => {
    const setOperators = [rightSelect, ...restSelects].map((select) => ({
      type,
      isAll,
      rightSelect: select
    }));
    for (const setOperator of setOperators) {
      if (!haveSameKeys(leftSelect.getSelectedFields(), setOperator.rightSelect.getSelectedFields())) {
        throw new Error(
          "Set operator error (union / intersect / except): selected fields are not the same or are in a different order"
        );
      }
    }
    return leftSelect.addSetOperators(setOperators);
  };
}
const getPgSetOperators = () => ({
  union,
  unionAll,
  intersect,
  intersectAll,
  except,
  exceptAll
});
const union = createSetOperator("union", false);
const unionAll = createSetOperator("union", true);
const intersect = createSetOperator("intersect", false);
const intersectAll = createSetOperator("intersect", true);
const except = createSetOperator("except", false);
const exceptAll = createSetOperator("except", true);

class QueryBuilder {
  static [entityKind] = "PgQueryBuilder";
  dialect;
  dialectConfig;
  constructor(dialect) {
    this.dialect = is(dialect, PgDialect) ? dialect : void 0;
    this.dialectConfig = is(dialect, PgDialect) ? void 0 : dialect;
  }
  $with = (alias, selection) => {
    const queryBuilder = this;
    const as = (qb) => {
      if (typeof qb === "function") {
        qb = qb(queryBuilder);
      }
      return new Proxy(
        new WithSubquery(
          qb.getSQL(),
          selection ?? ("getSelectedFields" in qb ? qb.getSelectedFields() ?? {} : {}),
          alias,
          true
        ),
        new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
      );
    };
    return { as };
  };
  with(...queries) {
    const self = this;
    function select(fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: void 0,
        dialect: self.getDialect(),
        withList: queries
      });
    }
    function selectDistinct(fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: void 0,
        dialect: self.getDialect(),
        distinct: true
      });
    }
    function selectDistinctOn(on, fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: void 0,
        dialect: self.getDialect(),
        distinct: { on }
      });
    }
    return { select, selectDistinct, selectDistinctOn };
  }
  select(fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: void 0,
      dialect: this.getDialect()
    });
  }
  selectDistinct(fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: void 0,
      dialect: this.getDialect(),
      distinct: true
    });
  }
  selectDistinctOn(on, fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: void 0,
      dialect: this.getDialect(),
      distinct: { on }
    });
  }
  // Lazy load dialect to avoid circular dependency
  getDialect() {
    if (!this.dialect) {
      this.dialect = new PgDialect(this.dialectConfig);
    }
    return this.dialect;
  }
}

function extractUsedTable(table) {
  if (is(table, PgTable)) {
    return [table[Schema] ? `${table[Schema]}.${table[Table.Symbol.BaseName]}` : table[Table.Symbol.BaseName]];
  }
  if (is(table, Subquery)) {
    return table._.usedTables ?? [];
  }
  if (is(table, SQL)) {
    return table.usedTables ?? [];
  }
  return [];
}

class PgDeleteBase extends QueryPromise {
  constructor(table, session, dialect, withList) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { table, withList };
  }
  static [entityKind] = "PgDelete";
  config;
  cacheConfig;
  /**
   * Adds a `where` clause to the query.
   *
   * Calling this method will delete only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/delete}
   *
   * @param where the `where` clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be deleted.
   *
   * ```ts
   * // Delete all cars with green color
   * await db.delete(cars).where(eq(cars.color, 'green'));
   * // or
   * await db.delete(cars).where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Delete all BMW cars with a green color
   * await db.delete(cars).where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Delete all cars with the green or blue color
   * await db.delete(cars).where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    this.config.where = where;
    return this;
  }
  returning(fields = this.config.table[Table.Symbol.Columns]) {
    this.config.returningFields = fields;
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildDeleteQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(name) {
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      return this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()), this.config.returning, name, true, void 0, {
        type: "delete",
        tables: extractUsedTable(this.config.table)
      }, this.cacheConfig);
    });
  }
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(placeholderValues, this.authToken);
    });
  };
  /** @internal */
  getSelectedFields() {
    return this.config.returningFields ? new Proxy(
      this.config.returningFields,
      new SelectionProxyHandler({
        alias: getTableName(this.config.table),
        sqlAliasedBehavior: "alias",
        sqlBehavior: "error"
      })
    ) : void 0;
  }
  $dynamic() {
    return this;
  }
}

class PgInsertBuilder {
  constructor(table, session, dialect, withList, overridingSystemValue_) {
    this.table = table;
    this.session = session;
    this.dialect = dialect;
    this.withList = withList;
    this.overridingSystemValue_ = overridingSystemValue_;
  }
  static [entityKind] = "PgInsertBuilder";
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  overridingSystemValue() {
    this.overridingSystemValue_ = true;
    return this;
  }
  values(values) {
    values = Array.isArray(values) ? values : [values];
    if (values.length === 0) {
      throw new Error("values() must be called with at least one value");
    }
    const mappedValues = values.map((entry) => {
      const result = {};
      const cols = this.table[Table.Symbol.Columns];
      for (const colKey of Object.keys(entry)) {
        const colValue = entry[colKey];
        result[colKey] = is(colValue, SQL) ? colValue : new Param(colValue, cols[colKey]);
      }
      return result;
    });
    return new PgInsertBase(
      this.table,
      mappedValues,
      this.session,
      this.dialect,
      this.withList,
      false,
      this.overridingSystemValue_
    ).setToken(this.authToken);
  }
  select(selectQuery) {
    const select = typeof selectQuery === "function" ? selectQuery(new QueryBuilder()) : selectQuery;
    if (!is(select, SQL) && !haveSameKeys(this.table[Columns], select._.selectedFields)) {
      throw new Error(
        "Insert select error: selected fields are not the same or are in a different order compared to the table definition"
      );
    }
    return new PgInsertBase(this.table, select, this.session, this.dialect, this.withList, true);
  }
}
class PgInsertBase extends QueryPromise {
  constructor(table, values, session, dialect, withList, select, overridingSystemValue_) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { table, values, withList, select, overridingSystemValue_ };
  }
  static [entityKind] = "PgInsert";
  config;
  cacheConfig;
  returning(fields = this.config.table[Table.Symbol.Columns]) {
    this.config.returningFields = fields;
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /**
   * Adds an `on conflict do nothing` clause to the query.
   *
   * Calling this method simply avoids inserting a row as its alternative action.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert#on-conflict-do-nothing}
   *
   * @param config The `target` and `where` clauses.
   *
   * @example
   * ```ts
   * // Insert one row and cancel the insert if there's a conflict
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoNothing();
   *
   * // Explicitly specify conflict target
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoNothing({ target: cars.id });
   * ```
   */
  onConflictDoNothing(config = {}) {
    if (config.target === void 0) {
      this.config.onConflict = sql`do nothing`;
    } else {
      let targetColumn = "";
      targetColumn = Array.isArray(config.target) ? config.target.map((it) => this.dialect.escapeName(this.dialect.casing.getColumnCasing(it))).join(",") : this.dialect.escapeName(this.dialect.casing.getColumnCasing(config.target));
      const whereSql = config.where ? sql` where ${config.where}` : void 0;
      this.config.onConflict = sql`(${sql.raw(targetColumn)})${whereSql} do nothing`;
    }
    return this;
  }
  /**
   * Adds an `on conflict do update` clause to the query.
   *
   * Calling this method will update the existing row that conflicts with the row proposed for insertion as its alternative action.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert#upserts-and-conflicts}
   *
   * @param config The `target`, `set` and `where` clauses.
   *
   * @example
   * ```ts
   * // Update the row if there's a conflict
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoUpdate({
   *     target: cars.id,
   *     set: { brand: 'Porsche' }
   *   });
   *
   * // Upsert with 'where' clause
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoUpdate({
   *     target: cars.id,
   *     set: { brand: 'newBMW' },
   *     targetWhere: sql`${cars.createdAt} > '2023-01-01'::date`,
   *   });
   * ```
   */
  onConflictDoUpdate(config) {
    if (config.where && (config.targetWhere || config.setWhere)) {
      throw new Error(
        'You cannot use both "where" and "targetWhere"/"setWhere" at the same time - "where" is deprecated, use "targetWhere" or "setWhere" instead.'
      );
    }
    const whereSql = config.where ? sql` where ${config.where}` : void 0;
    const targetWhereSql = config.targetWhere ? sql` where ${config.targetWhere}` : void 0;
    const setWhereSql = config.setWhere ? sql` where ${config.setWhere}` : void 0;
    const setSql = this.dialect.buildUpdateSet(this.config.table, mapUpdateSet(this.config.table, config.set));
    let targetColumn = "";
    targetColumn = Array.isArray(config.target) ? config.target.map((it) => this.dialect.escapeName(this.dialect.casing.getColumnCasing(it))).join(",") : this.dialect.escapeName(this.dialect.casing.getColumnCasing(config.target));
    this.config.onConflict = sql`(${sql.raw(targetColumn)})${targetWhereSql} do update set ${setSql}${whereSql}${setWhereSql}`;
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildInsertQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(name) {
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      return this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()), this.config.returning, name, true, void 0, {
        type: "insert",
        tables: extractUsedTable(this.config.table)
      }, this.cacheConfig);
    });
  }
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(placeholderValues, this.authToken);
    });
  };
  /** @internal */
  getSelectedFields() {
    return this.config.returningFields ? new Proxy(
      this.config.returningFields,
      new SelectionProxyHandler({
        alias: getTableName(this.config.table),
        sqlAliasedBehavior: "alias",
        sqlBehavior: "error"
      })
    ) : void 0;
  }
  $dynamic() {
    return this;
  }
}

class PgRefreshMaterializedView extends QueryPromise {
  constructor(view, session, dialect) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { view };
  }
  static [entityKind] = "PgRefreshMaterializedView";
  config;
  concurrently() {
    if (this.config.withNoData !== void 0) {
      throw new Error("Cannot use concurrently and withNoData together");
    }
    this.config.concurrently = true;
    return this;
  }
  withNoData() {
    if (this.config.concurrently !== void 0) {
      throw new Error("Cannot use concurrently and withNoData together");
    }
    this.config.withNoData = true;
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildRefreshMaterializedViewQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(name) {
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      return this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()), void 0, name, true);
    });
  }
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(placeholderValues, this.authToken);
    });
  };
}

class PgUpdateBuilder {
  constructor(table, session, dialect, withList) {
    this.table = table;
    this.session = session;
    this.dialect = dialect;
    this.withList = withList;
  }
  static [entityKind] = "PgUpdateBuilder";
  authToken;
  setToken(token) {
    this.authToken = token;
    return this;
  }
  set(values) {
    return new PgUpdateBase(
      this.table,
      mapUpdateSet(this.table, values),
      this.session,
      this.dialect,
      this.withList
    ).setToken(this.authToken);
  }
}
class PgUpdateBase extends QueryPromise {
  constructor(table, set, session, dialect, withList) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { set, table, withList, joins: [] };
    this.tableName = getTableLikeName(table);
    this.joinsNotNullableMap = typeof this.tableName === "string" ? { [this.tableName]: true } : {};
  }
  static [entityKind] = "PgUpdate";
  config;
  tableName;
  joinsNotNullableMap;
  cacheConfig;
  from(source) {
    const src = source;
    const tableName = getTableLikeName(src);
    if (typeof tableName === "string") {
      this.joinsNotNullableMap[tableName] = true;
    }
    this.config.from = src;
    return this;
  }
  getTableLikeFields(table) {
    if (is(table, PgTable)) {
      return table[Table.Symbol.Columns];
    } else if (is(table, Subquery)) {
      return table._.selectedFields;
    }
    return table[ViewBaseConfig].selectedFields;
  }
  createJoin(joinType) {
    return (table, on) => {
      const tableName = getTableLikeName(table);
      if (typeof tableName === "string" && this.config.joins.some((join) => join.alias === tableName)) {
        throw new Error(`Alias "${tableName}" is already used in this query`);
      }
      if (typeof on === "function") {
        const from = this.config.from && !is(this.config.from, SQL) ? this.getTableLikeFields(this.config.from) : void 0;
        on = on(
          new Proxy(
            this.config.table[Table.Symbol.Columns],
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          ),
          from && new Proxy(
            from,
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          )
        );
      }
      this.config.joins.push({ on, table, joinType, alias: tableName });
      if (typeof tableName === "string") {
        switch (joinType) {
          case "left": {
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
          case "right": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "inner": {
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "full": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
        }
      }
      return this;
    };
  }
  leftJoin = this.createJoin("left");
  rightJoin = this.createJoin("right");
  innerJoin = this.createJoin("inner");
  fullJoin = this.createJoin("full");
  /**
   * Adds a 'where' clause to the query.
   *
   * Calling this method will update only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/update}
   *
   * @param where the 'where' clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be updated.
   *
   * ```ts
   * // Update all cars with green color
   * await db.update(cars).set({ color: 'red' })
   *   .where(eq(cars.color, 'green'));
   * // or
   * await db.update(cars).set({ color: 'red' })
   *   .where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Update all BMW cars with a green color
   * await db.update(cars).set({ color: 'red' })
   *   .where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Update all cars with the green or blue color
   * await db.update(cars).set({ color: 'red' })
   *   .where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    this.config.where = where;
    return this;
  }
  returning(fields) {
    if (!fields) {
      fields = Object.assign({}, this.config.table[Table.Symbol.Columns]);
      if (this.config.from) {
        const tableName = getTableLikeName(this.config.from);
        if (typeof tableName === "string" && this.config.from && !is(this.config.from, SQL)) {
          const fromFields = this.getTableLikeFields(this.config.from);
          fields[tableName] = fromFields;
        }
        for (const join of this.config.joins) {
          const tableName2 = getTableLikeName(join.table);
          if (typeof tableName2 === "string" && !is(join.table, SQL)) {
            const fromFields = this.getTableLikeFields(join.table);
            fields[tableName2] = fromFields;
          }
        }
      }
    }
    this.config.returningFields = fields;
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildUpdateQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(name) {
    const query = this.session.prepareQuery(this.dialect.sqlToQuery(this.getSQL()), this.config.returning, name, true, void 0, {
      type: "insert",
      tables: extractUsedTable(this.config.table)
    }, this.cacheConfig);
    query.joinsNotNullableMap = this.joinsNotNullableMap;
    return query;
  }
  prepare(name) {
    return this._prepare(name);
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute = (placeholderValues) => {
    return this._prepare().execute(placeholderValues, this.authToken);
  };
  /** @internal */
  getSelectedFields() {
    return this.config.returningFields ? new Proxy(
      this.config.returningFields,
      new SelectionProxyHandler({
        alias: getTableName(this.config.table),
        sqlAliasedBehavior: "alias",
        sqlBehavior: "error"
      })
    ) : void 0;
  }
  $dynamic() {
    return this;
  }
}

class PgCountBuilder extends SQL {
  constructor(params) {
    super(PgCountBuilder.buildEmbeddedCount(params.source, params.filters).queryChunks);
    this.params = params;
    this.mapWith(Number);
    this.session = params.session;
    this.sql = PgCountBuilder.buildCount(
      params.source,
      params.filters
    );
  }
  sql;
  token;
  static [entityKind] = "PgCountBuilder";
  [Symbol.toStringTag] = "PgCountBuilder";
  session;
  static buildEmbeddedCount(source, filters) {
    return sql`(select count(*) from ${source}${sql.raw(" where ").if(filters)}${filters})`;
  }
  static buildCount(source, filters) {
    return sql`select count(*) as count from ${source}${sql.raw(" where ").if(filters)}${filters};`;
  }
  /** @intrnal */
  setToken(token) {
    this.token = token;
    return this;
  }
  then(onfulfilled, onrejected) {
    return Promise.resolve(this.session.count(this.sql, this.token)).then(
      onfulfilled,
      onrejected
    );
  }
  catch(onRejected) {
    return this.then(void 0, onRejected);
  }
  finally(onFinally) {
    return this.then(
      (value) => {
        onFinally?.();
        return value;
      },
      (reason) => {
        onFinally?.();
        throw reason;
      }
    );
  }
}

class RelationalQueryBuilder {
  constructor(fullSchema, schema, tableNamesMap, table, tableConfig, dialect, session) {
    this.fullSchema = fullSchema;
    this.schema = schema;
    this.tableNamesMap = tableNamesMap;
    this.table = table;
    this.tableConfig = tableConfig;
    this.dialect = dialect;
    this.session = session;
  }
  static [entityKind] = "PgRelationalQueryBuilder";
  findMany(config) {
    return new PgRelationalQuery(
      this.fullSchema,
      this.schema,
      this.tableNamesMap,
      this.table,
      this.tableConfig,
      this.dialect,
      this.session,
      config ? config : {},
      "many"
    );
  }
  findFirst(config) {
    return new PgRelationalQuery(
      this.fullSchema,
      this.schema,
      this.tableNamesMap,
      this.table,
      this.tableConfig,
      this.dialect,
      this.session,
      config ? { ...config, limit: 1 } : { limit: 1 },
      "first"
    );
  }
}
class PgRelationalQuery extends QueryPromise {
  constructor(fullSchema, schema, tableNamesMap, table, tableConfig, dialect, session, config, mode) {
    super();
    this.fullSchema = fullSchema;
    this.schema = schema;
    this.tableNamesMap = tableNamesMap;
    this.table = table;
    this.tableConfig = tableConfig;
    this.dialect = dialect;
    this.session = session;
    this.config = config;
    this.mode = mode;
  }
  static [entityKind] = "PgRelationalQuery";
  /** @internal */
  _prepare(name) {
    return tracer.startActiveSpan("drizzle.prepareQuery", () => {
      const { query, builtQuery } = this._toSQL();
      return this.session.prepareQuery(
        builtQuery,
        void 0,
        name,
        true,
        (rawRows, mapColumnValue) => {
          const rows = rawRows.map(
            (row) => mapRelationalRow(this.schema, this.tableConfig, row, query.selection, mapColumnValue)
          );
          if (this.mode === "first") {
            return rows[0];
          }
          return rows;
        }
      );
    });
  }
  prepare(name) {
    return this._prepare(name);
  }
  _getQuery() {
    return this.dialect.buildRelationalQueryWithoutPK({
      fullSchema: this.fullSchema,
      schema: this.schema,
      tableNamesMap: this.tableNamesMap,
      table: this.table,
      tableConfig: this.tableConfig,
      queryConfig: this.config,
      tableAlias: this.tableConfig.tsName
    });
  }
  /** @internal */
  getSQL() {
    return this._getQuery().sql;
  }
  _toSQL() {
    const query = this._getQuery();
    const builtQuery = this.dialect.sqlToQuery(query.sql);
    return { query, builtQuery };
  }
  toSQL() {
    return this._toSQL().builtQuery;
  }
  authToken;
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  execute() {
    return tracer.startActiveSpan("drizzle.operation", () => {
      return this._prepare().execute(void 0, this.authToken);
    });
  }
}

class PgRaw extends QueryPromise {
  constructor(execute, sql, query, mapBatchResult) {
    super();
    this.execute = execute;
    this.sql = sql;
    this.query = query;
    this.mapBatchResult = mapBatchResult;
  }
  static [entityKind] = "PgRaw";
  /** @internal */
  getSQL() {
    return this.sql;
  }
  getQuery() {
    return this.query;
  }
  mapResult(result, isFromBatch) {
    return isFromBatch ? this.mapBatchResult(result) : result;
  }
  _prepare() {
    return this;
  }
  /** @internal */
  isResponseInArrayMode() {
    return false;
  }
}

class PgDatabase {
  constructor(dialect, session, schema) {
    this.dialect = dialect;
    this.session = session;
    this._ = schema ? {
      schema: schema.schema,
      fullSchema: schema.fullSchema,
      tableNamesMap: schema.tableNamesMap,
      session
    } : {
      schema: void 0,
      fullSchema: {},
      tableNamesMap: {},
      session
    };
    this.query = {};
    if (this._.schema) {
      for (const [tableName, columns] of Object.entries(this._.schema)) {
        this.query[tableName] = new RelationalQueryBuilder(
          schema.fullSchema,
          this._.schema,
          this._.tableNamesMap,
          schema.fullSchema[tableName],
          columns,
          dialect,
          session
        );
      }
    }
    this.$cache = { invalidate: async (_params) => {
    } };
  }
  static [entityKind] = "PgDatabase";
  query;
  /**
   * Creates a subquery that defines a temporary named result set as a CTE.
   *
   * It is useful for breaking down complex queries into simpler parts and for reusing the result set in subsequent parts of the query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#with-clause}
   *
   * @param alias The alias for the subquery.
   *
   * Failure to provide an alias will result in a DrizzleTypeError, preventing the subquery from being referenced in other queries.
   *
   * @example
   *
   * ```ts
   * // Create a subquery with alias 'sq' and use it in the select query
   * const sq = db.$with('sq').as(db.select().from(users).where(eq(users.id, 42)));
   *
   * const result = await db.with(sq).select().from(sq);
   * ```
   *
   * To select arbitrary SQL values as fields in a CTE and reference them in other CTEs or in the main query, you need to add aliases to them:
   *
   * ```ts
   * // Select an arbitrary SQL value as a field in a CTE and reference it in the main query
   * const sq = db.$with('sq').as(db.select({
   *   name: sql<string>`upper(${users.name})`.as('name'),
   * })
   * .from(users));
   *
   * const result = await db.with(sq).select({ name: sq.name }).from(sq);
   * ```
   */
  $with = (alias, selection) => {
    const self = this;
    const as = (qb) => {
      if (typeof qb === "function") {
        qb = qb(new QueryBuilder(self.dialect));
      }
      return new Proxy(
        new WithSubquery(
          qb.getSQL(),
          selection ?? ("getSelectedFields" in qb ? qb.getSelectedFields() ?? {} : {}),
          alias,
          true
        ),
        new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
      );
    };
    return { as };
  };
  $count(source, filters) {
    return new PgCountBuilder({ source, filters, session: this.session });
  }
  $cache;
  /**
   * Incorporates a previously defined CTE (using `$with`) into the main query.
   *
   * This method allows the main query to reference a temporary named result set.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#with-clause}
   *
   * @param queries The CTEs to incorporate into the main query.
   *
   * @example
   *
   * ```ts
   * // Define a subquery 'sq' as a CTE using $with
   * const sq = db.$with('sq').as(db.select().from(users).where(eq(users.id, 42)));
   *
   * // Incorporate the CTE 'sq' into the main query and select from it
   * const result = await db.with(sq).select().from(sq);
   * ```
   */
  with(...queries) {
    const self = this;
    function select(fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: self.session,
        dialect: self.dialect,
        withList: queries
      });
    }
    function selectDistinct(fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: self.session,
        dialect: self.dialect,
        withList: queries,
        distinct: true
      });
    }
    function selectDistinctOn(on, fields) {
      return new PgSelectBuilder({
        fields: fields ?? void 0,
        session: self.session,
        dialect: self.dialect,
        withList: queries,
        distinct: { on }
      });
    }
    function update(table) {
      return new PgUpdateBuilder(table, self.session, self.dialect, queries);
    }
    function insert(table) {
      return new PgInsertBuilder(table, self.session, self.dialect, queries);
    }
    function delete_(table) {
      return new PgDeleteBase(table, self.session, self.dialect, queries);
    }
    return { select, selectDistinct, selectDistinctOn, update, insert, delete: delete_ };
  }
  select(fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: this.session,
      dialect: this.dialect
    });
  }
  selectDistinct(fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: this.session,
      dialect: this.dialect,
      distinct: true
    });
  }
  selectDistinctOn(on, fields) {
    return new PgSelectBuilder({
      fields: fields ?? void 0,
      session: this.session,
      dialect: this.dialect,
      distinct: { on }
    });
  }
  /**
   * Creates an update query.
   *
   * Calling this method without `.where()` clause will update all rows in a table. The `.where()` clause specifies which rows should be updated.
   *
   * Use `.set()` method to specify which values to update.
   *
   * See docs: {@link https://orm.drizzle.team/docs/update}
   *
   * @param table The table to update.
   *
   * @example
   *
   * ```ts
   * // Update all rows in the 'cars' table
   * await db.update(cars).set({ color: 'red' });
   *
   * // Update rows with filters and conditions
   * await db.update(cars).set({ color: 'red' }).where(eq(cars.brand, 'BMW'));
   *
   * // Update with returning clause
   * const updatedCar: Car[] = await db.update(cars)
   *   .set({ color: 'red' })
   *   .where(eq(cars.id, 1))
   *   .returning();
   * ```
   */
  update(table) {
    return new PgUpdateBuilder(table, this.session, this.dialect);
  }
  /**
   * Creates an insert query.
   *
   * Calling this method will create new rows in a table. Use `.values()` method to specify which values to insert.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert}
   *
   * @param table The table to insert into.
   *
   * @example
   *
   * ```ts
   * // Insert one row
   * await db.insert(cars).values({ brand: 'BMW' });
   *
   * // Insert multiple rows
   * await db.insert(cars).values([{ brand: 'BMW' }, { brand: 'Porsche' }]);
   *
   * // Insert with returning clause
   * const insertedCar: Car[] = await db.insert(cars)
   *   .values({ brand: 'BMW' })
   *   .returning();
   * ```
   */
  insert(table) {
    return new PgInsertBuilder(table, this.session, this.dialect);
  }
  /**
   * Creates a delete query.
   *
   * Calling this method without `.where()` clause will delete all rows in a table. The `.where()` clause specifies which rows should be deleted.
   *
   * See docs: {@link https://orm.drizzle.team/docs/delete}
   *
   * @param table The table to delete from.
   *
   * @example
   *
   * ```ts
   * // Delete all rows in the 'cars' table
   * await db.delete(cars);
   *
   * // Delete rows with filters and conditions
   * await db.delete(cars).where(eq(cars.color, 'green'));
   *
   * // Delete with returning clause
   * const deletedCar: Car[] = await db.delete(cars)
   *   .where(eq(cars.id, 1))
   *   .returning();
   * ```
   */
  delete(table) {
    return new PgDeleteBase(table, this.session, this.dialect);
  }
  refreshMaterializedView(view) {
    return new PgRefreshMaterializedView(view, this.session, this.dialect);
  }
  authToken;
  execute(query) {
    const sequel = typeof query === "string" ? sql.raw(query) : query.getSQL();
    const builtQuery = this.dialect.sqlToQuery(sequel);
    const prepared = this.session.prepareQuery(
      builtQuery,
      void 0,
      void 0,
      false
    );
    return new PgRaw(
      () => prepared.execute(void 0, this.authToken),
      sequel,
      builtQuery,
      (result) => prepared.mapResult(result, true)
    );
  }
  transaction(transaction, config) {
    return this.session.transaction(transaction, config);
  }
}

class Cache {
  static [entityKind] = "Cache";
}
class NoopCache extends Cache {
  strategy() {
    return "all";
  }
  static [entityKind] = "NoopCache";
  async get(_key) {
    return void 0;
  }
  async put(_hashedQuery, _response, _tables, _config) {
  }
  async onMutate(_params) {
  }
}
async function hashQuery(sql, params) {
  const dataToHash = `${sql}-${JSON.stringify(params)}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(dataToHash);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = [...new Uint8Array(hashBuffer)];
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return hashHex;
}

function alias(table, alias2) {
  return new Proxy(table, new TableAliasProxyHandler(alias2, false));
}

class PgPreparedQuery {
  constructor(query, cache, queryMetadata, cacheConfig) {
    this.query = query;
    this.cache = cache;
    this.queryMetadata = queryMetadata;
    this.cacheConfig = cacheConfig;
    if (cache && cache.strategy() === "all" && cacheConfig === void 0) {
      this.cacheConfig = { enable: true, autoInvalidate: true };
    }
    if (!this.cacheConfig?.enable) {
      this.cacheConfig = void 0;
    }
  }
  authToken;
  getQuery() {
    return this.query;
  }
  mapResult(response, _isFromBatch) {
    return response;
  }
  /** @internal */
  setToken(token) {
    this.authToken = token;
    return this;
  }
  static [entityKind] = "PgPreparedQuery";
  /** @internal */
  joinsNotNullableMap;
  /** @internal */
  async queryWithCache(queryString, params, query) {
    if (this.cache === void 0 || is(this.cache, NoopCache) || this.queryMetadata === void 0) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (this.cacheConfig && !this.cacheConfig.enable) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if ((this.queryMetadata.type === "insert" || this.queryMetadata.type === "update" || this.queryMetadata.type === "delete") && this.queryMetadata.tables.length > 0) {
      try {
        const [res] = await Promise.all([
          query(),
          this.cache.onMutate({ tables: this.queryMetadata.tables })
        ]);
        return res;
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (!this.cacheConfig) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (this.queryMetadata.type === "select") {
      const fromCache = await this.cache.get(
        this.cacheConfig.tag ?? (await hashQuery(queryString, params)),
        this.queryMetadata.tables,
        this.cacheConfig.tag !== void 0,
        this.cacheConfig.autoInvalidate
      );
      if (fromCache === void 0) {
        let result;
        try {
          result = await query();
        } catch (e) {
          throw new DrizzleQueryError(queryString, params, e);
        }
        await this.cache.put(
          this.cacheConfig.tag ?? (await hashQuery(queryString, params)),
          result,
          // make sure we send tables that were used in a query only if user wants to invalidate it on each write
          this.cacheConfig.autoInvalidate ? this.queryMetadata.tables : [],
          this.cacheConfig.tag !== void 0,
          this.cacheConfig.config
        );
        return result;
      }
      return fromCache;
    }
    try {
      return await query();
    } catch (e) {
      throw new DrizzleQueryError(queryString, params, e);
    }
  }
}
class PgSession {
  constructor(dialect) {
    this.dialect = dialect;
  }
  static [entityKind] = "PgSession";
  /** @internal */
  execute(query, token) {
    return tracer.startActiveSpan("drizzle.operation", () => {
      const prepared = tracer.startActiveSpan("drizzle.prepareQuery", () => {
        return this.prepareQuery(
          this.dialect.sqlToQuery(query),
          void 0,
          void 0,
          false
        );
      });
      return prepared.setToken(token).execute(void 0, token);
    });
  }
  all(query) {
    return this.prepareQuery(
      this.dialect.sqlToQuery(query),
      void 0,
      void 0,
      false
    ).all();
  }
  /** @internal */
  async count(sql2, token) {
    const res = await this.execute(sql2, token);
    return Number(
      res[0]["count"]
    );
  }
}
class PgTransaction extends PgDatabase {
  constructor(dialect, session, schema, nestedIndex = 0) {
    super(dialect, session, schema);
    this.schema = schema;
    this.nestedIndex = nestedIndex;
  }
  static [entityKind] = "PgTransaction";
  rollback() {
    throw new TransactionRollbackError();
  }
  /** @internal */
  getTransactionConfigSQL(config) {
    const chunks = [];
    if (config.isolationLevel) {
      chunks.push(`isolation level ${config.isolationLevel}`);
    }
    if (config.accessMode) {
      chunks.push(config.accessMode);
    }
    if (typeof config.deferrable === "boolean") {
      chunks.push(config.deferrable ? "deferrable" : "not deferrable");
    }
    return sql.raw(chunks.join(" "));
  }
  setTransaction(config) {
    return this.session.execute(sql`set transaction ${this.getTransactionConfigSQL(config)}`);
  }
}

class PostgresJsPreparedQuery extends PgPreparedQuery {
  constructor(client, queryString, params, logger, cache, queryMetadata, cacheConfig, fields, _isResponseInArrayMode, customResultMapper) {
    super({ sql: queryString, params }, cache, queryMetadata, cacheConfig);
    this.client = client;
    this.queryString = queryString;
    this.params = params;
    this.logger = logger;
    this.fields = fields;
    this._isResponseInArrayMode = _isResponseInArrayMode;
    this.customResultMapper = customResultMapper;
  }
  static [entityKind] = "PostgresJsPreparedQuery";
  async execute(placeholderValues = {}) {
    return tracer.startActiveSpan("drizzle.execute", async (span) => {
      const params = fillPlaceholders(this.params, placeholderValues);
      span?.setAttributes({
        "drizzle.query.text": this.queryString,
        "drizzle.query.params": JSON.stringify(params)
      });
      this.logger.logQuery(this.queryString, params);
      const { fields, queryString: query, client, joinsNotNullableMap, customResultMapper } = this;
      if (!fields && !customResultMapper) {
        return tracer.startActiveSpan("drizzle.driver.execute", () => {
          return this.queryWithCache(query, params, async () => {
            return await client.unsafe(query, params);
          });
        });
      }
      const rows = await tracer.startActiveSpan("drizzle.driver.execute", () => {
        span?.setAttributes({
          "drizzle.query.text": query,
          "drizzle.query.params": JSON.stringify(params)
        });
        return this.queryWithCache(query, params, async () => {
          return await client.unsafe(query, params).values();
        });
      });
      return tracer.startActiveSpan("drizzle.mapResponse", () => {
        return customResultMapper ? customResultMapper(rows) : rows.map((row) => mapResultRow(fields, row, joinsNotNullableMap));
      });
    });
  }
  all(placeholderValues = {}) {
    return tracer.startActiveSpan("drizzle.execute", async (span) => {
      const params = fillPlaceholders(this.params, placeholderValues);
      span?.setAttributes({
        "drizzle.query.text": this.queryString,
        "drizzle.query.params": JSON.stringify(params)
      });
      this.logger.logQuery(this.queryString, params);
      return tracer.startActiveSpan("drizzle.driver.execute", () => {
        span?.setAttributes({
          "drizzle.query.text": this.queryString,
          "drizzle.query.params": JSON.stringify(params)
        });
        return this.queryWithCache(this.queryString, params, async () => {
          return this.client.unsafe(this.queryString, params);
        });
      });
    });
  }
  /** @internal */
  isResponseInArrayMode() {
    return this._isResponseInArrayMode;
  }
}
class PostgresJsSession extends PgSession {
  constructor(client, dialect, schema, options = {}) {
    super(dialect);
    this.client = client;
    this.schema = schema;
    this.options = options;
    this.logger = options.logger ?? new NoopLogger();
    this.cache = options.cache ?? new NoopCache();
  }
  static [entityKind] = "PostgresJsSession";
  logger;
  cache;
  prepareQuery(query, fields, name, isResponseInArrayMode, customResultMapper, queryMetadata, cacheConfig) {
    return new PostgresJsPreparedQuery(
      this.client,
      query.sql,
      query.params,
      this.logger,
      this.cache,
      queryMetadata,
      cacheConfig,
      fields,
      isResponseInArrayMode,
      customResultMapper
    );
  }
  query(query, params) {
    this.logger.logQuery(query, params);
    return this.client.unsafe(query, params).values();
  }
  queryObjects(query, params) {
    return this.client.unsafe(query, params);
  }
  transaction(transaction, config) {
    return this.client.begin(async (client) => {
      const session = new PostgresJsSession(
        client,
        this.dialect,
        this.schema,
        this.options
      );
      const tx = new PostgresJsTransaction(this.dialect, session, this.schema);
      if (config) {
        await tx.setTransaction(config);
      }
      return transaction(tx);
    });
  }
}
class PostgresJsTransaction extends PgTransaction {
  constructor(dialect, session, schema, nestedIndex = 0) {
    super(dialect, session, schema, nestedIndex);
    this.session = session;
  }
  static [entityKind] = "PostgresJsTransaction";
  transaction(transaction) {
    return this.session.client.savepoint((client) => {
      const session = new PostgresJsSession(
        client,
        this.dialect,
        this.schema,
        this.session.options
      );
      const tx = new PostgresJsTransaction(this.dialect, session, this.schema);
      return transaction(tx);
    });
  }
}

class PostgresJsDatabase extends PgDatabase {
  static [entityKind] = "PostgresJsDatabase";
}
function construct(client, config = {}) {
  const transparentParser = (val) => val;
  for (const type of ["1184", "1082", "1083", "1114", "1182", "1185", "1115", "1231"]) {
    client.options.parsers[type] = transparentParser;
    client.options.serializers[type] = transparentParser;
  }
  client.options.serializers["114"] = transparentParser;
  client.options.serializers["3802"] = transparentParser;
  const dialect = new PgDialect({ casing: config.casing });
  let logger;
  if (config.logger === true) {
    logger = new DefaultLogger();
  } else if (config.logger !== false) {
    logger = config.logger;
  }
  let schema;
  if (config.schema) {
    const tablesConfig = extractTablesRelationalConfig(
      config.schema,
      createTableRelationsHelpers
    );
    schema = {
      fullSchema: config.schema,
      schema: tablesConfig.tables,
      tableNamesMap: tablesConfig.tableNamesMap
    };
  }
  const session = new PostgresJsSession(client, dialect, schema, { logger, cache: config.cache });
  const db = new PostgresJsDatabase(dialect, session, schema);
  db.$client = client;
  db.$cache = config.cache;
  if (db.$cache) {
    db.$cache["invalidate"] = config.cache?.onMutate;
  }
  return db;
}
function drizzle(...params) {
  if (typeof params[0] === "string") {
    const instance = Postgres(params[0]);
    return construct(instance, params[1]);
  }
  if (isConfig(params[0])) {
    const { connection, client, ...drizzleConfig } = params[0];
    if (client) return construct(client, drizzleConfig);
    if (typeof connection === "object" && connection.url !== void 0) {
      const { url, ...config } = connection;
      const instance2 = Postgres(url, config);
      return construct(instance2, drizzleConfig);
    }
    const instance = Postgres(connection);
    return construct(instance, drizzleConfig);
  }
  return construct(params[0], params[1]);
}
((drizzle2) => {
  function mock(config) {
    return construct({
      options: {
        parsers: {},
        serializers: {}
      }
    }, config);
  }
  drizzle2.mock = mock;
})(drizzle || (drizzle = {}));

//#region src/lib/server/db/schema.ts
var timestampColumns = {
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow()
};
/**
* @deprecated Legacy unversioned cached_repository* tables. Retained temporarily
* to keep migrations non-destructive while server_config_* serves all config data.
*/
pgTable("cached_repository", {
	createdAt: timestampColumns.createdAt,
	id: serial().primaryKey(),
	json: jsonb().default({}),
	submitterId: integer().notNull()
}, (table) => [index("created_at_index").on(table.createdAt)]);
pgTable("cached_repository_float_constant", {
	createdAt: timestampColumns.createdAt,
	key: varchar("key", { length: 255 }).primaryKey(),
	value: doublePrecision("value").notNull()
});
pgTable("cached_repository_system_configuration", {
	createdAt: timestampColumns.createdAt,
	key: varchar("key", { length: 255 }).primaryKey(),
	value: text("value").notNull()
});
pgTable("cached_repository_text", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	key: varchar("key", { length: 255 }).notNull(),
	en: text("en").notNull()
});
pgTable("cached_repository_skill_config", {
	createdAt: timestampColumns.createdAt,
	activationId: integer("activation_id").primaryKey(),
	name: varchar("name", { length: 255 }).notNull(),
	nameTextId: integer("name_text_id").notNull(),
	cooldownTime: doublePrecision("cooldown_time").notNull(),
	context: varchar("context", { length: 255 }).notNull(),
	range: varchar("range", { length: 255 }).notNull(),
	type: varchar("type", { length: 255 }).notNull(),
	descriptionTextId: integer("description_text_id").notNull(),
	public: boolean("public").notNull(),
	coopOnly: boolean("coop_only").notNull(),
	defaultUnlocked: boolean("default_unlocked").notNull(),
	goldenAssetId: integer("golden_asset_id").notNull(),
	specialAbilityId: integer("special_ability_id")
});
pgTable("cached_repository_skill_effect", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	activationId: integer("activation_id").notNull(),
	unlockLevel: integer("unlock_level").notNull(),
	type: varchar("type", { length: 255 }).notNull(),
	duration: doublePrecision("duration").notNull(),
	strength: doublePrecision("strength").notNull(),
	scale: doublePrecision("scale").notNull()
});
pgTable("cached_repository_skill_effect_descriptor", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	type: varchar("type", { length: 255 }).notNull(),
	context: text("context").notNull(),
	mixedFormatString: text("mixed_format_string").notNull(),
	durationFormatString: text("duration_format_string").notNull(),
	strengthFormatString: text("strength_format_string").notNull()
});
pgTable("cached_repository_special_ability", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	activationId: integer("activation_id").notNull(),
	className: varchar("class_name", { length: 255 }).notNull(),
	cooldownTime: integer("cooldown_time").notNull(),
	duration: integer("duration").notNull(),
	shipwideDisplay: boolean("shipwide_display").notNull()
});
pgTable("cached_repository_special_ability_param", {
	createdAt: timestampColumns.createdAt,
	id: serial("id").primaryKey(),
	specialAbilityId: integer("special_ability_id").notNull(),
	key: varchar("key", { length: 255 }).notNull(),
	value: varchar("value", { length: 255 }).notNull()
});
pgTable("cached_repository_item", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey()
});
pgTable("cached_repository_difficulty_level", {
	createdAt: timestampColumns.createdAt,
	id: integer("id").primaryKey(),
	name: varchar("name", { length: 255 }).notNull(),
	public: boolean("public").notNull(),
	levelLowerBound: integer("level_lower_bound").notNull(),
	levelUpperBound: integer("level_upper_bound").notNull(),
	worldScoreModifier: doublePrecision("world_score_modifier").notNull(),
	enemyBudgetScale: doublePrecision("enemy_budge_scale").notNull()
});
pgTable("cached_repository_difficulty_level_modifier", {
	createdAt: timestampColumns.createdAt,
	difficultyLevelId: integer("difficulty_level_id").notNull(),
	id: integer("id").primaryKey(),
	team: varchar("team", { length: 25 }).notNull(),
	affectsUnits: varchar("affects_units", { length: 255 }).notNull(),
	effect: varchar("effect", { length: 255 }).notNull(),
	strength: doublePrecision("strength").notNull()
});
var clan = pgTable("clan", {
	...timestampColumns,
	id: integer("id").primaryKey(),
	name: varchar("name", { length: 100 }).notNull(),
	tag: varchar("tag", { length: 4 }).notNull(),
	quote: text("quote"),
	message1: text("message1"),
	message2: text("message2"),
	message3: text("message3"),
	xp: integer("xp").notNull(),
	commendations: integer("commendations").notNull(),
	memberCount: integer("member_count").notNull(),
	submitterId: integer()
}, (table) => [index("clan_commendations_idx").on(table.commendations.desc(), table.id.asc()), index("clan_member_count_idx").on(table.memberCount.desc(), table.id.asc())]);
var player = pgTable("player", {
	...timestampColumns,
	id: integer("id").primaryKey(),
	name: varchar("name", { length: 32 }).notNull(),
	lastOnline: timestamp("last_online", { withTimezone: true }).notNull(),
	lastKnownClass: integer("last_known_class").notNull(),
	clanRole: integer("clan_role").notNull(),
	profilePicture: integer("profile_picture").notNull(),
	clanId: integer("clan_id").notNull(),
	titleId: integer("title_id").notNull(),
	title: varchar("title", { length: 32 }).notNull(),
	description: varchar("description", { length: 64 }),
	joinDate: timestamp("join_date", { withTimezone: true }).notNull(),
	skirmishMatches: integer("skirmish_matches").notNull(),
	allianceMatches: integer("alliance_matches").notNull(),
	matchCompletionRate: real("match_completion_rate").notNull(),
	factionId: integer("faction_id").notNull(),
	ranks: jsonb("ranks").notNull(),
	ranksTotal: integer("ranks_total").generatedAlwaysAs(() => sql`COALESCE((${player.ranks}->>'Pilot')::int, 0) + COALESCE((${player.ranks}->>'Gunner')::int, 0) + COALESCE((${player.ranks}->>'Engineer')::int, 0)`).notNull(),
	playedTime: jsonb("played_time").notNull(),
	playedTimeTotal: integer("played_time_total").generatedAlwaysAs(() => sql`COALESCE((${player.playedTime}->>'Pilot')::int, 0) + COALESCE((${player.playedTime}->>'Gunner')::int, 0) + COALESCE((${player.playedTime}->>'Engineer')::int, 0)`).notNull(),
	badges: jsonb("badges").notNull(),
	achievements: jsonb("achievements").notNull(),
	appearance: jsonb("appearance").notNull(),
	submitterId: integer()
}, (table) => [
	index("nameIndex").on(table.name),
	index("clanIndex").on(table.clanId),
	index("player_played_time_total_idx").on(table.playedTimeTotal.desc(), table.id.asc()),
	index("player_ranks_total_idx").on(table.ranksTotal.desc(), table.id.asc()),
	index("player_last_online_idx").on(table.lastOnline.desc(), table.id.asc())
]);
var factionLeader = pgTable("faction_leader", {
	...timestampColumns,
	id: serial("id").primaryKey(),
	submissionId: integer("submission_id").notNull(),
	factionId: integer("faction_id").notNull(),
	rank: integer("rank").notNull(),
	userId: integer("user_id").notNull(),
	userName: varchar("user_name", { length: 32 }).notNull(),
	efforts: integer("efforts").notNull(),
	submitterId: integer()
}, (table) => [index("fl_submission_faction_rank_idx").on(table.submissionId.desc(), table.factionId.asc(), table.rank.asc()), index("fl_user_created_idx").on(table.userId.asc(), table.createdAt.desc())]);
var territoryState = pgTable("territory_state", {
	...timestampColumns,
	id: serial().primaryKey(),
	submissionId: integer().notNull(),
	territoryId: integer().notNull(),
	factionId: integer().notNull(),
	allianceId: integer().notNull(),
	submitterId: integer()
}, (table) => [index("ts_submission_idx").on(table.submissionId.desc()), index("ts_created_at_idx").on(table.createdAt.asc())]);
var territoryConflict = pgTable("territory_conflict", {
	...timestampColumns,
	id: serial().primaryKey(),
	submissionId: integer().notNull(),
	territoryId: integer().notNull(),
	factionId: integer().notNull(),
	isDefender: boolean().notNull(),
	efforts: integer().notNull(),
	goal: integer().notNull(),
	additionalGoal: integer().notNull(),
	wall: integer().notNull(),
	leadersDeployedCount: integer().notNull(),
	submitterId: integer()
}, (table) => [index("tc_submission_idx").on(table.submissionId.desc())]);
var territoryConflictModifier = pgTable("territory_conflict_modifier", {
	...timestampColumns,
	id: serial().primaryKey(),
	modifier: varchar({ length: 64 }).notNull(),
	amount: real().notNull(),
	additionalInfo: varchar({ length: 64 }),
	submitterId: integer()
});
var territoryConflictModifierPair = pgTable("territory_conflict_modifier_pair", {
	conflictId: integer().notNull(),
	modifierId: integer().notNull()
}, (table) => [
	primaryKey({ columns: [table.conflictId, table.modifierId] }),
	foreignKey({
		columns: [table.conflictId],
		foreignColumns: [territoryConflict.id],
		name: "conflict_id_fk"
	}),
	foreignKey({
		columns: [table.modifierId],
		foreignColumns: [territoryConflictModifier.id],
		name: "conflict_modifier_id_fk"
	})
]);
var territoryConflictLog = pgTable("territory_conflict_log", {
	...timestampColumns,
	submissionId: integer().notNull(),
	factionId: integer().notNull(),
	targetFactionId: integer().notNull(),
	territoryId: integer().notNull(),
	type: varchar({ length: 32 }).notNull(),
	time: timestamp({ withTimezone: true }).notNull(),
	submitterId: integer().notNull()
}, (table) => [primaryKey({
	columns: [
		table.factionId,
		table.targetFactionId,
		table.territoryId,
		table.type,
		table.time
	],
	name: "territory_conflict_log_pkey"
}), index("tcl_time_type_idx").on(table.time.desc(), table.type.asc())]);
var worldEvent = pgTable("world_event", {
	...timestampColumns,
	id: integer().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	type: varchar({ length: 128 }).notNull(),
	rawObjectives: jsonb().$type().notNull(),
	objectives: text().notNull(),
	description: text(),
	imageId: integer().notNull(),
	startTime: timestamp({ withTimezone: true }).notNull(),
	endTime: timestamp({ withTimezone: true }).notNull(),
	completeTime: timestamp({ withTimezone: true }),
	completedFactions: jsonb().$type().default([]).notNull(),
	progress: jsonb().$type().default([]).notNull(),
	progressHistory: jsonb().$type().default([]).notNull(),
	rewards: jsonb().$type().default([]),
	rewardBuff: varchar({ length: 128 }).notNull(),
	rewardBuffAmount: real().notNull(),
	rewardBuffHours: real().notNull(),
	rewardMultiplier: real().notNull(),
	durationModifier: real().notNull(),
	originalDurationSeconds: integer().notNull(),
	eventType: varchar({ length: 64 }).notNull(),
	allianceId: integer().notNull(),
	submitterId: integer()
}, (table) => [index("we_complete_start_idx").on(sql`${table.completeTime} DESC NULLS FIRST`, table.startTime.desc())]);
var serverConfigVersion = pgTable("server_config_version", {
	id: serial().primaryKey(),
	contentHash: varchar({ length: 64 }).notNull(),
	rawHashes: jsonb().$type().default([]).notNull(),
	dataSetId: varchar({ length: 128 }),
	label: text(),
	firstSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	lastSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	submitterId: integer(),
	entityCounts: jsonb().$type().default({}).notNull(),
	changeSummary: jsonb().$type().default({}).notNull()
}, (table) => [index("scv_content_hash_idx").on(table.contentHash)]);
var serverConfigEntity = pgTable("server_config_entity", {
	id: serial().primaryKey(),
	entityType: varchar({ length: 64 }).notNull(),
	entityKey: varchar({ length: 255 }).notNull(),
	data: jsonb().notNull(),
	dataHash: varchar({ length: 64 }).notNull(),
	validFromVersion: integer().notNull().references(() => serverConfigVersion.id),
	validToVersion: integer().references(() => serverConfigVersion.id)
}, (table) => [
	index("sce_type_versions_idx").on(table.entityType, table.validFromVersion, table.validToVersion),
	index("sce_type_key_from_idx").on(table.entityType, table.entityKey, table.validFromVersion),
	index("sce_active_type_key_idx").on(table.entityType, table.entityKey).where(sql`valid_to_version IS NULL`),
	index("sce_type_data_type_idx").on(table.entityType, sql`(${table.data}->>'Type')`),
	index("sce_type_decoration_type_idx").on(table.entityType, sql`(${table.data}->>'DecorationType')`)
]);
var serverConfigChange = pgTable("server_config_change", {
	id: serial().primaryKey(),
	versionId: integer().notNull().references(() => serverConfigVersion.id),
	entityType: varchar({ length: 64 }).notNull(),
	entityKey: varchar({ length: 255 }).notNull(),
	changeType: varchar({ length: 16 }).notNull(),
	oldEntityId: integer().references(() => serverConfigEntity.id),
	newEntityId: integer().references(() => serverConfigEntity.id)
}, (table) => [index("scc_version_type_idx").on(table.versionId, table.entityType)]);
var schema = {
	territoryState,
	territoryConflict,
	territoryConflictModifier,
	territoryConflictModifierPair,
	territoryConflictLog,
	worldEvent};
var IGNORED_ENTITY_TYPES = /* @__PURE__ */ new Set(["BadWord"]);
var ENTITY_KEY_FIELDS = {
	FloatConstant: "Key",
	SystemConfiguration: "Key",
	SkillConfig: "ActivationId",
	AvatarClassSetting: "Class",
	ClanLevel: "Level"
};
var REQUIRED_ENTITY_TYPES = [
	"FloatConstant",
	"SystemConfiguration",
	"Text",
	"SkillConfig",
	"Region",
	"MapGroup",
	"Item",
	"ShipModel",
	"Quest",
	"AvatarClassSetting",
	"Reward",
	"SkillEffectDescriptor",
	"FactionBase",
	"WorldLocation",
	"DifficultyLevel",
	"ClanLevel",
	"WorldItem"
];
var BATCH_SIZE = 500;
var INGEST_ADVISORY_LOCK_ID = 739182465;
var ConfigValidationError = class extends Error {
	constructor(message) {
		super(message);
		this.name = "ConfigValidationError";
	}
};
function stripEntityPrefix(rawType) {
	return rawType.startsWith("Muse.Goi2.Entity.") ? rawType.slice(17) : rawType;
}
function getEntityKeyField(entityType) {
	return ENTITY_KEY_FIELDS[entityType] ?? "Id";
}
function canonicalStringify(value) {
	if (value === null || typeof value !== "object") return JSON.stringify(value);
	if (Array.isArray(value)) return `[${value.map((item) => item === void 0 ? "null" : canonicalStringify(item)).join(",")}]`;
	const record = value;
	const keys = Object.keys(record).sort();
	const parts = [];
	for (const key of keys) {
		const propVal = record[key];
		if (propVal === void 0) continue;
		parts.push(`${JSON.stringify(key)}:${canonicalStringify(propVal)}`);
	}
	return `{${parts.join(",")}}`;
}
function sha256Hex(input) {
	return createHash("sha256").update(input).digest("hex");
}
function normalizeConfigPayload(rawData) {
	if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) throw new ConfigValidationError("Config payload must be a JSON object.");
	const inputRecord = rawData;
	const byType = /* @__PURE__ */ new Map();
	for (const [rawKey, rawValue] of Object.entries(inputRecord)) {
		const entityType = stripEntityPrefix(rawKey);
		if (IGNORED_ENTITY_TYPES.has(entityType)) continue;
		if (!Array.isArray(rawValue)) throw new ConfigValidationError(`Expected array for entity type "${entityType}".`);
		if (byType.has(entityType)) throw new ConfigValidationError(`Duplicate entity type "${entityType}" in payload.`);
		byType.set(entityType, rawValue);
	}
	for (const requiredType of REQUIRED_ENTITY_TYPES) {
		const list = byType.get(requiredType);
		if (!list || list.length === 0) throw new ConfigValidationError(`Missing or empty required entity type "${requiredType}".`);
	}
	const entities = [];
	const entityCounts = {};
	const hashLines = [];
	const sortedTypes = Array.from(byType.keys()).sort();
	for (const entityType of sortedTypes) {
		const items = byType.get(entityType);
		const keyField = getEntityKeyField(entityType);
		const seenKeys = /* @__PURE__ */ new Set();
		entityCounts[entityType] = items.length;
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			if (!item || typeof item !== "object" || Array.isArray(item)) throw new ConfigValidationError(`Entity "${entityType}[${i}]" must be a JSON object.`);
			const record = item;
			const rawKeyVal = record[keyField];
			if (rawKeyVal === void 0 || rawKeyVal === null || rawKeyVal === "") throw new ConfigValidationError(`Entity "${entityType}[${i}]" is missing key field "${keyField}".`);
			const entityKey = String(rawKeyVal);
			if (seenKeys.has(entityKey)) throw new ConfigValidationError(`Duplicate key "${entityKey}" (${keyField}) in "${entityType}".`);
			seenKeys.add(entityKey);
			const dataHash = sha256Hex(canonicalStringify(record));
			entities.push({
				entityType,
				entityKey,
				data: record,
				dataHash
			});
			hashLines.push(`${entityType}\0${entityKey}\0${dataHash}`);
		}
	}
	hashLines.sort();
	return {
		entities,
		entityCounts,
		contentHash: sha256Hex(hashLines.join("\n"))
	};
}
async function checkServerConfigHash(rawHash) {
	const normalizedHash = rawHash.toLowerCase();
	const [latest] = await db.select({
		id: serverConfigVersion.id,
		rawHashes: serverConfigVersion.rawHashes
	}).from(serverConfigVersion).orderBy(desc(serverConfigVersion.id)).limit(1);
	if (latest && latest.rawHashes.includes(normalizedHash)) {
		await db.update(serverConfigVersion).set({ lastSeenAt: /* @__PURE__ */ new Date() }).where(sql`${serverConfigVersion.id} = ${latest.id}`);
		return {
			uploadNeeded: false,
			versionId: latest.id
		};
	}
	return {
		uploadNeeded: true,
		latestVersionId: latest?.id ?? null
	};
}
async function ingestServerConfig(opts) {
	const normalized = normalizeConfigPayload(opts.rawData);
	const normalizedRawHash = opts.rawHash ? opts.rawHash.toLowerCase() : null;
	const targetDate = opts.seenAt ?? /* @__PURE__ */ new Date();
	return await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_ADVISORY_LOCK_ID})`);
		const [latest] = await tx.select().from(serverConfigVersion).orderBy(desc(serverConfigVersion.id)).limit(1);
		if (latest && latest.contentHash === normalized.contentHash) {
			const updatedHashes = normalizedRawHash && !latest.rawHashes.includes(normalizedRawHash) ? [...latest.rawHashes, normalizedRawHash] : latest.rawHashes;
			const nextLastSeenAt = targetDate.getTime() > latest.lastSeenAt.getTime() ? targetDate : latest.lastSeenAt;
			await tx.update(serverConfigVersion).set({
				rawHashes: updatedHashes,
				lastSeenAt: nextLastSeenAt
			}).where(sql`${serverConfigVersion.id} = ${latest.id}`);
			return {
				status: "unchanged",
				versionId: latest.id,
				entityCounts: normalized.entityCounts
			};
		}
		const activeRows = await tx.select({
			id: serverConfigEntity.id,
			entityType: serverConfigEntity.entityType,
			entityKey: serverConfigEntity.entityKey,
			dataHash: serverConfigEntity.dataHash
		}).from(serverConfigEntity).where(isNull(serverConfigEntity.validToVersion));
		const activeMap = /* @__PURE__ */ new Map();
		for (const row of activeRows) activeMap.set(`${row.entityType}\0${row.entityKey}`, row);
		const changeSummary = {};
		const ensureSummary = (entityType) => {
			if (!changeSummary[entityType]) changeSummary[entityType] = {
				added: 0,
				modified: 0,
				removed: 0
			};
			return changeSummary[entityType];
		};
		const toInsertEntities = [];
		const addedKeys = /* @__PURE__ */ new Set();
		const modifiedOldByComposite = /* @__PURE__ */ new Map();
		const toCloseEntityIds = [];
		const removedEntities = [];
		for (const entity of normalized.entities) {
			const composite = `${entity.entityType}\0${entity.entityKey}`;
			const existing = activeMap.get(composite);
			if (!existing) {
				toInsertEntities.push(entity);
				addedKeys.add(composite);
				ensureSummary(entity.entityType).added++;
			} else {
				activeMap.delete(composite);
				if (existing.dataHash !== entity.dataHash) {
					toCloseEntityIds.push(existing.id);
					toInsertEntities.push(entity);
					modifiedOldByComposite.set(composite, existing.id);
					ensureSummary(entity.entityType).modified++;
				}
			}
		}
		for (const leftover of activeMap.values()) {
			toCloseEntityIds.push(leftover.id);
			removedEntities.push({
				id: leftover.id,
				entityType: leftover.entityType,
				entityKey: leftover.entityKey
			});
			ensureSummary(leftover.entityType).removed++;
		}
		const [insertedVersion] = await tx.insert(serverConfigVersion).values({
			contentHash: normalized.contentHash,
			rawHashes: normalizedRawHash ? [normalizedRawHash] : [],
			dataSetId: opts.dataSetId ?? null,
			label: opts.label ?? null,
			firstSeenAt: targetDate,
			lastSeenAt: targetDate,
			submitterId: opts.submitterId ?? null,
			entityCounts: normalized.entityCounts,
			changeSummary
		}).returning({ id: serverConfigVersion.id });
		const newVersionId = insertedVersion.id;
		if (toCloseEntityIds.length > 0) {
			const closedAtVersion = latest ? latest.id : newVersionId - 1;
			for (let i = 0; i < toCloseEntityIds.length; i += BATCH_SIZE) {
				const batch = toCloseEntityIds.slice(i, i + BATCH_SIZE);
				await tx.update(serverConfigEntity).set({ validToVersion: closedAtVersion }).where(inArray(serverConfigEntity.id, batch));
			}
		}
		const insertedEntityIds = /* @__PURE__ */ new Map();
		for (let i = 0; i < toInsertEntities.length; i += BATCH_SIZE) {
			const batch = toInsertEntities.slice(i, i + BATCH_SIZE);
			const rows = await tx.insert(serverConfigEntity).values(batch.map((entity) => ({
				entityType: entity.entityType,
				entityKey: entity.entityKey,
				data: entity.data,
				dataHash: entity.dataHash,
				validFromVersion: newVersionId,
				validToVersion: null
			}))).returning({
				id: serverConfigEntity.id,
				entityType: serverConfigEntity.entityType,
				entityKey: serverConfigEntity.entityKey
			});
			for (const row of rows) insertedEntityIds.set(`${row.entityType}\0${row.entityKey}`, row.id);
		}
		const changeRows = [];
		for (const composite of addedKeys) {
			const sep = composite.indexOf("\0");
			const entityType = composite.slice(0, sep);
			const entityKey = composite.slice(sep + 1);
			changeRows.push({
				versionId: newVersionId,
				entityType,
				entityKey,
				changeType: "added",
				oldEntityId: null,
				newEntityId: insertedEntityIds.get(composite) ?? null
			});
		}
		for (const [composite, oldEntityId] of modifiedOldByComposite) {
			const sep = composite.indexOf("\0");
			const entityType = composite.slice(0, sep);
			const entityKey = composite.slice(sep + 1);
			changeRows.push({
				versionId: newVersionId,
				entityType,
				entityKey,
				changeType: "modified",
				oldEntityId,
				newEntityId: insertedEntityIds.get(composite) ?? null
			});
		}
		for (const removed of removedEntities) changeRows.push({
			versionId: newVersionId,
			entityType: removed.entityType,
			entityKey: removed.entityKey,
			changeType: "removed",
			oldEntityId: removed.id,
			newEntityId: null
		});
		for (let i = 0; i < changeRows.length; i += BATCH_SIZE) {
			const batch = changeRows.slice(i, i + BATCH_SIZE);
			await tx.insert(serverConfigChange).values(batch);
		}
		return {
			status: "created",
			versionId: newVersionId,
			changeSummary,
			entityCounts: normalized.entityCounts
		};
	});
}
async function listServerConfigVersions() {
	return await db.select({
		id: serverConfigVersion.id,
		contentHash: serverConfigVersion.contentHash,
		dataSetId: serverConfigVersion.dataSetId,
		label: serverConfigVersion.label,
		firstSeenAt: serverConfigVersion.firstSeenAt,
		lastSeenAt: serverConfigVersion.lastSeenAt,
		submitterId: serverConfigVersion.submitterId,
		entityCounts: serverConfigVersion.entityCounts,
		changeSummary: serverConfigVersion.changeSummary
	}).from(serverConfigVersion).orderBy(desc(serverConfigVersion.id));
}
async function getServerConfigVersionsSummary() {
	return await db.select({
		id: serverConfigVersion.id,
		label: serverConfigVersion.label,
		dataSetId: serverConfigVersion.dataSetId,
		firstSeenAt: serverConfigVersion.firstSeenAt,
		lastSeenAt: serverConfigVersion.lastSeenAt
	}).from(serverConfigVersion).orderBy(desc(serverConfigVersion.id));
}
async function resolveServerConfigVersion(url) {
	const versions = await getServerConfigVersionsSummary();
	if (versions.length === 0) return {
		versions: [],
		selectedVersion: null,
		latestVersion: null,
		isHistoric: false,
		isInitialVersion: false
	};
	const latestVersion = versions[0];
	const initialVersionId = versions[versions.length - 1].id;
	const vParam = url.searchParams.get("v");
	if (vParam !== null && vParam !== "") {
		if (!/^[1-9]\d*$/.test(vParam)) error$1(404, "Invalid server config version.");
		const matched = versions.find((v) => v.id === Number(vParam));
		if (!matched) error$1(404, "Server config version not found.");
		return {
			versions,
			selectedVersion: matched,
			latestVersion,
			isHistoric: matched.id !== latestVersion.id,
			isInitialVersion: matched.id === initialVersionId
		};
	}
	return {
		versions,
		selectedVersion: latestVersion,
		latestVersion,
		isHistoric: false,
		isInitialVersion: latestVersion.id === initialVersionId
	};
}
function setServerConfigCacheHeaders(setHeaders, serverConfig) {
	if (serverConfig.isHistoric) setHeaders({ "cache-control": "public, max-age=3600, stale-while-revalidate=86400" });
	else if (serverConfig.selectedVersion) setHeaders({ "cache-control": "public, max-age=60, stale-while-revalidate=300" });
}
async function getServerConfigEntities(entityType, versionId) {
	return await db.select({
		entityKey: serverConfigEntity.entityKey,
		data: serverConfigEntity.data
	}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, entityType), lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)))).orderBy(asc(serverConfigEntity.entityKey));
}
async function getEntityChangesForVersion(entityType, versionId) {
	const oldEntity = alias(serverConfigEntity, "old_entity");
	return await db.select({
		entityKey: serverConfigChange.entityKey,
		changeType: serverConfigChange.changeType,
		oldData: oldEntity.data
	}).from(serverConfigChange).leftJoin(oldEntity, eq(serverConfigChange.oldEntityId, oldEntity.id)).where(and(eq(serverConfigChange.versionId, versionId), eq(serverConfigChange.entityType, entityType))).orderBy(asc(serverConfigChange.entityKey));
}
async function getEntityChangeSummaryForVersion(entityType, versionId) {
	const oldEntity = alias(serverConfigEntity, "old_entity");
	return await db.select({
		entityKey: serverConfigChange.entityKey,
		changeType: serverConfigChange.changeType,
		oldDisplayName: sql`CASE WHEN ${serverConfigChange.changeType} = 'removed' THEN COALESCE(NULLIF(${oldEntity.data}->'NameText'->>'En', ''), NULLIF(${oldEntity.data}->>'Name', '')) ELSE NULL END`
	}).from(serverConfigChange).leftJoin(oldEntity, eq(serverConfigChange.oldEntityId, oldEntity.id)).where(and(eq(serverConfigChange.versionId, versionId), eq(serverConfigChange.entityType, entityType))).orderBy(asc(serverConfigChange.entityKey));
}
async function getEntityChangeTypesForVersion(entityType, versionId) {
	return await db.select({
		entityKey: serverConfigChange.entityKey,
		changeType: serverConfigChange.changeType
	}).from(serverConfigChange).where(and(eq(serverConfigChange.versionId, versionId), eq(serverConfigChange.entityType, entityType))).orderBy(asc(serverConfigChange.entityKey));
}
async function getFloatConstantsForVersion(versionId) {
	return (await getServerConfigEntities("FloatConstant", versionId)).map((row) => ({
		key: row.data.Key,
		value: Number(row.data.Value)
	}));
}
async function getSystemConfigurationForVersion(versionId) {
	return (await getServerConfigEntities("SystemConfiguration", versionId)).map((row) => ({
		key: row.data.Key,
		value: row.data.Value === null || row.data.Value === void 0 ? "" : String(row.data.Value)
	}));
}
async function getTextForVersion(versionId) {
	return (await getServerConfigEntities("Text", versionId)).map((row) => ({
		id: Number(row.data.Id),
		key: row.data.Key ?? "",
		en: row.data.En ?? ""
	})).sort((a, b) => a.id - b.id);
}
async function getDifficultyLevelsForVersion(versionId) {
	const rows = await getServerConfigEntities("DifficultyLevel", versionId);
	const difficultyLevels = rows.map((row) => ({
		id: Number(row.data.Id),
		name: row.data.Name,
		public: Boolean(row.data.Public),
		levelLowerBound: Number(row.data.LevelLowerBound),
		levelUpperBound: Number(row.data.LevelUpperBound),
		worldScoreModifier: Number(row.data.WorldScoreModifier),
		enemyBudgetScale: Number(row.data.EnemyBudgetScale)
	})).sort((a, b) => a.worldScoreModifier - b.worldScoreModifier);
	const difficultyLevelsModifiers = [];
	for (const row of rows) {
		const levelId = Number(row.data.Id);
		for (const mod of row.data.HumanTeamModifiers ?? []) difficultyLevelsModifiers.push({
			difficultyLevelId: levelId,
			id: Number(mod.Id),
			team: "Human",
			affectsUnits: mod.AffectsUnits,
			effect: mod.Effect,
			strength: Number(mod.Strength)
		});
		for (const mod of row.data.AITeamModifiers ?? []) difficultyLevelsModifiers.push({
			difficultyLevelId: levelId,
			id: Number(mod.Id),
			team: "AI",
			affectsUnits: mod.AffectsUnits,
			effect: mod.Effect,
			strength: Number(mod.Strength)
		});
	}
	difficultyLevelsModifiers.sort((a, b) => {
		const teamCmp = b.team.localeCompare(a.team);
		if (teamCmp !== 0) return teamCmp;
		const unitsCmp = a.affectsUnits.localeCompare(b.affectsUnits);
		if (unitsCmp !== 0) return unitsCmp;
		return a.effect.localeCompare(b.effect);
	});
	return {
		difficultyLevels,
		difficultyLevelsModifiers
	};
}
async function getSkillsForVersion(versionId) {
	const rows = await getServerConfigEntities("SkillConfig", versionId);
	const skillConfig = rows.map((row) => ({
		activationId: Number(row.data.ActivationId),
		name: row.data.Name,
		cooldownTime: Number(row.data.CooldownTime),
		context: row.data.Context,
		range: row.data.Range,
		type: row.data.Type,
		public: Boolean(row.data.Public),
		coopOnly: Boolean(row.data.CoopOnly),
		defaultUnlocked: Boolean(row.data.DefaultUnlocked),
		goldenAssetId: Number(row.data.GoldenAssetId),
		specialAbilityId: row.data.SpecialAbility != null ? Number(row.data.SpecialAbility.Id) : null,
		nameEn: row.data.NameText?.En ?? "",
		descriptionEn: row.data.DescriptionText?.En ?? ""
	})).sort((a, b) => a.activationId - b.activationId);
	const effects = [];
	const specialAbilities = [];
	const specialAbilitiesParams = [];
	for (const row of rows) {
		for (const eff of row.data.Effects ?? []) effects.push({
			activationId: Number(eff.ActivationId),
			unlockLevel: Number(eff.UnlockLevel),
			type: eff.Type,
			duration: Number(eff.Duration),
			strength: Number(eff.Strength),
			scale: Number(eff.Scale)
		});
		const sa = row.data.SpecialAbility;
		if (sa != null) {
			specialAbilities.push({
				id: Number(sa.Id),
				activationId: Number(sa.ActivationId),
				className: sa.ClassName,
				cooldownTime: Number(sa.CooldownTime),
				duration: Number(sa.Duration),
				shipwideDisplay: Boolean(sa.ShipwideDisplay)
			});
			for (const [k, v] of Object.entries(sa.Params ?? {})) specialAbilitiesParams.push({
				specialAbilityId: Number(sa.Id),
				key: k,
				value: v === null || v === void 0 ? "" : String(v)
			});
		}
	}
	effects.sort((a, b) => a.type.localeCompare(b.type));
	return {
		skillConfig,
		effects,
		specialAbilities,
		specialAbilitiesParams
	};
}
async function getItemsByTypeForVersion(versionId, itemType) {
	return (await db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)), sql`${serverConfigEntity.data}->>'Type' = ${itemType}`))).map((row) => row.data).sort((a, b) => Number(a.Id) - Number(b.Id));
}
async function getItemsByDecorationTypeForVersion(versionId, decorationType) {
	return (await db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)), sql`${serverConfigEntity.data}->>'DecorationType' = ${decorationType}`))).map((row) => row.data).sort((a, b) => Number(a.Id) - Number(b.Id));
}
async function getSkillConfigsRawForVersion(versionId) {
	return (await getServerConfigEntities("SkillConfig", versionId)).map((row) => row.data).sort((a, b) => Number(a.ActivationId) - Number(b.ActivationId));
}
async function getAvatarClassSettingsForVersion(versionId) {
	return (await getServerConfigEntities("AvatarClassSetting", versionId)).map((row) => row.data);
}
async function getLatestWorldLocations() {
	const [latest] = await db.select({ id: serverConfigVersion.id }).from(serverConfigVersion).orderBy(desc(serverConfigVersion.id)).limit(1);
	if (!latest) return null;
	return (await getServerConfigEntities("WorldLocation", latest.id)).map((row) => row.data);
}
function isPlainObject(val) {
	return val !== null && typeof val === "object" && !Array.isArray(val);
}
var ARRAY_KEY_CANDIDATES = [
	"Id",
	"Key",
	"Slot",
	"Level",
	"Class"
];
function detectArrayKeyField(arrA, arrB) {
	if (arrA.length === 0 && arrB.length === 0) return null;
	const checkAll = (arr, field) => {
		const seen = /* @__PURE__ */ new Set();
		for (const item of arr) {
			if (!isPlainObject(item)) return false;
			const val = item[field];
			if (val === void 0 || val === null || val === "" || typeof val === "object") return false;
			const key = String(val);
			if (seen.has(key)) return false;
			seen.add(key);
		}
		return true;
	};
	for (const candidate of ARRAY_KEY_CANDIDATES) if (checkAll(arrA, candidate) && checkAll(arrB, candidate)) return candidate;
	return null;
}
function deepEqual(a, b) {
	if (Object.is(a, b)) return true;
	if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
	if (Array.isArray(a) || Array.isArray(b)) {
		if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
		for (let i = 0; i < a.length; i++) if (!deepEqual(a[i] === void 0 ? null : a[i], b[i] === void 0 ? null : b[i])) return false;
		return true;
	}
	const recA = a;
	const recB = b;
	const keysA = Object.keys(recA).filter((k) => recA[k] !== void 0);
	const keysB = Object.keys(recB).filter((k) => recB[k] !== void 0);
	if (keysA.length !== keysB.length) return false;
	for (const k of keysA) {
		if (!Object.prototype.hasOwnProperty.call(recB, k) || recB[k] === void 0) return false;
		if (!deepEqual(recA[k], recB[k])) return false;
	}
	return true;
}
function extractDisplayName(obj) {
	if (!obj) return null;
	const nameText = obj.NameText;
	if (nameText && typeof nameText.En === "string" && nameText.En.length > 0) return nameText.En;
	if (typeof obj.Name === "string" && obj.Name.length > 0) return obj.Name;
	return null;
}
function computeFieldDiffs(oldObj, newObj, prefix = "", maxDepth = 8, depth = 0) {
	if (deepEqual(oldObj, newObj)) return [];
	if (depth < maxDepth && isPlainObject(oldObj) && isPlainObject(newObj)) {
		const keys = Array.from(/* @__PURE__ */ new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).sort();
		const diffs = [];
		for (const key of keys) {
			const nextPath = prefix ? `${prefix}.${key}` : key;
			diffs.push(...computeFieldDiffs(oldObj[key], newObj[key], nextPath, maxDepth, depth + 1));
		}
		return diffs;
	}
	if (depth < maxDepth && Array.isArray(oldObj) && Array.isArray(newObj)) {
		const keyField = detectArrayKeyField(oldObj, newObj);
		const diffs = [];
		if (keyField) {
			const oldMap = /* @__PURE__ */ new Map();
			const newMap = /* @__PURE__ */ new Map();
			for (const item of oldObj) {
				const rec = item;
				oldMap.set(String(rec[keyField]), rec);
			}
			for (const item of newObj) {
				const rec = item;
				newMap.set(String(rec[keyField]), rec);
			}
			const allKeys = [...oldMap.keys()];
			for (const k of newMap.keys()) if (!oldMap.has(k)) allKeys.push(k);
			for (const key of allKeys) {
				const segment = `${prefix}[${keyField}=${key}]`;
				const oldItem = oldMap.get(key);
				const newItem = newMap.get(key);
				if (oldItem === void 0) diffs.push({
					path: segment,
					oldValue: void 0,
					newValue: newItem
				});
				else if (newItem === void 0) diffs.push({
					path: segment,
					oldValue: oldItem,
					newValue: void 0
				});
				else diffs.push(...computeFieldDiffs(oldItem, newItem, segment, maxDepth, depth + 1));
			}
			return diffs;
		}
		const maxLen = Math.max(oldObj.length, newObj.length);
		for (let i = 0; i < maxLen; i++) {
			const segment = `${prefix}[${i}]`;
			if (i >= oldObj.length) diffs.push({
				path: segment,
				oldValue: void 0,
				newValue: newObj[i]
			});
			else if (i >= newObj.length) diffs.push({
				path: segment,
				oldValue: oldObj[i],
				newValue: void 0
			});
			else diffs.push(...computeFieldDiffs(oldObj[i], newObj[i], segment, maxDepth, depth + 1));
		}
		return diffs;
	}
	return [{
		path: prefix || "(value)",
		oldValue: oldObj,
		newValue: newObj
	}];
}
var ENTITY_ID_BATCH_SIZE = 1e3;
async function fetchEntityIdBatches(ids, queryBatch) {
	if (ids.length === 0) return [];
	const batches = [];
	for (let i = 0; i < ids.length; i += ENTITY_ID_BATCH_SIZE) batches.push(ids.slice(i, i + ENTITY_ID_BATCH_SIZE));
	return (await Promise.all(batches.map(queryBatch))).flat();
}
async function compareServerConfigVersionsPage(options) {
	const { fromVersionId, toVersionId, entityType, changeType = "all", search, offset, limit } = options;
	const includeSummary = options.includeSummary ?? true;
	if (fromVersionId === toVersionId) return {
		diffs: [],
		totalFilteredCount: 0,
		totalDiffCount: 0,
		...includeSummary ? { summary: {} } : {}
	};
	const low = Math.min(fromVersionId, toVersionId);
	const high = Math.max(fromVersionId, toVersionId);
	const isReversed = fromVersionId > toVersionId;
	const filterInSql = !includeSummary && Boolean(entityType);
	const whereClause = filterInSql ? and(gt(serverConfigChange.versionId, low), lte(serverConfigChange.versionId, high), eq(serverConfigChange.entityType, entityType)) : and(gt(serverConfigChange.versionId, low), lte(serverConfigChange.versionId, high));
	const changeRows = await db.select({
		versionId: serverConfigChange.versionId,
		entityType: serverConfigChange.entityType,
		entityKey: serverConfigChange.entityKey,
		oldEntityId: serverConfigChange.oldEntityId,
		newEntityId: serverConfigChange.newEntityId
	}).from(serverConfigChange).where(whereClause).orderBy(asc(serverConfigChange.versionId));
	if (changeRows.length === 0) return {
		diffs: [],
		totalFilteredCount: 0,
		totalDiffCount: 0,
		...includeSummary ? { summary: {} } : {}
	};
	const foldedByComposite = /* @__PURE__ */ new Map();
	for (const row of changeRows) {
		const composite = `${row.entityType}\0${row.entityKey}`;
		const existing = foldedByComposite.get(composite);
		if (!existing) foldedByComposite.set(composite, {
			entityType: row.entityType,
			entityKey: row.entityKey,
			firstOldEntityId: row.oldEntityId,
			lastNewEntityId: row.newEntityId,
			changeCount: 1
		});
		else {
			existing.lastNewEntityId = row.newEntityId;
			existing.changeCount++;
		}
	}
	const preHashCandidates = [];
	const hashCheckEntityIds = /* @__PURE__ */ new Set();
	for (const entry of foldedByComposite.values()) {
		const fromEntityId = isReversed ? entry.lastNewEntityId : entry.firstOldEntityId;
		const toEntityId = isReversed ? entry.firstOldEntityId : entry.lastNewEntityId;
		if (fromEntityId === null && toEntityId === null || fromEntityId === toEntityId) continue;
		let resolvedChangeType;
		if (fromEntityId === null) resolvedChangeType = "added";
		else if (toEntityId === null) resolvedChangeType = "removed";
		else {
			resolvedChangeType = "modified";
			if (entry.changeCount > 1) {
				hashCheckEntityIds.add(fromEntityId);
				hashCheckEntityIds.add(toEntityId);
			}
		}
		preHashCandidates.push({
			entityType: entry.entityType,
			entityKey: entry.entityKey,
			fromEntityId,
			toEntityId,
			changeCount: entry.changeCount,
			changeType: resolvedChangeType
		});
	}
	const hashById = /* @__PURE__ */ new Map();
	if (hashCheckEntityIds.size > 0) {
		const hashRows = await fetchEntityIdBatches(Array.from(hashCheckEntityIds), (batch) => db.select({
			id: serverConfigEntity.id,
			dataHash: serverConfigEntity.dataHash
		}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch)));
		for (const row of hashRows) hashById.set(row.id, row.dataHash);
	}
	const netCandidates = [];
	for (const candidate of preHashCandidates) {
		if (candidate.changeType === "modified" && candidate.changeCount > 1 && candidate.fromEntityId !== null && candidate.toEntityId !== null && hashById.get(candidate.fromEntityId) === hashById.get(candidate.toEntityId)) continue;
		netCandidates.push(candidate);
	}
	const totalDiffCount = netCandidates.length;
	let summary;
	if (includeSummary) {
		summary = {};
		for (const candidate of netCandidates) {
			let counts = summary[candidate.entityType];
			if (!counts) {
				counts = {
					added: 0,
					modified: 0,
					removed: 0
				};
				summary[candidate.entityType] = counts;
			}
			counts[candidate.changeType]++;
		}
	}
	let filtered = netCandidates;
	if (entityType && !filterInSql) filtered = filtered.filter((c) => c.entityType === entityType);
	if (changeType && changeType !== "all") filtered = filtered.filter((c) => c.changeType === changeType);
	const displayNameExpr = sql`COALESCE(NULLIF(${serverConfigEntity.data}->'NameText'->>'En', ''), NULLIF(${serverConfigEntity.data}->>'Name', ''))`;
	const displayNameById = /* @__PURE__ */ new Map();
	const q = search?.trim().toLowerCase() ?? "";
	if (q.length > 0 && filtered.length > 0) {
		const directMatches = [];
		const needNameCheck = [];
		const nameCheckIds = /* @__PURE__ */ new Set();
		for (const candidate of filtered) if (candidate.entityType.toLowerCase().includes(q) || candidate.entityKey.toLowerCase().includes(q)) directMatches.push(candidate);
		else {
			needNameCheck.push(candidate);
			const targetId = candidate.toEntityId ?? candidate.fromEntityId;
			if (targetId !== null) nameCheckIds.add(targetId);
		}
		if (nameCheckIds.size > 0) {
			const nameRows = await fetchEntityIdBatches(Array.from(nameCheckIds), (batch) => db.select({
				id: serverConfigEntity.id,
				displayName: displayNameExpr
			}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch)));
			for (const row of nameRows) displayNameById.set(row.id, row.displayName ?? null);
			for (const candidate of needNameCheck) {
				const targetId = candidate.toEntityId ?? candidate.fromEntityId;
				const displayName = targetId !== null ? displayNameById.get(targetId) : null;
				if (displayName && displayName.toLowerCase().includes(q)) directMatches.push(candidate);
			}
		}
		filtered = directMatches;
	}
	filtered.sort((a, b) => {
		if (a.entityType !== b.entityType) return a.entityType < b.entityType ? -1 : 1;
		if (a.entityKey !== b.entityKey) return a.entityKey < b.entityKey ? -1 : 1;
		return 0;
	});
	const totalFilteredCount = filtered.length;
	const safeOffset = Math.max(0, Math.floor(offset ?? 0));
	const pageSlice = limit !== void 0 && limit > 0 ? filtered.slice(safeOffset, safeOffset + Math.floor(limit)) : filtered.slice(safeOffset);
	if (pageSlice.length === 0) return {
		diffs: [],
		totalFilteredCount,
		totalDiffCount,
		...includeSummary ? { summary } : {}
	};
	const modifiedEntityIds = /* @__PURE__ */ new Set();
	const displayNameIds = /* @__PURE__ */ new Set();
	for (const candidate of pageSlice) if (candidate.changeType === "modified") {
		if (candidate.fromEntityId !== null) modifiedEntityIds.add(candidate.fromEntityId);
		if (candidate.toEntityId !== null) modifiedEntityIds.add(candidate.toEntityId);
	} else {
		const targetId = candidate.toEntityId ?? candidate.fromEntityId;
		if (targetId !== null && !displayNameById.has(targetId)) displayNameIds.add(targetId);
	}
	for (const id of modifiedEntityIds) displayNameIds.delete(id);
	const dataById = /* @__PURE__ */ new Map();
	await Promise.all([(async () => {
		if (modifiedEntityIds.size === 0) return;
		const rows = await fetchEntityIdBatches(Array.from(modifiedEntityIds), (batch) => db.select({
			id: serverConfigEntity.id,
			data: serverConfigEntity.data
		}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch)));
		for (const row of rows) dataById.set(row.id, row.data);
	})(), (async () => {
		if (displayNameIds.size === 0) return;
		const rows = await fetchEntityIdBatches(Array.from(displayNameIds), (batch) => db.select({
			id: serverConfigEntity.id,
			displayName: displayNameExpr
		}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch)));
		for (const row of rows) displayNameById.set(row.id, row.displayName ?? null);
	})()]);
	return {
		diffs: pageSlice.map((candidate) => {
			if (candidate.changeType === "modified") {
				const fromData = candidate.fromEntityId !== null ? dataById.get(candidate.fromEntityId) ?? null : null;
				const toData = candidate.toEntityId !== null ? dataById.get(candidate.toEntityId) ?? null : null;
				return {
					entityType: candidate.entityType,
					entityKey: candidate.entityKey,
					changeType: "modified",
					displayName: extractDisplayName(toData),
					fieldDiffs: fromData && toData ? computeFieldDiffs(fromData, toData) : []
				};
			}
			const targetId = candidate.toEntityId ?? candidate.fromEntityId;
			const displayName = targetId !== null ? displayNameById.has(targetId) ? displayNameById.get(targetId) ?? null : extractDisplayName(dataById.get(targetId) ?? null) : null;
			return {
				entityType: candidate.entityType,
				entityKey: candidate.entityKey,
				changeType: candidate.changeType,
				displayName,
				fieldDiffs: []
			};
		}),
		totalFilteredCount,
		totalDiffCount,
		...includeSummary ? { summary } : {}
	};
}
function isPlayerShipName(name) {
	return name.startsWith("small_") || name.startsWith("med_");
}
function normalizeYawDegrees(raw) {
	if (!Number.isFinite(raw)) return 0;
	let deg = ((raw + 180) % 360 + 360) % 360 - 180;
	if (deg === -180) deg = 180;
	return Object.is(deg, -0) ? 0 : deg;
}
var GUN_SLOT_SIZE_RANK = {
	SMALL: 0,
	MEDIUM: 1,
	LARGE: 2,
	AI_TINY: 3,
	AI_SMALL: 4,
	AI_MEDIUM: 5,
	AI_LARGE: 6
};
function compareShipGunSlots(aSlotName, aSize, bSlotName, bSize, slots) {
	const sizeDiff = (GUN_SLOT_SIZE_RANK[bSize] ?? -1) - (GUN_SLOT_SIZE_RANK[aSize] ?? -1);
	if (sizeDiff !== 0) return sizeDiff;
	const posA = slots[aSlotName]?.Position;
	const posB = slots[bSlotName]?.Position;
	const zDiff = Number(posB?.Z ?? 0) - Number(posA?.Z ?? 0);
	if (zDiff !== 0) return zDiff;
	const xDiff = Number(posB?.X ?? 0) - Number(posA?.X ?? 0);
	if (xDiff !== 0) return xDiff;
	const yDiff = Number(posA?.Y ?? 0) - Number(posB?.Y ?? 0);
	if (yDiff !== 0) return yDiff;
	if (aSlotName !== bSlotName) return aSlotName < bSlotName ? -1 : 1;
	return 0;
}
var SHIP_REBUILD_FLOAT_KEYS = [
	"RebuildBaseHits",
	"RebuildHitsHealthMultiplier",
	"HullArmorRebuildMultiplier"
];
var SHIP_MODELS_CACHE_MAX = 10;
var shipModelsVersionCache = /* @__PURE__ */ new Map();
async function getShipModelsForVersion(versionId, isLatestVersion = false) {
	const cached = shipModelsVersionCache.get(versionId);
	if (cached) return cached;
	const versionCondition = isLatestVersion ? isNull(serverConfigEntity.validToVersion) : and(lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)));
	const t0 = performance.now();
	const [shipRows, floatRows] = await Promise.all([db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "ShipModel"), versionCondition)).orderBy(asc(serverConfigEntity.entityKey)), db.select({
		entityKey: serverConfigEntity.entityKey,
		value: sql`COALESCE((${serverConfigEntity.data}->>'Value')::double precision, 0)`
	}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "FloatConstant"), inArray(serverConfigEntity.entityKey, [...SHIP_REBUILD_FLOAT_KEYS]), versionCondition))]);
	const shipsAndFloatsMs = Math.round(performance.now() - t0);
	const parsedShipModels = shipRows.map((row) => row.data);
	const referencedItemKeysSet = /* @__PURE__ */ new Set();
	for (const ship of parsedShipModels) {
		const rawEngines = Array.isArray(ship.DefaultEngines) ? ship.DefaultEngines : [];
		for (const eng of rawEngines) {
			const engineId = Number(eng.Engine?.Id ?? 0);
			if (engineId > 0) referencedItemKeysSet.add(String(engineId));
		}
		if (!isPlayerShipName(ship.Name)) {
			const rawGuns = Array.isArray(ship.DefaultGuns) ? ship.DefaultGuns : [];
			for (const gun of rawGuns) {
				const gunId = Number(gun.Gun?.Id ?? 0);
				if (gunId > 0) referencedItemKeysSet.add(String(gunId));
			}
		}
	}
	const referencedItemKeys = Array.from(referencedItemKeysSet);
	const tItems = performance.now();
	const itemRows = referencedItemKeys.length > 0 ? await db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), inArray(serverConfigEntity.entityKey, referencedItemKeys), versionCondition)) : [];
	const itemsMs = Math.round(performance.now() - tItems);
	const tTransform = performance.now();
	const engineItemsById = /* @__PURE__ */ new Map();
	const gunItemsById = /* @__PURE__ */ new Map();
	for (const row of itemRows) {
		const item = row.data;
		if (item.Type === "ENGINE") engineItemsById.set(String(item.Id), item);
		else if (item.Type === "GUN") gunItemsById.set(String(item.Id), item);
	}
	const fcMap = /* @__PURE__ */ new Map();
	for (const fc of floatRows) fcMap.set(fc.entityKey, Number(fc.value));
	const rebuildBaseHits = fcMap.get("RebuildBaseHits") ?? 3;
	const rebuildHitsHealthMultiplier = fcMap.get("RebuildHitsHealthMultiplier") ?? .017;
	const hullArmorRebuildMultiplier = fcMap.get("HullArmorRebuildMultiplier") ?? 3;
	const RAD_TO_DEG = 57.29578;
	const ships = parsedShipModels.map((ship) => {
		const base = ship.BaseSetting ?? {};
		const slots = ship.Slots ?? {};
		const rawEngines = Array.isArray(ship.DefaultEngines) ? ship.DefaultEngines : [];
		const skirmishEngines = rawEngines.filter((e) => e.GameType === "Skirmish");
		const selectedRawEngines = [];
		if (skirmishEngines.length > 0) selectedRawEngines.push(...skirmishEngines);
		else {
			const seenSlots = /* @__PURE__ */ new Set();
			for (const eng of rawEngines) {
				const slotName = eng.Slot ?? "";
				if (seenSlots.has(slotName)) continue;
				seenSlots.add(slotName);
				selectedRawEngines.push(eng);
			}
		}
		const engines = selectedRawEngines.map((eng) => {
			const slotName = eng.Slot ?? "";
			const slot = slots[slotName];
			const engineId = Number(eng.Engine?.Id ?? 0);
			const item = engineItemsById.get(String(engineId));
			return {
				slot: slotName,
				gameType: eng.GameType ?? "",
				engineId,
				name: item?.Name ?? `Engine #${engineId}`,
				nameEn: item?.NameText?.En || item?.Name || `Engine #${engineId}`,
				size: item?.Size ?? slot?.SlotSize ?? "",
				maxSpeed: Number(item?.MaxSpeed ?? 0),
				maxHealth: Number(item?.MaxHealth ?? 0),
				slotSize: slot?.SlotSize ?? "",
				positionX: Number(slot?.Position?.X ?? 0),
				damageResistance: Number(slot?.DamageResistance ?? 0)
			};
		}).sort((a, b) => a.slot.localeCompare(b.slot));
		const hullWeight = Number(base.HullWeight ?? 0);
		const massTonnes = hullWeight / 1e3;
		const lift = Number(base.Lift ?? 0);
		const drag = Number(base.Drag ?? 0);
		const angularDrag = Number(base.AngularDrag ?? 0);
		const verticalDrag = Number(base.VerticalDrag ?? 0);
		const extX = Number(base.InertialBoundsExtents?.X ?? 0);
		const extZ = Number(base.InertialBoundsExtents?.Z ?? 0);
		const momentOfInertia = hullWeight * (extX * extX + extZ * extZ) / 5;
		let totalThrust = 0;
		let totalTorque = 0;
		for (const eng of engines) {
			totalThrust += eng.maxSpeed;
			totalTorque += eng.maxSpeed * Math.abs(eng.positionX);
		}
		const topSpeed = totalThrust > 0 && drag > 0 ? Math.sqrt(totalThrust / (222 * drag)) : 0;
		const acceleration = totalThrust > 0 && hullWeight > 0 ? totalThrust / hullWeight : 0;
		const turnSpeed = totalTorque > 0 && angularDrag > 0 ? Math.sqrt(totalTorque * RAD_TO_DEG / (444444 * angularDrag)) : 0;
		const turnAcceleration = totalTorque > 0 && momentOfInertia > 0 ? totalTorque / momentOfInertia * RAD_TO_DEG : 0;
		const verticalSpeed = lift > 0 && verticalDrag > 0 ? Math.sqrt(lift / (4444 * verticalDrag)) : 0;
		const verticalAcceleration = lift > 0 && hullWeight > 0 ? lift / hullWeight : 0;
		const parts = (Array.isArray(ship.Parts) ? ship.Parts : []).map((p) => ({
			id: Number(p.Id ?? 0),
			name: p.Name ?? "",
			type: p.Type ?? "",
			entityType: stripEntityPrefix(p._type ?? ""),
			maxHealth: Number(p.MaxHealth ?? 0),
			armorNum: Number(p.ArmorNum ?? 0),
			weight: Number(p.Weight ?? 0),
			drag: Number(p.Drag ?? 0),
			damageResistance: Number(p.DamageResistance ?? 0),
			disableAfterStage: Number(p.DisableAfterStage ?? 0),
			boxCount: Array.isArray(p.Boxes) ? p.Boxes.length : 0
		}));
		const riggingParts = parts.filter((p) => p.type === "RIGGING");
		const zeppelinParts = parts.filter((p) => p.type === "ZEPPELIN");
		const hullHealth = riggingParts.reduce((sum, p) => sum + p.armorNum, 0);
		const armorHealth = riggingParts.reduce((sum, p) => sum + p.maxHealth, 0);
		const balloonHealth = zeppelinParts.reduce((sum, p) => sum + p.maxHealth, 0);
		const rebuildRequired = armorHealth > 0 ? Math.floor((rebuildBaseHits + armorHealth * rebuildHitsHealthMultiplier) * hullArmorRebuildMultiplier) : 0;
		const isPlayerShip = isPlayerShipName(ship.Name);
		const gunSlots = Object.entries(slots).filter(([, slot]) => slot.SlotType === "GUN").map(([slotName, slot]) => ({
			slot: slotName,
			size: slot.SlotSize ?? "",
			facingYaw: normalizeYawDegrees(Number(slot.Orientation?.Y ?? 0)),
			positionX: Number(slot.Position?.X ?? 0),
			positionZ: Number(slot.Position?.Z ?? 0),
			damageResistance: Number(slot.DamageResistance ?? 0)
		})).sort((a, b) => compareShipGunSlots(a.slot, a.size, b.slot, b.size, slots));
		let guns = [];
		if (!isPlayerShip) {
			const loadoutZeroGuns = (Array.isArray(ship.DefaultGuns) ? ship.DefaultGuns : []).filter((g) => (g.LoadoutIndex ?? 0) === 0);
			const skirmishGuns = loadoutZeroGuns.filter((g) => g.GameType === "Skirmish");
			const candidateGuns = skirmishGuns.length > 0 ? skirmishGuns : loadoutZeroGuns;
			const seenGunSlots = /* @__PURE__ */ new Set();
			const selectedRawGuns = [];
			for (const gun of candidateGuns) {
				const slotName = gun.Slot ?? "";
				if (seenGunSlots.has(slotName)) continue;
				seenGunSlots.add(slotName);
				selectedRawGuns.push(gun);
			}
			guns = selectedRawGuns.map((gun) => {
				const slotName = gun.Slot ?? "";
				const slot = slots[slotName];
				const gunId = Number(gun.Gun?.Id ?? 0);
				const item = gunItemsById.get(String(gunId));
				return {
					slot: slotName,
					gunId,
					name: item?.Name ?? `Gun #${gunId}`,
					nameEn: item?.NameText?.En || item?.Name || `Gun #${gunId}`,
					size: item?.Size ?? slot?.SlotSize ?? "",
					maxHealth: Number(item?.MaxHealth ?? 0),
					damageResistance: Number(slot?.DamageResistance ?? 0),
					facingYaw: normalizeYawDegrees(Number(slot?.Orientation?.Y ?? 0)),
					positionX: Number(slot?.Position?.X ?? 0),
					positionZ: Number(slot?.Position?.Z ?? 0),
					yawMin: Number(item?.MinYawDegrees ?? 0),
					yawMax: Number(item?.MaxYawDegrees ?? 0),
					pitchMin: Number(item?.MinPitchDegrees ?? 0),
					pitchMax: Number(item?.MaxPitchDegrees ?? 0),
					clipSize: Number(item?.MaxAmmunition ?? 0),
					cooldownTime: Number(item?.CooldownTime ?? 0),
					reloadTime: Number(item?.ReloadTime ?? 0),
					range: Number(item?.Range ?? 0),
					directType: item?.DefaultAmmunition?.DirectHit?.Type ?? "",
					directAmount: Number(item?.DefaultAmmunition?.DirectHit?.Amount ?? 0),
					burstType: item?.DefaultAmmunition?.BurstHit?.Type ?? "",
					burstAmount: Number(item?.DefaultAmmunition?.BurstHit?.Amount ?? 0)
				};
			}).sort((a, b) => compareShipGunSlots(a.slot, slots[a.slot]?.SlotSize ?? a.size, b.slot, slots[b.slot]?.SlotSize ?? b.size, slots));
		}
		return {
			id: Number(ship.Id),
			name: ship.Name,
			nameEn: ship.NameText?.En || "",
			descriptionEn: ship.DescriptionText?.En || "",
			difficulty: ship.Difficulty ?? "",
			coopOnly: Boolean(ship.CoopOnly),
			isPlayerShip,
			crewLimit: Number(ship.CrewLimit ?? 0),
			maxAltitude: Number(ship.MaxAltitude ?? 0),
			extentsX: extX,
			extentsZ: extZ,
			massTonnes,
			topSpeed,
			acceleration,
			turnSpeed,
			turnAcceleration,
			verticalSpeed,
			verticalAcceleration,
			hullHealth,
			armorHealth,
			balloonHealth,
			rebuildRequired,
			engines,
			gunSlots,
			guns,
			parts
		};
	});
	ships.sort((a, b) => {
		const playerDiff = Number(b.isPlayerShip) - Number(a.isPlayerShip);
		if (playerDiff !== 0) return playerDiff;
		return a.id - b.id;
	});
	const transformMs = Math.round(performance.now() - tTransform);
	console.log(`[getShipModelsForVersion v${versionId}] ships+floats=${shipsAndFloatsMs}ms (${shipRows.length} ships), items=${itemsMs}ms (${itemRows.length} items), transform=${transformMs}ms`);
	if (shipModelsVersionCache.size >= SHIP_MODELS_CACHE_MAX) {
		const oldestKey = shipModelsVersionCache.keys().next().value;
		if (oldestKey !== void 0) shipModelsVersionCache.delete(oldestKey);
	}
	shipModelsVersionCache.set(versionId, ships);
	return ships;
}
async function getVersionEntityCounts(versionId) {
	const [row] = await db.select({ entityCounts: serverConfigVersion.entityCounts }).from(serverConfigVersion).where(eq(serverConfigVersion.id, versionId)).limit(1);
	return row?.entityCounts ?? {};
}
async function listEntitySummariesForVersion(entityType, versionId) {
	return (await db.select({
		entityKey: serverConfigEntity.entityKey,
		validFromVersion: serverConfigEntity.validFromVersion,
		displayName: sql`COALESCE(
				NULLIF(${serverConfigEntity.data}->'NameText'->>'En', ''),
				NULLIF(${serverConfigEntity.data}->>'Name', ''),
				NULLIF(${serverConfigEntity.data}->>'Key', ''),
				NULLIF(${serverConfigEntity.data}->>'Class', ''),
				''
			)`,
		displayValue: sql`COALESCE(${serverConfigEntity.data}->>'Value', '')`
	}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, entityType), lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId))))).sort((a, b) => a.entityKey.localeCompare(b.entityKey, void 0, { numeric: true }));
}
async function getEntityDetailWithHistory(entityType, entityKey, versionId) {
	const rows = await db.select({
		id: serverConfigEntity.id,
		validFromVersion: serverConfigEntity.validFromVersion,
		validToVersion: serverConfigEntity.validToVersion,
		data: serverConfigEntity.data,
		dataHash: serverConfigEntity.dataHash
	}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, entityType), eq(serverConfigEntity.entityKey, entityKey))).orderBy(asc(serverConfigEntity.validFromVersion));
	const revisions = rows.map((row, idx) => {
		const data = row.data;
		const prevData = idx > 0 ? rows[idx - 1].data : null;
		return {
			id: row.id,
			validFromVersion: row.validFromVersion,
			validToVersion: row.validToVersion,
			data,
			dataHash: row.dataHash,
			fieldDiffsFromPrevious: prevData ? computeFieldDiffs(prevData, data) : []
		};
	}).reverse();
	return {
		activeRevision: revisions.find((rev) => rev.validFromVersion <= versionId && (rev.validToVersion === null || rev.validToVersion >= versionId)) ?? null,
		revisions
	};
}
var NON_STANDARD_GUN_IDS = /* @__PURE__ */ new Set([
	207,
	227,
	229,
	914,
	1330,
	1358,
	1360,
	1453,
	1658
]);
var GUN_SIZE_SORT_RANK = {
	SMALL: 0,
	MEDIUM: 1
};
function parseFiniteParam(params, key) {
	const raw = params?.[key];
	if (raw === void 0 || raw === null || raw === "") return 0;
	const num = Number(raw);
	return Number.isFinite(num) ? num : 0;
}
function resolveGunProjectiles(params) {
	const rays = Number(params?.iRaysPerShot ?? 0);
	const sim = Number(params?.iSimultaneousProjectiles ?? 0);
	const baby = Number(params?.iBabyShellCount ?? 0);
	if (Number.isFinite(rays) && rays > 1) return {
		projectilesPerShot: rays,
		projectileNote: `${rays} rays/pellets per shot`
	};
	if (Number.isFinite(baby) && baby > 0) {
		const main = Number.isFinite(sim) && sim > 0 ? sim : 1;
		return {
			projectilesPerShot: main + baby,
			projectileNote: `${main} + ${baby} submunitions per shot`
		};
	}
	if (Number.isFinite(sim) && sim > 1) return {
		projectilesPerShot: sim,
		projectileNote: `${sim} projectiles per shot`
	};
	return {
		projectilesPerShot: 1,
		projectileNote: null
	};
}
var DAMAGE_CALCULATOR_CACHE_MAX = 10;
var damageCalculatorVersionCache = /* @__PURE__ */ new Map();
var damageCalculatorInFlight = /* @__PURE__ */ new Map();
async function getDamageCalculatorDataForVersion(versionId, isLatestVersion = false) {
	const cached = damageCalculatorVersionCache.get(versionId);
	if (cached) return cached;
	const existingInFlight = damageCalculatorInFlight.get(versionId);
	if (existingInFlight) return existingInFlight;
	const promise = (async () => {
		const versionCondition = isLatestVersion ? isNull(serverConfigEntity.validToVersion) : and(lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)));
		const t0 = performance.now();
		const [gunRows, skillRows] = await Promise.all([db.select({ data: sql`jsonb_build_object(
						'Id', ${serverConfigEntity.data}->'Id',
						'Name', ${serverConfigEntity.data}->'Name',
						'NameText', ${serverConfigEntity.data}->'NameText',
						'DescriptionText', ${serverConfigEntity.data}->'DescriptionText',
						'Size', ${serverConfigEntity.data}->'Size',
						'GameType', ${serverConfigEntity.data}->'GameType',
						'MaxAmmunition', ${serverConfigEntity.data}->'MaxAmmunition',
						'CooldownTime', ${serverConfigEntity.data}->'CooldownTime',
						'ReloadTime', ${serverConfigEntity.data}->'ReloadTime',
						'Range', ${serverConfigEntity.data}->'Range',
						'DefaultAmmunition', ${serverConfigEntity.data}->'DefaultAmmunition',
						'Params', ${serverConfigEntity.data}->'Params'
					)` }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), sql`${serverConfigEntity.data}->>'Type' = 'GUN'`, versionCondition)), db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "SkillConfig"), sql`${serverConfigEntity.data}->>'Type' = 'Gun'`, versionCondition))]);
		const queryMs = Math.round(performance.now() - t0);
		const tTransform = performance.now();
		const guns = gunRows.map((row) => {
			const item = row.data;
			const id = Number(item.Id);
			const name = item.Name ?? `Gun #${id}`;
			const nameEn = item.NameText?.En ?? "";
			const size = item.Size ?? "";
			const directAmountPerProjectile = Number(item.DefaultAmmunition?.DirectHit?.Amount ?? 0);
			const burstAmountPerProjectile = Number(item.DefaultAmmunition?.BurstHit?.Amount ?? 0);
			const { projectilesPerShot, projectileNote } = resolveGunProjectiles(item.Params);
			const isPlayerGun = (size === "SMALL" || size === "MEDIUM") && Boolean(nameEn) && !NON_STANDARD_GUN_IDS.has(id) && (directAmountPerProjectile > 0 || burstAmountPerProjectile > 0);
			return {
				id,
				name,
				nameEn,
				descriptionEn: item.DescriptionText?.En ?? "",
				size,
				gameType: item.GameType ?? "",
				isPlayerGun,
				clipSize: Number(item.MaxAmmunition ?? 0),
				cooldownTime: Number(item.CooldownTime ?? 0),
				reloadTime: Number(item.ReloadTime ?? 0),
				range: Number(item.Range ?? 0),
				projectilesPerShot,
				projectileNote,
				directType: normalizeDamageType(item.DefaultAmmunition?.DirectHit?.Type),
				directAmountPerProjectile,
				burstType: normalizeDamageType(item.DefaultAmmunition?.BurstHit?.Type),
				burstAmountPerProjectile,
				muzzleSpeed: parseFiniteParam(item.Params, "fMuzzleSpeed"),
				armingDelay: parseFiniteParam(item.Params, "fArmingDelay"),
				aoeRadius: parseFiniteParam(item.Params, "fShellBurstSize"),
				chargeUpTime: parseFiniteParam(item.Params, "fChargeUpTime"),
				damageFalloffStart: parseFiniteParam(item.Params, "fDamageFalloffStart"),
				damageFalloff: parseFiniteParam(item.Params, "fDamageFalloff"),
				damageAcceleration: parseFiniteParam(item.Params, "fDamageAcceleration"),
				maxDamageModifier: parseFiniteParam(item.Params, "fMaxDamageModifier")
			};
		}).sort((a, b) => {
			const playerDiff = Number(b.isPlayerGun) - Number(a.isPlayerGun);
			if (playerDiff !== 0) return playerDiff;
			const sizeA = GUN_SIZE_SORT_RANK[a.size] ?? 2;
			const sizeB = GUN_SIZE_SORT_RANK[b.size] ?? 2;
			if (sizeA !== sizeB) return sizeA - sizeB;
			return (a.nameEn || a.name).localeCompare(b.nameEn || b.name);
		});
		const ammoTypes = skillRows.map((row) => row.data).filter((s) => Boolean(s.Public) && !s.Name.startsWith("ai") && !s.Name.startsWith("coop")).map((s) => {
			let modifyDamage = 0;
			let modifyPrimaryDamage = 0;
			let modifySecondaryDamage = 0;
			let modifyAmmoCount = 0;
			let modifyRateOfFire = 0;
			let modifyReloadTime = 0;
			let modifyProjectileSpeed = 0;
			let modifyLifetime = 0;
			let modifyArmingTime = 0;
			let modifyAreaOfEffect = 0;
			const extraEffects = [];
			for (const eff of s.Effects ?? []) {
				if (eff.UnlockLevel !== 0) continue;
				const strength = Number(eff.Strength ?? 0);
				switch (eff.Type) {
					case "ModifyDamage":
						modifyDamage += strength;
						break;
					case "ModifyPrimaryDamage":
						modifyPrimaryDamage += strength;
						break;
					case "ModifySecondaryDamage":
						modifySecondaryDamage += strength;
						break;
					case "ModifyAmmoCount":
						modifyAmmoCount += strength;
						break;
					case "ModifyRateOfFire":
						modifyRateOfFire += strength;
						break;
					case "ModifyReloadTime":
						modifyReloadTime += strength;
						break;
					case "ModifyProjectileSpeed":
						modifyProjectileSpeed += strength;
						break;
					case "ModifyLifetime":
						modifyLifetime += strength;
						break;
					case "ModifyArmingTime":
						modifyArmingTime += strength;
						break;
					case "ModifyAreaOfEffect":
						modifyAreaOfEffect += strength;
						break;
					default:
						extraEffects.push({
							type: eff.Type,
							strength
						});
						break;
				}
			}
			return {
				activationId: Number(s.ActivationId),
				name: s.Name,
				nameEn: s.NameText?.En ?? "",
				descriptionEn: s.DescriptionText?.En ?? "",
				modifyDamage,
				modifyPrimaryDamage,
				modifySecondaryDamage,
				modifyAmmoCount,
				modifyRateOfFire,
				modifyReloadTime,
				modifyProjectileSpeed,
				modifyLifetime,
				modifyArmingTime,
				modifyAreaOfEffect,
				extraEffects
			};
		}).sort((a, b) => (a.nameEn || a.name).localeCompare(b.nameEn || b.name));
		const transformMs = Math.round(performance.now() - tTransform);
		console.log(`[getDamageCalculatorDataForVersion v${versionId}] query=${queryMs}ms (guns=${gunRows.length}, skills=${skillRows.length}), transform=${transformMs}ms`);
		const result = {
			guns,
			ammoTypes
		};
		if (damageCalculatorVersionCache.size >= DAMAGE_CALCULATOR_CACHE_MAX) {
			const oldestKey = damageCalculatorVersionCache.keys().next().value;
			if (oldestKey !== void 0) damageCalculatorVersionCache.delete(oldestKey);
		}
		damageCalculatorVersionCache.set(versionId, result);
		return result;
	})().finally(() => {
		damageCalculatorInFlight.delete(versionId);
	});
	damageCalculatorInFlight.set(versionId, promise);
	return promise;
}
//#endregion
//#region src/lib/server/db/index.ts
var dbUrl = private_env.DB_URL_PROD;
if (!dbUrl) throw new Error(`DB_URL_PROD is not set`);
var db = drizzle({
	client: Postgres(dbUrl ?? ""),
	casing: "snake_case"
});
var getClanList = async (rawPage, search = "", sort = "commendations-desc") => {
	const itemsPerPage = 25;
	const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
	const sortColumn = {
		commendations: clan.commendations,
		members: clan.memberCount,
		id: clan.id,
		tag: clan.tag,
		name: clan.name
	}[sort.replace("-desc", "")] ?? clan.commendations;
	const sortObject = sort.includes("-desc") ? desc(sortColumn) : asc(sortColumn);
	const searchFilter = search.length > 0 ? or(ilike(clan.name, `%${search}%`), ilike(clan.tag, `%${search}%`)) : void 0;
	const tableRowCountQuery = db.select({ count: count() }).from(clan);
	const listQueryBase = db.select({
		id: clan.id,
		name: clan.name,
		tag: clan.tag,
		commendations: clan.commendations,
		memberCount: clan.memberCount
	}).from(clan);
	const listQuery = (searchFilter ? listQueryBase.where(searchFilter) : listQueryBase).orderBy(sortObject, asc(clan.id)).limit(itemsPerPage).offset(itemsPerPage * (page - 1));
	let tableRowCount;
	let items;
	let results;
	if (searchFilter) {
		const [tableRowCountRes, itemsRes, listRes] = await Promise.all([
			tableRowCountQuery,
			db.select({ count: count() }).from(clan).where(searchFilter),
			listQuery
		]);
		tableRowCount = tableRowCountRes[0].count;
		items = itemsRes[0].count;
		results = listRes;
	} else {
		const [tableRowCountRes, listRes] = await Promise.all([tableRowCountQuery, listQuery]);
		tableRowCount = tableRowCountRes[0].count;
		items = tableRowCount;
		results = listRes;
	}
	const pages = Math.ceil(items / itemsPerPage);
	return {
		success: true,
		tableRowCount,
		itemsPerPage,
		items,
		pages,
		results
	};
};
var getClan = async (id) => {
	return {
		success: true,
		results: await db.select({
			id: clan.id,
			name: clan.name,
			tag: clan.tag,
			commendations: clan.commendations,
			memberCount: clan.memberCount,
			quote: clan.quote,
			message1: clan.message1,
			message2: clan.message2,
			updatedAt: clan.updatedAt
		}).from(clan).where(eq(clan.id, id))
	};
};
var getPlayerList = async (rawPage, search = "", sort = "id") => {
	const itemsPerPage = 25;
	const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
	const sortColumn = {
		id: player.id,
		name: player.name,
		lastOnline: player.lastOnline,
		totalPlayTime: player.playedTimeTotal,
		totalLevels: player.ranksTotal
	}[sort.replace("-desc", "")] ?? player.id;
	const sortObject = sort.includes("-desc") ? desc(sortColumn) : asc(sortColumn);
	const searchFilter = search.length > 0 ? ilike(player.name, `%${search}%`) : void 0;
	const tableRowCountQuery = db.select({ count: count() }).from(player);
	const listQueryBase = db.select({
		id: player.id,
		name: player.name,
		lastOnline: player.lastOnline,
		ranks: player.ranks,
		ranksTotal: player.ranksTotal,
		factionId: player.factionId,
		playedTimeTotal: player.playedTimeTotal,
		clanTag: clan.tag
	}).from(player).leftJoin(clan, eq(player.clanId, clan.id));
	const listQuery = (searchFilter ? listQueryBase.where(searchFilter) : listQueryBase).orderBy(sortObject, asc(player.id)).limit(itemsPerPage).offset(itemsPerPage * (page - 1));
	let tableRowCount;
	let items;
	let results;
	if (searchFilter) {
		const [tableRowCountRes, itemsRes, listRes] = await Promise.all([
			tableRowCountQuery,
			db.select({ count: count() }).from(player).where(searchFilter),
			listQuery
		]);
		tableRowCount = tableRowCountRes[0].count;
		items = itemsRes[0].count;
		results = listRes;
	} else {
		const [tableRowCountRes, listRes] = await Promise.all([tableRowCountQuery, listQuery]);
		tableRowCount = tableRowCountRes[0].count;
		items = tableRowCount;
		results = listRes;
	}
	const pages = Math.ceil(items / itemsPerPage);
	return {
		success: true,
		tableRowCount,
		itemsPerPage,
		items,
		pages,
		results
	};
};
var getPlayer = async (id) => {
	return {
		success: true,
		results: await db.select({
			id: player.id,
			name: player.name,
			title: player.title,
			description: player.description,
			joinDate: player.joinDate,
			lastOnline: player.lastOnline,
			updatedAt: player.updatedAt,
			ranks: player.ranks,
			ranksTotal: player.ranksTotal,
			factionId: player.factionId,
			skirmishMatches: player.skirmishMatches,
			allianceMatches: player.allianceMatches,
			playedTime: player.playedTime,
			playedTimeTotal: player.playedTimeTotal,
			clanId: clan.id,
			clanName: clan.name,
			clanTag: clan.tag,
			clanRole: player.clanRole
		}).from(player).leftJoin(clan, eq(player.clanId, clan.id)).where(eq(player.id, id))
	};
};
var getClanMembers = async (id) => {
	return {
		success: true,
		results: await db.select({
			id: player.id,
			name: player.name,
			clanRole: player.clanRole,
			lastOnline: player.lastOnline
		}).from(player).where(eq(player.clanId, id)).orderBy(desc(player.lastOnline))
	};
};
var getFactionLeaderLastSubmissionId = async () => {
	const results = await db.select({ submissionId: factionLeader.submissionId }).from(factionLeader).orderBy(desc(factionLeader.submissionId)).limit(1);
	if (results.length === 0) results.push({ submissionId: 0 });
	return {
		success: true,
		results
	};
};
var getFactionLeaders = async (submissionId) => {
	return {
		success: true,
		results: await db.select().from(factionLeader).where(eq(factionLeader.submissionId, submissionId)).orderBy(asc(factionLeader.factionId), asc(factionLeader.rank))
	};
};
var getFactionLeaderHistoryForPlayer = async (playerId) => {
	return {
		success: true,
		results: await db.select().from(factionLeader).where(eq(factionLeader.userId, playerId)).orderBy(desc(factionLeader.createdAt))
	};
};
var getPlayersFromFactionLeaders = async (search = "") => {
	return {
		success: true,
		results: await db.select({
			userId: factionLeader.userId,
			userName: factionLeader.userName,
			timesAsLeader: count().as("timesAsLeader"),
			effort: sum(factionLeader.efforts).mapWith(Number).as("effort"),
			topEffort: sql`MAX(${factionLeader.efforts})`.as("topEffort")
		}).from(factionLeader).where(ilike(factionLeader.userName, `%${search}%`)).groupBy(factionLeader.userId, factionLeader.userName).orderBy(desc(sql`effort`), asc(factionLeader.userName)).limit(100)
	};
};
var getFactionEffortFromFactionLeaders = async () => {
	return {
		success: true,
		results: await db.select({
			factionId: factionLeader.factionId,
			effort: sum(factionLeader.efforts).mapWith(Number).as("effort"),
			topEffort: sql`MAX(${factionLeader.efforts})`.as("topEffort"),
			fromDate: sql`MIN(${factionLeader.createdAt})`.as("fromDate"),
			toDate: sql`MAX(${factionLeader.createdAt})`.as("toDate")
		}).from(factionLeader).groupBy(factionLeader.factionId).orderBy(desc(sql`effort`), asc(factionLeader.factionId))
	};
};
var getFactionEffortFromFactionLeadersWeekly = async () => {
	return {
		success: true,
		results: await db.select({
			factionId: factionLeader.factionId,
			effort: sum(factionLeader.efforts).mapWith(Number).as("effort"),
			createdAt: sql`MIN(${factionLeader.createdAt})`.as("created_at")
		}).from(factionLeader).groupBy(factionLeader.factionId, factionLeader.submissionId).orderBy(asc(factionLeader.submissionId), asc(factionLeader.factionId))
	};
};
var getFactionLeaderSubmissions = async () => {
	const factionEfforts = db.select({
		submissionId: factionLeader.submissionId,
		factionId: factionLeader.factionId,
		factionEfforts: sum(factionLeader.efforts).mapWith(Number).as("faction_efforts")
	}).from(factionLeader).groupBy(factionLeader.submissionId, factionLeader.factionId).as("sq");
	const topFactionEfforts = db.selectDistinctOn([factionEfforts.submissionId], {
		submissionId: factionEfforts.submissionId,
		factionId: factionEfforts.factionId,
		factionEfforts: factionEfforts.factionEfforts
	}).from(factionEfforts).orderBy(factionEfforts.submissionId, desc(factionEfforts.factionEfforts)).as("top_sq");
	return {
		success: true,
		results: await db.select({
			submissionId: factionLeader.submissionId,
			updatedAt: sql`MAX(${factionLeader.updatedAt})`.as("updated_at"),
			totalEfforts: sum(factionLeader.efforts).mapWith(Number).as("total_efforts"),
			topFactionEffortsId: topFactionEfforts.factionId,
			topFactionEfforts: topFactionEfforts.factionEfforts
		}).from(factionLeader).leftJoin(topFactionEfforts, eq(factionLeader.submissionId, topFactionEfforts.submissionId)).groupBy(factionLeader.submissionId, topFactionEfforts.factionId, topFactionEfforts.factionEfforts).orderBy(desc(factionLeader.submissionId))
	};
};
var getTerritoryStateLastSubmissionId = async () => {
	const results = await db.select({ submissionId: schema.territoryState.submissionId }).from(schema.territoryState).orderBy(desc(schema.territoryState.submissionId)).limit(1);
	if (results.length === 0) results.push({ submissionId: 0 });
	return {
		success: true,
		results
	};
};
var getTerritoryStates = async (submissionId) => {
	return {
		success: true,
		results: await db.select().from(schema.territoryState).where(eq(schema.territoryState.submissionId, submissionId)).orderBy(asc(schema.territoryState.factionId), asc(schema.territoryState.territoryId))
	};
};
var getTerritoryConflictLastSubmissionId = async () => {
	const results = await db.select({ submissionId: schema.territoryConflict.submissionId }).from(schema.territoryConflict).orderBy(desc(schema.territoryConflict.submissionId)).limit(1);
	if (results.length === 0) results.push({ submissionId: 0 });
	return {
		success: true,
		results
	};
};
var getTerritoryConflicts = async (submissionId) => {
	return {
		success: true,
		results: await db.select().from(schema.territoryConflict).where(eq(schema.territoryConflict.submissionId, submissionId)).orderBy(asc(schema.territoryConflict.territoryId), asc(schema.territoryConflict.isDefender))
	};
};
var getTerritoryConflictModifiers = async () => {
	return {
		success: true,
		results: await db.select().from(schema.territoryConflictModifier)
	};
};
var getTerritoryConflictModifiersByConflictId = async (conflictIds) => {
	if (conflictIds.length === 0) return {
		success: true,
		results: []
	};
	return {
		success: true,
		results: await db.select({
			conflictId: schema.territoryConflictModifierPair.conflictId,
			modifierId: schema.territoryConflictModifierPair.modifierId,
			modifier: schema.territoryConflictModifier.modifier,
			amount: schema.territoryConflictModifier.amount,
			additionalInfo: schema.territoryConflictModifier.additionalInfo
		}).from(schema.territoryConflictModifierPair).where(inArray(schema.territoryConflictModifierPair.conflictId, conflictIds)).innerJoin(schema.territoryConflictModifier, eq(schema.territoryConflictModifierPair.modifierId, schema.territoryConflictModifier.id))
	};
};
var getEntityWorldLocations = async () => {
	const versionedLocations = await getLatestWorldLocations();
	return {
		success: true,
		results: versionedLocations && versionedLocations.length > 0 ? [{ json: versionedLocations }] : []
	};
};
var getTerritoryConflictLog = async () => {
	return {
		success: true,
		results: await db.select().from(schema.territoryConflictLog).orderBy(desc(schema.territoryConflictLog.time), asc(schema.territoryConflictLog.type)).limit(300)
	};
};
var getWorldEvents = async () => {
	return {
		success: true,
		results: await db.select().from(schema.worldEvent).orderBy(sql`${schema.worldEvent.completeTime} DESC NULLS FIRST, ${schema.worldEvent.startTime} DESC`)
	};
};
var query = {
	getClanList,
	getClan,
	getPlayerList,
	getClanMembers,
	getFactionLeaderHistoryForPlayer,
	getFactionLeaderLastSubmissionId,
	getFactionLeaders,
	getFactionLeaderSubmissions,
	getTerritoryStateLastSubmissionId,
	getTerritoryStates,
	getTerritoryConflictLastSubmissionId,
	getTerritoryConflictLog,
	getTerritoryConflicts,
	getTerritoryConflictModifiers,
	getTerritoryConflictModifiersByConflictId,
	getEntityWorldLocations,
	getWorldEvents
};

export { calculateGunDamage as $, compareServerConfigVersionsPage as A, getServerConfigVersionsSummary as B, getVersionEntityCounts as C, getEntityDetailWithHistory as D, listEntitySummariesForVersion as E, getClanList as F, db as G, clan as H, sql as I, factionLeader as J, desc as K, eq as L, asc as M, player as N, sha256Hex as O, ingestServerConfig as P, ConfigValidationError as Q, REQUIRED_ENTITY_TYPES as R, checkServerConfigHash as S, territoryConflictModifier as T, territoryConflict as U, territoryConflictModifierPair as V, between as W, territoryState as X, gte as Y, schema as Z, inArray as _, getClanMembers as a, DAMAGE_TYPE_LABELS as a0, TARGET_TYPE_ORDER as a1, DAMAGE_TYPE_ORDER as a2, DAMAGE_MULTIPLIERS as a3, COMPONENT_HP_REFERENCE as a4, getEffectiveTargets as a5, TARGET_TYPE_LABELS as a6, percentDelta as a7, getFactionEffortFromFactionLeadersWeekly as b, getFactionEffortFromFactionLeaders as c, getPlayersFromFactionLeaders as d, getFactionLeaderHistoryForPlayer as e, getFactionLeaderSubmissions as f, getClan as g, getPlayer as h, getDamageCalculatorDataForVersion as i, getDifficultyLevelsForVersion as j, getEntityChangesForVersion as k, getFloatConstantsForVersion as l, getShipModelsForVersion as m, getEntityChangeSummaryForVersion as n, getSkillsForVersion as o, getSystemConfigurationForVersion as p, query as q, resolveServerConfigVersion as r, setServerConfigCacheHeaders as s, getTextForVersion as t, getItemsByTypeForVersion as u, getEntityChangeTypesForVersion as v, getItemsByDecorationTypeForVersion as w, getSkillConfigsRawForVersion as x, getAvatarClassSettingsForVersion as y, listServerConfigVersions as z };
//# sourceMappingURL=db-CXJa_obt.js.map
