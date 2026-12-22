import { r as __toESM, t as __commonJSMin } from "../../../../chunks/rolldown-runtime.js";
import { t as query } from "../../../../chunks/db.js";
import { a as isRecord, c as parseOptionalInt, i as isNonEmptyString, o as isSafeInt, r as isFiniteNumber, s as parseJsonBody, t as INGEST_LOCK_IDS } from "../../../../chunks/api-security.js";
import { A as territoryConflictModifierPair, O as territoryConflict, k as territoryConflictModifier } from "../../../../chunks/game-data.js";
import { D as sql, n as asc, o as eq, r as desc, t as db } from "../../../../chunks/client.js";
import { a as require__SetCache, i as require__cacheHas, n as require__Set, r as require__setToArray, t as require_isEqual } from "../../../../chunks/isEqual.js";
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseFindIndex.js
var require__baseFindIndex = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
	function baseFindIndex(array, predicate, fromIndex, fromRight) {
		var length = array.length, index = fromIndex + (fromRight ? 1 : -1);
		while (fromRight ? index-- : ++index < length) if (predicate(array[index], index, array)) return index;
		return -1;
	}
	module.exports = baseFindIndex;
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsNaN.js
var require__baseIsNaN = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* The base implementation of `_.isNaN` without support for number objects.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is `NaN`, else `false`.
	*/
	function baseIsNaN(value) {
		return value !== value;
	}
	module.exports = baseIsNaN;
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_strictIndexOf.js
var require__strictIndexOf = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
	function strictIndexOf(array, value, fromIndex) {
		var index = fromIndex - 1, length = array.length;
		while (++index < length) if (array[index] === value) return index;
		return -1;
	}
	module.exports = strictIndexOf;
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIndexOf.js
var require__baseIndexOf = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseFindIndex = require__baseFindIndex();
	var baseIsNaN = require__baseIsNaN();
	var strictIndexOf = require__strictIndexOf();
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
		return value === value ? strictIndexOf(array, value, fromIndex) : baseFindIndex(array, baseIsNaN, fromIndex);
	}
	module.exports = baseIndexOf;
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayIncludes.js
var require__arrayIncludes = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIndexOf = require__baseIndexOf();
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
		return !!(array == null ? 0 : array.length) && baseIndexOf(array, value, 0) > -1;
	}
	module.exports = arrayIncludes;
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayIncludesWith.js
var require__arrayIncludesWith = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* This function is like `arrayIncludes` except that it accepts a comparator.
	*
	* @private
	* @param {Array} [array] The array to inspect.
	* @param {*} target The value to search for.
	* @param {Function} comparator The comparator invoked per element.
	* @returns {boolean} Returns `true` if `target` is found, else `false`.
	*/
	function arrayIncludesWith(array, value, comparator) {
		var index = -1, length = array == null ? 0 : array.length;
		while (++index < length) if (comparator(value, array[index])) return true;
		return false;
	}
	module.exports = arrayIncludesWith;
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/noop.js
var require_noop = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
	function noop() {}
	module.exports = noop;
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_createSet.js
var require__createSet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Set = require__Set();
	var noop = require_noop();
	var setToArray = require__setToArray();
	module.exports = !(Set && 1 / setToArray(new Set([, -0]))[1] == 1 / 0) ? noop : function(values) {
		return new Set(values);
	};
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseUniq.js
var require__baseUniq = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var SetCache = require__SetCache();
	var arrayIncludes = require__arrayIncludes();
	var arrayIncludesWith = require__arrayIncludesWith();
	var cacheHas = require__cacheHas();
	var createSet = require__createSet();
	var setToArray = require__setToArray();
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
		var index = -1, includes = arrayIncludes, length = array.length, isCommon = true, result = [], seen = result;
		if (comparator) {
			isCommon = false;
			includes = arrayIncludesWith;
		} else if (length >= LARGE_ARRAY_SIZE) {
			var set = iteratee ? null : createSet(array);
			if (set) return setToArray(set);
			isCommon = false;
			includes = cacheHas;
			seen = new SetCache();
		} else seen = iteratee ? [] : result;
		outer: while (++index < length) {
			var value = array[index], computed = iteratee ? iteratee(value) : value;
			value = comparator || value !== 0 ? value : 0;
			if (isCommon && computed === computed) {
				var seenIndex = seen.length;
				while (seenIndex--) if (seen[seenIndex] === computed) continue outer;
				if (iteratee) seen.push(computed);
				result.push(value);
			} else if (!includes(seen, computed, comparator)) {
				if (seen !== result) seen.push(computed);
				result.push(value);
			}
		}
		return result;
	}
	module.exports = baseUniq;
}));
// node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/uniqWith.js
var require_uniqWith = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseUniq = require__baseUniq();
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
		comparator = typeof comparator == "function" ? comparator : void 0;
		return array && array.length ? baseUniq(array, void 0, comparator) : [];
	}
	module.exports = uniqWith;
}));
// src/routes/api/territory-conflicts/+server.ts
var import_isEqual = /* @__PURE__ */ __toESM(require_isEqual(), 1);
var import_uniqWith = /* @__PURE__ */ __toESM(require_uniqWith(), 1);
var GET = async () => {
	const lastSubmissionId = (await query.getTerritoryConflictLastSubmissionId()).results[0].submissionId;
	const lastConflicts = await query.getTerritoryConflicts(lastSubmissionId);
	return Response.json(lastConflicts);
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const rawJson = parsed.data;
	if (!isRecord(rawJson) || !Array.isArray(rawJson.data)) return Response.json({
		success: false,
		message: "Invalid conflict payload."
	}, { status: 400 });
	const submitterId = parseOptionalInt(rawJson.submitterId) ?? -1;
	const allModifiers = [];
	const transformedConflicts = [];
	const conflictModifierPairs = [];
	let conflictEntryCount = 0;
	for (const conflict of rawJson.data) {
		if (!isRecord(conflict) || !isSafeInt(conflict.LocationId) || !isRecord(conflict.Attacker) || !isRecord(conflict.Defender)) return Response.json({
			success: false,
			message: "Invalid conflict entry."
		}, { status: 400 });
		const territoryId = conflict.LocationId;
		for (const [index, side] of [conflict.Attacker, conflict.Defender].entries()) {
			if (!isSafeInt(side.FactionId) || !isSafeInt(side.Efforts) || !isSafeInt(side.Goal) || !isSafeInt(side.AdditionalGoal) || !isSafeInt(side.Wall) || !isSafeInt(side.LeaderVoteLevel)) return Response.json({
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
			if (!Array.isArray(rawModifiers)) return Response.json({
				success: false,
				message: "Invalid conflict modifiers."
			}, { status: 400 });
			if (rawModifiers.length > 0) {
				const parsedModifiers = [];
				for (const mod of rawModifiers) {
					if (!isRecord(mod) || !isNonEmptyString(mod.Modifier) || !isFiniteNumber(mod.Amount)) return Response.json({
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
	if (transformedConflicts.length === 0) return Response.json({
		success: false,
		message: "No conflicts."
	}, { status: 400 });
	const uniqueInputModifiers = (0, import_uniqWith.default)(allModifiers, import_isEqual.default);
	const result = await db.transaction(async (tx) => {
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
		const lastConflicts = await tx.select({
			territoryId: territoryConflict.territoryId,
			factionId: territoryConflict.factionId,
			isDefender: territoryConflict.isDefender,
			efforts: territoryConflict.efforts,
			goal: territoryConflict.goal,
			additionalGoal: territoryConflict.additionalGoal,
			wall: territoryConflict.wall,
			leadersDeployedCount: territoryConflict.leadersDeployedCount
		}).from(territoryConflict).where(eq(territoryConflict.submissionId, lastSubmissionId)).orderBy(asc(territoryConflict.territoryId), asc(territoryConflict.isDefender));
		if ((0, import_isEqual.default)(transformedConflicts, lastConflicts)) return {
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
	});
	return Response.json(result);
};
export { GET, POST };

//# sourceMappingURL=_server.ts.js.map