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

//#region src/routes/game-data/skills/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let addedCount = derived(() => data.skillConfig.filter((row) => row.changeType === "added").length);
		let modifiedCount = derived(() => data.skillConfig.filter((row) => row.changeType === "modified").length);
		let removedCount = derived(() => data.removedSkills.length);
		let changeSummaryParts = derived(() => [
			addedCount() > 0 ? `${addedCount()} added` : null,
			modifiedCount() > 0 ? `${modifiedCount()} modified` : null,
			removedCount() > 0 ? `${removedCount()} removed` : null
		].filter((part) => part !== null));
		function formatParamValue(raw) {
			const trimmed = raw.trim();
			const num = Number(trimmed);
			return trimmed !== "" && Number.isFinite(num) ? num.toFixed(2) : raw;
		}
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>All skills.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> `);
		if (data.serverConfig.selectedVersion) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="text-muted-foreground mb-3 text-sm">${escape_html(data.skillConfig.length.toLocaleString())} items `);
			if (!data.serverConfig.isInitialVersion && changeSummaryParts().length > 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`— ${escape_html(changeSummaryParts().join(", "))} in this version`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.skillConfig.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<!--[-->`);
			const each_array = ensure_array_like(data.skillConfig);
			for (let $$index_2 = 0, $$length = each_array.length; $$index_2 < $$length; $$index_2++) {
				let skill = each_array[$$index_2];
				const effects = data.effects.filter((value) => value.activationId === skill.activationId && value.unlockLevel === 0);
				const specialAbility = data.specialAbilities.find((value) => value.activationId == skill.activationId);
				$$renderer.push(`<div class="mb-4"><table class="w-full svelte-lzhqul"><thead class="svelte-lzhqul"><tr><th class="svelte-lzhqul"><h3 class="inline">${escape_html(skill.nameEn.length === 0 ? skill.name : skill.nameEn)}</h3> `);
				if (skill.changeType === "added") {
					$$renderer.push("<!--[0-->");
					Badge($$renderer, {
						class: "ml-2",
						children: ($$renderer) => {
							$$renderer.push(`<!---->Added`);
						},
						$$slots: { default: true }
					});
				} else if (skill.changeType === "modified") {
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
				$$renderer.push(`<!--]--></th></tr></thead><tbody><tr><td>${escape_html(skill.descriptionEn.length === 0 ? "No description." : skill.descriptionEn)}</td></tr></tbody></table> <table class="inline-table svelte-lzhqul"><thead class="svelte-lzhqul"><tr><th class="svelte-lzhqul">Property</th><th class="svelte-lzhqul">Value</th></tr></thead><tbody><tr><td>Context</td><td>${escape_html(skill.context)}</td></tr><tr><td>Range</td><td>${escape_html(skill.range)}</td></tr><tr><td>Type</td><td>${escape_html(skill.type)}</td></tr><tr><td>Public</td><td>${escape_html(skill.public)}</td></tr><tr><td>DefaultUnlocked</td><td>${escape_html(skill.defaultUnlocked)}</td></tr><tr><td>CoopOnly</td><td>${escape_html(skill.coopOnly)}</td></tr></tbody></table> `);
				if (effects.length > 0) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<table class="inline-table svelte-lzhqul"><thead class="svelte-lzhqul"><tr><th class="svelte-lzhqul">Effect</th><th class="svelte-lzhqul">Duration</th><th class="svelte-lzhqul">Strength</th></tr></thead><tbody><!--[-->`);
					const each_array_1 = ensure_array_like(effects);
					for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
						let effect = each_array_1[$$index];
						$$renderer.push(`<tr><td>${escape_html(effect.type)}</td><td class="text-right">${escape_html(effect.duration)}</td><td class="text-right">${escape_html(effect.strength.toFixed(2))}</td></tr>`);
					}
					$$renderer.push(`<!--]--></tbody></table>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (specialAbility) {
					$$renderer.push("<!--[0-->");
					const params = data.specialAbilitiesParams.filter((value) => value.specialAbilityId === specialAbility.id);
					$$renderer.push(`<table class="inline-table svelte-lzhqul"><thead class="svelte-lzhqul"><tr><th class="svelte-lzhqul">Special Ability</th><th class="svelte-lzhqul">Value</th></tr></thead><tbody><tr><td>Duration</td><td class="text-right">${escape_html(specialAbility.duration)}</td></tr><tr><td>Cooldown Time</td><td class="text-right">${escape_html(specialAbility.cooldownTime)}</td></tr><tr><td>Shipwide Display</td><td>${escape_html(specialAbility.shipwideDisplay)}</td></tr></tbody></table> <table class="inline-table svelte-lzhqul"><thead class="svelte-lzhqul"><tr><th class="svelte-lzhqul">Param</th><th class="svelte-lzhqul">Value</th></tr></thead><tbody><!--[-->`);
					const each_array_2 = ensure_array_like(params);
					for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
						let param = each_array_2[$$index_1];
						$$renderer.push(`<tr><td>${escape_html(param.key)}</td><td class="text-right">${escape_html(formatParamValue(param.value))}</td></tr>`);
					}
					$$renderer.push(`<!--]--></tbody></table>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.removedSkills.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedSkills.length)})</h3> <ul class="ml-6 list-disc"><!--[-->`);
			const each_array_3 = ensure_array_like(data.removedSkills);
			for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
				let removed = each_array_3[$$index_3];
				$$renderer.push(`<li>${escape_html(removed.name)} (ActivationId ${escape_html(removed.activationId)})</li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-D3Y_L7nl.js.map
