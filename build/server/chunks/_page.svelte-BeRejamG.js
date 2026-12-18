import { f as escape_html, k as ensure_array_like, i as derived } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { I as Input } from './input-Cpdmxo_q.js';
import { B as Button } from './button-Bixx7Jiz.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import { S as ServerConfigVersionSelect } from './ServerConfigVersionSelect-D9FaCmSW.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './shared2-BSN17v0I.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './select-bBfGrtp_.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/routes/game-data/text/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let searchQuery = "";
		let changedOnly = false;
		let visibleLimit = 100;
		let addedCount = derived(() => data.text.filter((row) => row.changeType === "added").length);
		let modifiedCount = derived(() => data.text.filter((row) => row.changeType === "modified").length);
		let removedCount = derived(() => data.removedText.length);
		let hasChanges = derived(() => !data.serverConfig.isInitialVersion && addedCount() + modifiedCount() > 0);
		let changeSummaryParts = derived(() => [
			addedCount() > 0 ? `${addedCount()} added` : null,
			modifiedCount() > 0 ? `${modifiedCount()} modified` : null,
			removedCount() > 0 ? `${removedCount()} removed` : null
		].filter((part) => part !== null));
		let filteredText = derived(() => {
			const q = searchQuery.trim().toLowerCase();
			return data.text.filter((row) => {
				if (changedOnly && row.changeType === null) return false;
				if (!q) return true;
				return String(row.id).includes(q) || row.key.toLowerCase().includes(q) || row.en.toLowerCase().includes(q);
			});
		});
		let visibleText = derived(() => filteredText().slice(0, visibleLimit));
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p class="mt-4">All text strings.</p> `);
			ServerConfigVersionSelect($$renderer, {
				versions: data.serverConfig.versions,
				selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
				latestVersionId: data.serverConfig.latestVersion?.id ?? null
			});
			$$renderer.push(`<!----> `);
			if (data.serverConfig.selectedVersion) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<p class="text-muted-foreground mb-3 text-sm">${escape_html(data.text.length.toLocaleString())} items `);
				if (!data.serverConfig.isInitialVersion && changeSummaryParts().length > 0) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`— ${escape_html(changeSummaryParts().join(", "))} in this version`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></p>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (data.text.length > 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<div class="my-4 flex flex-wrap items-center gap-3">`);
				Input($$renderer, {
					type: "text",
					placeholder: "Filter by ID, key, or text...",
					class: "max-w-sm",
					get value() {
						return searchQuery;
					},
					set value($$value) {
						searchQuery = $$value;
						$$settled = false;
					}
				});
				$$renderer.push(`<!----> `);
				if (hasChanges()) {
					$$renderer.push("<!--[0-->");
					Button($$renderer, {
						variant: changedOnly ? "default" : "outline",
						size: "sm",
						onclick: () => changedOnly = !changedOnly,
						children: ($$renderer) => {
							$$renderer.push(`<!---->Only changed (${escape_html((addedCount() + modifiedCount()).toLocaleString())})`);
						},
						$$slots: { default: true }
					});
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <span class="text-muted-foreground text-sm">Showing ${escape_html(visibleText().length.toLocaleString())} of ${escape_html(filteredText().length.toLocaleString())} `);
				if (filteredText().length !== data.text.length) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`(${escape_html(data.text.length.toLocaleString())} total)`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></span></div> `);
				if (filteredText().length === 0) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<p class="text-muted-foreground text-sm">No matching text strings found.</p>`);
				} else {
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<table class="svelte-wg894m"><thead><tr><th class="svelte-wg894m">ID</th><th class="svelte-wg894m">Key</th><th class="svelte-wg894m">Value</th><th class="svelte-wg894m">Changed</th></tr></thead><tbody><!--[-->`);
					const each_array = ensure_array_like(visibleText());
					for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
						let text = each_array[$$index];
						$$renderer.push(`<tr><td>${escape_html(text.id)}</td><td>${escape_html(text.key)}</td><td>${escape_html(text.en)}</td><td>`);
						if (text.changeType === "added") {
							$$renderer.push("<!--[0-->");
							Badge($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<!---->Added`);
								},
								$$slots: { default: true }
							});
						} else if (text.changeType === "modified") {
							$$renderer.push("<!--[1-->");
							Badge($$renderer, {
								variant: "secondary",
								children: ($$renderer) => {
									$$renderer.push(`<!---->Modified`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> `);
							if (text.previousEn !== null) {
								$$renderer.push("<!--[0-->");
								$$renderer.push(`<span class="text-muted-foreground ml-1 text-xs">(was ${escape_html(text.previousEn)})</span>`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]-->`);
						} else {
							$$renderer.push("<!--[-1-->");
							$$renderer.push(`<span class="text-muted-foreground">—</span>`);
						}
						$$renderer.push(`<!--]--></td></tr>`);
					}
					$$renderer.push(`<!--]--></tbody></table> `);
					if (filteredText().length > visibleLimit) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<div class="mt-4 flex flex-wrap items-center gap-2">`);
						Button($$renderer, {
							variant: "outline",
							size: "sm",
							onclick: () => visibleLimit += 100,
							children: ($$renderer) => {
								$$renderer.push(`<!---->Show 100 more (${escape_html((filteredText().length - visibleLimit).toLocaleString())} remaining)`);
							},
							$$slots: { default: true }
						});
						$$renderer.push(`<!----> `);
						Button($$renderer, {
							variant: "outline",
							size: "sm",
							onclick: () => visibleLimit = filteredText().length,
							children: ($$renderer) => {
								$$renderer.push(`<!---->Show all (${escape_html(filteredText().length.toLocaleString())})`);
							},
							$$slots: { default: true }
						});
						$$renderer.push(`<!----></div>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (data.removedText.length > 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedText.length)})</h3> <table class="svelte-wg894m"><thead><tr><th class="svelte-wg894m">ID</th><th class="svelte-wg894m">Key</th><th class="svelte-wg894m">Previous Value</th></tr></thead><tbody><!--[-->`);
				const each_array_1 = ensure_array_like(data.removedText);
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let removed = each_array_1[$$index_1];
					$$renderer.push(`<tr><td>${escape_html(removed.id)}</td><td>${escape_html(removed.key)}</td><td>${escape_html(removed.previousEn ?? "—")}</td></tr>`);
				}
				$$renderer.push(`<!--]--></tbody></table>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-BeRejamG.js.map
