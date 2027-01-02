import { a as derived, s as ensure_array_like, zt as escape_html } from "../../../../chunks/server2.js";
import { t as page } from "../../../../chunks/state.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as ServerConfigVersionSelect } from "../../../../chunks/ServerConfigVersionSelect.js";
import { t as VersionChangeSummary } from "../../../../chunks/VersionChangeSummary.js";
// src/routes/game-data/float-constants/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let addedCount = derived(() => data.floatConstants.filter((row) => row.changeType === "added").length);
		let modifiedCount = derived(() => data.floatConstants.filter((row) => row.changeType === "modified").length);
		let removedCount = derived(() => data.removedFloatConstants.length);
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>All constants that are floating.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> `);
		VersionChangeSummary($$renderer, {
			show: Boolean(data.serverConfig.selectedVersion),
			totalCount: data.floatConstants.length,
			addedCount: addedCount(),
			modifiedCount: modifiedCount(),
			removedCount: removedCount(),
			isInitialVersion: data.isInitialVersion
		});
		$$renderer.push(`<!----> `);
		if (data.floatConstants.length > 0) {
			$$renderer.push(`<!--[0--><table class="inline-table svelte-yfm3cn"><thead class="svelte-yfm3cn"><tr><th class="svelte-yfm3cn">Key</th><th class="svelte-yfm3cn">Value</th><th class="svelte-yfm3cn">Changed</th></tr></thead><tbody><!--[-->`);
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
					if (float.previousValue !== null) $$renderer.push(`<!--[0--><span class="ml-1 text-xs text-muted-foreground">(was ${escape_html(float.previousValue.toFixed(2))})</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else $$renderer.push(`<!--[-1--><span class="text-muted-foreground">—</span>`);
				$$renderer.push(`<!--]--></td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.removedFloatConstants.length > 0) {
			$$renderer.push(`<!--[0--><h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedFloatConstants.length)})</h3> <table class="inline-table svelte-yfm3cn"><thead class="svelte-yfm3cn"><tr><th class="svelte-yfm3cn">Key</th><th class="svelte-yfm3cn">Previous Value</th></tr></thead><tbody><!--[-->`);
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

//# sourceMappingURL=_page.svelte.js.map