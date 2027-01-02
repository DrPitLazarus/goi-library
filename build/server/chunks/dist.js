// node_modules/.pnpm/tailwind-variants@4.1.0/node_modules/tailwind-variants/dist/chunk-K5X3OHSH.js
var isArray = Array.isArray;
var joinClassValue = (value) => {
	if (!value && value !== 0 && value !== 0n) return "";
	if (typeof value === "string") return value;
	if (typeof value === "number") {
		if (value !== value) return "";
		return "" + value;
	}
	if (typeof value === "bigint") return "" + value;
	let result = "";
	if (isArray(value)) {
		const length = value.length;
		for (let index = 0; index < length; index++) {
			const item = value[index];
			if (!item && item !== 0 && item !== 0n) continue;
			const resolved = typeof item === "string" ? item : joinClassValue(item);
			if (resolved) {
				if (result) result += " ";
				result += resolved;
			}
		}
		return result;
	}
	if (typeof value === "object") {
		for (const key in value) if (value[key]) {
			if (result) result += " ";
			result += key;
		}
	}
	return result;
};
var SPACE_REGEX = /\s+/g;
var isArray2 = Array.isArray;
var removeExtraSpaces = (str) => {
	if (typeof str !== "string" || !str) return str;
	return str.replace(SPACE_REGEX, " ").trim();
};
var NON_NORMAL_WHITESPACE = / {2}|[\t-\r\u00a0]/;
var stringNeedsNormalize = (str) => {
	const len = str.length;
	if (len === 0) return false;
	return str.charCodeAt(0) === 32 || str.charCodeAt(len - 1) === 32 || NON_NORMAL_WHITESPACE.test(str);
};
var normalizeClassString = (str) => stringNeedsNormalize(str) ? removeExtraSpaces(str) : str;
var cx = function cx2() {
	const length = arguments.length;
	let result = "";
	let index = 0;
	for (; index < length; index++) {
		const item = arguments[index];
		if (!item && item !== 0 && item !== 0n) continue;
		if (typeof item !== "string") break;
		if (result) result += " ";
		result += item;
	}
	for (; index < length; index++) {
		const item = arguments[index];
		if (!item && item !== 0 && item !== 0n) continue;
		const resolved = typeof item === "string" ? item : joinClassValue(item);
		if (resolved) {
			if (result) result += " ";
			result += resolved;
		}
	}
	if (!result) return "";
	return stringNeedsNormalize(result) ? removeExtraSpaces(result) : result;
};
var falsyToString = (value) => value === false ? "false" : value === true ? "true" : value === 0 ? "0" : value;
var isEmptyObject = (obj) => {
	if (!obj || typeof obj !== "object") return true;
	for (const _ in obj) return false;
	return true;
};
var joinObjects = (obj1, obj2) => {
	const target = obj1;
	for (const key in obj2) if (Object.hasOwn(obj2, key)) {
		const val2 = obj2[key];
		if (key in target) target[key] = cx(target[key], val2);
		else target[key] = val2;
	}
	return obj1;
};
var flat = (arr, target) => {
	for (let i = 0; i < arr.length; i++) {
		const el = arr[i];
		if (isArray2(el)) flat(el, target);
		else if (el) target.push(el);
	}
};
var flatMergeArrays = (...arrays) => {
	const result = [];
	flat(arrays, result);
	return result;
};
var isPlainObject$1 = (value) => typeof value === "object" && value !== null && !isArray2(value);
var mergeObjects = (obj1, obj2) => {
	const record1 = obj1;
	const record2 = obj2;
	const result = {};
	for (const key in record1) {
		const val1 = record1[key];
		if (key in record2) {
			const val2 = record2[key];
			if (isArray2(val1) || isArray2(val2)) result[key] = flatMergeArrays(val2, val1);
			else if (isPlainObject$1(val1) && isPlainObject$1(val2)) result[key] = mergeObjects(val1, val2);
			else if (isPlainObject$1(val1) && typeof val2 === "string") result[key] = mergeObjects(val1, { base: val2 });
			else if (typeof val1 === "string" && isPlainObject$1(val2)) result[key] = mergeObjects({ base: val1 }, val2);
			else result[key] = val2 + " " + val1;
		} else result[key] = val1;
	}
	for (const key in record2) if (!(key in record1)) result[key] = record2[key];
	return result;
};
// node_modules/.pnpm/tailwind-variants@4.1.0/node_modules/tailwind-variants/dist/chunk-SRPN2IPX.js
var defaultConfig = {
	twMerge: true,
	twMergeConfig: {}
};
var VARIANT_CACHE_LIMIT = 256;
var CACHE_MISS = /* @__PURE__ */ Symbol("tv-cache-miss");
var hasClassOverride = (props) => (props == null ? void 0 : props.class) != null && props.class !== "" || (props == null ? void 0 : props.className) != null && props.className !== "";
var NON_FINITE = /* @__PURE__ */ Symbol("tv-non-finite");
var stringifyFiniteOrThrow = (_key, value) => {
	if (typeof value === "number" && !Number.isFinite(value)) throw NON_FINITE;
	return value;
};
var UNCACHEABLE = /* @__PURE__ */ Symbol("tv-uncacheable");
var NULL_TOKEN = /* @__PURE__ */ Symbol("tv-null");
var toPropsToken = (value) => {
	if (value === void 0) return "";
	if (value === null) return NULL_TOKEN;
	const type = typeof value;
	if (type === "string") return value;
	if (type === "boolean") return value ? "true" : "false";
	if (type === "number") return Number.isNaN(value) ? "false" : String(value);
	return UNCACHEABLE;
};
var readOwn = (record, key) => {
	if (record == null) return void 0;
	const value = record[key];
	return typeof value === "function" && !Object.hasOwn(record, key) ? void 0 : value;
};
var resolvePropValue = (key, defaultVariants, props, slotProps) => {
	const slotValue = readOwn(slotProps, key);
	if (slotValue !== void 0) return slotValue;
	const propValue = readOwn(props, key);
	return propValue !== void 0 ? propValue : readOwn(defaultVariants, key);
};
var COMPOUNDS_UNCHANGED = 0;
var COMPOUNDS_CHANGED = 1;
var COMPOUNDS_UNSAFE = 2;
var KIND_PRIMITIVE = 0;
var KIND_ARRAY = 1;
var KIND_OBJECT = 2;
var KIND_JSON = 3;
var MATCH = 0;
var MISMATCH = 1;
var UNSAFE = 2;
var isPlainObject = (value) => {
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
};
var isNonFiniteNumber = (value) => typeof value === "number" && !Number.isFinite(value);
var recordJson = (snapshot, index, value) => {
	try {
		snapshot.kinds[index] = KIND_JSON;
		snapshot.tokens[index] = JSON.stringify(value, stringifyFiniteOrThrow);
		return true;
	} catch {
		return false;
	}
};
var recordValue = (snapshot, index, value) => {
	if (value === null || typeof value !== "object") {
		snapshot.kinds[index] = KIND_PRIMITIVE;
		snapshot.tokens[index] = value;
		return true;
	}
	if (Array.isArray(value)) {
		for (let i = 0; i < value.length; i++) {
			const item = value[i];
			if (item !== null && typeof item === "object") return recordJson(snapshot, index, value);
			if (isNonFiniteNumber(item)) return false;
		}
		snapshot.kinds[index] = KIND_ARRAY;
		snapshot.tokens[index] = value.slice();
		return true;
	}
	if (isPlainObject(value)) {
		const flat = [];
		for (const key in value) {
			const item = value[key];
			if (isNonFiniteNumber(item)) return false;
			if (item !== null && typeof item === "object") return recordJson(snapshot, index, value);
			if (typeof item === "bigint") return false;
			flat.push(key, item);
		}
		snapshot.kinds[index] = KIND_OBJECT;
		snapshot.tokens[index] = flat;
		return true;
	}
	return recordJson(snapshot, index, value);
};
var matchValue = (kind, token, value) => {
	if (kind === KIND_PRIMITIVE) return Object.is(token, value) ? MATCH : MISMATCH;
	if (value === null || typeof value !== "object") return MISMATCH;
	if (kind === KIND_ARRAY) {
		const items = token;
		if (!Array.isArray(value) || value.length !== items.length) return MISMATCH;
		for (let i = 0; i < items.length; i++) if (!Object.is(items[i], value[i])) return MISMATCH;
		return MATCH;
	}
	if (kind === KIND_OBJECT) {
		if (Array.isArray(value) || !isPlainObject(value)) return MISMATCH;
		const flat = token;
		let j = 0;
		for (const key in value) {
			if (j >= flat.length || flat[j] !== key) return MISMATCH;
			if (!Object.is(flat[j + 1], value[key])) return MISMATCH;
			j += 2;
		}
		return j === flat.length ? MATCH : MISMATCH;
	}
	try {
		return JSON.stringify(value, stringifyFiniteOrThrow) === token ? MATCH : MISMATCH;
	} catch {
		return UNSAFE;
	}
};
var slotsValue = (slots) => Array.isArray(slots) ? slots : void 0;
var recordSlots = (snapshot, index, slots) => {
	const value = slotsValue(slots);
	snapshot.kinds[index] = value === void 0 ? KIND_PRIMITIVE : KIND_ARRAY;
	snapshot.tokens[index] = value === void 0 ? void 0 : value.slice();
};
var takeSnapshot = (snapshot, compoundVariants, compoundSlots) => {
	let index = 0;
	for (let i = 0; i < compoundVariants.length; i++) {
		const { conditionKeys, source } = compoundVariants[i];
		for (let j = 0; j < conditionKeys.length; j++) if (!recordValue(snapshot, index++, source[conditionKeys[j]])) return false;
		if (!recordValue(snapshot, index++, source.class)) return false;
		if (!recordValue(snapshot, index++, source.className)) return false;
	}
	for (let i = 0; i < compoundSlots.length; i++) {
		const { conditionKeys, source } = compoundSlots[i];
		for (let j = 0; j < conditionKeys.length; j++) if (!recordValue(snapshot, index++, source[conditionKeys[j]])) return false;
		recordSlots(snapshot, index++, source.slots);
		if (!recordValue(snapshot, index++, source.class)) return false;
		if (!recordValue(snapshot, index++, source.className)) return false;
	}
	snapshot.kinds.length = index;
	snapshot.tokens.length = index;
	return true;
};
var compareSnapshot = ({ kinds, tokens }, compoundVariants, compoundSlots) => {
	const size = kinds.length;
	let index = 0;
	let state;
	for (let i = 0; i < compoundVariants.length; i++) {
		const { conditionKeys, source } = compoundVariants[i];
		if (index + conditionKeys.length + 2 > size) return MISMATCH;
		for (let j = 0; j < conditionKeys.length; j++, index++) {
			state = matchValue(kinds[index], tokens[index], source[conditionKeys[j]]);
			if (state !== MATCH) return state;
		}
		state = matchValue(kinds[index], tokens[index], source.class);
		if (state !== MATCH) return state;
		index++;
		state = matchValue(kinds[index], tokens[index], source.className);
		if (state !== MATCH) return state;
		index++;
	}
	for (let i = 0; i < compoundSlots.length; i++) {
		const { conditionKeys, source } = compoundSlots[i];
		if (index + conditionKeys.length + 3 > size) return MISMATCH;
		for (let j = 0; j < conditionKeys.length; j++, index++) {
			state = matchValue(kinds[index], tokens[index], source[conditionKeys[j]]);
			if (state !== MATCH) return state;
		}
		state = matchValue(kinds[index], tokens[index], slotsValue(source.slots));
		if (state !== MATCH) return state;
		index++;
		state = matchValue(kinds[index], tokens[index], source.class);
		if (state !== MATCH) return state;
		index++;
		state = matchValue(kinds[index], tokens[index], source.className);
		if (state !== MATCH) return state;
		index++;
	}
	return index === size ? MATCH : MISMATCH;
};
var createCompoundsGuard = () => {
	let snapshot = null;
	return (compoundVariants, compoundSlots) => {
		if (snapshot !== null) {
			const state = compareSnapshot(snapshot, compoundVariants, compoundSlots);
			if (state === MATCH) return COMPOUNDS_UNCHANGED;
			if (state === UNSAFE) {
				snapshot = null;
				return COMPOUNDS_UNSAFE;
			}
		}
		const next = {
			kinds: [],
			tokens: []
		};
		if (!takeSnapshot(next, compoundVariants, compoundSlots)) {
			snapshot = null;
			return COMPOUNDS_UNSAFE;
		}
		snapshot = next;
		return COMPOUNDS_CHANGED;
	};
};
var createPropsNode = () => ({
	children: /* @__PURE__ */ new Map(),
	defaults: null,
	hasLeaf: false,
	leaf: void 0
});
var walkKey = (node, token, fromDefaults, create) => {
	var _a;
	let next = fromDefaults ? (_a = node.defaults) == null ? void 0 : _a.get(token) : node.children.get(token);
	if (!next) {
		if (!create) return void 0;
		next = createPropsNode();
		(fromDefaults ? node.defaults ??= /* @__PURE__ */ new Map() : node.children).set(token, next);
	}
	return next;
};
var createPropsCache = (keys, limit = VARIANT_CACHE_LIMIT) => {
	let primary = createPropsNode();
	let secondary = null;
	let size = 0;
	const lookup = (root, defaultVariants, props, create) => {
		let node = root;
		for (let i = 0; i < keys.length; i++) {
			const key = keys[i];
			let value = readOwn(props, key);
			const fromDefaults = value === void 0;
			if (fromDefaults) value = readOwn(defaultVariants, key);
			const token = toPropsToken(value);
			if (token === UNCACHEABLE) return UNCACHEABLE;
			node = walkKey(node, token, fromDefaults, create);
			if (!node) return void 0;
		}
		return node;
	};
	return {
		get(defaultVariants, props) {
			const node = lookup(primary, defaultVariants, props, false);
			if (node === UNCACHEABLE) return UNCACHEABLE;
			if (node && node.hasLeaf) return node.leaf;
			if (secondary) {
				const fallback = lookup(secondary, defaultVariants, props, false);
				if (fallback === UNCACHEABLE) return UNCACHEABLE;
				if (fallback && fallback.hasLeaf) {
					const promoted = lookup(primary, defaultVariants, props, true);
					if (promoted !== UNCACHEABLE && promoted) {
						if (!promoted.hasLeaf) size++;
						promoted.hasLeaf = true;
						promoted.leaf = fallback.leaf;
					}
					return fallback.leaf;
				}
			}
			return CACHE_MISS;
		},
		set(defaultVariants, props, value) {
			if (size >= limit) {
				secondary = primary;
				primary = createPropsNode();
				size = 0;
			}
			const node = lookup(primary, defaultVariants, props, true);
			if (node === UNCACHEABLE || !node) return;
			if (!node.hasLeaf) size++;
			node.hasLeaf = true;
			node.leaf = value;
		}
	};
};
var createLazyOverrideMerge = (merge) => {
	return (core, props) => {
		if (!hasClassOverride(props)) return core;
		return merge.override(core, props.class, props.className);
	};
};
var emptyRecipe = () => ({
	base: void 0,
	variants: {},
	defaultVariants: {},
	slots: {},
	compoundVariants: [],
	compoundSlots: []
});
var recipeFromComponent = (component) => ({
	base: component.base,
	variants: component.variants ?? {},
	defaultVariants: component.defaultVariants ?? {},
	slots: component.slots ?? {},
	compoundVariants: component.compoundVariants ?? [],
	compoundSlots: component.compoundSlots ?? []
});
var mergeRecipe = (acc, next) => {
	const base = acc.base != null || next.base != null ? cx(acc.base, next.base) : void 0;
	const variants = isEmptyObject(next.variants) ? acc.variants : isEmptyObject(acc.variants) ? next.variants : mergeObjects(next.variants, acc.variants);
	const defaultVariants = isEmptyObject(next.defaultVariants) ? acc.defaultVariants : {
		...acc.defaultVariants,
		...next.defaultVariants
	};
	const accSlotsEmpty = isEmptyObject(acc.slots);
	const nextSlotsEmpty = isEmptyObject(next.slots);
	let slots;
	if (accSlotsEmpty && nextSlotsEmpty) slots = {};
	else if (accSlotsEmpty) slots = acc.base != null ? joinObjects({ base: acc.base }, { ...next.slots }) : { ...next.slots };
	else if (nextSlotsEmpty) slots = next.base != null ? joinObjects({ ...acc.slots }, { base: next.base }) : { ...acc.slots };
	else slots = joinObjects({ ...acc.slots }, next.slots);
	const compoundVariants = isEmptyObject(next.compoundVariants) ? acc.compoundVariants : isEmptyObject(acc.compoundVariants) ? next.compoundVariants : flatMergeArrays(acc.compoundVariants, next.compoundVariants);
	const compoundSlots = isEmptyObject(next.compoundSlots) ? acc.compoundSlots : isEmptyObject(acc.compoundSlots) ? next.compoundSlots : flatMergeArrays(acc.compoundSlots, next.compoundSlots);
	return {
		base,
		variants,
		defaultVariants,
		slots,
		compoundVariants,
		compoundSlots
	};
};
var foldParents = (parents) => {
	let acc = emptyRecipe();
	for (let i = 0; i < parents.length; i++) acc = mergeRecipe(acc, recipeFromComponent(parents[i]));
	return acc;
};
var normalizeClassValue = (value) => value ? normalizeClassString(joinClassValue(value)) : "";
var normalizeCompoundClasses = (source) => {
	const first = normalizeClassValue(source.class);
	const second = normalizeClassValue(source.className);
	if (!first) return second;
	if (!second) return first;
	return first + " " + second;
};
var appendSlotClasses = (target, slotKey, classes) => {
	if (!classes) return;
	const existing = target[slotKey];
	target[slotKey] = existing ? existing + " " + classes : classes;
};
var normalizeCompoundSlotClasses = (source) => {
	const target = {};
	const values = [source.class, source.className];
	for (let i = 0; i < values.length; i++) {
		const value = values[i];
		if (typeof value === "string" || Array.isArray(value)) appendSlotClasses(target, "base", normalizeClassValue(value));
		else if (value && typeof value === "object") for (const slotKey in value) appendSlotClasses(target, slotKey, normalizeClassValue(value[slotKey]));
	}
	return target;
};
var compileVariants = (variants, variantKeys) => {
	const compiledVariants = [];
	for (let i = 0; i < variantKeys.length; i++) {
		const key = variantKeys[i];
		const values = variants[key];
		compiledVariants.push({
			key,
			values,
			isEmpty: isEmptyObject(values),
			normalizedFrom: null,
			normalized: null
		});
	}
	return compiledVariants;
};
var normalizeVariantOption = (variant, optionKey, raw, slotMode) => {
	let normalized;
	if (!slotMode || typeof raw === "string" || Array.isArray(raw)) normalized = normalizeClassValue(raw);
	else if (raw && typeof raw === "object") {
		const map = {};
		for (const slotKey in raw) {
			const classes = normalizeClassValue(raw[slotKey]);
			if (classes) map[slotKey] = classes;
		}
		normalized = map;
	} else normalized = "";
	(variant.normalizedFrom ??= {})[optionKey] = raw;
	(variant.normalized ??= {})[optionKey] = normalized;
	return normalized;
};
var invalidateCompoundClasses = (compoundVariants, compoundSlots) => {
	for (let i = 0; i < compoundVariants.length; i++) {
		compoundVariants[i].classes = null;
		compoundVariants[i].slotClasses = null;
	}
	for (let i = 0; i < compoundSlots.length; i++) compoundSlots[i].classes = null;
};
var compileCompoundVariants = (compoundVariants) => {
	if (!Array.isArray(compoundVariants) || compoundVariants.length === 0) return [];
	const result = [];
	for (let i = 0; i < compoundVariants.length; i++) {
		const compoundVariant = compoundVariants[i];
		const conditionKeys = [];
		for (const key in compoundVariant) if (key !== "class" && key !== "className") conditionKeys.push(key);
		result.push({
			conditionKeys,
			source: compoundVariant,
			classes: null,
			slotClasses: null
		});
	}
	return result;
};
var compileCompoundSlots = (compoundSlots) => {
	if (!Array.isArray(compoundSlots) || compoundSlots.length === 0) return [];
	const result = [];
	for (let i = 0; i < compoundSlots.length; i++) {
		const compoundSlot = compoundSlots[i];
		const conditionKeys = [];
		for (const key in compoundSlot) if (key !== "slots" && key !== "class" && key !== "className") conditionKeys.push(key);
		result.push({
			conditionKeys,
			source: compoundSlot,
			classes: null
		});
	}
	return result;
};
var indexCompoundSlotsBySlot = (compiledCompoundSlots) => {
	const index = {};
	for (let i = 0; i < compiledCompoundSlots.length; i++) {
		const compoundSlot = compiledCompoundSlots[i];
		const slots = compoundSlot.source.slots;
		if (!Array.isArray(slots)) continue;
		for (let j = 0; j < slots.length; j++) {
			const slotKey = slots[j];
			if (!index[slotKey]) index[slotKey] = [];
			index[slotKey].push(compoundSlot);
		}
	}
	return index;
};
var resolveOptions = (options, configProp) => {
	const { extend: extendInput = null, base: baseProp, slots: rawSlots, variants: variantsProps = {}, compoundVariants: compoundVariantsProps = [], compoundSlots: compoundSlotsProps = [], defaultVariants: defaultVariantsProps = {} } = options;
	const hasSlots = rawSlots !== void 0;
	const slotProps = hasSlots ? rawSlots : {};
	const originalExtend = extendInput;
	let extend = null;
	if (Array.isArray(originalExtend)) {
		const parents = originalExtend.filter(Boolean);
		if (parents.length === 1) extend = parents[0];
		else if (parents.length > 1) extend = foldParents(parents);
	} else if (originalExtend != null) extend = originalExtend;
	const config = {
		...defaultConfig,
		...configProp
	};
	const base = (extend == null ? void 0 : extend.base) ? cx(extend.base, baseProp) : baseProp;
	const variants = (extend == null ? void 0 : extend.variants) && !isEmptyObject(extend.variants) ? mergeObjects(variantsProps, extend.variants) : variantsProps;
	const defaultVariants = (extend == null ? void 0 : extend.defaultVariants) && !isEmptyObject(extend.defaultVariants) ? {
		...extend.defaultVariants,
		...defaultVariantsProps
	} : defaultVariantsProps;
	const isExtendedSlotsEmpty = !(extend == null ? void 0 : extend.slots) || isEmptyObject(extend.slots);
	const componentBase = hasSlots ? isExtendedSlotsEmpty && (extend == null ? void 0 : extend.base) ? cx(baseProp, extend.base) : typeof baseProp === "string" || baseProp == null ? baseProp : cx(baseProp) : void 0;
	const componentSlots = hasSlots ? {
		base: componentBase,
		...slotProps
	} : {};
	const slots = isExtendedSlotsEmpty ? componentSlots : joinObjects({ ...extend == null ? void 0 : extend.slots }, isEmptyObject(componentSlots) ? { base: baseProp } : componentSlots);
	const compoundVariants = !(extend == null ? void 0 : extend.compoundVariants) || isEmptyObject(extend.compoundVariants) ? compoundVariantsProps : flatMergeArrays(extend == null ? void 0 : extend.compoundVariants, compoundVariantsProps);
	const compoundSlots = !(extend == null ? void 0 : extend.compoundSlots) || isEmptyObject(extend.compoundSlots) ? compoundSlotsProps : flatMergeArrays(extend == null ? void 0 : extend.compoundSlots, compoundSlotsProps);
	const variantKeys = Object.keys(variants);
	return {
		config,
		extend: originalExtend,
		base,
		variants,
		defaultVariants,
		slots,
		compoundVariants,
		compoundSlots,
		compiledVariants: null,
		compiledCompoundVariants: null,
		compiledCompoundSlots: null,
		compiledCompoundSlotsBySlot: null,
		deferredError: compoundVariants && !Array.isArray(compoundVariants) ? /* @__PURE__ */ new TypeError(`The "compoundVariants" prop must be an array. Received: ${typeof compoundVariants}`) : compoundSlots && !Array.isArray(compoundSlots) ? /* @__PURE__ */ new TypeError(`The "compoundSlots" prop must be an array. Received: ${typeof compoundSlots}`) : null,
		mode: hasSlots || !isExtendedSlotsEmpty ? "slots" : variantKeys.length === 0 ? "plain" : "variants",
		slotKeys: null,
		variantKeys
	};
};
var compileResolvedOptions = (resolved) => {
	if (resolved.compiledVariants !== null) return resolved;
	resolved.compiledVariants = compileVariants(resolved.variants, resolved.variantKeys);
	resolved.compiledCompoundVariants = compileCompoundVariants(resolved.compoundVariants);
	resolved.compiledCompoundSlots = compileCompoundSlots(resolved.compoundSlots);
	resolved.compiledCompoundSlotsBySlot = indexCompoundSlotsBySlot(resolved.compiledCompoundSlots);
	resolved.slotKeys = Object.keys(resolved.slots);
	return resolved;
};
var EMPTY_ARRAY = [];
var partsScratch = [];
var getCompleteProps = (defaultVariants, props, slotProps) => {
	const result = {};
	for (const key in defaultVariants) result[key] = defaultVariants[key];
	if (props) {
		for (const key in props) if (props[key] !== void 0) result[key] = props[key];
	}
	if (slotProps) {
		for (const key in slotProps) if (slotProps[key] !== void 0) result[key] = slotProps[key];
	}
	return result;
};
var toOptionKey = (value) => `${falsyToString(value) || "false"}`;
var isOptionValue = (value) => {
	if (value == null) return true;
	const type = typeof value;
	return type === "string" || type === "boolean" || type === "number";
};
var matchesOptionValue = (expected, actual) => {
	if (expected === actual) return true;
	if (typeof expected === "string" && typeof actual === "string" && expected && actual) return false;
	return isOptionValue(expected) && isOptionValue(actual) && toOptionKey(expected) === toOptionKey(actual);
};
var matchesCompoundValue = (expected, actual) => {
	if (!Array.isArray(expected)) return matchesOptionValue(expected, actual);
	for (let i = 0; i < expected.length; i++) if (matchesOptionValue(expected[i], actual)) return true;
	return false;
};
var defaultOptionKey = (defaultVariants, key) => toOptionKey(readOwn(defaultVariants, key));
var getVariantValue = (variant, defaultVariants, props, slotProps, slotMode) => {
	if (variant.isEmpty) return "";
	const variantProp = readOwn(slotProps, variant.key) ?? readOwn(props, variant.key);
	if (variantProp === null) return "";
	const variantKey = falsyToString(variantProp);
	if (typeof variantKey === "object") return "";
	const optionKey = (variantKey != null ? variantKey : falsyToString(readOwn(defaultVariants, variant.key))) || "false";
	const raw = variant.values[optionKey];
	if (!raw) return "";
	if (typeof raw === "string") return raw;
	const from = variant.normalizedFrom;
	if (from !== null && from[optionKey] === raw) return variant.normalized[optionKey];
	return normalizeVariantOption(variant, optionKey, raw, slotMode);
};
var optionForSlot = (option, slotKey) => {
	if (typeof option === "string") return slotKey === "base" ? option : "";
	return option[slotKey] ?? "";
};
var matchesConditions = (compound, defaultVariants, props, slotProps) => {
	const { conditionKeys, source } = compound;
	for (let i = 0; i < conditionKeys.length; i++) {
		const key = conditionKeys[i];
		if (!matchesCompoundValue(source[key], resolvePropValue(key, defaultVariants, props, slotProps))) return false;
	}
	return true;
};
var pushCompoundClassForSlot = (result, slotKey, classValue) => {
	if (typeof classValue === "string") {
		if (slotKey === "base") result.push(classValue);
	} else if (Array.isArray(classValue)) {
		if (slotKey === "base") result.push(...classValue);
	} else if (classValue && typeof classValue === "object" && classValue[slotKey]) result.push(classValue[slotKey]);
};
var pushVariantClasses = (list, count, variants, defaultVariants, props, keyedOut) => {
	for (let i = 0; i < variants.length; i++) {
		const variant = variants[i];
		const value = getVariantValue(variant, defaultVariants, props, void 0, false);
		if (value) {
			list[count++] = value;
			if (keyedOut) keyedOut[variant.key] = value;
		}
	}
	return count;
};
var pushVariantClassesBySlot = (list, count, slotKey, variants, defaultVariants, props, slotProps, keyedOut) => {
	for (let i = 0; i < variants.length; i++) {
		const variant = variants[i];
		const value = optionForSlot(getVariantValue(variant, defaultVariants, props, slotProps, true), slotKey);
		if (value) {
			list[count++] = value;
			if (keyedOut) keyedOut[variant.key] = value;
		}
	}
	return count;
};
var pushCompoundVariantClasses = (list, count, compoundVariants, defaultVariants, props) => {
	for (let i = 0; i < compoundVariants.length; i++) {
		const compoundVariant = compoundVariants[i];
		let classes = compoundVariant.classes;
		if (classes === "") continue;
		if (!matchesConditions(compoundVariant, defaultVariants, props)) continue;
		if (classes === null) classes = compoundVariant.classes = normalizeCompoundClasses(compoundVariant.source);
		if (classes) list[count++] = classes;
	}
	return count;
};
var pushCompoundVariantClassesBySlot = (list, count, slotKey, compoundVariants, defaultVariants, props, slotProps) => {
	for (let i = 0; i < compoundVariants.length; i++) {
		const compoundVariant = compoundVariants[i];
		let slotClasses = compoundVariant.slotClasses;
		if (slotClasses !== null && !slotClasses[slotKey]) continue;
		if (!matchesConditions(compoundVariant, defaultVariants, props, slotProps)) continue;
		if (slotClasses === null) slotClasses = compoundVariant.slotClasses = normalizeCompoundSlotClasses(compoundVariant.source);
		const classes = slotClasses[slotKey];
		if (classes) list[count++] = classes;
	}
	return count;
};
var pushCompoundSlotClasses = (list, count, compoundSlotsForKey, defaultVariants, props, slotProps) => {
	for (let i = 0; i < compoundSlotsForKey.length; i++) {
		const compoundSlot = compoundSlotsForKey[i];
		let classes = compoundSlot.classes;
		if (classes === "") continue;
		if (!matchesConditions(compoundSlot, defaultVariants, props, slotProps)) continue;
		if (classes === null) classes = compoundSlot.classes = normalizeCompoundClasses(compoundSlot.source);
		if (classes) list[count++] = classes;
	}
	return count;
};
var DYNAMIC = 0;
var STATIC = 1;
var STATIC_WITH_OVERRIDE = 2;
var collectConditionKeys = (compoundVariants, compoundSlots) => {
	const conditions = /* @__PURE__ */ Object.create(null);
	for (let i = 0; i < compoundVariants.length; i++) {
		const keys = compoundVariants[i].conditionKeys;
		for (let j = 0; j < keys.length; j++) conditions[keys[j]] = 1;
	}
	for (let i = 0; i < compoundSlots.length; i++) {
		const keys = compoundSlots[i].conditionKeys;
		for (let j = 0; j < keys.length; j++) conditions[keys[j]] = 1;
	}
	return conditions;
};
var collectPropKeys = (variantKeys, conditions) => {
	const keys = variantKeys.slice();
	for (const key in conditions) if (!keys.includes(key)) keys.push(key);
	return keys;
};
var snapshotProps = (props, keys) => {
	if (props == null) return void 0;
	let snapshot;
	for (let i = 0; i < keys.length; i++) {
		const value = readOwn(props, keys[i]);
		if (value !== void 0) (snapshot ??= /* @__PURE__ */ Object.create(null))[keys[i]] = value;
	}
	return snapshot;
};
var classifyProps = (props, variants, defaultVariants, getConditions) => {
	let kind = STATIC;
	for (const key in props) {
		const value = props[key];
		if (key === "class" || key === "className") {
			if (value != null && value !== "") kind = STATIC_WITH_OVERRIDE;
			continue;
		}
		if (value === void 0) continue;
		if (readOwn(variants, key) === void 0) {
			if (getConditions()[key]) return DYNAMIC;
			continue;
		}
		const fallback = readOwn(defaultVariants, key);
		if (value === fallback) continue;
		if (value === null) return DYNAMIC;
		const type = typeof value;
		if (type === typeof fallback && (type === "string" || type === "boolean")) {
			if (value !== "" && fallback !== "") return DYNAMIC;
		}
		if (typeof value === "object") return DYNAMIC;
		if (toOptionKey(value) !== toOptionKey(fallback)) return DYNAMIC;
	}
	return kind;
};
var createSnapshot = () => ({
	defaults: [],
	optionKeys: [],
	options: [],
	conditionDefaults: []
});
var snapshotStatic = (variants, defaultVariants, snapshot, propKeys) => {
	for (let i = 0; i < variants.length; i++) {
		const variant = variants[i];
		const optionKey = defaultOptionKey(defaultVariants, variant.key);
		snapshot.defaults[i] = defaultVariants[variant.key];
		snapshot.optionKeys[i] = optionKey;
		snapshot.options[i] = variant.isEmpty ? void 0 : variant.values[optionKey];
	}
	const { conditionDefaults } = snapshot;
	conditionDefaults.length = 0;
	for (let i = variants.length; i < propKeys.length; i++) conditionDefaults.push(defaultVariants[propKeys[i]]);
};
var isStaticFresh = (variants, defaultVariants, snapshot, propKeys) => {
	for (let i = 0; i < variants.length; i++) {
		const variant = variants[i];
		if (defaultVariants[variant.key] !== snapshot.defaults[i]) return false;
		if (!variant.isEmpty && variant.values[snapshot.optionKeys[i]] !== snapshot.options[i]) return false;
	}
	const { conditionDefaults } = snapshot;
	for (let i = 0; i < conditionDefaults.length; i++) if (defaultVariants[propKeys[variants.length + i]] !== conditionDefaults[i]) return false;
	return true;
};
var createPlainResolver = (resolved, merge) => {
	const { base, deferredError } = resolved;
	let core = CACHE_MISS;
	const mergeOverride = createLazyOverrideMerge(merge);
	return ((props) => {
		if (deferredError) throw deferredError;
		if (core === CACHE_MISS) {
			const baseClasses = normalizeClassValue(base);
			partsScratch[0] = baseClasses;
			core = merge.parts(partsScratch, baseClasses ? 1 : 0);
		}
		return mergeOverride(core, props);
	});
};
var createVariantResolver = (resolved, merge) => {
	const { base, defaultVariants, deferredError, variantKeys, variants } = resolved;
	let compiledCompoundVariants = resolved.compiledCompoundVariants;
	let compiledVariants = resolved.compiledVariants;
	let compiledCompoundSlots = EMPTY_ARRAY;
	let baseClasses = "";
	let hasCompounds = false;
	let conditionKeys = null;
	let propKeys = null;
	let cache = null;
	let compoundsGuard = null;
	const mergeOverride = createLazyOverrideMerge(merge);
	let coldInvokesRemaining = 1;
	let staticCore = null;
	let staticSnapshot = null;
	const ensureCompiled = () => {
		if (compiledVariants === null || compiledCompoundVariants === null) {
			compileResolvedOptions(resolved);
			compiledVariants = resolved.compiledVariants;
			compiledCompoundVariants = resolved.compiledCompoundVariants;
			compiledCompoundSlots = resolved.compiledCompoundSlots ?? EMPTY_ARRAY;
			baseClasses = normalizeClassValue(base);
			hasCompounds = compiledCompoundVariants.length > 0 || compiledCompoundSlots.length > 0;
		}
	};
	const getConditionKeys = () => conditionKeys ??= collectConditionKeys(compiledCompoundVariants, compiledCompoundSlots);
	const getPropKeys = () => propKeys ??= collectPropKeys(variantKeys, getConditionKeys());
	const computeCore = (props) => {
		const list = partsScratch;
		let count = 0;
		if (baseClasses) list[count++] = baseClasses;
		count = pushVariantClasses(list, count, compiledVariants, defaultVariants, props);
		if (compiledCompoundVariants.length > 0) count = pushCompoundVariantClasses(list, count, compiledCompoundVariants, defaultVariants, props);
		return merge.parts(list, count);
	};
	const syncCompounds = () => {
		const state = (compoundsGuard ??= createCompoundsGuard())(compiledCompoundVariants, compiledCompoundSlots);
		if (state === COMPOUNDS_UNCHANGED) return true;
		invalidateCompoundClasses(compiledCompoundVariants, compiledCompoundSlots);
		if (state === COMPOUNDS_UNSAFE) return false;
		conditionKeys = null;
		propKeys = null;
		cache = null;
		staticCore = null;
		return true;
	};
	const getStaticCore = () => {
		if (staticCore === null || !isStaticFresh(compiledVariants, defaultVariants, staticSnapshot, getPropKeys())) {
			staticCore = computeCore(void 0);
			snapshotStatic(compiledVariants, defaultVariants, staticSnapshot ??= createSnapshot(), getPropKeys());
		}
		return staticCore;
	};
	return ((props) => {
		if (deferredError) throw deferredError;
		ensureCompiled();
		const kind = props == null ? STATIC : classifyProps(props, variants, defaultVariants, getConditionKeys);
		if (kind !== DYNAMIC) {
			let core2;
			if (!hasCompounds) {
				coldInvokesRemaining = 0;
				core2 = getStaticCore();
			} else if (coldInvokesRemaining > 0) {
				coldInvokesRemaining = 0;
				core2 = computeCore(props);
			} else if (!syncCompounds()) core2 = computeCore(props);
			else core2 = getStaticCore();
			return kind === STATIC_WITH_OVERRIDE ? mergeOverride(core2, props) : core2;
		}
		let core;
		if (coldInvokesRemaining > 0) {
			coldInvokesRemaining--;
			core = computeCore(props);
		} else if (hasCompounds && !syncCompounds()) core = computeCore(props);
		else {
			cache ??= createPropsCache(getPropKeys());
			const cached = cache.get(defaultVariants, props);
			if (cached === UNCACHEABLE) core = computeCore(props);
			else if (cached !== CACHE_MISS) core = cached;
			else {
				core = computeCore(props);
				cache.set(defaultVariants, props, core);
			}
		}
		return mergeOverride(core, props);
	});
};
var createSlotsResolver = (resolved, merge) => {
	const { defaultVariants, deferredError, slots, variantKeys, variants: variantMap } = resolved;
	let variants = null;
	let compoundVariants = null;
	let compoundSlots = null;
	let keys = null;
	let slotComputers = null;
	let hasCompounds = false;
	let conditionKeys = null;
	let propKeys = null;
	let mergeOverride = null;
	let parentCache = null;
	let compoundsGuard = null;
	let coldParentInvokesRemaining = 1;
	let staticResult = null;
	let staticSnapshot = null;
	let staticSlotSources = null;
	const ensureCompiled = () => {
		if (keys !== null) return;
		if (resolved.compiledVariants === null || resolved.compiledCompoundVariants === null || resolved.compiledCompoundSlots === null || resolved.compiledCompoundSlotsBySlot === null || resolved.slotKeys === null) compileResolvedOptions(resolved);
		variants = resolved.compiledVariants;
		compoundVariants = resolved.compiledCompoundVariants;
		compoundSlots = resolved.compiledCompoundSlots;
		const compoundSlotsBySlot = resolved.compiledCompoundSlotsBySlot;
		keys = resolved.slotKeys;
		hasCompounds = compoundVariants.length > 0 || compoundSlots.length > 0;
		mergeOverride = createLazyOverrideMerge(merge);
		const computers = new Array(keys.length);
		for (let i = 0; i < keys.length; i++) {
			const slotKey = keys[i];
			const compoundSlotsForKey = compoundSlotsBySlot[slotKey] ?? EMPTY_ARRAY;
			let slotSource = void 0;
			let slotClasses = "";
			computers[i] = (propsRef, slotProps) => {
				const list = partsScratch;
				let count = 0;
				const source = slots[slotKey];
				if (source !== slotSource) {
					slotSource = source;
					slotClasses = normalizeClassValue(source);
				}
				if (slotClasses) list[count++] = slotClasses;
				count = pushVariantClassesBySlot(list, count, slotKey, variants, defaultVariants, propsRef, slotProps);
				if (hasCompounds) {
					count = pushCompoundVariantClassesBySlot(list, count, slotKey, compoundVariants, defaultVariants, propsRef, slotProps);
					count = pushCompoundSlotClasses(list, count, compoundSlotsForKey, defaultVariants, propsRef, slotProps);
				}
				return merge.parts(list, count);
			};
		}
		slotComputers = computers;
	};
	const createSlotsResult = (props) => {
		const slotKeys = keys;
		const computers = slotComputers;
		const overrideMerge = mergeOverride;
		const result = {};
		const values = snapshotProps(props, getPropKeys());
		for (let i = 0; i < slotKeys.length; i++) {
			const compute = computers[i];
			const core = compute(values, void 0);
			result[slotKeys[i]] = (slotProps) => {
				if (slotProps == null) return core;
				let hasVariantOverride = false;
				for (const key in slotProps) {
					if (key === "class" || key === "className") continue;
					if (slotProps[key] !== void 0) {
						hasVariantOverride = true;
						break;
					}
				}
				if (!hasVariantOverride) return overrideMerge(core, slotProps);
				return overrideMerge(compute(values, slotProps), slotProps);
			};
		}
		return result;
	};
	const syncCompounds = () => {
		const state = (compoundsGuard ??= createCompoundsGuard())(compoundVariants, compoundSlots);
		if (state === COMPOUNDS_UNCHANGED) return true;
		invalidateCompoundClasses(compoundVariants, compoundSlots);
		if (state === COMPOUNDS_UNSAFE) return false;
		conditionKeys = null;
		propKeys = null;
		parentCache = null;
		staticResult = null;
		return true;
	};
	const getConditionKeys = () => conditionKeys ??= collectConditionKeys(compoundVariants, compoundSlots);
	const getPropKeys = () => propKeys ??= collectPropKeys(variantKeys, getConditionKeys());
	const isStaticResultFresh = () => {
		if (!isStaticFresh(variants, defaultVariants, staticSnapshot, getPropKeys())) return false;
		const slotKeys = keys;
		const sources = staticSlotSources;
		for (let i = 0; i < slotKeys.length; i++) if (slots[slotKeys[i]] !== sources[i]) return false;
		return true;
	};
	const getStaticResult = () => {
		if (staticResult === null || !isStaticResultFresh()) {
			staticResult = createSlotsResult(void 0);
			snapshotStatic(variants, defaultVariants, staticSnapshot ??= createSnapshot(), getPropKeys());
			const slotKeys = keys;
			const sources = staticSlotSources ??= [];
			for (let i = 0; i < slotKeys.length; i++) sources[i] = slots[slotKeys[i]];
		}
		return staticResult;
	};
	return ((props) => {
		if (deferredError) throw deferredError;
		ensureCompiled();
		if ((props == null ? STATIC : classifyProps(props, variantMap, defaultVariants, getConditionKeys)) !== DYNAMIC) {
			if (!hasCompounds) {
				coldParentInvokesRemaining = 0;
				return getStaticResult();
			}
			if (coldParentInvokesRemaining > 0) {
				coldParentInvokesRemaining = 0;
				return createSlotsResult(props);
			}
			if (!syncCompounds()) return createSlotsResult(props);
			return getStaticResult();
		}
		if (coldParentInvokesRemaining > 0) {
			coldParentInvokesRemaining--;
			return createSlotsResult(props);
		}
		if (hasCompounds && !syncCompounds()) return createSlotsResult(props);
		parentCache ??= createPropsCache(getPropKeys());
		const cached = parentCache.get(defaultVariants, props);
		if (cached === UNCACHEABLE) return createSlotsResult(props);
		if (cached !== CACHE_MISS) return cached;
		const next = createSlotsResult(props);
		parentCache.set(defaultVariants, props, next);
		return next;
	});
};
var createClassResolver = (resolved, merge) => {
	if (resolved.mode === "plain") return createPlainResolver(resolved, merge);
	let resolver;
	return ((props) => {
		resolver ??= resolved.mode === "slots" ? createSlotsResolver(resolved, merge) : createVariantResolver(resolved, merge);
		return resolver(props);
	});
};
var mergeConfig = (base, override) => {
	const merged = {
		...base,
		...override
	};
	if (base.twMergeConfig && override.twMergeConfig) merged.twMergeConfig = {
		...base.twMergeConfig,
		...override.twMergeConfig
	};
	return merged;
};
var attachComponentMetadata = (component, resolved) => {
	component.variantKeys = resolved.variantKeys;
	component.extend = resolved.extend;
	component.base = resolved.base;
	component.slots = resolved.slots;
	component.variants = resolved.variants;
	component.defaultVariants = resolved.defaultVariants;
	component.compoundSlots = resolved.compoundSlots;
	component.compoundVariants = resolved.compoundVariants;
};
var getTailwindVariants = (createMerge, diagnostics) => {
	const tv = (options, configProp) => {
		const resolved = resolveOptions(options, configProp);
		const component = createClassResolver(resolved, createMerge(resolved.config));
		attachComponentMetadata(component, resolved);
		if (diagnostics) return diagnostics(component, resolved, attachComponentMetadata);
		return component;
	};
	const createTV = (configProp) => {
		return (options, config) => tv(options, config && configProp ? mergeConfig(configProp, config) : config ?? configProp);
	};
	return {
		tv,
		createTV
	};
};
// node_modules/.pnpm/tailwind-variants@4.1.0/node_modules/tailwind-variants/dist/chunk-RIONEO55.js
var IS_JSC = "line" in /* @__PURE__ */ new Error();
var EXTERNAL = -1;
var DEAD = -1;
var fnv = (str, s, e) => {
	let h = 0x811c9dc5;
	for (let p = s; p < e; p++) h = Math.imul(h ^ str.charCodeAt(p), 16777619);
	return h;
};
var spanHash = (str, s, e) => {
	const len = e - s;
	let h = Math.imul(len, 0x9e3779b1) ^ str.charCodeAt(s);
	if (len > 3) {
		const q = len >> 2;
		const m = len >> 1;
		h = Math.imul(h ^ str.charCodeAt(s + 1) << 8 ^ str.charCodeAt(s + 2) << 16 ^ str.charCodeAt(s + q), 0x85ebca6b);
		h = Math.imul(h ^ str.charCodeAt(s + m) << 8 ^ str.charCodeAt(s + m + q) << 16 ^ str.charCodeAt(e - 3), 0xc2b2ae35);
		h ^= str.charCodeAt(e - 2) << 8 ^ str.charCodeAt(e - 1) << 16;
		for (let p = s + 3, q2 = e - 4; p < s + 8 && p < q2; p++, q2--) h = Math.imul(h ^ str.charCodeAt(p) ^ str.charCodeAt(q2) << 8, 16777619);
	}
	return h ^ h >>> 15 | 0;
};
var createEngine = (T, validatorImpls, options = {}) => {
	const { GROUP_COUNT: GROUP_COUNT2, edgeStart: edgeStart2, labelStart: labelStart2, labelText: labelText2, edgeTarget: edgeTarget2, nodeGroup: nodeGroup2, nodeVlist: nodeVlist2, vlistPat: vlistPat2, vlistOps: vlistOps2, vlistRef: vlistRef2, vlistGroup: vlistGroup2, litAnchor: litAnchor2, litGroup: litGroup2, litPool: litPool2, poolOffsets: poolOffsets2, poolText: poolText2, adjGid: adjGid2, adjStart: adjStart2, adjTgt: adjTgt2, patGid: patGid2, patTgt: patTgt2, postfixLookupGroups: postfixLookupGroups2, customValidatorNames: customValidatorNames2, orderSensitiveModifiers: orderSensitiveModifiers2 } = T;
	const adjRow = new Int32Array(GROUP_COUNT2).fill(-1);
	for (let i = 0; i < adjGid2.length; i++) adjRow[adjGid2[i]] = i;
	let maxAdj = 0;
	for (let r = 0; r + 1 < adjStart2.length; r++) {
		const n = adjStart2[r + 1] - adjStart2[r];
		if (n > maxAdj) maxAdj = n;
	}
	let CLAIM_PER_TOKEN = 32;
	while (CLAIM_PER_TOKEN < 2 * (1 + maxAdj + patGid2.length)) CLAIM_PER_TOKEN <<= 1;
	const vgStart = new Int32Array(vlistRef2.length + 1);
	for (let l = 0; l < vlistRef2.length; l++) vgStart[l + 1] = vgStart[l] + vlistPat2[vlistRef2[l] + 1] - vlistPat2[vlistRef2[l]];
	const postfixLookupSet = new Uint8Array(GROUP_COUNT2);
	for (let i = 0; i < postfixLookupGroups2.length; i++) postfixLookupSet[postfixLookupGroups2[i]] = 1;
	const nodeCount = edgeStart2.length - 1;
	const nodeHasLit = new Uint8Array(nodeCount);
	let litMaxLen = 0;
	let litNoArb = true;
	for (let i = 0; i < litAnchor2.length; i++) {
		nodeHasLit[litAnchor2[i]] = 1;
		const len = poolOffsets2[litPool2[i] * 2 + 1];
		if (len > litMaxLen) litMaxLen = len;
		const c0 = poolText2.charCodeAt(poolOffsets2[litPool2[i] * 2]);
		if (c0 === 91 || c0 === 40) litNoArb = false;
	}
	let LIT_SIZE = 1;
	while (LIT_SIZE < litAnchor2.length * 2) LIT_SIZE <<= 1;
	const litTable = new Int32Array(LIT_SIZE).fill(-1);
	for (let i = 0; i < litAnchor2.length; i++) {
		const off = poolOffsets2[litPool2[i] * 2];
		let idx = (fnv(poolText2, off, off + poolOffsets2[litPool2[i] * 2 + 1]) ^ Math.imul(litAnchor2[i], 0x9e3779b1) | 0) & LIT_SIZE - 1;
		while (litTable[idx] !== -1) idx = idx + 1 & LIT_SIZE - 1;
		litTable[idx] = i;
	}
	const litProbe = (anchor, input, s, e) => {
		let idx = (fnv(input, s, e) ^ Math.imul(anchor, 0x9e3779b1) | 0) & LIT_SIZE - 1;
		const len = e - s;
		for (;;) {
			const entry = litTable[idx];
			if (entry === -1) return -1;
			if (litAnchor2[entry] === anchor && poolOffsets2[litPool2[entry] * 2 + 1] === len) {
				const off = poolOffsets2[litPool2[entry] * 2];
				let ok = true;
				for (let k = 0; k < len; k++) if (poolText2.charCodeAt(off + k) !== input.charCodeAt(s + k)) {
					ok = false;
					break;
				}
				if (ok) return litGroup2[entry];
			}
			idx = idx + 1 & LIT_SIZE - 1;
		}
	};
	const cacheSize = options.cacheSize ?? 8192;
	const RAW_PREFIX = options.prefix ?? T.prefix ?? "";
	const FULL_PREFIX = RAW_PREFIX === "" ? "" : RAW_PREFIX + ":";
	const FPL = FULL_PREFIX.length;
	const vCustom = (customValidatorNames2 ?? []).map((name) => {
		const fn = validatorImpls && validatorImpls[name];
		if (!fn) throw new Error("cn: missing validator " + name);
		return fn;
	});
	const lengthUnitRegex = /\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/;
	const colorFunctionRegex = /^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix)\(.+\)$/;
	const shadowRegex = /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/;
	const imageRegex = /^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/;
	let aKind = 0;
	let aLabelS = -1;
	let aLabelE = -1;
	let aValS = -1;
	let aValE = -1;
	const isWordCode = (c) => c >= 97 && c <= 122 || c >= 65 && c <= 90 || c >= 48 && c <= 57 || c === 95;
	const isUniWS = (c) => /\s/.test(String.fromCharCode(c));
	const analyzeArb = (input, s, e) => {
		aKind = 0;
		aLabelS = -1;
		if (e - s < 3) return;
		const c0 = input.charCodeAt(s);
		const cl = input.charCodeAt(e - 1);
		if (c0 === 91 && cl === 93) aKind = 1;
		else if (c0 === 40 && cl === 41) aKind = 2;
		else return;
		aValS = s + 1;
		aValE = e - 1;
		let p = s + 1;
		if (isWordCode(input.charCodeAt(p))) {
			p++;
			while (p < e - 1) {
				const c = input.charCodeAt(p);
				if (!isWordCode(c) && c !== 45) break;
				p++;
			}
			if (p < e - 2 && input.charCodeAt(p) === 58) {
				aLabelS = s + 1;
				aLabelE = p;
				aValS = p + 1;
			}
		}
	};
	const spanEq = (input, s, e, str) => {
		if (e - s !== str.length) return false;
		for (let i = 0; i < str.length; i++) if (input.charCodeAt(s + i) !== str.charCodeAt(i)) return false;
		return true;
	};
	const fractionRegex = /^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/;
	const tshirtRegex = /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/;
	const isNumStr = (v) => !!v && !Number.isNaN(Number(v));
	const spanIsNamedContainerQuery = (input, s, e) => {
		if (e - s < 11 || !spanEq(input, s, s + 10, "@container")) return false;
		if (input.charCodeAt(s + 10) === 47) return e - s >= 12;
		const c11 = input.charCodeAt(s + 11);
		return c11 === 115 && e - s >= 17 && spanEq(input, s + 10, s + 16, "-size/") || c11 === 110 && e - s >= 19 && spanEq(input, s + 10, s + 18, "-normal/");
	};
	const VKIND = [
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		2,
		2,
		2,
		2,
		2,
		2,
		2
	];
	const VLABELS = "length|number|number weight|family-name|position percentage|length size bg-size|image url|shadow|length|family-name|position percentage|length size bg-size|image url|shadow|number weight".split("|").map((s) => s.split(" "));
	const VFALL = [
		2,
		3,
		3,
		6,
		0,
		0,
		4,
		5,
		0,
		0,
		0,
		0,
		0,
		1,
		1
	];
	const runValidator = (op, input, s, e) => {
		if (op >= 10) {
			if (op >= 25) return vCustom[op - 25](input.slice(s, e));
			const i = op - 10;
			if (aKind !== VKIND[i]) return false;
			if (aLabelS >= 0) {
				for (const L of VLABELS[i]) if (spanEq(input, aLabelS, aLabelE, L)) return true;
				return false;
			}
			switch (VFALL[i]) {
				case 0: return false;
				case 1: return true;
				case 2: {
					const v = input.slice(aValS, aValE);
					return lengthUnitRegex.test(v) && !colorFunctionRegex.test(v);
				}
				case 3: return isNumStr(input.slice(aValS, aValE));
				case 4: return imageRegex.test(input.slice(aValS, aValE));
				case 5: return shadowRegex.test(input.slice(aValS, aValE));
				default: return !isNumStr(input.slice(aValS, aValE));
			}
		}
		switch (op) {
			case 0: return true;
			case 1: return aKind === 0;
			case 2: return aKind === 1;
			case 3: return aKind === 2;
			case 4: return fractionRegex.test(input.slice(s, e));
			case 5: return isNumStr(input.slice(s, e));
			case 6: {
				const v = input.slice(s, e);
				return !!v && Number.isInteger(Number(v));
			}
			case 7: return e > s && input.charCodeAt(e - 1) === 37 && isNumStr(input.slice(s, e - 1));
			case 8: return tshirtRegex.test(input.slice(s, e));
			default: return spanIsNamedContainerQuery(input, s, e);
		}
	};
	const orderSensitive = new Set(typeof orderSensitiveModifiers2 === "string" ? orderSensitiveModifiers2.split(" ") : orderSensitiveModifiers2);
	const internSpan = (map, input, s, e, imp, make) => {
		const h = fnv(input, s, e) ^ (imp ? 0x9e3779b9 : 0) | 0;
		let bucket = map.get(h);
		if (bucket !== void 0) outer: for (let b = 0; b < bucket.length; b++) {
			const en = bucket[b];
			if (en.imp !== imp || en.k.length !== e - s) continue;
			for (let i = 0; i < en.k.length; i++) if (en.k.charCodeAt(i) !== input.charCodeAt(s + i)) continue outer;
			return en.id;
		}
		else map.set(h, bucket = []);
		const k = input.slice(s, e);
		const id = make(k);
		bucket.push({
			k,
			imp,
			id
		});
		return id;
	};
	let ctxByHash = /* @__PURE__ */ new Map();
	let ctxByCanon = /* @__PURE__ */ new Map();
	let nextCtxId = 2;
	const MAX_CTX = 4096;
	const canonicalizeContext = (raw, important) => {
		const mods = [];
		let dB = 0, dP = 0, start = 0;
		for (let i = 0; i < raw.length; i++) {
			const c = raw.charCodeAt(i);
			if (dB === 0 && dP === 0 && c === 58) {
				mods.push(raw.slice(start, i));
				start = i + 1;
			} else if (c === 91) dB++;
			else if (c === 93) dB--;
			else if (c === 40) dP++;
			else if (c === 41) dP--;
		}
		mods.push(raw.slice(start));
		let canonical = mods[0];
		if (mods.length > 1) {
			const result = [];
			let segment = [];
			for (const mod of mods) if (mod.charCodeAt(0) === 91 || orderSensitive.has(mod)) {
				if (segment.length) {
					result.push(...segment.sort());
					segment = [];
				}
				result.push(mod);
			} else segment.push(mod);
			if (segment.length) result.push(...segment.sort());
			canonical = result.join(":");
		}
		const key = important ? canonical + " !" : canonical;
		let id = ctxByCanon.get(key);
		if (id === void 0) ctxByCanon.set(key, id = nextCtxId++);
		return id;
	};
	let dynByHash = /* @__PURE__ */ new Map();
	let nextDynId = GROUP_COUNT2;
	const MAX_DYN = GROUP_COUNT2 + 4096;
	const newDynId = () => nextDynId++;
	const ID_LIMIT = 2097152;
	const TOKEN_TABLE = 8192;
	const memoHash = new Int32Array(TOKEN_TABLE);
	const memoStr = new Array(TOKEN_TABLE).fill(null);
	const memoGid = new Int32Array(TOKEN_TABLE);
	const memoCtx = new Int32Array(TOKEN_TABLE);
	const memoFlags = new Uint8Array(TOKEN_TABLE);
	let memoTick = 0;
	const memoPut = (way0, input, ts, te, h, gid, ctxId, flags) => {
		let slot = way0;
		if (memoStr[way0] !== null) {
			if (memoStr[way0 | 1] === null) slot = way0 | 1;
			else if ((memoTick++ & 3) === 0) slot = way0 | memoTick >> 2 & 1;
			else return;
		}
		memoStr[slot] = input.slice(ts, te);
		memoHash[slot] = h;
		memoGid[slot] = gid;
		memoCtx[slot] = ctxId;
		memoFlags[slot] = flags;
	};
	const memoReset = () => memoStr.fill(null);
	let cap = 256;
	let tokI32 = [
		new Int32Array(cap),
		new Int32Array(cap),
		new Int32Array(cap),
		new Int32Array(cap)
	];
	let [tokStart, tokEnd, tokGid, tokCtx] = tokI32;
	let tokFlags = new Uint8Array(cap);
	let keep = new Uint8Array(cap);
	const growTokens = () => {
		cap *= 2;
		tokI32 = tokI32.map((a) => {
			const n = new Int32Array(cap);
			n.set(a);
			return n;
		});
		[tokStart, tokEnd, tokGid, tokCtx] = tokI32;
		const nf = new Uint8Array(cap);
		nf.set(tokFlags);
		tokFlags = nf;
		keep = new Uint8Array(cap);
	};
	let ckptCap = 64;
	let ckptNode = new Int32Array(ckptCap);
	let ckptTail = new Int32Array(ckptCap);
	const claim0 = new Int32Array(GROUP_COUNT2);
	let CLAIM_TABLE = 2048;
	let claimShift = 21;
	let claimKeys = new Float64Array(CLAIM_TABLE);
	let claimEpochs = new Int32Array(CLAIM_TABLE);
	let epoch = 0;
	const claimTest = (ctx, gid) => {
		if (ctx === 0 && gid < GROUP_COUNT2) {
			if (claim0[gid] === epoch) return 1;
			claim0[gid] = epoch;
			return 0;
		}
		const key = ctx * 2097152 + gid + 1;
		let idx = Math.imul(key, 0x9e3779b1) >>> claimShift;
		for (;;) {
			if (claimEpochs[idx] !== epoch) break;
			if (claimKeys[idx] === key) return 1;
			idx = idx + 1 & CLAIM_TABLE - 1;
		}
		claimKeys[idx] = key;
		claimEpochs[idx] = epoch;
		return 0;
	};
	const resolveAt = (input, bs, endPos, nodeAt, ckptAt) => {
		if (endPos - bs >= 2 && input.charCodeAt(bs) === 91 && input.charCodeAt(endPos - 1) === 93) {
			let colon = -1;
			for (let p = bs + 1; p < endPos - 1; p++) if (input.charCodeAt(p) === 58) {
				colon = p;
				break;
			}
			if (colon === -1 || colon === bs + 1) return EXTERNAL;
			return internSpan(dynByHash, input, bs + 1, colon, 0, newDynId);
		}
		if (nodeAt >= 0 && nodeGroup2[nodeAt] >= 0) return nodeGroup2[nodeAt];
		for (let k = ckptAt - 1; k >= 0; k--) {
			const tailStart = ckptTail[k];
			if (tailStart > endPos) continue;
			const nodeId = ckptNode[k];
			const tlen = endPos - tailStart;
			if (nodeHasLit[nodeId] === 1 && tlen > 0 && tlen <= litMaxLen) {
				const c0 = input.charCodeAt(tailStart);
				if (litNoArb === false || c0 !== 91 && c0 !== 40) {
					const g = litProbe(nodeId, input, tailStart, endPos);
					if (g >= 0) return g;
				}
			}
			const vl = nodeVlist2[nodeId];
			if (vl < 0) continue;
			const pat = vlistRef2[vl];
			const vs = vlistPat2[pat];
			const ve = vlistPat2[pat + 1];
			if (vs === ve) continue;
			analyzeArb(input, tailStart, endPos);
			const g0 = vgStart[vl] - vs;
			for (let v = vs; v < ve; v++) if (runValidator(vlistOps2[v], input, tailStart, endPos)) return vlistGroup2[g0 + v];
		}
		return EXTERNAL;
	};
	const mergeClassList = (input) => {
		const n = input.length;
		let tokenCount = 0;
		let totalTokenChars = 0;
		let sawNonSpaceWS = false;
		if (nextCtxId > MAX_CTX || ctxByHash.size > MAX_CTX) {
			ctxByHash = /* @__PURE__ */ new Map();
			ctxByCanon = /* @__PURE__ */ new Map();
			nextCtxId = 2;
			memoReset();
		}
		if (nextDynId > MAX_DYN) {
			dynByHash = /* @__PURE__ */ new Map();
			nextDynId = GROUP_COUNT2;
			memoReset();
		}
		let i = 0;
		while (i < n) {
			let c = input.charCodeAt(i);
			if (c === 32 || c >= 9 && c <= 13 || c >= 160 && isUniWS(c)) {
				if (c !== 32) sawNonSpaceWS = true;
				i++;
				continue;
			}
			const ts = i;
			let th = 0;
			while (i < n) {
				c = input.charCodeAt(i);
				if (c <= 32) {
					if (c === 32) break;
					if (c >= 9 && c <= 13) {
						sawNonSpaceWS = true;
						break;
					}
				} else if (c >= 160 && isUniWS(c)) {
					sawNonSpaceWS = true;
					break;
				}
				th = Math.imul(th ^ c, 16777619);
				i++;
			}
			const te = i;
			const len = te - ts;
			if (tokenCount === cap) growTokens();
			const t2 = tokenCount++;
			tokStart[t2] = ts;
			tokEnd[t2] = te;
			totalTokenChars += len;
			th ^= Math.imul(len, 0x9e3779b1);
			const h = th ^ th >>> 15 | 0;
			const way0 = h & 8190;
			{
				let hitAt = -1;
				if (memoHash[way0] === h && memoStr[way0] !== null && memoStr[way0].length === len) hitAt = way0;
				else if (memoHash[way0 | 1] === h && memoStr[way0 | 1] !== null && memoStr[way0 | 1].length === len) hitAt = way0 | 1;
				if (hitAt >= 0) {
					const s = memoStr[hitAt];
					let ok = true;
					for (let k = 0; k < len; k++) if (s.charCodeAt(k) !== input.charCodeAt(ts + k)) {
						ok = false;
						break;
					}
					if (ok) {
						tokGid[t2] = memoGid[hitAt];
						tokCtx[t2] = memoCtx[hitAt];
						tokFlags[t2] = memoFlags[hitAt];
						continue;
					}
				}
			}
			let pts = ts;
			if (FPL !== 0) {
				if (te - ts <= FPL || !input.startsWith(FULL_PREFIX, ts)) {
					tokGid[t2] = EXTERNAL;
					memoPut(way0, input, ts, te, h, EXTERNAL, 0, 0);
					continue;
				}
				pts = ts + FPL;
			}
			let depthB = 0, depthP = 0;
			let lastColon = -1, lastSlash = -1;
			for (let p = pts; p < te; p++) {
				const pc = input.charCodeAt(p);
				if (depthB === 0 && depthP === 0) {
					if (pc === 58) {
						lastColon = p;
						continue;
					}
					if (pc === 47) {
						lastSlash = p;
						continue;
					}
				}
				if (pc === 91) depthB++;
				else if (pc === 93) depthB--;
				else if (pc === 40) depthP++;
				else if (pc === 41) depthP--;
			}
			const modStart = lastColon >= pts ? lastColon + 1 : pts;
			let bs = modStart;
			let be = te;
			let important = false;
			let prefixShift = 0;
			if (be > bs && input.charCodeAt(be - 1) === 33) {
				important = true;
				be--;
			} else if (be > bs && input.charCodeAt(bs) === 33) {
				important = true;
				bs++;
				prefixShift = 1;
			}
			let postfixEnd = -1;
			if (lastSlash > modStart) {
				postfixEnd = lastSlash + prefixShift;
				if (postfixEnd >= be) postfixEnd = -1;
			}
			let feedStart = bs;
			if (be - bs > 1 && input.charCodeAt(bs) === 45) feedStart = bs + 1;
			let node = 0;
			let lp = 0;
			let le = 0;
			let pending = -1;
			let ckptTop = 0;
			if (nodeVlist2[0] >= 0 || nodeHasLit[0] === 1) {
				ckptNode[0] = 0;
				ckptTail[0] = feedStart;
				ckptTop = 1;
			}
			let slashNode = DEAD;
			let slashCkpt = 0;
			for (let p = feedStart; p < be; p++) {
				if (p === postfixEnd) {
					slashNode = lp < le ? DEAD : node;
					slashCkpt = ckptTop;
				}
				if (node !== DEAD) {
					const cc = input.charCodeAt(p);
					let arrived = -1;
					if (lp < le) {
						if (labelText2.charCodeAt(lp) === cc) {
							lp++;
							if (lp === le) arrived = node = pending;
						} else node = DEAD;
					} else {
						const es = edgeStart2[node];
						const ee = edgeStart2[node + 1];
						let next = DEAD;
						for (let e = es; e < ee; e++) {
							const ls = labelStart2[e];
							if (labelText2.charCodeAt(ls) === cc) {
								if (labelStart2[e + 1] - ls === 1) arrived = next = edgeTarget2[e];
								else {
									lp = ls + 1;
									le = labelStart2[e + 1];
									pending = edgeTarget2[e];
									next = node;
								}
								break;
							}
						}
						node = next;
					}
					if (arrived >= 0 && (nodeVlist2[arrived] >= 0 || nodeHasLit[arrived] === 1) && p + 1 < be && input.charCodeAt(p + 1) === 45) {
						if (ckptTop === ckptCap) {
							ckptCap *= 2;
							const nv = new Int32Array(ckptCap);
							nv.set(ckptNode);
							ckptNode = nv;
							const nt = new Int32Array(ckptCap);
							nt.set(ckptTail);
							ckptTail = nt;
						}
						ckptNode[ckptTop] = arrived;
						ckptTail[ckptTop] = p + 2;
						ckptTop++;
					}
				}
			}
			if (postfixEnd === be) {
				slashNode = lp < le ? DEAD : node;
				slashCkpt = ckptTop;
			}
			const endNode = lp < le ? DEAD : node;
			let gid;
			let hasPostfix = false;
			if (postfixEnd >= 0) {
				hasPostfix = true;
				gid = resolveAt(input, bs, postfixEnd, slashNode, slashCkpt);
				if (gid !== EXTERNAL && gid < GROUP_COUNT2 && postfixLookupSet[gid]) {
					const gidFull = resolveAt(input, bs, be, endNode, ckptTop);
					if (gidFull !== EXTERNAL && gidFull !== gid) {
						gid = gidFull;
						hasPostfix = false;
					}
				} else if (gid === EXTERNAL) {
					gid = resolveAt(input, bs, be, endNode, ckptTop);
					hasPostfix = false;
				}
			} else gid = resolveAt(input, bs, be, endNode, ckptTop);
			let ctxId = 0;
			let flags = 0;
			if (gid === EXTERNAL) tokGid[t2] = EXTERNAL;
			else {
				flags = hasPostfix ? 1 : 0;
				ctxId = pts >= lastColon ? important ? 1 : 0 : internSpan(ctxByHash, input, pts, lastColon, important ? 1 : 0, (k) => canonicalizeContext(k, important));
				tokGid[t2] = gid;
				tokFlags[t2] = flags;
				tokCtx[t2] = ctxId;
			}
			memoPut(way0, input, ts, te, h, gid, ctxId, flags);
		}
		if (tokenCount === 0) return "";
		if (tokenCount === 1) return tokStart[0] === 0 && tokEnd[0] === n ? input : input.slice(tokStart[0], tokEnd[0]);
		if (tokenCount * CLAIM_PER_TOKEN > CLAIM_TABLE) {
			while (tokenCount * CLAIM_PER_TOKEN > CLAIM_TABLE) {
				CLAIM_TABLE <<= 1;
				claimShift--;
			}
			claimKeys = new Float64Array(CLAIM_TABLE);
			claimEpochs = new Int32Array(CLAIM_TABLE);
		}
		if (nextCtxId >= ID_LIMIT || nextDynId >= ID_LIMIT) throw new Error("cn: too many distinct classes in one merge");
		epoch = epoch + 1 | 0;
		if (epoch === 0) {
			claim0.fill(0);
			claimEpochs.fill(0);
			epoch = 1;
		}
		let didDrop = false;
		for (let t2 = tokenCount - 1; t2 >= 0; t2--) {
			const gid = tokGid[t2];
			if (gid === EXTERNAL) {
				keep[t2] = 1;
				continue;
			}
			const ctxId = tokCtx[t2];
			if (claimTest(ctxId, gid) === 1) {
				keep[t2] = 0;
				didDrop = true;
				continue;
			}
			keep[t2] = 1;
			if (gid < GROUP_COUNT2) {
				const r = adjRow[gid];
				if (r >= 0) for (let k = adjStart2[r]; k < adjStart2[r + 1]; k++) claimTest(ctxId, adjTgt2[k]);
				if (tokFlags[t2] & 1) {
					for (let k = 0; k < patGid2.length; k++) if (patGid2[k] === gid) claimTest(ctxId, patTgt2[k]);
				}
			}
		}
		if (!didDrop && !sawNonSpaceWS && n === totalTokenChars + tokenCount - 1) return input;
		let out = "";
		let t = 0;
		while (t < tokenCount) {
			if (!keep[t]) {
				t++;
				continue;
			}
			const runStart = tokStart[t];
			let runEnd = tokEnd[t];
			let u = t + 1;
			while (u < tokenCount && keep[u] && tokStart[u] === runEnd + 1 && input.charCodeAt(runEnd) === 32) {
				runEnd = tokEnd[u];
				u++;
			}
			if (out.length > 0) out += " ";
			out += input.slice(runStart, runEnd);
			t = u;
		}
		return out;
	};
	const DOOR_SIZE = 16384;
	const door = new Int32Array(DOOR_SIZE * 2);
	let doorBase = 0;
	let doorEpoch = 1;
	let cache = /* @__PURE__ */ Object.create(null);
	let prevCache = /* @__PURE__ */ Object.create(null);
	let cacheMap = /* @__PURE__ */ new Map();
	let prevCacheMap = /* @__PURE__ */ new Map();
	let cacheCount = 0;
	let doorMarks = 0;
	const rotateDoor = () => {
		doorBase ^= DOOR_SIZE;
		doorEpoch = doorEpoch + 1 | 0;
		doorMarks = 0;
	};
	const mergeCached = (input) => {
		let merged = cache[input];
		if (merged !== void 0) return merged;
		const hash = spanHash(input, 0, input.length);
		const slot = (hash & 16383) + doorBase;
		const wasSeen = door[slot] === (hash ^ doorEpoch) || door[slot ^ DOOR_SIZE] === (hash ^ doorEpoch - 1);
		if (wasSeen) {
			merged = prevCache[input];
			if (merged !== void 0) {
				cache[input] = merged;
				return merged;
			}
		}
		merged = mergeClassList(input);
		if (wasSeen) {
			cache[input] = merged;
			if (++cacheCount > cacheSize) {
				cacheCount = 0;
				prevCache = cache;
				cache = /* @__PURE__ */ Object.create(null);
				rotateDoor();
			}
		} else {
			door[slot] = hash ^ doorEpoch;
			if (++doorMarks > DOOR_SIZE) rotateDoor();
		}
		return merged;
	};
	const mergeCachedMap = (input) => {
		let merged = cacheMap.get(input);
		if (merged !== void 0) return merged;
		const hash = spanHash(input, 0, input.length);
		const slot = (hash & 16383) + doorBase;
		const wasSeen = door[slot] === (hash ^ doorEpoch) || door[slot ^ DOOR_SIZE] === (hash ^ doorEpoch - 1);
		if (wasSeen) {
			merged = prevCacheMap.get(input);
			if (merged !== void 0) {
				cacheMap.set(input, merged);
				return merged;
			}
		}
		merged = mergeClassList(input);
		if (wasSeen) {
			cacheMap.set(input, merged);
			if (++cacheCount > cacheSize) {
				cacheCount = 0;
				prevCacheMap = cacheMap;
				cacheMap = /* @__PURE__ */ new Map();
				rotateDoor();
			}
		} else {
			door[slot] = hash ^ doorEpoch;
			if (++doorMarks > DOOR_SIZE) rotateDoor();
		}
		return merged;
	};
	const seenBefore = (input) => {
		const hash = spanHash(input, 0, input.length);
		const slot = (hash & 16383) + doorBase;
		if (door[slot] === (hash ^ doorEpoch) || door[slot ^ DOOR_SIZE] === (hash ^ doorEpoch - 1)) return true;
		door[slot] = hash ^ doorEpoch;
		if (++doorMarks > DOOR_SIZE) rotateDoor();
		return false;
	};
	const mergeString = cacheSize === 0 ? mergeClassList : IS_JSC ? (input) => {
		const merged = cacheMap.get(input);
		return merged !== void 0 ? merged : mergeCachedMap(input);
	} : mergeCached;
	const merge = function() {
		return arguments.length === 1 && typeof arguments[0] === "string" ? mergeString(arguments[0]) : mergeString(twJoin.apply(null, arguments));
	};
	return {
		merge,
		mergeString,
		seenBefore: cacheSize === 0 ? () => false : seenBefore,
		mergeUncached: mergeClassList
	};
};
var resolveValue = (v, clsxMode) => {
	if (!v) return "";
	if (typeof v === "string") return v;
	let out = "";
	if (typeof v.length === "number" && (clsxMode ? Array.isArray(v) : true)) {
		const arr = v;
		for (let i = 0; i < arr.length; i++) {
			const item = arr[i];
			if (!item) continue;
			const r = typeof item === "string" ? item : resolveValue(item, clsxMode);
			if (r) {
				if (out) out += " ";
				out += r;
			}
		}
		return out;
	}
	if (clsxMode) {
		if (typeof v === "number") return "" + v;
		if (typeof v === "object") {
			for (const k in v) if (v[k]) {
				if (out) out += " ";
				out += k;
			}
		}
	}
	return out;
};
var joinArgs = (args, clsxMode) => {
	let s = "";
	for (let i = 0; i < args.length; i++) {
		const a = args[i];
		if (!a) continue;
		const r = typeof a === "string" ? a : resolveValue(a, clsxMode);
		if (r) {
			if (s) s += " ";
			s += r;
		}
	}
	return s;
};
var twJoin = function() {
	return joinArgs(arguments, false);
};
var BUCKET_CAP = 256;
var BUCKET_MISS_CAP = 16;
var BUCKET_SKIP = 1024;
var CHURN_SIZE = 4096;
var wrapClsx = (mergeString, fresh) => {
	const seenBefore = fresh === void 0 ? () => true : fresh.seenBefore;
	const mergeUncached = fresh === void 0 ? mergeString : fresh.mergeUncached;
	let argCache = /* @__PURE__ */ new Map();
	let prevArgCache = /* @__PURE__ */ new Map();
	let argCount = 0;
	let lastHit = null;
	let churnKey = null;
	let churnOwn = [];
	let churnVal = [];
	let churnTick = 0;
	const churnLookup = (key, own, join) => {
		if (churnKey === null) {
			churnKey = new Array(CHURN_SIZE).fill("");
			churnOwn = new Array(CHURN_SIZE).fill("");
			churnVal = new Array(CHURN_SIZE).fill("");
		}
		const way0 = spanHash(key, 0, key.length) & CHURN_SIZE - 2;
		if (churnKey[way0] === key && churnOwn[way0] === own) return churnVal[way0];
		if (churnKey[way0 | 1] === key && churnOwn[way0 | 1] === own) return churnVal[way0 | 1];
		const merged = mergeString(join ? own + " " + key : key);
		const slot = churnKey[way0] === "" ? way0 : way0 | (churnKey[way0 | 1] === "" ? 1 : churnTick++ & 1);
		churnKey[slot] = key;
		churnOwn[slot] = own;
		churnVal[slot] = merged;
		return merged;
	};
	const match3 = (e, v0, v1, v2) => {
		let k = 0;
		if (v0) {
			if (v0 !== e.a0) return false;
			k = 1;
		}
		if (v1) {
			if (v1 !== (k === 0 ? e.a0 : e.a1)) return false;
			k++;
		}
		if (v2) {
			if (v2 !== (k === 0 ? e.a0 : k === 1 ? e.a1 : e.a2)) return false;
			k++;
		}
		return k === e.t;
	};
	const matchN = (e, vals) => {
		const ea = e.a;
		let k = 0;
		for (let i = 0; i < vals.length; i++) {
			const v = vals[i];
			if (!v) continue;
			if (v !== ea[k]) return false;
			k++;
		}
		return k === e.t;
	};
	const resolveArgs = (vals, probed) => {
		const nArgs = vals.length;
		const pred = lastHit === null ? null : lastHit.n;
		if (!probed) {
			if (pred !== null && matchN(pred, vals)) {
				lastHit = pred;
				return pred.r;
			}
			if (lastHit !== null && lastHit !== pred && matchN(lastHit, vals)) return lastHit.r;
		}
		let first = "";
		let firstIdx = -1;
		let truthy = 0;
		let hasResolvedValue = false;
		for (let i = 0; i < nArgs; i++) {
			let v = vals[i];
			if (!v) continue;
			if (typeof v !== "string") {
				v = vals[i] = resolveValue(v, true);
				if (!v) continue;
				hasResolvedValue = true;
			}
			if (firstIdx < 0) {
				first = v;
				firstIdx = i;
			}
			truthy++;
		}
		if (truthy === 0) return "";
		if (truthy === 1) return mergeString(first);
		if (hasResolvedValue) {
			if (pred !== null && matchN(pred, vals)) {
				lastHit = pred;
				return pred.r;
			}
			if (lastHit !== null && lastHit !== pred && matchN(lastHit, vals)) return lastHit.r;
		}
		let bucket = argCache.get(first);
		if (bucket === void 0) {
			bucket = prevArgCache.get(first);
			if (bucket !== void 0) argCache.set(first, bucket);
		}
		let hit = null;
		if (bucket !== void 0) {
			if (bucket.skip > 0) {
				bucket.skip--;
				lastHit = null;
				let joined = first;
				for (let i = firstIdx + 1; i < nArgs; i++) {
					const v = vals[i];
					if (v) joined += " " + v;
				}
				return churnLookup(joined, "", false);
			}
			const entries = bucket.e;
			outer: for (let b = 0; b < entries.length; b++) {
				const e = entries[b];
				if (e.t !== truthy) continue;
				const ea = e.a;
				let k = 1;
				for (let i = firstIdx + 1; i < nArgs; i++) {
					const v = vals[i];
					if (v && v !== ea[k++]) continue outer;
				}
				hit = e;
				break;
			}
			if (hit !== null) bucket.miss = 0;
		}
		if (hit === null) {
			let joined = first;
			const a = [first];
			for (let i = firstIdx + 1; i < nArgs; i++) {
				const v = vals[i];
				if (!v) continue;
				joined += " " + v;
				a.push(v);
			}
			if (!seenBefore(joined)) return mergeUncached(joined);
			hit = {
				r: mergeString(joined),
				t: a.length,
				a0: a[0],
				a1: a[1],
				a2: a[2] ?? "",
				a,
				n: null
			};
			if (bucket === void 0) argCache.set(first, bucket = {
				e: [],
				miss: 0,
				skip: 0,
				at: 0
			});
			else if (++bucket.miss > BUCKET_MISS_CAP) {
				bucket.miss = BUCKET_MISS_CAP;
				bucket.skip = BUCKET_SKIP;
				bucket.e.length = 0;
				bucket.at = 0;
			}
			const entries = bucket.e;
			if (entries.length < BUCKET_CAP) entries.push(hit);
			else {
				entries[bucket.at] = hit;
				bucket.at = bucket.at + 1 & BUCKET_CAP - 1;
			}
			if (++argCount > 1e3) {
				argCount = 0;
				prevArgCache = argCache;
				argCache = /* @__PURE__ */ new Map();
			}
		}
		if (lastHit !== null && lastHit !== hit) lastHit.n = hit;
		lastHit = hit;
		return hit.r;
	};
	const mergeSingleValue = (value) => Array.isArray(value) ? resolveArgs(value.slice(), false) : value === 0 || value === 0n ? "0" : mergeString(resolveValue(value, true));
	return function(v0, v1, v2) {
		const nArgs = arguments.length;
		if ((nArgs | 1) === 3) {
			const lh2 = lastHit;
			if (lh2 !== null) {
				const pred = lh2.n;
				if (pred !== null && match3(pred, v0, v1, v2)) {
					lastHit = pred;
					return pred.r;
				}
				if (lh2 !== pred && match3(lh2, v0, v1, v2)) return lh2.r;
			}
			if (nArgs === 2 && typeof v1 === "string" && v1 !== "") {
				const bucket = argCache.get(v0);
				if (bucket !== void 0 && bucket.skip > 0) {
					bucket.skip--;
					lastHit = null;
					return churnLookup(v1, v0, true);
				}
			}
			return resolveArgs([
				v0,
				v1,
				v2
			], true);
		}
		if (nArgs === 1) return typeof v0 === "string" ? mergeString(v0) : mergeSingleValue(v0);
		const lh = lastHit;
		if (lh !== null) {
			const pred = lh.n;
			if (pred !== null) {
				const pa = pred.a;
				let k = 0;
				let ok = true;
				for (let i = 0; i < nArgs; i++) {
					const v = arguments[i];
					if (!v) continue;
					if (v !== pa[k]) {
						ok = false;
						break;
					}
					k++;
				}
				if (ok && k === pred.t) {
					lastHit = pred;
					return pred.r;
				}
			}
			if (lh !== pred) {
				const la = lh.a;
				let k = 0;
				let ok = true;
				for (let i = 0; i < nArgs; i++) {
					const v = arguments[i];
					if (!v) continue;
					if (v !== la[k]) {
						ok = false;
						break;
					}
					k++;
				}
				if (ok && k === lh.t) return lh.r;
			}
		}
		const vals = [];
		for (let i = 0; i < nArgs; i++) vals.push(arguments[i]);
		return resolveArgs(vals, true);
	};
};
var P = 48;
var U = (s, o = 0) => {
	const out = new Int32Array(s.length);
	for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) - P - o;
	return out;
};
var PS = (counts) => {
	const out = new Int32Array(counts.length + 1);
	for (let i = 0; i < counts.length; i++) out[i + 1] = out[i] + counts[i];
	return out;
};
var DZ = (s) => {
	const out = new Int32Array(s.length);
	let a = 0;
	for (let i = 0; i < s.length; i++) {
		const z = s.charCodeAt(i) - P;
		a += z >>> 1 ^ -(z & 1);
		out[i] = a;
	}
	return out;
};
var GROUP_COUNT = 384;
var customValidatorNames = [];
var edgeStart = PS(U("E0500002005282000000002000150000020021820000011200000003022202000300004200120000200420001200021200301200010400162000010000220021010:2192001200220012000220012000200200200400010200040000000000400200108200110100000022010313000162002000020020012020080213000228200000000082000000000120002000120020020040101020300130001001010"));
var labelStart = PS(U(":11111111211111119311546544411119731869:671397415686432441111111111161114151214313433415:78311132233313187211117221449443411141111151152226611131111112212518142224214215421421542142424242516171151615616347111111111197911327451111111111111111111113134714133513411111311111111111111111111112444411111342312715245411117:3"));
var labelText = "@containerabcdefghinlmoprstunderlineviawzccentlignnimatespectuto-colsrowsaglorightnessckdrop-sisbcontrastfiltergrayscalehue-rotateinvertopacityslurrightnessaturateepia-coniclinearpositionradialsizeockurrderttom-belrstxyespacing-xyaretoursorlnt-umnsendspantartainentrasteividerop-shadowurationcorationlay-xyasendillexontromlter-featuresstretchapr-xyayscaleidow-colsrowsue-rotatedentlinesetvert-beringsxyeshadoweiadingftnest-clamp-imageabein-lrstxyskx--b-coniclpositionrsizet-x-y-fromto-fromto-inearfromto-fromto-adialfromto-fromtofromtofromtofromtoblockhinlinew-screenesblockhinlinewbjectpacityrutlinederigin-offsetbelrstxyesrspective-originaceholderioghtng-offsettateundedw-xyz-belrstlreseslr-endspantartaturatecepiahizekewpace-taleroll-xyz-barmpbelrstxyesbelrstxyes-thumbrackadowrink-xyxyartrokeabextora-shadowpckingnsformitionlate-xyz-offsetill-changeoom";
var edgeTarget = (() => {
	const N = edgeStart.length - 1;
	const sizes = new Int32Array(N);
	for (let i = N - 1; i >= 0; i--) {
		let s = 1;
		let c = i + 1;
		for (let k = edgeStart[i]; k < edgeStart[i + 1]; k++) {
			s += sizes[c];
			c += sizes[c];
		}
		sizes[i] = s;
	}
	const out = new Int32Array(edgeStart[N]);
	let e = 0;
	for (let i = 0; i < N; i++) {
		let c = i + 1;
		for (let k = edgeStart[i]; k < edgeStart[i + 1]; k++) {
			out[e++] = c;
			c += sizes[c];
		}
	}
	return out;
})();
var nodeGroup = U("02000000000000900<=0?000B000F00F00ŏI0J0LNPRTVX0000]_a00000000000000000000000rst0000000zŏ00000000000ŏ0000000ŏ00000000000000000000000000000000000000000000000000000000000000Ë000000000000000000000Þ000000000000000000ð0000000ø0ùúûüýþÿĀāĂăĄąĆ000000000000000000000000000000000000000000ħ0ĨĪ00000000000000000000ļĽ00000Ŭ000000", 1);
var vlistPat = PS(U("1233333593464636351265367151576"));
var vlistOps = U("93203242332583253248325D>E?F@03263243255B:032523853:0325B:8GA032542H<C=12727B:0324325853;D>E?3257D>03258432585:0325B:;0328B:032");
var vlistRef = U("012113445661666666789111:5;;;;;;;;444;;;:62999<1161=62>>?61:21@ABCD4446996:64E:::;:?::64:F114GHHIHHHHIHH1HH1HH1HHHHHH::EJK4444::EJ4444441691;644444114244444:;L6666555555555555555999666664444444444444444444444226?6:66644M9N?D:111::::6DJ199");
var vlistGroup = DZ("020200202020020020020020020020200200200200200200200002020202001003040106000200200200200200200200200200200200200200200200200200200200200200200200200200200200020020020020020020002020200202002002002002002002002002002020002002020020200220200200200200200200200200200200020020020000200020002000200200200020020020002000200200200020020202002020202000200200020022000200200020020002002000200220002002000200W0Z00020020002002020002002000200g0j0002002000200200020020002002000200200020020002000200002000002002002002002000200020000200002002002002002002002020020020200200200200200200200200202020020020020020020020020002002002020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020002002002002002002000200200200200200200200200200020202020002000200020002002002002000020200200");
var nodeVlist = (() => {
	const out = (/* @__PURE__ */ new Int32Array(319)).fill(-1);
	const A = DZ("02422242:222222242224222242442222222422222244442242226224222426222422442462222422622222222626222462242622422622422424242422222222422222222242422222222222222222622442224222222222222224424442262222222222222222222226224222424242422224422422422222");
	const V = DZ("02222222222222222222202222222222222222222222221422222222222222222222222222222222222Y\\222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222221422222222222222222222222222222222222222Ŀł222222222222222222");
	for (let i = 0; i < A.length; i++) out[A[i]] = V[i];
	return out;
})();
var SETS = "container |break-after- all auto avoid avoid-page column left page right|break-before- all auto avoid avoid-page column left page right|break-inside-a uto void void-column void-page|box-decoration- clone slice|box- border content| contents flow-root hidden table table-caption table-cell table-column table-column-group table-footer-group table-header-group table-row table-row-group| not-sr-only sr-only|float- end left none right start|clear- both end left none right start|isolat e ion-auto|overflow- auto clip hidden scroll visible|overflow-x- auto clip hidden scroll visible|overflow-y- auto clip hidden scroll visible|overscroll- auto contain none|overscroll-x- auto contain none|overscroll-y- auto contain none| absolute fixed relative static sticky| collapse invisible visible|justify- around baseline between center center-safe end end-safe evenly normal start stretch|justify-items- center center-safe end end-safe normal start stretch|justify-self- auto center center-safe end end-safe start stretch|items- baseline baseline-last center center-safe end end-safe start stretch|self- auto baseline baseline-last center center-safe end end-safe start stretch|place-content- around baseline between center center-safe end end-safe evenly start stretch|place-items- baseline center center-safe end end-safe start stretch|place-self- auto center center-safe end end-safe start stretch| antialiased subpixel-antialiased| italic not-italic|normal-nums |ordinal |slashed-zero | lining-nums oldstyle-nums| proportional-nums tabular-nums| diagonal-fractions stacked-fractions| no-underline overline| capitalize lowercase normal-case uppercase|truncate |whitespace- break-spaces normal nowrap pre pre-line pre-wrap|break- all keep normal words|wrap- anywhere break-word normal|hyphens- auto manual none|mix-blend- color color-burn color-dodge darken difference exclusion hard-light hue lighten luminosity multiply normal overlay plus-darker plus-lighter saturation screen soft-light|table- auto fixed|caption- bottom top|backface- hidden visible|appearance- auto none|scheme- dark light light-dark normal only-dark only-light|field-sizing- content fixed|pointer-events- auto none|resize  -none -x -y|snap- align-none center end start|snap- always normal|snap- both none x y|snap- mandatory proximity|touch- auto manipulation none|touch-pan- left right x|touch-pan- down up y|touch-pinch-zoom |select- all auto none text|forced-color-adjust- auto none| normal size| baseline bottom middle sub super text-bottom text-top top| bounce none ping pulse spin| auto square video| auto fr max min px|none | auto full px| fixed local scroll|clip- border content padding text|origin- border content padding| bottom bottom-left bottom-right center left left-bottom left-top right right-bottom right-top top top-left top-right| no-repeat repeat repeat-round repeat-space repeat-x repeat-y| auto contain cover| gradient-to-b gradient-to-bl gradient-to-br gradient-to-l gradient-to-r gradient-to-t gradient-to-tl gradient-to-tr none|blend- color color-burn color-dodge darken difference exclusion hard-light hue lighten luminosity multiply normal overlay saturation screen soft-light|to- b bl br l r t tl tr| auto dvh fit full lh lvh max min px screen svh| dashed dotted double hidden none solid| collapse separate|px |auto |full | content none strict| inline-size size|layout |paint |style | around baseline between center center-safe end end-safe evenly normal start stretch| alias all-scroll auto cell col-resize context-menu copy crosshair default e-resize ew-resize grab grabbing help move n-resize ne-resize nesw-resize no-drop none not-allowed ns-resize nw-resize nwse-resize pointer progress row-resize s-resize se-resize sw-resize text vertical-text w-resize wait zoom-in zoom-out| dashed dotted double solid wavy| auto from-font|reverse |initial | in in-out initial linear out| col col-reverse row row-reverse| nowrap wrap wrap-reverse| auto initial none| black bold extrabold extralight light medium normal semibold thin| condensed expanded extra-condensed extra-expanded normal semi-condensed semi-expanded ultra-condensed ultra-expanded|flow- col col-dense dense row row-dense| none subgrid| auto dvh dvw fit full lh lvh lvw max min px screen svh svw| block flex grid table| auto dvw fit full lvw max min px screen svw| loose none normal px relaxed snug tight|through |item | inside outside| decimal disc none| auto px| clip-border clip-content clip-fill clip-padding clip-stroke clip-view no-clip| add exclude intersect subtract| alpha luminance match|origin- border content fill padding stroke view|type- alpha luminance| circle ellipse| closest-corner closest-side farthest-corner farthest-side|at- bottom bottom-left bottom-right center left left-bottom left-top right right-bottom right-top top top-left top-right| dvh fit full lh lvh max min none px screen svh| auto dvh dvw fit full lh lvh lvw max min none px screen svh svw| dvw fit full lvw max min none px screen svw| auto dvh dvw fit full lvh lvw max min none prose px svh svw| auto dvh dvw fit full lvh lvw max min none px screen svh svw| contain cover fill none scale-down| first last none| distant dramatic midrange near none normal|inset | full none|3d | auto smooth|gutter- auto both stable| auto none thin| inner none| auto dvh dvw fit full lvh lvw max min px svh svw|base | center end justify left right start| clip ellipsis| balance nowrap pretty wrap| normal tight tighter wide wider widest| cpu gpu none| 3d flat| all colors none opacity shadow transform| discrete normal| full px| auto dvh dvw fit full lvh lvw max min px screen svh svw| auto contents scroll transform".split("|").map((s) => {
	const tails = s.split(" ");
	const prefix = tails.shift();
	for (let i = 0; i < tails.length; i++) tails[i] = prefix + tails[i];
	return tails;
});
var AA = DZ("0000000000000000000000000000000000000000000000000000000000000262242:6@200000006:240B428:4422400002046044222426220026642642462026224222824220022400000000\\00N222422242222222224062242222222422226264222422222222222222442804222422222222222222222222220<4<0204260002444020204224422");
var AG = DZ("ɠ222222222222222222222222222222222222222222222222222222222222˕4222226>ʶ22ʷʺʷ2ʸʷ42ʴ2ʓ22>621422ɶ222ɹɼɷɺɷɺ22ɱ42222ɨ2ɧ26622ɘɓ244ƸƵ222]d24242ǖǓƚÄȫ2263ȨȥȨ2222222ǣ222222222222222222ǂƽ2ƾƵ2222222422222ƜƑ22222222222222222222144Ŧţ22Ţş222222222222222222222ĸ2ı68ĦģĦɡŰ4Ġ«®ĝ822ĔđĔ2ē2222622");
var AS = DZ("02222222222222222222222222222222222222222222222222222222222222222202022222222222EH2200IL021042222Y\\222IL0cf2e10j2222U00X202[^2y0000120|{~22:22|22222222222G000qOVI00000}2>40000B00000I¨©000¬00000000000000021M®­00°000000000000000000000222HGHa1º222¿2À2222ÉÌ000­°2±");
var litAnchor = /* @__PURE__ */ new Int32Array(995);
var litGroup = /* @__PURE__ */ new Int32Array(995);
var litPool = /* @__PURE__ */ new Int32Array(995);
var poolText = "";
var poolOffsets = /* @__PURE__ */ new Int32Array(1038);
{
	const tailRef = /* @__PURE__ */ new Map();
	let nextRef = 0;
	let e = 0;
	for (let i = 0; i < AA.length; i++) for (const tail of SETS[AS[i]]) {
		let r = tailRef.get(tail);
		if (r === void 0) {
			r = nextRef++;
			tailRef.set(tail, r);
			poolOffsets[r * 2] = poolText.length;
			poolOffsets[r * 2 + 1] = tail.length;
			poolText += tail;
		}
		litAnchor[e] = AA[i];
		litGroup[e] = AG[i];
		litPool[e] = r;
		e++;
	}
}
var adjGid = DZ("0b2N:222@R>F@286¦2@H2D266226FB22B2>BD\\6N22222Z222D222p");
var adjStart = PS(U("1::24444432:442:44:44>222222:44:4421322511111311111114"));
var adjTgt = DZ("24A;33N=C@H4A;33N=C@<27;83:;8393NQ:3NQʰ222ˉºŴŽ2R2=18cƴÅŇ=cĞÛC1ƈǝȈ:ħ25=11D3A@4=<1;1DEr25;11B3?<6;:371BCn9@7=<8192>2E121@9@EHE@9>2T25511<398454131<=V25511<398454131<=ƧNž2Đå242L222290000f22500ɛ000ǘ222");
var patGid = U("ĳ");
var patTgt = U("");
var postfixLookupGroups = U("1");
var tables_generated_default = {
	GROUP_COUNT,
	customValidatorNames,
	edgeStart,
	labelStart,
	labelText,
	edgeTarget,
	nodeGroup,
	nodeVlist,
	vlistPat,
	vlistOps,
	vlistRef,
	vlistGroup,
	litAnchor,
	litGroup,
	litPool,
	poolOffsets,
	poolText,
	adjGid,
	adjStart,
	adjTgt,
	patGid,
	patTgt,
	postfixLookupGroups,
	orderSensitiveModifiers: "* ** after backdrop before details-content file first-letter first-line marker placeholder selection"
};
var DEFAULT_CACHE_SIZE = 8192;
var engine = /* @__PURE__ */ createEngine(tables_generated_default, void 0, { cacheSize: DEFAULT_CACHE_SIZE });
var cn = /* @__PURE__ */ wrapClsx(engine.mergeString, engine);
engine.merge;
// node_modules/.pnpm/tailwind-variants@4.1.0/node_modules/tailwind-variants/dist/chunk-VDYZJEEX.js
var globals = globalThis;
var IS_BROWSER = /* @__PURE__ */ (() => globals.window !== void 0 && globals.document !== void 0)();
var SUPPORTS_ANSI = /* @__PURE__ */ (() => {
	var _a, _b, _c, _d;
	return !IS_BROWSER && Boolean((_b = (_a = globals.process) == null ? void 0 : _a.stdout) == null ? void 0 : _b.isTTY) && !((_d = (_c = globals.process) == null ? void 0 : _c.env) == null ? void 0 : _d.NO_COLOR);
})();
var ANSI_RESET = "\x1B[0m";
var ANSI_BOLD = "\x1B[1m";
var ANSI_TONES = {
	muted: "\x1B[90m",
	props: "\x1B[34m",
	result: "\x1B[32m",
	warn: "\x1B[33m"
};
var CSS_TONES = {
	muted: "color:#8a8a8a",
	props: "color:#2563eb",
	result: "color:#16a34a;font-weight:600",
	warn: "color:#d97706"
};
var LABEL_WIDTH = 11;
var pad = (label) => label.length >= LABEL_WIDTH ? label + " " : label + " ".repeat(LABEL_WIDTH - label.length);
var escapeFormat = (text) => text.replace(/%/g, "%%");
var statusOf = (count) => count === 0 ? "✓ no overrides" : "⚠ " + count + (count === 1 ? " override" : " overrides");
var countTreeOverrides = (trace) => {
	const slots = trace.slots;
	if (!slots) return trace.overridden.length;
	let total = 0;
	for (const slotKey in slots) total += countTreeOverrides(slots[slotKey]);
	return total;
};
var header = (title, count) => {
	const status = statusOf(count);
	const tone = count > 0 ? "warn" : "muted";
	if (IS_BROWSER) return [
		"%c" + escapeFormat(title) + "%c  " + status,
		"font-weight:600",
		CSS_TONES[tone]
	];
	if (SUPPORTS_ANSI) return [ANSI_BOLD + title + ANSI_RESET + "  " + ANSI_TONES[tone] + status + ANSI_RESET];
	return [title + "  " + status];
};
var row = (out, label, tone, value) => {
	if (IS_BROWSER) out.log("%c" + pad(label), CSS_TONES[tone], value);
	else if (SUPPORTS_ANSI) out.log(ANSI_TONES[tone] + pad(label) + ANSI_RESET, value);
	else out.log(pad(label), value);
};
var writeBody = (out, trace) => {
	row(out, "props", "props", trace.props);
	if (trace.base) row(out, "base", "muted", trace.base);
	if (Object.keys(trace.variants).length > 0) row(out, "variants", "muted", trace.variants);
	if (trace.compounds.length > 0) row(out, "compounds", "muted", trace.compounds);
	if (trace.overridden.length > 0) row(out, "overridden", "warn", trace.overridden);
	row(out, "result", "result", trace.result);
};
var group = (out, segments, body) => {
	const open = out.groupCollapsed ?? out.group;
	if (!open || !out.groupEnd) {
		out.log(...segments);
		body();
		return;
	}
	open.call(out, ...segments);
	try {
		body();
	} finally {
		out.groupEnd();
	}
};
var getConsole = () => globals.console;
var logTrace = (trace) => {
	const out = getConsole();
	if (!out) return;
	const slots = trace.slots;
	group(out, header("tv", countTreeOverrides(trace)), () => {
		if (!slots) {
			writeBody(out, trace);
			return;
		}
		row(out, "props", "props", trace.props);
		for (const slotKey in slots) {
			const slotTrace = slots[slotKey];
			group(out, header("slot · " + slotKey, countTreeOverrides(slotTrace)), () => {
				writeBody(out, slotTrace);
			});
		}
	});
};
var logSlotTrace = (trace, slotKey) => {
	const out = getConsole();
	if (!out) return;
	group(out, header("slot · " + slotKey, countTreeOverrides(trace)), () => {
		writeBody(out, trace);
	});
};
var EMPTY_COMPOUND_SLOTS = [];
var WHITESPACE = /\s+/;
var diffOverriddenClasses = (raw, result) => {
	if (!raw) return [];
	const kept = /* @__PURE__ */ new Set();
	if (result) {
		const keptTokens = result.split(WHITESPACE);
		for (let i = 0; i < keptTokens.length; i++) if (keptTokens[i]) kept.add(keptTokens[i]);
	}
	const rawTokens = raw.split(WHITESPACE);
	const overridden = [];
	const seen = /* @__PURE__ */ new Set();
	for (let i = 0; i < rawTokens.length; i++) {
		const token = rawTokens[i];
		if (!token || kept.has(token) || seen.has(token)) continue;
		seen.add(token);
		overridden.push(token);
	}
	return overridden;
};
var buildTrace = (completeProps, base, variants, compounds, override, result) => {
	const parts = [];
	if (base) parts.push(base);
	for (const key in variants) parts.push(variants[key]);
	for (let i = 0; i < compounds.length; i++) parts.push(compounds[i]);
	if (override) parts.push(override);
	return {
		props: completeProps,
		base,
		variants,
		compounds,
		overridden: diffOverriddenClasses(parts.join(" "), result),
		result
	};
};
var overrideClasses = (props) => cx(props == null ? void 0 : props.class, props == null ? void 0 : props.className);
var traceFlat = (resolved, props, result) => {
	const { defaultVariants } = resolved;
	const completeProps = getCompleteProps(defaultVariants, props);
	const variants = {};
	pushVariantClasses([], 0, resolved.compiledVariants, defaultVariants, props, variants);
	for (const key in variants) {
		variants[key] = cx(variants[key]);
		if (!variants[key]) delete variants[key];
	}
	const compounds = [];
	const compiledCompoundVariants = resolved.compiledCompoundVariants;
	for (let i = 0; i < compiledCompoundVariants.length; i++) {
		const compound = compiledCompoundVariants[i];
		if (!matchesConditions(compound, defaultVariants, props)) continue;
		const applied = cx(compound.source.class, compound.source.className);
		if (applied) compounds.push(applied);
	}
	return buildTrace(completeProps, cx(resolved.base), variants, compounds, overrideClasses(props), result);
};
var traceSlot = (resolved, slotKey, props, slotProps, result) => {
	var _a, _b;
	const { defaultVariants } = resolved;
	const completeProps = getCompleteProps(defaultVariants, props, slotProps);
	const variants = {};
	pushVariantClassesBySlot([], 0, slotKey, resolved.compiledVariants, defaultVariants, props, slotProps, variants);
	for (const key in variants) {
		variants[key] = cx(variants[key]);
		if (!variants[key]) delete variants[key];
	}
	const compounds = [];
	const compiledCompoundVariants = resolved.compiledCompoundVariants;
	const collected = [];
	for (let i = 0; i < compiledCompoundVariants.length; i++) {
		const compound = compiledCompoundVariants[i];
		if (!matchesConditions(compound, defaultVariants, props, slotProps)) continue;
		collected.length = 0;
		pushCompoundClassForSlot(collected, slotKey, compound.source.class);
		pushCompoundClassForSlot(collected, slotKey, compound.source.className);
		const applied = cx(collected);
		if (applied) compounds.push(applied);
	}
	const compoundSlots = ((_a = resolved.compiledCompoundSlotsBySlot) == null ? void 0 : _a[slotKey]) ?? EMPTY_COMPOUND_SLOTS;
	for (let i = 0; i < compoundSlots.length; i++) {
		const compoundSlot = compoundSlots[i];
		if (!matchesConditions(compoundSlot, defaultVariants, props, slotProps)) continue;
		const applied = cx(compoundSlot.source.class, compoundSlot.source.className);
		if (applied) compounds.push(applied);
	}
	return buildTrace(completeProps, cx((_b = resolved.slots) == null ? void 0 : _b[slotKey]), variants, compounds, overrideClasses(slotProps), result);
};
var collectTrace = (resolved, props, output) => {
	compileResolvedOptions(resolved);
	if (typeof output === "string") return traceFlat(resolved, props, output);
	const slots = {};
	const slotKeys = resolved.slotKeys ?? [];
	for (let i = 0; i < slotKeys.length; i++) {
		const slotKey = slotKeys[i];
		const slot = output[slotKey];
		if (typeof slot !== "function") continue;
		slots[slotKey] = traceSlot(resolved, slotKey, props, void 0, slot());
	}
	const root = slots.base ?? slots[slotKeys[0]];
	if (!root) {
		const empty = buildTrace(getCompleteProps(resolved.defaultVariants, props), "", {}, [], "", "");
		empty.slots = slots;
		return empty;
	}
	return {
		...root,
		slots
	};
};
var createDebugComponent = (component, resolved) => {
	const shouldLog = IS_BROWSER;
	return ((props) => {
		const output = component(props);
		if (shouldLog) logTrace(collectTrace(resolved, props, output));
		if (typeof output === "string") return output;
		const slots = {};
		for (const slotKey in output) {
			const slot = output[slotKey];
			slots[slotKey] = (slotProps) => {
				const value = slot(slotProps);
				if (slotProps != null && shouldLog) logSlotTrace(traceSlot(resolved, slotKey, props, slotProps, value), slotKey);
				return value;
			};
		}
		return slots;
	});
};
var developmentDiagnostics = (component, resolved, attachMetadata) => {
	if (!resolved.config.debug) return component;
	const debugged = createDebugComponent(component, resolved);
	if (debugged !== component) attachMetadata(debugged, resolved);
	return debugged;
};
var productionDiagnostics = (component) => component;
var diagnostics = process.env.NODE_ENV !== "production" ? developmentDiagnostics : productionDiagnostics;
var hooks = [];
var state = {
	reset() {
		for (let i = 0; i < hooks.length; i++) hooks[i]();
	},
	onReset(hook) {
		hooks.push(hook);
	}
};
var isSingleToken = (str) => {
	if (str.indexOf(" ") !== -1) return false;
	for (let index = 0; index < str.length; index++) {
		const code = str.charCodeAt(index);
		if (code >= 9 && code <= 13) return false;
	}
	return true;
};
var OVERRIDE_GENERATION_SIZE = 1024;
var PARTS_BUCKET_CAP = 256;
var PARTS_GENERATION_SIZE = 1e3;
var overrideText = (value) => typeof value === "string" ? value : value == null ? "" : joinClassValue(value);
var joinOverride = (core, first, second) => {
	if (!core) return first ? second ? `${first} ${second}` : first : second;
	if (!first) return second ? `${core} ${second}` : core;
	return second ? `${core} ${first} ${second}` : `${core} ${first}`;
};
var createMergeApi = (engine2, cn2, cacheSize) => {
	const { mergeString, mergeUncached, seenBefore } = engine2;
	const cached = cacheSize > 0;
	let partsCache = /* @__PURE__ */ new Map();
	let prevPartsCache = /* @__PURE__ */ new Map();
	let partsCount = 0;
	const parts = (list, count) => {
		if (count === 0) return "";
		const first = list[0];
		if (count === 1) {
			if (isSingleToken(first)) return first;
			if (!cached) return mergeUncached(first);
			return seenBefore(first) ? mergeString(first) : mergeUncached(first);
		}
		if (!cached) {
			let joined2 = first;
			for (let i = 1; i < count; i++) joined2 += ` ${list[i]}`;
			return mergeUncached(joined2);
		}
		let bucket = partsCache.get(first);
		if (bucket === void 0) {
			bucket = prevPartsCache.get(first);
			if (bucket !== void 0) partsCache.set(first, bucket);
		}
		if (bucket !== void 0) outer: for (let b = 0; b < bucket.length; b++) {
			const entry = bucket[b];
			const tuple = entry.a;
			if (tuple.length !== count) continue;
			for (let i = 1; i < count; i++) if (list[i] !== tuple[i]) continue outer;
			return entry.r;
		}
		let joined = first;
		for (let i = 1; i < count; i++) joined += ` ${list[i]}`;
		if (!seenBefore(joined)) return mergeUncached(joined);
		const merged = mergeString(joined);
		if (bucket === void 0) partsCache.set(first, bucket = []);
		if (bucket.length >= PARTS_BUCKET_CAP) bucket.shift();
		bucket.push({
			a: list.slice(0, count),
			r: merged
		});
		if (++partsCount > PARTS_GENERATION_SIZE) {
			partsCount = 0;
			prevPartsCache = partsCache;
			partsCache = /* @__PURE__ */ new Map();
		}
		return merged;
	};
	let overrideCache = /* @__PURE__ */ new Map();
	let prevOverrideCache = /* @__PURE__ */ new Map();
	let overrideCount = 0;
	let memoCore = "";
	let memoFirst = "";
	let memoSecond = "";
	let memoResult = "";
	const override = (core, classValue, classNameValue) => {
		const first = overrideText(classValue);
		const second = overrideText(classNameValue);
		if (!first && !second) return core;
		if (!cached) return mergeUncached(joinOverride(core, first, second));
		if (core === memoCore && first === memoFirst && second === memoSecond) return memoResult;
		const key = first ? second ? `${first}\0${second}` : first : second;
		let inner = overrideCache.get(core);
		if (inner === void 0) {
			inner = prevOverrideCache.get(core);
			if (inner !== void 0) overrideCache.set(core, inner);
		}
		let merged = inner === void 0 ? void 0 : inner.get(key);
		if (merged === void 0) {
			const joined = joinOverride(core, first, second);
			if (!seenBefore(joined)) return mergeUncached(joined);
			merged = mergeString(joined);
			if (inner === void 0) overrideCache.set(core, inner = /* @__PURE__ */ new Map());
			inner.set(key, merged);
			if (++overrideCount > OVERRIDE_GENERATION_SIZE) {
				overrideCount = 0;
				prevOverrideCache = overrideCache;
				overrideCache = /* @__PURE__ */ new Map();
			}
		}
		memoCore = core;
		memoFirst = first;
		memoSecond = second;
		memoResult = merged;
		return merged;
	};
	return {
		engine: engine2,
		cn: cn2,
		adapter: {
			parts,
			override
		},
		reset() {
			partsCache = /* @__PURE__ */ new Map();
			prevPartsCache = /* @__PURE__ */ new Map();
			partsCount = 0;
			overrideCache = /* @__PURE__ */ new Map();
			prevOverrideCache = /* @__PURE__ */ new Map();
			overrideCount = 0;
			memoCore = "";
			memoFirst = "";
			memoSecond = "";
			memoResult = "";
		}
	};
};
var defaultApi = createMergeApi(engine, cn, DEFAULT_CACHE_SIZE);
state.onReset(() => {
	defaultApi.reset();
});
var hasCustomMergeConfig = (config) => {
	const custom = config.twMergeConfig;
	return custom != null && !isEmptyObject(custom);
};
var customMergeConfigError = () => /* @__PURE__ */ new TypeError("[tailwind-variants] `twMergeConfig` is only supported by the `tailwind-variants/config` entry. Import `tv`, `createTV`, or `cnMerge` from there, or inject a merge function with `twMerge`.");
var joinParts = (list, count) => {
	if (count === 0) return "";
	let joined = list[0];
	for (let i = 1; i < count; i++) joined += ` ${list[i]}`;
	return joined;
};
var joinAdapter = {
	parts: joinParts,
	override: (core, classValue, classNameValue) => cx(core, classValue, classNameValue)
};
var createFunctionAdapter = (merge) => {
	const apply = (joined) => joined ? merge(joined) : "";
	return {
		parts: (list, count) => apply(joinParts(list, count)),
		override: (core, classValue, classNameValue) => apply(cx(core, classValue, classNameValue))
	};
};
var createBaseMergeAdapter = (config) => {
	if (config.twMerge === false) return joinAdapter;
	if (typeof config.twMerge === "function") return createFunctionAdapter(config.twMerge);
	if (hasCustomMergeConfig(config)) return null;
	return defaultApi.adapter;
};
var createMergeAdapter = (config) => {
	const adapter = createBaseMergeAdapter(config);
	if (adapter === null) throw customMergeConfigError();
	return adapter;
};
// node_modules/.pnpm/tailwind-variants@4.1.0/node_modules/tailwind-variants/dist/index.js
var runtime = getTailwindVariants(createMergeAdapter, diagnostics);
var tv = runtime.tv;
runtime.createTV;
export { tv as t };

//# sourceMappingURL=dist.js.map