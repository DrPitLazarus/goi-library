import { q as query, G as db, I as sql, T as territoryConflictModifier, U as territoryConflict, K as desc, L as eq, M as asc, V as territoryConflictModifierPair } from './db-CXJa_obt.js';
import { a as parseJsonBody, i as isRecord, d as parseOptionalInt, b as isSafeInt, c as isNonEmptyString, e as isFiniteNumber, I as INGEST_LOCK_IDS } from './api-security-DXYgUNTE.js';
import { j as json } from './index.js-kKVsl7iS.js';
import { r as require_Set, a as require_setToArray, b as require_SetCache, c as require_cacheHas, i as isEqual } from './isEqual-DUgqtRpP.js';
import { g as getDefaultExportFromCjs } from './_commonjsHelpers-BFTU3MAI.js';
import 'os';
import 'fs';
import 'util';
import 'diagnostics_channel';
import 'crypto';
import 'net';
import 'tls';
import 'stream';
import 'node:crypto';

/**
 * The base implementation of `_.findIndex` and `_.findLastIndex` without
 * support for iteratee shorthands.
 *
 * @private
 * @param {Array} array The array to inspect.
 * @param {Function} predicate The function invoked per iteration.
 * @param {number} fromIndex The index to search from.
 * @param {boolean} [fromRight] Specify iterating from right to left.
 * @returns {number} Returns the index of the matched value, else `-1`.
 */

var _baseFindIndex;
var hasRequired_baseFindIndex;

function require_baseFindIndex () {
	if (hasRequired_baseFindIndex) return _baseFindIndex;
	hasRequired_baseFindIndex = 1;
	function baseFindIndex(array, predicate, fromIndex, fromRight) {
	  var length = array.length,
	      index = fromIndex + (fromRight ? 1 : -1);

	  while ((fromRight ? index-- : ++index < length)) {
	    if (predicate(array[index], index, array)) {
	      return index;
	    }
	  }
	  return -1;
	}

	_baseFindIndex = baseFindIndex;
	return _baseFindIndex;
}

/**
 * The base implementation of `_.isNaN` without support for number objects.
 *
 * @private
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is `NaN`, else `false`.
 */

var _baseIsNaN;
var hasRequired_baseIsNaN;

function require_baseIsNaN () {
	if (hasRequired_baseIsNaN) return _baseIsNaN;
	hasRequired_baseIsNaN = 1;
	function baseIsNaN(value) {
	  return value !== value;
	}

	_baseIsNaN = baseIsNaN;
	return _baseIsNaN;
}

/**
 * A specialized version of `_.indexOf` which performs strict equality
 * comparisons of values, i.e. `===`.
 *
 * @private
 * @param {Array} array The array to inspect.
 * @param {*} value The value to search for.
 * @param {number} fromIndex The index to search from.
 * @returns {number} Returns the index of the matched value, else `-1`.
 */

var _strictIndexOf;
var hasRequired_strictIndexOf;

function require_strictIndexOf () {
	if (hasRequired_strictIndexOf) return _strictIndexOf;
	hasRequired_strictIndexOf = 1;
	function strictIndexOf(array, value, fromIndex) {
	  var index = fromIndex - 1,
	      length = array.length;

	  while (++index < length) {
	    if (array[index] === value) {
	      return index;
	    }
	  }
	  return -1;
	}

	_strictIndexOf = strictIndexOf;
	return _strictIndexOf;
}

var _baseIndexOf;
var hasRequired_baseIndexOf;

function require_baseIndexOf () {
	if (hasRequired_baseIndexOf) return _baseIndexOf;
	hasRequired_baseIndexOf = 1;
	var baseFindIndex = require_baseFindIndex(),
	    baseIsNaN = require_baseIsNaN(),
	    strictIndexOf = require_strictIndexOf();

	/**
	 * The base implementation of `_.indexOf` without `fromIndex` bounds checks.
	 *
	 * @private
	 * @param {Array} array The array to inspect.
	 * @param {*} value The value to search for.
	 * @param {number} fromIndex The index to search from.
	 * @returns {number} Returns the index of the matched value, else `-1`.
	 */
	function baseIndexOf(array, value, fromIndex) {
	  return value === value
	    ? strictIndexOf(array, value, fromIndex)
	    : baseFindIndex(array, baseIsNaN, fromIndex);
	}

	_baseIndexOf = baseIndexOf;
	return _baseIndexOf;
}

