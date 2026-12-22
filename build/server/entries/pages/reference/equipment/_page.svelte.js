import { A as skill25_exports, B as skill14_exports, C as skill4_exports, D as skill3_exports, E as skill32_exports, F as skill19_exports, G as skill1_exports, H as skill12_exports, I as skill18_exports, K as skill0_exports, L as skill17_exports, M as skill23_exports, N as skill22_exports, O as skill27_exports, P as skill21_exports, R as skill16_exports, S as skill5_exports, T as skill33_exports, U as skill11_exports, V as skill13_exports, W as skill10_exports, _ as skill55_exports, a as skill7_exports, b as skill51_exports, c as skill67_exports, d as skill61_exports, f as skill60_exports, g as skill56_exports, h as skill57_exports, i as skill70_exports, j as skill24_exports, k as skill26_exports, l as skill63_exports, m as skill58_exports, n as skill76_exports, o as skill69_exports, p as skill59_exports, r as skill71_exports, s as skill68_exports, t as skill9_exports, u as skill62_exports, v as skill54_exports, w as skill35_exports, x as skill50_exports, y as skill52_exports, z as skill15_exports } from "../../../../chunks/skill9.js";
import { a as derived, kt as attr, s as ensure_array_like, zt as escape_html } from "../../../../chunks/server2.js";
import { t as page } from "../../../../chunks/state.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as Button } from "../../../../chunks/button.js";
import { t as ServerConfigVersionSelect } from "../../../../chunks/ServerConfigVersionSelect.js";
// src/routes/reference/equipment/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const sortById = (a, b) => a.id - b.id;
		let equipment = derived(() => data.equipment);
		let pilot = derived(() => equipment().filter((item) => item.type === "Helm").sort(sortById));
		let gunner = derived(() => equipment().filter((item) => item.type === "Gun").sort(sortById));
		let engineer = derived(() => equipment().filter((item) => item.type === "Repair").sort(sortById));
		let specialPilot = derived(() => equipment().filter((item) => item.type === "SpecialPilot").sort(sortById));
		let specialGunner = derived(() => equipment().filter((item) => item.type === "SpecialGunner").sort(sortById));
		let specialEngineer = derived(() => equipment().filter((item) => item.type === "SpecialEngineer").sort(sortById));
		let equipmentCount = derived(() => pilot().length + gunner().length + engineer().length + specialPilot().length + specialGunner().length + specialEngineer().length);
		const assets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/equipment/skill0.png": skill0_exports,
			"/src/lib/assets/items/equipment/skill1.png": skill1_exports,
			"/src/lib/assets/items/equipment/skill10.png": skill10_exports,
			"/src/lib/assets/items/equipment/skill11.png": skill11_exports,
			"/src/lib/assets/items/equipment/skill12.png": skill12_exports,
			"/src/lib/assets/items/equipment/skill13.png": skill13_exports,
			"/src/lib/assets/items/equipment/skill14.png": skill14_exports,
			"/src/lib/assets/items/equipment/skill15.png": skill15_exports,
			"/src/lib/assets/items/equipment/skill16.png": skill16_exports,
			"/src/lib/assets/items/equipment/skill17.png": skill17_exports,
			"/src/lib/assets/items/equipment/skill18.png": skill18_exports,
			"/src/lib/assets/items/equipment/skill19.png": skill19_exports,
			"/src/lib/assets/items/equipment/skill21.png": skill21_exports,
			"/src/lib/assets/items/equipment/skill22.png": skill22_exports,
			"/src/lib/assets/items/equipment/skill23.png": skill23_exports,
			"/src/lib/assets/items/equipment/skill24.png": skill24_exports,
			"/src/lib/assets/items/equipment/skill25.png": skill25_exports,
			"/src/lib/assets/items/equipment/skill26.png": skill26_exports,
			"/src/lib/assets/items/equipment/skill27.png": skill27_exports,
			"/src/lib/assets/items/equipment/skill3.png": skill3_exports,
			"/src/lib/assets/items/equipment/skill32.png": skill32_exports,
			"/src/lib/assets/items/equipment/skill33.png": skill33_exports,
			"/src/lib/assets/items/equipment/skill35.png": skill35_exports,
			"/src/lib/assets/items/equipment/skill4.png": skill4_exports,
			"/src/lib/assets/items/equipment/skill5.png": skill5_exports,
			"/src/lib/assets/items/equipment/skill50.png": skill50_exports,
			"/src/lib/assets/items/equipment/skill51.png": skill51_exports,
			"/src/lib/assets/items/equipment/skill52.png": skill52_exports,
			"/src/lib/assets/items/equipment/skill54.png": skill54_exports,
			"/src/lib/assets/items/equipment/skill55.png": skill55_exports,
			"/src/lib/assets/items/equipment/skill56.png": skill56_exports,
			"/src/lib/assets/items/equipment/skill57.png": skill57_exports,
			"/src/lib/assets/items/equipment/skill58.png": skill58_exports,
			"/src/lib/assets/items/equipment/skill59.png": skill59_exports,
			"/src/lib/assets/items/equipment/skill60.png": skill60_exports,
			"/src/lib/assets/items/equipment/skill61.png": skill61_exports,
			"/src/lib/assets/items/equipment/skill62.png": skill62_exports,
			"/src/lib/assets/items/equipment/skill63.png": skill63_exports,
			"/src/lib/assets/items/equipment/skill67.png": skill67_exports,
			"/src/lib/assets/items/equipment/skill68.png": skill68_exports,
			"/src/lib/assets/items/equipment/skill69.png": skill69_exports,
			"/src/lib/assets/items/equipment/skill7.png": skill7_exports,
			"/src/lib/assets/items/equipment/skill70.png": skill70_exports,
			"/src/lib/assets/items/equipment/skill71.png": skill71_exports,
			"/src/lib/assets/items/equipment/skill76.png": skill76_exports,
			"/src/lib/assets/items/equipment/skill9.png": skill9_exports
		});
		function getImage(filename) {
			return assets[`/src/lib/assets/items/equipment/skill${filename}.png`]?.default;
		}
		function buildExplorerUrl(activationId) {
			const params = new URLSearchParams({
				type: "SkillConfig",
				key: String(activationId)
			});
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			if (selectedVersionId !== null && selectedVersionId !== latestVersionId) params.set("v", String(selectedVersionId));
			return `/server-config/explorer?${params.toString()}`;
		}
		function formatParamValue(raw) {
			const trimmed = raw.trim();
			const num = Number(trimmed);
			return trimmed !== "" && Number.isFinite(num) ? num.toFixed(2) : raw;
		}
		function equipmentSection($$renderer, heading, items) {
			$$renderer.push(`<h2>${escape_html(heading)}</h2> <table class="w-full"><!--[-->`);
			const each_array = ensure_array_like(items);
			for (let $$index_2 = 0, $$length = each_array.length; $$index_2 < $$length; $$index_2++) {
				let item = each_array[$$index_2];
				$$renderer.push(`<tbody><tr><td class="w-36 align-top"><img class="equipment-icon svelte-1ipfcu5"${attr("src", getImage(item.id.toString()))} alt="Equipment." height="256" width="256" loading="lazy"/></td><td class="align-top"><div class="flex flex-wrap items-center gap-2"><h3 class="my-0!">${escape_html(item.nameTextEn)}</h3> `);
				if (item.changeType === "added") {
					$$renderer.push("<!--[0-->");
					Badge($$renderer, {
						children: ($$renderer) => {
							$$renderer.push(`<!---->Added`);
						},
						$$slots: { default: true }
					});
				} else if (item.changeType === "modified") {
					$$renderer.push("<!--[1-->");
					Badge($$renderer, {
						variant: "secondary",
						children: ($$renderer) => {
							$$renderer.push(`<!---->Modified`);
						},
						$$slots: { default: true }
					});
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				Button($$renderer, {
					variant: "outline",
					size: "sm",
					class: "ml-auto",
					href: buildExplorerUrl(item.id),
					children: ($$renderer) => {
						$$renderer.push(`<!---->View Entity`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----></div> <p>${escape_html(item.descriptionTextEn)}</p> `);
				if (item.effects.length > 0) {
					$$renderer.push(`<!--[0--><table class="mt-2 inline-table text-sm"><thead><tr><th class="border-b border-goiyellow-header text-left">Effect</th><th class="border-b border-goiyellow-header text-left">Duration</th><th class="border-b border-goiyellow-header text-left">Strength</th></tr></thead><tbody><!--[-->`);
					const each_array_1 = ensure_array_like(item.effects);
					for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
						let effect = each_array_1[$$index];
						$$renderer.push(`<tr><td>${escape_html(effect.type)}</td><td class="text-right">${escape_html(effect.duration)}</td><td class="text-right">${escape_html(effect.strength.toFixed(2))}</td></tr>`);
					}
					$$renderer.push(`<!--]--></tbody></table>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (item.specialAbility) {
					$$renderer.push(`<!--[0--><div class="mt-2 flex flex-wrap items-start gap-4"><table class="inline-table text-sm"><thead><tr><th class="border-b border-goiyellow-header text-left">Special Ability</th><th class="border-b border-goiyellow-header text-left">Value</th></tr></thead><tbody><tr><td>Duration</td><td class="text-right">${escape_html(item.specialAbility.duration)}</td></tr><tr><td>Cooldown Time</td><td class="text-right">${escape_html(item.specialAbility.cooldownTime)}</td></tr><tr><td>Shipwide Display</td><td>${escape_html(item.specialAbility.shipwideDisplay)}</td></tr></tbody></table> `);
					if (item.specialAbility.params.length > 0) {
						$$renderer.push(`<!--[0--><table class="inline-table text-sm"><thead><tr><th class="border-b border-goiyellow-header text-left">Param</th><th class="border-b border-goiyellow-header text-left">Value</th></tr></thead><tbody><!--[-->`);
						const each_array_2 = ensure_array_like(item.specialAbility.params);
						for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
							let param = each_array_2[$$index_1];
							$$renderer.push(`<tr><td>${escape_html(param.key)}</td><td class="text-right">${escape_html(formatParamValue(param.value))}</td></tr>`);
						}
						$$renderer.push(`<!--]--></tbody></table>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></td></tr></tbody>`);
			}
			$$renderer.push(`<!--]--></table>`);
		}
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>Equipment sorted by ID. There are ${escape_html(equipmentCount())} equipment. <br/> <i>"Heroic Stamina Ability" is not in the game.</i></p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> `);
		equipmentSection($$renderer, "Pilot", pilot());
		$$renderer.push(`<!----> `);
		equipmentSection($$renderer, "Pilot Specials (PvE)", specialPilot());
		$$renderer.push(`<!----> `);
		equipmentSection($$renderer, "Gunner", gunner());
		$$renderer.push(`<!----> `);
		equipmentSection($$renderer, "Gunner Specials (PvE)", specialGunner());
		$$renderer.push(`<!----> `);
		equipmentSection($$renderer, "Engineer", engineer());
		$$renderer.push(`<!----> `);
		equipmentSection($$renderer, "Engineer Specials (PvE)", specialEngineer());
		$$renderer.push(`<!---->`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map