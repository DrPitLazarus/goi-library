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

//#region src/routes/game-data/system-configuration/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let addedCount = derived(() => data.systemConfiguration.filter((row) => row.changeType === "added").length);
		let modifiedCount = derived(() => data.systemConfiguration.filter((row) => row.changeType === "modified").length);
		let removedCount = derived(() => data.removedSystemConfiguration.length);
		let changeSummaryParts = derived(() => [
			addedCount() > 0 ? `${addedCount()} added` : null,
			modifiedCount() > 0 ? `${modifiedCount()} modified` : null,
			removedCount() > 0 ? `${removedCount()} removed` : null
		].filter((part) => part !== null));
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p class="mt-4">All key value pairs for the system, I suppose.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> `);
		if (data.serverConfig.selectedVersion) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="text-muted-foreground mb-3 text-sm">${escape_html(data.systemConfiguration.length.toLocaleString())} items `);
			if (!data.serverConfig.isInitialVersion && changeSummaryParts().length > 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`— ${escape_html(changeSummaryParts().join(", "))} in this version`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.systemConfiguration.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<table class="svelte-127ba7d"><thead><tr><th class="svelte-127ba7d">Key</th><th class="svelte-127ba7d">Value</th><th class="svelte-127ba7d">Changed</th></tr></thead><tbody><!--[-->`);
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
					if (config.previousValue !== null) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<span class="text-muted-foreground ml-1 text-xs">(was ${escape_html(config.previousValue)})</span>`);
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
		if (data.removedSystemConfiguration.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedSystemConfiguration.length)})</h3> <table class="svelte-127ba7d"><thead><tr><th class="svelte-127ba7d">Key</th><th class="svelte-127ba7d">Previous Value</th></tr></thead><tbody><!--[-->`);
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
//# sourceMappingURL=_page.svelte-OFy6z6m5.js.map