var _arrayIncludes;
var hasRequired_arrayIncludes;

function require_arrayIncludes () {
	if (hasRequired_arrayIncludes) return _arrayIncludes;
	hasRequired_arrayIncludes = 1;
	var baseIndexOf = require_baseIndexOf();

	/**
	 * A specialized version of `_.includes` for arrays without support for
	 * specifying an index to search from.
	 *
	 * @private
	 * @param {Array} [array] The array to inspect.
	 * @param {*} target The value to search for.
	 * @returns {boolean} Returns `true` if `target` is found, else `false`.
	 */
	function arrayIncludes(array, value) {
	  var length = array == null ? 0 : array.length;
	  return !!length && baseIndexOf(array, value, 0) > -1;
	}

	_arrayIncludes = arrayIncludes;
	return _arrayIncludes;
}

/**
 * This function is like `arrayIncludes` except that it accepts a comparator.
 *
 * @private
 * @param {Array} [array] The array to inspect.
 * @param {*} target The value to search for.
 * @param {Function} comparator The comparator invoked per element.
 * @returns {boolean} Returns `true` if `target` is found, else `false`.
 */

var _arrayIncludesWith;
var hasRequired_arrayIncludesWith;

function require_arrayIncludesWith () {
	if (hasRequired_arrayIncludesWith) return _arrayIncludesWith;
	hasRequired_arrayIncludesWith = 1;
	function arrayIncludesWith(array, value, comparator) {
	  var index = -1,
	      length = array == null ? 0 : array.length;

	  while (++index < length) {
	    if (comparator(value, array[index])) {
	      return true;
	    }
	  }
	  return false;
	}

	_arrayIncludesWith = arrayIncludesWith;
	return _arrayIncludesWith;
}

/**
 * This method returns `undefined`.
 *
 * @static
 * @memberOf _
 * @since 2.3.0
 * @category Util
 * @example
 *
 * _.times(2, _.noop);
 * // => [undefined, undefined]
 */

var noop_1;
var hasRequiredNoop;

function requireNoop () {
	if (hasRequiredNoop) return noop_1;
	hasRequiredNoop = 1;
	function noop() {
	  // No operation performed.
	}

	noop_1 = noop;
	return noop_1;
}

var _createSet;
var hasRequired_createSet;

function require_createSet () {
	if (hasRequired_createSet) return _createSet;
	hasRequired_createSet = 1;
	var Set = require_Set(),
	    noop = requireNoop(),
	    setToArray = require_setToArray();

	/** Used as references for various `Number` constants. */
	var INFINITY = 1 / 0;

	/**
	 * Creates a set object of `values`.
	 *
	 * @private
	 * @param {Array} values The values to add to the set.
	 * @returns {Object} Returns the new set.
	 */
	var createSet = !(Set && (1 / setToArray(new Set([,-0]))[1]) == INFINITY) ? noop : function(values) {
	  return new Set(values);
	};

	_createSet = createSet;
	return _createSet;
}

var _baseUniq;
var hasRequired_baseUniq;

function require_baseUniq () {
	if (hasRequired_baseUniq) return _baseUniq;
	hasRequired_baseUniq = 1;
	var SetCache = require_SetCache(),
	    arrayIncludes = require_arrayIncludes(),
	    arrayIncludesWith = require_arrayIncludesWith(),
	    cacheHas = require_cacheHas(),
	    createSet = require_createSet(),
	    setToArray = require_setToArray();

	/** Used as the size to enable large array optimizations. */
	var LARGE_ARRAY_SIZE = 200;

	/**
	 * The base implementation of `_.uniqBy` without support for iteratee shorthands.
	 *
	 * @private
	 * @param {Array} array The array to inspect.
	 * @param {Function} [iteratee] The iteratee invoked per element.
	 * @param {Function} [comparator] The comparator invoked per element.
	 * @returns {Array} Returns the new duplicate free array.
	 */
	function baseUniq(array, iteratee, comparator) {
	  var index = -1,
	      includes = arrayIncludes,
	      length = array.length,
	      isCommon = true,
	      result = [],
	      seen = result;

	  if (comparator) {
	    isCommon = false;
	    includes = arrayIncludesWith;
	  }
	  else if (length >= LARGE_ARRAY_SIZE) {
	    var set = iteratee ? null : createSet(array);
	    if (set) {
	      return setToArray(set);
	    }
	    isCommon = false;
	    includes = cacheHas;
	    seen = new SetCache;
	  }
	  else {
	    seen = iteratee ? [] : result;
	  }
	  outer:
	  while (++index < length) {
	    var value = array[index],
	        computed = iteratee ? iteratee(value) : value;

	    value = (comparator || value !== 0) ? value : 0;
	    if (isCommon && computed === computed) {
	      var seenIndex = seen.length;
	      while (seenIndex--) {
	        if (seen[seenIndex] === computed) {
	          continue outer;
	        }
	      }
	      if (iteratee) {
	        seen.push(computed);
	      }
	      result.push(value);
	    }
	    else if (!includes(seen, computed, comparator)) {
	      if (seen !== result) {
	        seen.push(computed);
	      }
	      result.push(value);
	    }
	  }
	  return result;
	}

	_baseUniq = baseUniq;
	return _baseUniq;
}

