import { f as escape_html, k as ensure_array_like, E as attr_class, t as stringify } from './index.js-kKVsl7iS.js';

//#region src/lib/components/FieldDiffTable.svelte
function FieldDiffTable($$renderer, $$props) {
	let { diffs, oldLabel = "Previous", newLabel = "New" } = $$props;
	function isComplexValue(val) {
		if (val !== null && typeof val === "object") return true;
		if (typeof val === "string" && val.length > 140) return true;
		return false;
	}
	function summarizeComplex(val) {
		if (Array.isArray(val)) return `Array (${val.length} ${val.length === 1 ? "item" : "items"})`;
		if (val !== null && typeof val === "object") {
			const record = val;
			const keys = Object.keys(record);
			const name = typeof record.Name === "string" && record.Name.length > 0 ? record.Name : null;
			return name ? `Object "${name}" (${keys.length} keys)` : `Object (${keys.length} ${keys.length === 1 ? "key" : "keys"})`;
		}
		if (typeof val === "string") return `String (${val.length} chars)`;
		return "Value";
	}
	function formatComplex(val) {
		if (typeof val === "string") return val;
		return JSON.stringify(val, null, 2);
	}
	function valueCell($$renderer, val, colorClass) {
		if (val === void 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<span class="text-muted-foreground font-mono">—</span>`);
		} else if (isComplexValue(val)) {
			$$renderer.push("<!--[1-->");
			$$renderer.push(`<details><summary${attr_class(`cursor-pointer font-mono ${colorClass}`)}>${escape_html(summarizeComplex(val))}</summary> <pre${attr_class(`bg-muted mt-1 max-h-80 overflow-auto rounded p-2 text-xs whitespace-pre-wrap break-all ${stringify(colorClass)}`)}>${escape_html(formatComplex(val))}</pre></details>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<span${attr_class(`font-mono break-all ${colorClass}`)}>${escape_html(JSON.stringify(val))}</span>`);
		}
		$$renderer.push(`<!--]-->`);
	}
	$$renderer.push(`<div class="mt-2 overflow-x-auto"><table class="w-full text-xs svelte-80zzlz"><thead class="svelte-80zzlz"><tr><th class="svelte-80zzlz">Field</th><th class="svelte-80zzlz">${escape_html(oldLabel)}</th><th class="svelte-80zzlz">${escape_html(newLabel)}</th></tr></thead><tbody class="svelte-80zzlz"><!--[-->`);
	const each_array = ensure_array_like(diffs);
	for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
		let fd = each_array[$$index];
		$$renderer.push(`<tr><td class="align-top font-mono break-all svelte-80zzlz">${escape_html(fd.path)}</td><td class="align-top svelte-80zzlz">`);
		valueCell($$renderer, fd.oldValue, "text-red-600 dark:text-red-400");
		$$renderer.push(`<!----></td><td class="align-top svelte-80zzlz">`);
		valueCell($$renderer, fd.newValue, "text-green-600 dark:text-green-400");
		$$renderer.push(`<!----></td></tr>`);
	}
	$$renderer.push(`<!--]--></tbody></table></div>`);
}

export { FieldDiffTable as F };
//# sourceMappingURL=FieldDiffTable-D-ymyRao.js.map
