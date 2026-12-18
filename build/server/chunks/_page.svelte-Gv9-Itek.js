import { f as escape_html, k as ensure_array_like, i as derived } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import { S as ServerConfigVersionSelect } from './ServerConfigVersionSelect-D9FaCmSW.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './shared2-BSN17v0I.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './button-Bixx7Jiz.js';
import './select-bBfGrtp_.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/routes/game-data/float-constants/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let addedCount = derived(() => data.floatConstants.filter((row) => row.changeType === "added").length);
		let modifiedCount = derived(() => data.floatConstants.filter((row) => row.changeType === "modified").length);
		let removedCount = derived(() => data.removedFloatConstants.length);
		let changeSummaryParts = derived(() => [
			addedCount() > 0 ? `${addedCount()} added` : null,
			modifiedCount() > 0 ? `${modifiedCount()} modified` : null,
			removedCount() > 0 ? `${removedCount()} removed` : null
		].filter((part) => part !== null));
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>All constants that are floating.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> `);
		if (data.serverConfig.selectedVersion) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="text-muted-foreground mb-3 text-sm">${escape_html(data.floatConstants.length.toLocaleString())} items `);
			if (!data.isInitialVersion && changeSummaryParts().length > 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`— ${escape_html(changeSummaryParts().join(", "))} in this version`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.floatConstants.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<table class="inline-table svelte-yfm3cn"><thead class="svelte-yfm3cn"><tr><th class="svelte-yfm3cn">Key</th><th class="svelte-yfm3cn">Value</th><th class="svelte-yfm3cn">Changed</th></tr></thead><tbody><!--[-->`);
			const each_array = ensure_array_like(data.floatConstants);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let float = each_array[$$index];
				$$renderer.push(`<tr><td>${escape_html(float.key)}</td><td class="text-right">${escape_html(float.value.toFixed(2))}</td><td>`);
				if (float.changeType === "added") {
					$$renderer.push("<!--[0-->");
					Badge($$renderer, {
						children: ($$renderer) => {
							$$renderer.push(`<!---->Added`);
						},
						$$slots: { default: true }
					});
				} else if (float.changeType === "modified") {
					$$renderer.push("<!--[1-->");
					Badge($$renderer, {
						variant: "secondary",
						children: ($$renderer) => {
							$$renderer.push(`<!---->Modified`);
						},
						$$slots: { default: true }
					});
					$$renderer.push(`<!----> `);
					if (float.previousValue !== null) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<span class="text-muted-foreground ml-1 text-xs">(was ${escape_html(float.previousValue.toFixed(2))})</span>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else {
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<span class="text-muted-foreground">—</span>`);
				}
				$$renderer.push(`<!--]--></td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.removedFloatConstants.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedFloatConstants.length)})</h3> <table class="inline-table svelte-yfm3cn"><thead class="svelte-yfm3cn"><tr><th class="svelte-yfm3cn">Key</th><th class="svelte-yfm3cn">Previous Value</th></tr></thead><tbody><!--[-->`);
			const each_array_1 = ensure_array_like(data.removedFloatConstants);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let removed = each_array_1[$$index_1];
				$$renderer.push(`<tr><td>${escape_html(removed.key)}</td><td class="text-right">${escape_html(removed.previousValue !== null ? removed.previousValue.toFixed(2) : "—")}</td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-Gv9-Itek.js.map
