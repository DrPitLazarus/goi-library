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

//#region src/routes/game-data/difficulty-levels/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let addedCount = derived(() => data.difficultyLevels.filter((row) => row.changeType === "added").length);
		let modifiedCount = derived(() => data.difficultyLevels.filter((row) => row.changeType === "modified").length);
		let removedCount = derived(() => data.removedDifficultyLevels.length);
		let changeSummaryParts = derived(() => [
			addedCount() > 0 ? `${addedCount()} added` : null,
			modifiedCount() > 0 ? `${modifiedCount()} modified` : null,
			removedCount() > 0 ? `${removedCount()} removed` : null
		].filter((part) => part !== null));
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>All difficulty levels for PvE.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> `);
		if (data.serverConfig.selectedVersion) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="text-muted-foreground mb-3 text-sm">${escape_html(data.difficultyLevels.length.toLocaleString())} items `);
			if (!data.serverConfig.isInitialVersion && changeSummaryParts().length > 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`— ${escape_html(changeSummaryParts().join(", "))} in this version`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.difficultyLevels.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<!--[-->`);
			const each_array = ensure_array_like(data.difficultyLevels);
			for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
				let level = each_array[$$index_1];
				$$renderer.push(`<div class="mb-4"><table class="inline-table svelte-ennrge"><thead class="svelte-ennrge"><tr><th colspan="2" class="svelte-ennrge"><h3 class="inline">${escape_html(level.name)}</h3> `);
				if (level.changeType === "added") {
					$$renderer.push("<!--[0-->");
					Badge($$renderer, {
						class: "ml-2",
						children: ($$renderer) => {
							$$renderer.push(`<!---->Added`);
						},
						$$slots: { default: true }
					});
				} else if (level.changeType === "modified") {
					$$renderer.push("<!--[1-->");
					Badge($$renderer, {
						variant: "secondary",
						class: "ml-2",
						children: ($$renderer) => {
							$$renderer.push(`<!---->Modified`);
						},
						$$slots: { default: true }
					});
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></th></tr></thead><tbody><tr><td>World Score Modifier</td><td class="text-right">${escape_html(level.worldScoreModifier.toFixed(2))}</td></tr><tr><td>Enemy Budget Scale</td><td class="text-right">${escape_html(level.enemyBudgetScale)}</td></tr><tr><td>Level Range</td><td class="text-right">${escape_html(level.levelLowerBound)}-${escape_html(level.levelUpperBound)}</td></tr></tbody></table> <table class="inline-table svelte-ennrge"><thead class="svelte-ennrge"><tr><th class="svelte-ennrge">Team</th><th class="svelte-ennrge">AffectsUnits</th><th class="svelte-ennrge">Effect</th><th class="svelte-ennrge">Strength</th></tr></thead><tbody><!--[-->`);
				const each_array_1 = ensure_array_like(data.difficultyLevelsModifiers.filter((value) => value.difficultyLevelId === level.id));
				for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
					let modifier = each_array_1[$$index];
					$$renderer.push(`<tr><td>${escape_html(modifier.team)}</td><td>${escape_html(modifier.affectsUnits)}</td><td>${escape_html(modifier.effect)}</td><td class="text-right">${escape_html(modifier.strength.toFixed(2))}</td></tr>`);
				}
				$$renderer.push(`<!--]--></tbody></table></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.removedDifficultyLevels.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedDifficultyLevels.length)})</h3> <ul class="ml-6 list-disc"><!--[-->`);
			const each_array_2 = ensure_array_like(data.removedDifficultyLevels);
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let removed = each_array_2[$$index_2];
				$$renderer.push(`<li>${escape_html(removed.name)} (ID ${escape_html(removed.id)})</li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-Bck8ukD7.js.map
