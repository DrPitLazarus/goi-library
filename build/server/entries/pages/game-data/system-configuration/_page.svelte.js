import { a as derived, s as ensure_array_like, zt as escape_html } from "../../../../chunks/server2.js";
import { t as page } from "../../../../chunks/state.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as ServerConfigVersionSelect } from "../../../../chunks/ServerConfigVersionSelect.js";
import { t as VersionChangeSummary } from "../../../../chunks/VersionChangeSummary.js";
// src/routes/game-data/system-configuration/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let addedCount = derived(() => data.systemConfiguration.filter((row) => row.changeType === "added").length);
		let modifiedCount = derived(() => data.systemConfiguration.filter((row) => row.changeType === "modified").length);
		let removedCount = derived(() => data.removedSystemConfiguration.length);
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p class="mt-4">All key value pairs for the system, I suppose.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> `);
		VersionChangeSummary($$renderer, {
			show: Boolean(data.serverConfig.selectedVersion),
			totalCount: data.systemConfiguration.length,
			addedCount: addedCount(),
			modifiedCount: modifiedCount(),
			removedCount: removedCount(),
			isInitialVersion: data.serverConfig.isInitialVersion
		});
		$$renderer.push(`<!----> `);
		if (data.systemConfiguration.length > 0) {
			$$renderer.push(`<!--[0--><table class="svelte-127ba7d"><thead><tr><th class="svelte-127ba7d">Key</th><th class="svelte-127ba7d">Value</th><th class="svelte-127ba7d">Changed</th></tr></thead><tbody><!--[-->`);
			const each_array = ensure_array_like(data.systemConfiguration);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let config = each_array[$$index];
				$$renderer.push(`<tr><td>${escape_html(config.key)}</td><td>${escape_html(config.value)}</td><td>`);
				if (config.changeType === "added") {
					$$renderer.push("<!--[0-->");
					Badge($$renderer, {
						children: ($$renderer) => {
							$$renderer.push(`<!---->Added`);
						},
						$$slots: { default: true }
					});
				} else if (config.changeType === "modified") {
					$$renderer.push("<!--[1-->");
					Badge($$renderer, {
						variant: "secondary",
						children: ($$renderer) => {
							$$renderer.push(`<!---->Modified`);
						},
						$$slots: { default: true }
					});
					$$renderer.push(`<!----> `);
					if (config.previousValue !== null) $$renderer.push(`<!--[0--><span class="ml-1 text-xs text-muted-foreground">(was ${escape_html(config.previousValue)})</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				} else $$renderer.push(`<!--[-1--><span class="text-muted-foreground">—</span>`);
				$$renderer.push(`<!--]--></td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.removedSystemConfiguration.length > 0) {
			$$renderer.push(`<!--[0--><h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedSystemConfiguration.length)})</h3> <table class="svelte-127ba7d"><thead><tr><th class="svelte-127ba7d">Key</th><th class="svelte-127ba7d">Previous Value</th></tr></thead><tbody><!--[-->`);
			const each_array_1 = ensure_array_like(data.removedSystemConfiguration);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let removed = each_array_1[$$index_1];
				$$renderer.push(`<tr><td>${escape_html(removed.key)}</td><td>${escape_html(removed.previousValue ?? "—")}</td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map