var uniqWith_1;
var hasRequiredUniqWith;

function requireUniqWith () {
	if (hasRequiredUniqWith) return uniqWith_1;
	hasRequiredUniqWith = 1;
	var baseUniq = require_baseUniq();

	/**
	 * This method is like `_.uniq` except that it accepts `comparator` which
	 * is invoked to compare elements of `array`. The order of result values is
	 * determined by the order they occur in the array.The comparator is invoked
	 * with two arguments: (arrVal, othVal).
	 *
	 * @static
	 * @memberOf _
	 * @since 4.0.0
	 * @category Array
	 * @param {Array} array The array to inspect.
	 * @param {Function} [comparator] The comparator invoked per element.
	 * @returns {Array} Returns the new duplicate free array.
	 * @example
	 *
	 * var objects = [{ 'x': 1, 'y': 2 }, { 'x': 2, 'y': 1 }, { 'x': 1, 'y': 2 }];
	 *
	 * _.uniqWith(objects, _.isEqual);
	 * // => [{ 'x': 1, 'y': 2 }, { 'x': 2, 'y': 1 }]
	 */
	function uniqWith(array, comparator) {
	  comparator = typeof comparator == 'function' ? comparator : undefined;
	  return (array && array.length) ? baseUniq(array, undefined, comparator) : [];
	}

	uniqWith_1 = uniqWith;
	return uniqWith_1;
}

var uniqWithExports = requireUniqWith();
var uniqWith = /*@__PURE__*/getDefaultExportFromCjs(uniqWithExports);

