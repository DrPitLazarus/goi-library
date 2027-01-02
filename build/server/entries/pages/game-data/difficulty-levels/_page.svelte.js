import { a as derived, s as ensure_array_like, zt as escape_html } from "../../../../chunks/server2.js";
import { t as page } from "../../../../chunks/state.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as ServerConfigVersionSelect } from "../../../../chunks/ServerConfigVersionSelect.js";
import { t as VersionChangeSummary } from "../../../../chunks/VersionChangeSummary.js";
// src/routes/game-data/difficulty-levels/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let addedCount = derived(() => data.difficultyLevels.filter((row) => row.changeType === "added").length);
		let modifiedCount = derived(() => data.difficultyLevels.filter((row) => row.changeType === "modified").length);
		let removedCount = derived(() => data.removedDifficultyLevels.length);
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>All difficulty levels for PvE.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> `);
		VersionChangeSummary($$renderer, {
			show: Boolean(data.serverConfig.selectedVersion),
			totalCount: data.difficultyLevels.length,
			addedCount: addedCount(),
			modifiedCount: modifiedCount(),
			removedCount: removedCount(),
			isInitialVersion: data.serverConfig.isInitialVersion
		});
		$$renderer.push(`<!----> `);
		if (data.difficultyLevels.length > 0) {
			$$renderer.push(`<!--[0--><!--[-->`);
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
			$$renderer.push(`<!--[0--><h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedDifficultyLevels.length)})</h3> <ul class="ml-6 list-disc"><!--[-->`);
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

//# sourceMappingURL=_page.svelte.js.map