//#region src/routes/api/territory-conflicts/+server.ts
var GET = async () => {
	const lastSubmissionId = (await query.getTerritoryConflictLastSubmissionId()).results[0].submissionId;
	return json(await query.getTerritoryConflicts(lastSubmissionId));
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const rawJson = parsed.data;
	if (!isRecord(rawJson) || !Array.isArray(rawJson.data)) return json({
		success: false,
		message: "Invalid conflict payload."
	}, { status: 400 });
	const submitterId = parseOptionalInt(rawJson.submitterId) ?? -1;
	const allModifiers = [];
	const transformedConflicts = [];
	const conflictModifierPairs = [];
	let conflictEntryCount = 0;
	for (const conflict of rawJson.data) {
		if (!isRecord(conflict) || !isSafeInt(conflict.LocationId) || !isRecord(conflict.Attacker) || !isRecord(conflict.Defender)) return json({
			success: false,
			message: "Invalid conflict entry."
		}, { status: 400 });
		const territoryId = conflict.LocationId;
		for (const [index, side] of [conflict.Attacker, conflict.Defender].entries()) {
			if (!isSafeInt(side.FactionId) || !isSafeInt(side.Efforts) || !isSafeInt(side.Goal) || !isSafeInt(side.AdditionalGoal) || !isSafeInt(side.Wall) || !isSafeInt(side.LeaderVoteLevel)) return json({
				success: false,
				message: "Invalid conflict side entry."
			}, { status: 400 });
			transformedConflicts.push({
				territoryId,
				factionId: side.FactionId,
				isDefender: index === 1,
				efforts: side.Efforts,
				goal: side.Goal,
				additionalGoal: side.AdditionalGoal,
				wall: side.Wall,
				leadersDeployedCount: side.LeaderVoteLevel
			});
			const rawModifiers = side.Modifiers === void 0 || side.Modifiers === null ? [] : side.Modifiers;
			if (!Array.isArray(rawModifiers)) return json({
				success: false,
				message: "Invalid conflict modifiers."
			}, { status: 400 });
			if (rawModifiers.length > 0) {
				const parsedModifiers = [];
				for (const mod of rawModifiers) {
					if (!isRecord(mod) || !isNonEmptyString(mod.Modifier) || !isFiniteNumber(mod.Amount)) return json({
						success: false,
						message: "Invalid modifier entry."
					}, { status: 400 });
					const additionalInfo = mod.AdditionalInfo === null || mod.AdditionalInfo === void 0 ? null : String(mod.AdditionalInfo);
					parsedModifiers.push({
						modifier: mod.Modifier,
						amount: Number(mod.Amount.toFixed(2)),
						additionalInfo
					});
				}
				allModifiers.push(...parsedModifiers);
				conflictModifierPairs.push({
					index: conflictEntryCount,
					modifiers: parsedModifiers
				});
			}
			conflictEntryCount++;
		}
	}
	if (transformedConflicts.length === 0) return json({
		success: false,
		message: "No conflicts."
	}, { status: 400 });
	const uniqueInputModifiers = uniqWith(allModifiers, isEqual);
	return json(await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.TERRITORY_CONFLICTS})`);
		let dbConflictModifiers = await tx.select().from(territoryConflictModifier);
		if (uniqueInputModifiers.length > 0) {
			const existingKeys = new Set(dbConflictModifiers.map((m) => `${m.modifier}\0${Number(m.amount).toFixed(2)}\0${m.additionalInfo ?? ""}`));
			const modifiersNotInTable = uniqueInputModifiers.filter((m) => !existingKeys.has(`${m.modifier}\0${m.amount.toFixed(2)}\0${m.additionalInfo ?? ""}`)).map((m) => ({
				...m,
				submitterId
			}));
			if (modifiersNotInTable.length > 0) {
				await tx.insert(territoryConflictModifier).values(modifiersNotInTable).onConflictDoNothing();
				dbConflictModifiers = await tx.select().from(territoryConflictModifier);
			}
		}
		const [lastRow] = await tx.select({ submissionId: territoryConflict.submissionId }).from(territoryConflict).orderBy(desc(territoryConflict.submissionId)).limit(1);
		const lastSubmissionId = lastRow?.submissionId ?? 0;
		if (isEqual(transformedConflicts, await tx.select({
			territoryId: territoryConflict.territoryId,
			factionId: territoryConflict.factionId,
			isDefender: territoryConflict.isDefender,
			efforts: territoryConflict.efforts,
			goal: territoryConflict.goal,
			additionalGoal: territoryConflict.additionalGoal,
			wall: territoryConflict.wall,
			leadersDeployedCount: territoryConflict.leadersDeployedCount
		}).from(territoryConflict).where(eq(territoryConflict.submissionId, lastSubmissionId)).orderBy(asc(territoryConflict.territoryId), asc(territoryConflict.isDefender)))) return {
			success: true,
			message: "Current. Database not updated."
		};
		const rowsToInsert = transformedConflicts.map((conflict) => ({
			...conflict,
			submissionId: lastSubmissionId + 1,
			submitterId
		}));
		const returnedIds = await tx.insert(territoryConflict).values(rowsToInsert).returning({ id: territoryConflict.id });
		if (returnedIds.length !== rowsToInsert.length) throw new Error("Unexpected conflict insert count.");
		if (conflictModifierPairs.length > 0) {
			const modifierLookup = /* @__PURE__ */ new Map();
			for (const item of dbConflictModifiers) modifierLookup.set(`${item.modifier}\0${Number(item.amount).toFixed(2)}\0${item.additionalInfo ?? ""}`, item.id);
			const pairsToInsert = [];
			for (const conflictModifierPair of conflictModifierPairs) {
				const returnedRow = returnedIds[conflictModifierPair.index];
				if (!returnedRow) continue;
				for (const modifier of conflictModifierPair.modifiers) {
					const modifierId = modifierLookup.get(`${modifier.modifier}\0${modifier.amount.toFixed(2)}\0${modifier.additionalInfo ?? ""}`);
					if (modifierId) pairsToInsert.push({
						conflictId: returnedRow.id,
						modifierId
					});
				}
			}
			if (pairsToInsert.length > 0) await tx.insert(territoryConflictModifierPair).values(pairsToInsert).onConflictDoNothing();
		}
		return { success: true };
	}));
};

export { GET, POST };
//# sourceMappingURL=_server.ts-_m6sr9MQ.js.map
