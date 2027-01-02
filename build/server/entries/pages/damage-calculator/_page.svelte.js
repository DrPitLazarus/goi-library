import { A as skill25_exports, B as skill14_exports, C as skill4_exports, D as skill3_exports, E as skill32_exports, F as skill19_exports, G as skill1_exports, H as skill12_exports, I as skill18_exports, K as skill0_exports, L as skill17_exports, M as skill23_exports, N as skill22_exports, O as skill27_exports, P as skill21_exports, R as skill16_exports, S as skill5_exports, T as skill33_exports, U as skill11_exports, V as skill13_exports, W as skill10_exports, _ as skill55_exports, a as skill7_exports, b as skill51_exports, c as skill67_exports, d as skill61_exports, f as skill60_exports, g as skill56_exports, h as skill57_exports, i as skill70_exports, j as skill24_exports, k as skill26_exports, l as skill63_exports, m as skill58_exports, n as skill76_exports, o as skill69_exports, p as skill59_exports, r as skill71_exports, s as skill68_exports, t as skill9_exports, u as skill62_exports, v as skill54_exports, w as skill35_exports, x as skill50_exports, y as skill52_exports, z as skill15_exports } from "../../../chunks/skill9.js";
import { S as item1013_exports, _ as item1374_exports, a as item198_exports, b as item117_exports, c as item194_exports, d as item1776_exports, f as item1775_exports, g as item1411_exports, h as item171_exports, i as item199_exports, l as item1884_exports, m as item172_exports, n as item206_exports, o as item195_exports, p as item1773_exports, r as item204_exports, s as item1943_exports, t as item951_exports, u as item1777_exports, v as item1329_exports, x as item114_exports, y as item1328_exports } from "../../../chunks/item951.js";
import { a as item1885_exports, c as item1774_exports, d as item1660_exports, f as item1086_exports, i as item203_exports, l as item173_exports, n as item838_exports, o as item1779_exports, r as item2069_exports, s as item1778_exports, t as item920_exports, u as item1661_exports } from "../../../chunks/item920.js";
import { At as clsx, a as derived, kt as attr, s as ensure_array_like, t as attr_class, zt as escape_html } from "../../../chunks/server2.js";
import { n as goto } from "../../../chunks/navigation.js";
import { t as page } from "../../../chunks/state.js";
import { t as Badge } from "../../../chunks/badge.js";
import { t as Button } from "../../../chunks/button.js";
import { a as Card, i as Card_content } from "../../../chunks/card.js";
import { t as Input } from "../../../chunks/input.js";
import { t as Label } from "../../../chunks/label.js";
import { a as Select_label, i as Select_item, n as Select_trigger, o as Select_group, r as Select_content, t as Root } from "../../../chunks/select.js";
import { a as Table_cell, n as Table_header, o as Table_body, r as Table_head, s as Table, t as Table_row } from "../../../chunks/table.js";
import { t as ServerConfigVersionSelect } from "../../../chunks/ServerConfigVersionSelect.js";
import { a as TARGET_TYPE_LABELS, c as getEffectiveTargets, i as DAMAGE_TYPE_ORDER, n as DAMAGE_MULTIPLIERS, o as TARGET_TYPE_ORDER, r as DAMAGE_TYPE_LABELS, s as calculateGunDamage, t as COMPONENT_HP_REFERENCE, u as percentDelta } from "../../../chunks/damage-calculator.js";
// src/routes/damage-calculator/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const skillAssets = /* #__PURE__ */ Object.assign({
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
		const gunLightAssets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/guns-light/item1013.webp": item1013_exports,
			"/src/lib/assets/items/guns-light/item114.webp": item114_exports,
			"/src/lib/assets/items/guns-light/item117.webp": item117_exports,
			"/src/lib/assets/items/guns-light/item1328.webp": item1328_exports,
			"/src/lib/assets/items/guns-light/item1329.webp": item1329_exports,
			"/src/lib/assets/items/guns-light/item1374.webp": item1374_exports,
			"/src/lib/assets/items/guns-light/item1411.webp": item1411_exports,
			"/src/lib/assets/items/guns-light/item171.webp": item171_exports,
			"/src/lib/assets/items/guns-light/item172.webp": item172_exports,
			"/src/lib/assets/items/guns-light/item1773.webp": item1773_exports,
			"/src/lib/assets/items/guns-light/item1775.webp": item1775_exports,
			"/src/lib/assets/items/guns-light/item1776.webp": item1776_exports,
			"/src/lib/assets/items/guns-light/item1777.webp": item1777_exports,
			"/src/lib/assets/items/guns-light/item1884.webp": item1884_exports,
			"/src/lib/assets/items/guns-light/item194.webp": item194_exports,
			"/src/lib/assets/items/guns-light/item1943.webp": item1943_exports,
			"/src/lib/assets/items/guns-light/item195.webp": item195_exports,
			"/src/lib/assets/items/guns-light/item198.webp": item198_exports,
			"/src/lib/assets/items/guns-light/item199.webp": item199_exports,
			"/src/lib/assets/items/guns-light/item204.webp": item204_exports,
			"/src/lib/assets/items/guns-light/item206.webp": item206_exports,
			"/src/lib/assets/items/guns-light/item951.webp": item951_exports
		});
		const gunHeavyAssets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/guns-heavy/item1086.webp": item1086_exports,
			"/src/lib/assets/items/guns-heavy/item1660.webp": item1660_exports,
			"/src/lib/assets/items/guns-heavy/item1661.webp": item1661_exports,
			"/src/lib/assets/items/guns-heavy/item173.webp": item173_exports,
			"/src/lib/assets/items/guns-heavy/item1774.webp": item1774_exports,
			"/src/lib/assets/items/guns-heavy/item1778.webp": item1778_exports,
			"/src/lib/assets/items/guns-heavy/item1779.webp": item1779_exports,
			"/src/lib/assets/items/guns-heavy/item1885.webp": item1885_exports,
			"/src/lib/assets/items/guns-heavy/item203.webp": item203_exports,
			"/src/lib/assets/items/guns-heavy/item2069.webp": item2069_exports,
			"/src/lib/assets/items/guns-heavy/item838.webp": item838_exports,
			"/src/lib/assets/items/guns-heavy/item920.webp": item920_exports
		});
		function getSkillIcon(id) {
			if (id === null) return void 0;
			return skillAssets[`/src/lib/assets/items/equipment/skill${id}.png`]?.default;
		}
		function getGunIcon(id, size) {
			if (id === null) return void 0;
			const lightKey = `/src/lib/assets/items/guns-light/item${id}.webp`;
			const heavyKey = `/src/lib/assets/items/guns-heavy/item${id}.webp`;
			const primary = size === "MEDIUM" ? gunHeavyAssets[heavyKey] : gunLightAssets[lightKey];
			const fallback = size === "MEDIUM" ? gunLightAssets[lightKey] : gunHeavyAssets[heavyKey];
			return (primary ?? fallback)?.default;
		}
		function parsePositiveIntParam(raw) {
			if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
			return Number(raw);
		}
		let currentUrl = derived(() => page.shallow?.url ?? page.url);
		let defaultGunId = derived(() => (data.guns.find((g) => g.isPlayerGun) ?? data.guns[0] ?? null)?.id ?? null);
		let urlGun = derived(() => {
			const parsed = parsePositiveIntParam(currentUrl().searchParams.get("gun"));
			return parsed !== null ? data.guns.find((g) => g.id === parsed) ?? null : null;
		});
		let scope = derived(() => {
			const rawScope = currentUrl().searchParams.get("scope");
			if (rawScope === "all") return "all";
			if (rawScope === "player") return "player";
			if (urlGun() && !urlGun().isPlayerGun) return "all";
			return "player";
		});
		let selectedGunId = derived(() => urlGun()?.id ?? defaultGunId());
		let selectedAmmoId = derived(() => {
			const parsed = parsePositiveIntParam(currentUrl().searchParams.get("ammo"));
			if (parsed === null) return null;
			return data.ammoTypes.some((a) => a.activationId === parsed) ? parsed : null;
		});
		let buffEnabled = derived(() => currentUrl().searchParams.get("buff") === "1");
		let targetDistance = 0;
		let playerGuns = derived(() => data.guns.filter((g) => g.isPlayerGun));
		let visibleGuns = derived(() => scope() === "player" ? playerGuns() : data.guns);
		let lightGuns = derived(() => visibleGuns().filter((g) => g.size === "SMALL"));
		let heavyGuns = derived(() => visibleGuns().filter((g) => g.size === "MEDIUM"));
		let otherGuns = derived(() => visibleGuns().filter((g) => g.size !== "SMALL" && g.size !== "MEDIUM"));
		let selectedGun = derived(() => data.guns.find((g) => g.id === selectedGunId()) ?? visibleGuns()[0] ?? data.guns[0] ?? null);
		let selectedAmmo = derived(() => selectedAmmoId() !== null ? data.ammoTypes.find((a) => a.activationId === selectedAmmoId()) ?? null : null);
		let selectedGunIcon = derived(() => selectedGun() ? getGunIcon(selectedGun().id, selectedGun().size) : void 0);
		let selectedAmmoIcon = derived(() => selectedAmmo() ? getSkillIcon(selectedAmmo().activationId) : void 0);
		let calcOptions = derived(() => ({
			buffEnabled: buffEnabled(),
			targetDistance: selectedGun() && selectedGun().damageFalloff > 0 ? Math.max(0, Number.isFinite(Number(targetDistance)) ? Number(targetDistance) : 0) : void 0
		}));
		let normalResult = derived(() => selectedGun() ? calculateGunDamage(selectedGun(), null, calcOptions()) : null);
		let ammoResult = derived(() => selectedGun() && selectedAmmo() ? calculateGunDamage(selectedGun(), selectedAmmo(), calcOptions()) : null);
		let activeResult = derived(() => ammoResult() ?? normalResult());
		let maxTargetDistance = derived(() => Math.max(100, Math.ceil(Math.max(normalResult()?.effectiveRange ?? 0, ammoResult()?.effectiveRange ?? 0))));
		const TARGET_COLUMNS = [
			{
				key: "raw",
				label: "Raw"
			},
			{
				key: "balloon",
				label: "Balloon"
			},
			{
				key: "hull",
				label: "Hull"
			},
			{
				key: "armor",
				label: "Armor"
			},
			{
				key: "components",
				label: "Components"
			}
		];
		function buildCurrentUrl(updates) {
			const params = new URLSearchParams(currentUrl().search);
			const nextScope = updates.scope !== void 0 ? updates.scope : scope();
			if (nextScope === "player") params.delete("scope");
			else params.set("scope", nextScope);
			const nextGun = updates.gun !== void 0 ? updates.gun : selectedGunId();
			if (nextGun === null) params.delete("gun");
			else params.set("gun", String(nextGun));
			const nextAmmo = updates.ammo !== void 0 ? updates.ammo : selectedAmmoId();
			if (nextAmmo === null) params.delete("ammo");
			else params.set("ammo", String(nextAmmo));
			if (!(updates.buff !== void 0 ? updates.buff : buffEnabled())) params.delete("buff");
			else params.set("buff", "1");
			return params.size > 0 ? `${currentUrl().pathname}?${params.toString()}` : currentUrl().pathname;
		}
		function toggleBuff() {
			const next = !buffEnabled();
			buffEnabled(next);
			navigateUrl(buildCurrentUrl({ buff: next }));
		}
		function navigateUrl(url) {
			goto(url, {
				shallow: true,
				replace: true,
				state: page.state
			});
		}
		function setScope(nextScope) {
			if (scope() === nextScope) return;
			scope(nextScope);
			let nextGunId = selectedGunId();
			if (nextScope === "player") {
				const current = data.guns.find((g) => g.id === selectedGunId());
				if (!current || !current.isPlayerGun) {
					nextGunId = playerGuns()[0]?.id ?? data.guns[0]?.id ?? null;
					selectedGunId(nextGunId);
				}
			}
			navigateUrl(buildCurrentUrl({
				scope: nextScope,
				gun: nextGunId
			}));
		}
		function handleGunChange(value) {
			const parsed = Number(value);
			if (!Number.isInteger(parsed)) return;
			selectedGunId(parsed);
			navigateUrl(buildCurrentUrl({ gun: parsed }));
		}
		function handleAmmoChange(value) {
			if (value === "none") {
				selectedAmmoId(null);
				navigateUrl(buildCurrentUrl({ ammo: null }));
				return;
			}
			const parsed = Number(value);
			if (!Number.isInteger(parsed)) return;
			selectedAmmoId(parsed);
			navigateUrl(buildCurrentUrl({ ammo: parsed }));
		}
		function formatGunLabel(gun) {
			return gun.nameEn || gun.name;
		}
		function formatSizeLabel(size) {
			if (size === "SMALL") return "Light";
			if (size === "MEDIUM") return "Heavy";
			return size || "Unknown";
		}
		function formatDamageNum(value) {
			if (!Number.isFinite(value) || Math.abs(value) < 1e-9) return "0";
			return value.toLocaleString(void 0, {
				minimumFractionDigits: 1,
				maximumFractionDigits: 1
			});
		}
		function formatStatNum(value, decimals = 2) {
			if (!Number.isFinite(value) || Math.abs(value) < 1e-9) return "0";
			return Number(value.toFixed(decimals)).toLocaleString(void 0, { maximumFractionDigits: decimals });
		}
		function formatDelta(delta) {
			if (delta === null) return "—";
			if (Math.abs(delta) < .05) return "0%";
			return `${delta > 0 ? "+" : ""}${delta.toFixed(1)}%`;
		}
		function deltaColorClass(delta) {
			if (delta === null || Math.abs(delta) < .05) return "text-muted-foreground";
			return delta > 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400";
		}
		function formatSignedPercent(fraction) {
			const pct = Number((fraction * 100).toFixed(1));
			return `${pct > 0 ? "+" : ""}${pct}%`;
		}
		const EXTRA_EFFECT_LABELS = {
			ModifyRotationSpeed: {
				label: "Turn Speed",
				isPercent: true
			},
			ModifyRecoil: {
				label: "Jitter / Recoil",
				isPercent: true
			},
			ModifyIgnitionChance: {
				label: "Ignition Chance",
				isPercent: true
			},
			AddChanceOfFire: {
				label: "Fire Chance",
				isPercent: true
			},
			AccelerateFires: {
				label: "Fire Acceleration",
				isPercent: false
			},
			ExtinguishFire: {
				label: "Extinguish Fires",
				isPercent: false
			},
			DamageOnFire: {
				label: "Self Gun Damage",
				isPercent: false
			}
		};
		function formatAmmoModifiers(ammo) {
			const parts = [];
			if (ammo.modifyDamage !== 0) parts.push(`${formatSignedPercent(ammo.modifyDamage)} Damage`);
			if (ammo.modifyPrimaryDamage !== 0) parts.push(`${formatSignedPercent(ammo.modifyPrimaryDamage)} Direct Damage`);
			if (ammo.modifySecondaryDamage !== 0) parts.push(`${formatSignedPercent(ammo.modifySecondaryDamage)} AoE Damage`);
			if (ammo.modifyAmmoCount !== 0) parts.push(`${formatSignedPercent(ammo.modifyAmmoCount)} Clip Size`);
			if (ammo.modifyRateOfFire !== 0) parts.push(`${formatSignedPercent(ammo.modifyRateOfFire)} Rate of Fire`);
			if (ammo.modifyReloadTime !== 0) parts.push(`${formatSignedPercent(ammo.modifyReloadTime)} Reload Speed`);
			if (ammo.modifyAreaOfEffect !== 0) parts.push(`${formatSignedPercent(ammo.modifyAreaOfEffect)} AoE Radius`);
			if (ammo.modifyProjectileSpeed !== 0) parts.push(`${formatSignedPercent(ammo.modifyProjectileSpeed)} Projectile Speed`);
			if (ammo.modifyArmingTime !== 0) parts.push(`${formatSignedPercent(ammo.modifyArmingTime)} Arming Time`);
			if (ammo.modifyLifetime !== 0) parts.push(`${formatSignedPercent(ammo.modifyLifetime)} Shell Lifetime`);
			for (const eff of ammo.extraEffects) {
				const meta = EXTRA_EFFECT_LABELS[eff.type];
				if (!meta) continue;
				if (meta.isPercent) parts.push(`${formatSignedPercent(eff.strength)} ${meta.label}`);
				else if (eff.strength !== 0) parts.push(`${meta.label}: ${formatStatNum(eff.strength, 1)}`);
			}
			return parts;
		}
		function effectivenessCellClass(multiplier) {
			if (multiplier === null) return "";
			if (multiplier >= 1.5) return "bg-emerald-500/20";
			if (multiplier > 1) return "bg-emerald-500/10";
			if (multiplier >= .5) return "bg-amber-500/10";
			if (multiplier > 0) return "bg-red-500/12";
			return "bg-red-500/25 text-muted-foreground";
		}
		function formatEffectiveVs(dmgType) {
			const targets = getEffectiveTargets(dmgType);
			if (targets.length === 0) return "";
			return targets.map((t) => `${t.label} (${t.multiplier}×)`).join(", ");
		}
		function hasStatChanged(nextVal, baseVal) {
			return Math.abs(nextVal - baseVal) > 1e-6;
		}
		function statChangeColorClass(nextVal, baseVal, invert = false) {
			if (!hasStatChanged(nextVal, baseVal)) return "";
			return (invert ? nextVal < baseVal : nextVal > baseVal) ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400";
		}
		function buildExplorerUrl(entityType, entityKey) {
			const params = new URLSearchParams({
				type: entityType,
				key: entityKey
			});
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			if (selectedVersionId !== null && selectedVersionId !== latestVersionId) params.set("v", String(selectedVersionId));
			return `/server-config/explorer?${params.toString()}`;
		}
		function statCompare($$renderer, normVal, modVal, decimals, suffix = "", scale = 1, invert = false) {
			const scaledNorm = normVal * scale;
			const scaledMod = modVal !== null ? modVal * scale : null;
			if (scaledMod !== null && hasStatChanged(scaledMod, scaledNorm)) $$renderer.push(`<!--[0-->${escape_html(formatStatNum(scaledNorm, decimals))}${escape_html(suffix)} → <strong${attr_class(clsx(statChangeColorClass(scaledMod, scaledNorm, invert)))}>${escape_html(formatStatNum(scaledMod, decimals))}${escape_html(suffix)}</strong>`);
			else $$renderer.push(`<!--[-1-->${escape_html(formatStatNum(scaledNorm, decimals))}${escape_html(suffix)}`);
			$$renderer.push(`<!--]-->`);
		}
		function damageMetricsTable($$renderer, heading, badgeText, norm, mod) {
			$$renderer.push(`<div class="mt-3 first:mt-0"><div class="mb-1 flex items-center gap-2"><h3 class="my-0! text-sm font-semibold">${escape_html(heading)}</h3> `);
			if (badgeText) {
				$$renderer.push("<!--[0-->");
				Badge($$renderer, {
					variant: "outline",
					class: "text-[11px]",
					children: ($$renderer) => {
						$$renderer.push(`<!---->${escape_html(badgeText)}`);
					},
					$$slots: { default: true }
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
			if (Table) {
				$$renderer.push("<!--[-->");
				Table($$renderer, {
					children: ($$renderer) => {
						if (Table_header) {
							$$renderer.push("<!--[-->");
							Table_header($$renderer, {
								children: ($$renderer) => {
									if (Table_row) {
										$$renderer.push("<!--[-->");
										Table_row($$renderer, {
											children: ($$renderer) => {
												if (Table_head) {
													$$renderer.push("<!--[-->");
													Table_head($$renderer, {
														class: "h-7 px-2 py-1 text-xs",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Metric`);
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
												$$renderer.push(` <!--[-->`);
												const each_array = ensure_array_like(TARGET_COLUMNS);
												for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
													let col = each_array[$$index];
													if (Table_head) {
														$$renderer.push("<!--[-->");
														Table_head($$renderer, {
															class: "h-7 px-2 py-1 text-right text-xs",
															children: ($$renderer) => {
																$$renderer.push(`<!---->${escape_html(col.label)}`);
															},
															$$slots: { default: true }
														});
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												}
												$$renderer.push(`<!--]-->`);
											},
											$$slots: { default: true }
										});
										$$renderer.push("<!--]-->");
									} else {
										$$renderer.push("<!--[!-->");
										$$renderer.push("<!--]-->");
									}
								},
								$$slots: { default: true }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
						$$renderer.push(` `);
						if (Table_body) {
							$$renderer.push("<!--[-->");
							Table_body($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<!--[-->`);
									const each_array_1 = ensure_array_like([
										{
											label: "Damage per Shot",
											norm: norm.perShot,
											mod: mod?.perShot ?? null
										},
										{
											label: "Damage per Clip",
											norm: norm.perClip,
											mod: mod?.perClip ?? null
										},
										{
											label: "DPS",
											norm: norm.dps,
											mod: mod?.dps ?? null
										},
										{
											label: "DPS (with Reload)",
											norm: norm.dpsWithReload,
											mod: mod?.dpsWithReload ?? null
										}
									]);
									for (let $$index_2 = 0, $$length = each_array_1.length; $$index_2 < $$length; $$index_2++) {
										let row = each_array_1[$$index_2];
										if (Table_row) {
											$$renderer.push("<!--[-->");
											Table_row($$renderer, {
												children: ($$renderer) => {
													if (Table_cell) {
														$$renderer.push("<!--[-->");
														Table_cell($$renderer, {
															class: "px-2 py-1 text-xs font-medium whitespace-nowrap",
															children: ($$renderer) => {
																$$renderer.push(`<!---->${escape_html(row.label)}`);
															},
															$$slots: { default: true }
														});
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
													$$renderer.push(` <!--[-->`);
													const each_array_2 = ensure_array_like(TARGET_COLUMNS);
													for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
														let col = each_array_2[$$index_1];
														const normVal = row.norm[col.key];
														const modVal = row.mod ? row.mod[col.key] : null;
														const effMult = col.key !== "raw" && norm.perShot.raw > 0 ? norm.perShot[col.key] / norm.perShot.raw : null;
														if (Table_cell) {
															$$renderer.push("<!--[-->");
															Table_cell($$renderer, {
																class: `px-2 py-1 text-right align-top font-mono text-xs ${effectivenessCellClass(effMult)}`,
																title: effMult !== null ? `${formatStatNum(effMult, 2)}× effectiveness` : void 0,
																children: ($$renderer) => {
																	if (modVal !== null) {
																		$$renderer.push("<!--[0-->");
																		const delta = percentDelta(modVal, normVal);
																		$$renderer.push(`<div class="font-semibold">${escape_html(formatDamageNum(modVal))} <span${attr_class(`font-medium ${deltaColorClass(delta)}`)}>(${escape_html(formatDelta(delta))})</span></div> <div class="text-[11px] text-muted-foreground">Normal: ${escape_html(formatDamageNum(normVal))}</div>`);
																	} else $$renderer.push(`<!--[-1--><span class="font-semibold">${escape_html(formatDamageNum(normVal))}</span>`);
																	$$renderer.push(`<!--]-->`);
																},
																$$slots: { default: true }
															});
															$$renderer.push("<!--]-->");
														} else {
															$$renderer.push("<!--[!-->");
															$$renderer.push("<!--]-->");
														}
													}
													$$renderer.push(`<!--]-->`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
									}
									$$renderer.push(`<!--]-->`);
								},
								$$slots: { default: true }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					},
					$$slots: { default: true }
				});
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
			$$renderer.push(`</div>`);
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p class="my-1 text-sm">Calculate gun damage per shot, per clip, DPS, and sustained DPS (with reload) across target
	components, with ammo comparison against Normal rounds.</p> `);
			ServerConfigVersionSelect($$renderer, {
				versions: data.serverConfig.versions,
				selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
				latestVersionId: data.serverConfig.latestVersion?.id ?? null
			});
			$$renderer.push(`<!----> `);
			if (data.guns.length === 0) $$renderer.push(`<!--[0--><p class="text-sm text-muted-foreground">No gun data available for this server config version.</p>`);
			else {
				$$renderer.push("<!--[-1-->");
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						class: "my-2.5 py-3",
						children: ($$renderer) => {
							if (Card_content) {
								$$renderer.push("<!--[-->");
								Card_content($$renderer, {
									class: "space-y-2.5 px-4",
									children: ($$renderer) => {
										$$renderer.push(`<div class="flex flex-wrap items-center gap-2"><span class="text-sm font-medium">Gun Pool:</span> `);
										Button($$renderer, {
											variant: scope() === "player" ? "default" : "outline",
											size: "sm",
											onclick: () => setScope("player"),
											children: ($$renderer) => {
												$$renderer.push(`<!---->Player Guns (${escape_html(playerGuns().length)})`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> `);
										Button($$renderer, {
											variant: scope() === "all" ? "default" : "outline",
											size: "sm",
											onclick: () => setScope("all"),
											children: ($$renderer) => {
												$$renderer.push(`<!---->All Guns (${escape_html(data.guns.length)})`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> <div class="ml-auto">`);
										Button($$renderer, {
											variant: buffEnabled() ? "default" : "outline",
											size: "sm",
											onclick: toggleBuff,
											children: ($$renderer) => {
												$$renderer.push(`<!---->Buffed (+10% dmg &amp; reload)`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----></div></div> <div class="grid grid-cols-1 gap-3 md:grid-cols-2"><div class="space-y-1">`);
										Label($$renderer, {
											for: "gun-select",
											children: ($$renderer) => {
												$$renderer.push(`<!---->Gun`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> `);
										if (Root) {
											$$renderer.push("<!--[-->");
											Root($$renderer, {
												type: "single",
												value: selectedGun() ? String(selectedGun().id) : "",
												onValueChange: handleGunChange,
												children: ($$renderer) => {
													if (Select_trigger) {
														$$renderer.push("<!--[-->");
														Select_trigger($$renderer, {
															id: "gun-select",
															class: "w-full",
															children: ($$renderer) => {
																$$renderer.push(`<span class="flex min-w-0 items-center gap-2">`);
																if (selectedGunIcon()) $$renderer.push(`<!--[0--><img${attr("src", selectedGunIcon())} alt="" class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"/>`);
																else $$renderer.push("<!--[-1-->");
																$$renderer.push(`<!--]--> <span class="truncate">${escape_html(selectedGun() ? formatGunLabel(selectedGun()) : "Select a gun")}</span></span>`);
															},
															$$slots: { default: true }
														});
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
													$$renderer.push(` `);
													if (Select_content) {
														$$renderer.push("<!--[-->");
														Select_content($$renderer, {
															class: "max-h-96",
															children: ($$renderer) => {
																if (lightGuns().length > 0) {
																	$$renderer.push("<!--[0-->");
																	if (Select_group) {
																		$$renderer.push("<!--[-->");
																		Select_group($$renderer, {
																			children: ($$renderer) => {
																				if (Select_label) {
																					$$renderer.push("<!--[-->");
																					Select_label($$renderer, {
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->Light Guns`);
																						},
																						$$slots: { default: true }
																					});
																					$$renderer.push("<!--]-->");
																				} else {
																					$$renderer.push("<!--[!-->");
																					$$renderer.push("<!--]-->");
																				}
																				$$renderer.push(` <!--[-->`);
																				const each_array_3 = ensure_array_like(lightGuns());
																				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
																					let gun = each_array_3[$$index_3];
																					const optionIcon = getGunIcon(gun.id, gun.size);
																					if (Select_item) {
																						$$renderer.push("<!--[-->");
																						Select_item($$renderer, {
																							value: String(gun.id),
																							label: formatGunLabel(gun),
																							children: ($$renderer) => {
																								$$renderer.push(`<span class="flex items-center gap-2">`);
																								if (optionIcon) $$renderer.push(`<!--[0--><img${attr("src", optionIcon)} alt="" class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"/>`);
																								else $$renderer.push("<!--[-1-->");
																								$$renderer.push(`<!--]--> <span>${escape_html(formatGunLabel(gun))}</span></span>`);
																							},
																							$$slots: { default: true }
																						});
																						$$renderer.push("<!--]-->");
																					} else {
																						$$renderer.push("<!--[!-->");
																						$$renderer.push("<!--]-->");
																					}
																				}
																				$$renderer.push(`<!--]-->`);
																			},
																			$$slots: { default: true }
																		});
																		$$renderer.push("<!--]-->");
																	} else {
																		$$renderer.push("<!--[!-->");
																		$$renderer.push("<!--]-->");
																	}
																} else $$renderer.push("<!--[-1-->");
																$$renderer.push(`<!--]--> `);
																if (heavyGuns().length > 0) {
																	$$renderer.push("<!--[0-->");
																	if (Select_group) {
																		$$renderer.push("<!--[-->");
																		Select_group($$renderer, {
																			children: ($$renderer) => {
																				if (Select_label) {
																					$$renderer.push("<!--[-->");
																					Select_label($$renderer, {
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->Heavy Guns`);
																						},
																						$$slots: { default: true }
																					});
																					$$renderer.push("<!--]-->");
																				} else {
																					$$renderer.push("<!--[!-->");
																					$$renderer.push("<!--]-->");
																				}
																				$$renderer.push(` <!--[-->`);
																				const each_array_4 = ensure_array_like(heavyGuns());
																				for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
																					let gun = each_array_4[$$index_4];
																					const optionIcon = getGunIcon(gun.id, gun.size);
																					if (Select_item) {
																						$$renderer.push("<!--[-->");
																						Select_item($$renderer, {
																							value: String(gun.id),
																							label: formatGunLabel(gun),
																							children: ($$renderer) => {
																								$$renderer.push(`<span class="flex items-center gap-2">`);
																								if (optionIcon) $$renderer.push(`<!--[0--><img${attr("src", optionIcon)} alt="" class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"/>`);
																								else $$renderer.push("<!--[-1-->");
																								$$renderer.push(`<!--]--> <span>${escape_html(formatGunLabel(gun))}</span></span>`);
																							},
																							$$slots: { default: true }
																						});
																						$$renderer.push("<!--]-->");
																					} else {
																						$$renderer.push("<!--[!-->");
																						$$renderer.push("<!--]-->");
																					}
																				}
																				$$renderer.push(`<!--]-->`);
																			},
																			$$slots: { default: true }
																		});
																		$$renderer.push("<!--]-->");
																	} else {
																		$$renderer.push("<!--[!-->");
																		$$renderer.push("<!--]-->");
																	}
																} else $$renderer.push("<!--[-1-->");
																$$renderer.push(`<!--]--> `);
																if (otherGuns().length > 0) {
																	$$renderer.push("<!--[0-->");
																	if (Select_group) {
																		$$renderer.push("<!--[-->");
																		Select_group($$renderer, {
																			children: ($$renderer) => {
																				if (Select_label) {
																					$$renderer.push("<!--[-->");
																					Select_label($$renderer, {
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->Other / AI Guns`);
																						},
																						$$slots: { default: true }
																					});
																					$$renderer.push("<!--]-->");
																				} else {
																					$$renderer.push("<!--[!-->");
																					$$renderer.push("<!--]-->");
																				}
																				$$renderer.push(` <!--[-->`);
																				const each_array_5 = ensure_array_like(otherGuns());
																				for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
																					let gun = each_array_5[$$index_5];
																					const optionIcon = getGunIcon(gun.id, gun.size);
																					if (Select_item) {
																						$$renderer.push("<!--[-->");
																						Select_item($$renderer, {
																							value: String(gun.id),
																							label: formatGunLabel(gun),
																							children: ($$renderer) => {
																								$$renderer.push(`<span class="flex items-center gap-2">`);
																								if (optionIcon) $$renderer.push(`<!--[0--><img${attr("src", optionIcon)} alt="" class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"/>`);
																								else $$renderer.push("<!--[-1-->");
																								$$renderer.push(`<!--]--> <span>${escape_html(formatGunLabel(gun))} (${escape_html(gun.size)})</span></span>`);
																							},
																							$$slots: { default: true }
																						});
																						$$renderer.push("<!--]-->");
																					} else {
																						$$renderer.push("<!--[!-->");
																						$$renderer.push("<!--]-->");
																					}
																				}
																				$$renderer.push(`<!--]-->`);
																			},
																			$$slots: { default: true }
																		});
																		$$renderer.push("<!--]-->");
																	} else {
																		$$renderer.push("<!--[!-->");
																		$$renderer.push("<!--]-->");
																	}
																} else $$renderer.push("<!--[-1-->");
																$$renderer.push(`<!--]-->`);
															},
															$$slots: { default: true }
														});
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(`</div> <div class="space-y-1">`);
										Label($$renderer, {
											for: "ammo-select",
											children: ($$renderer) => {
												$$renderer.push(`<!---->Ammo Type`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> <div class="flex items-center gap-2">`);
										if (Root) {
											$$renderer.push("<!--[-->");
											Root($$renderer, {
												type: "single",
												value: selectedAmmo() ? String(selectedAmmo().activationId) : "none",
												onValueChange: handleAmmoChange,
												children: ($$renderer) => {
													if (Select_trigger) {
														$$renderer.push("<!--[-->");
														Select_trigger($$renderer, {
															id: "ammo-select",
															class: "w-full",
															children: ($$renderer) => {
																$$renderer.push(`<span class="flex min-w-0 items-center gap-2">`);
																if (selectedAmmoIcon()) $$renderer.push(`<!--[0--><img${attr("src", selectedAmmoIcon())} alt="" class="h-5 w-5 shrink-0 object-contain"/>`);
																else $$renderer.push("<!--[-1-->");
																$$renderer.push(`<!--]--> <span class="truncate">${escape_html(selectedAmmo() ? selectedAmmo().nameEn || selectedAmmo().name : "Normal")}</span></span>`);
															},
															$$slots: { default: true }
														});
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
													$$renderer.push(` `);
													if (Select_content) {
														$$renderer.push("<!--[-->");
														Select_content($$renderer, {
															children: ($$renderer) => {
																if (Select_group) {
																	$$renderer.push("<!--[-->");
																	Select_group($$renderer, {
																		children: ($$renderer) => {
																			if (Select_label) {
																				$$renderer.push("<!--[-->");
																				Select_label($$renderer, {
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->Ammunition`);
																					},
																					$$slots: { default: true }
																				});
																				$$renderer.push("<!--]-->");
																			} else {
																				$$renderer.push("<!--[!-->");
																				$$renderer.push("<!--]-->");
																			}
																			$$renderer.push(` `);
																			if (Select_item) {
																				$$renderer.push("<!--[-->");
																				Select_item($$renderer, {
																					value: "none",
																					label: "Normal",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->Normal`);
																					},
																					$$slots: { default: true }
																				});
																				$$renderer.push("<!--]-->");
																			} else {
																				$$renderer.push("<!--[!-->");
																				$$renderer.push("<!--]-->");
																			}
																			$$renderer.push(` <!--[-->`);
																			const each_array_6 = ensure_array_like(data.ammoTypes);
																			for (let $$index_6 = 0, $$length = each_array_6.length; $$index_6 < $$length; $$index_6++) {
																				let ammo = each_array_6[$$index_6];
																				const optionIcon = getSkillIcon(ammo.activationId);
																				if (Select_item) {
																					$$renderer.push("<!--[-->");
																					Select_item($$renderer, {
																						value: String(ammo.activationId),
																						label: ammo.nameEn || ammo.name,
																						children: ($$renderer) => {
																							$$renderer.push(`<span class="flex items-center gap-2">`);
																							if (optionIcon) $$renderer.push(`<!--[0--><img${attr("src", optionIcon)} alt="" class="h-5 w-5 shrink-0 object-contain"/>`);
																							else $$renderer.push("<!--[-1-->");
																							$$renderer.push(`<!--]--> <span>${escape_html(ammo.nameEn || ammo.name)}</span></span>`);
																						},
																						$$slots: { default: true }
																					});
																					$$renderer.push("<!--]-->");
																				} else {
																					$$renderer.push("<!--[!-->");
																					$$renderer.push("<!--]-->");
																				}
																			}
																			$$renderer.push(`<!--]-->`);
																		},
																		$$slots: { default: true }
																	});
																	$$renderer.push("<!--]-->");
																} else {
																	$$renderer.push("<!--[!-->");
																	$$renderer.push("<!--]-->");
																}
															},
															$$slots: { default: true }
														});
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(` `);
										if (selectedAmmo()) {
											$$renderer.push("<!--[0-->");
											Button($$renderer, {
												variant: "outline",
												size: "sm",
												onclick: () => handleAmmoChange("none"),
												children: ($$renderer) => {
													$$renderer.push(`<!---->Clear`);
												},
												$$slots: { default: true }
											});
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--></div></div></div> `);
										if (selectedGun() && selectedGun().damageFalloff > 0 && activeResult()) {
											$$renderer.push(`<!--[0--><div class="flex flex-wrap items-center gap-2.5 border-t pt-2.5">`);
											Label($$renderer, {
												for: "target-distance",
												class: "whitespace-nowrap",
												children: ($$renderer) => {
													$$renderer.push(`<!---->Target Distance (m):`);
												},
												$$slots: { default: true }
											});
											$$renderer.push(`<!----> <input id="target-distance" type="range"${attr("min", 0)}${attr("max", maxTargetDistance())}${attr("step", 10)}${attr("value", targetDistance)} class="min-w-40 flex-1 accent-current"/> `);
											Input($$renderer, {
												type: "number",
												min: 0,
												max: maxTargetDistance(),
												class: "h-8 w-24 font-mono text-xs",
												get value() {
													return targetDistance;
												},
												set value($$value) {
													targetDistance = $$value;
													$$settled = false;
												}
											});
											$$renderer.push(`<!----> <span class="text-xs text-muted-foreground">Ideal ≤ ${escape_html(formatStatNum(activeResult().falloffStartDistance, 0))}m · Falloff modifier: <strong class="text-foreground">${escape_html(formatStatNum(activeResult().distanceModifier * 100, 1))}%</strong></span></div>`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]-->`);
									},
									$$slots: { default: true }
								});
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						},
						$$slots: { default: true }
					});
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
				$$renderer.push(` `);
				if (selectedGun() && normalResult() && activeResult()) {
					$$renderer.push("<!--[0-->");
					if (Card) {
						$$renderer.push("<!--[-->");
						Card($$renderer, {
							class: "my-2.5 py-3",
							children: ($$renderer) => {
								if (Card_content) {
									$$renderer.push("<!--[-->");
									Card_content($$renderer, {
										class: "space-y-2.5 px-4",
										children: ($$renderer) => {
											$$renderer.push(`<div class="flex flex-wrap items-center gap-2">`);
											if (selectedGunIcon()) $$renderer.push(`<!--[0--><img${attr("src", selectedGunIcon())} alt="" class="h-10 w-10 shrink-0 rounded border bg-[#170c0b] object-contain"/>`);
											else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> <h2 class="my-0! text-lg font-semibold">${escape_html(formatGunLabel(selectedGun()))}</h2> `);
											Badge($$renderer, {
												variant: selectedGun().size === "SMALL" ? "default" : "secondary",
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(formatSizeLabel(selectedGun().size))}`);
												},
												$$slots: { default: true }
											});
											$$renderer.push(`<!----> `);
											if (selectedGun().gameType) {
												$$renderer.push("<!--[0-->");
												Badge($$renderer, {
													variant: "outline",
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(selectedGun().gameType)}`);
													},
													$$slots: { default: true }
												});
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> `);
											if (selectedGun().projectileNote) {
												$$renderer.push("<!--[0-->");
												Badge($$renderer, {
													variant: "outline",
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(selectedGun().projectileNote)}`);
													},
													$$slots: { default: true }
												});
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> `);
											Button($$renderer, {
												variant: "outline",
												size: "sm",
												class: "ml-auto",
												href: buildExplorerUrl("Item", String(selectedGun().id)),
												children: ($$renderer) => {
													$$renderer.push(`<!---->View Entity`);
												},
												$$slots: { default: true }
											});
											$$renderer.push(`<!----></div> `);
											if (selectedGun().descriptionEn) $$renderer.push(`<!--[0--><p class="my-0 text-xs text-muted-foreground">${escape_html(selectedGun().descriptionEn)}</p>`);
											else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> <div class="grid grid-cols-1 gap-3 md:grid-cols-2"><div class="rounded border p-2.5"><div class="mb-1.5 text-xs font-semibold">Base Hit Breakdown (per Shot)</div> <div class="space-y-1 text-xs"><div class="flex justify-between gap-2"><span class="text-muted-foreground">Direct Hit:</span> `);
											if (selectedGun().directAmountPerProjectile > 0 && selectedGun().directType) {
												$$renderer.push("<!--[0-->");
												const effectiveVs = formatEffectiveVs(selectedGun().directType);
												$$renderer.push(`<div class="text-right"><div class="font-mono">`);
												statCompare($$renderer, normalResult().directDamage, ammoResult()?.directDamage ?? null, 2);
												$$renderer.push(`<!----> <span class="font-sans">${escape_html(DAMAGE_TYPE_LABELS[selectedGun().directType])}</span> `);
												if (selectedGun().projectilesPerShot > 1) $$renderer.push(`<!--[0--><span class="font-sans text-[11px] text-muted-foreground">(${escape_html(formatStatNum(selectedGun().directAmountPerProjectile, 2))} ×
													${escape_html(selectedGun().projectilesPerShot)})</span>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div> `);
												if (effectiveVs) $$renderer.push(`<!--[0--><div class="text-[11px] text-emerald-600 dark:text-emerald-400">Effective vs ${escape_html(effectiveVs)}</div>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div>`);
											} else $$renderer.push(`<!--[-1--><span class="text-right font-mono">—</span>`);
											$$renderer.push(`<!--]--></div> <div class="flex justify-between gap-2"><span class="text-muted-foreground">Burst / AoE Hit:</span> `);
											if (selectedGun().burstAmountPerProjectile > 0 && selectedGun().burstType) {
												$$renderer.push("<!--[0-->");
												const effectiveVs = formatEffectiveVs(selectedGun().burstType);
												$$renderer.push(`<div class="text-right"><div class="font-mono">`);
												statCompare($$renderer, normalResult().burstDamage, ammoResult()?.burstDamage ?? null, 2);
												$$renderer.push(`<!----> <span class="font-sans">${escape_html(DAMAGE_TYPE_LABELS[selectedGun().burstType])}</span> `);
												if (selectedGun().projectilesPerShot > 1) $$renderer.push(`<!--[0--><span class="font-sans text-[11px] text-muted-foreground">(${escape_html(formatStatNum(selectedGun().burstAmountPerProjectile, 2))} ×
													${escape_html(selectedGun().projectilesPerShot)})</span>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div> `);
												if (effectiveVs) $$renderer.push(`<!--[0--><div class="text-[11px] text-emerald-600 dark:text-emerald-400">Effective vs ${escape_html(effectiveVs)}</div>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div>`);
											} else $$renderer.push(`<!--[-1--><span class="text-right font-mono">—</span>`);
											$$renderer.push(`<!--]--></div></div> `);
											if (selectedAmmo()) {
												$$renderer.push("<!--[0-->");
												const modList = formatAmmoModifiers(selectedAmmo());
												$$renderer.push(`<div class="mt-2 border-t pt-2"><div class="flex flex-wrap items-center justify-between gap-2"><div class="flex items-center gap-2 text-xs font-semibold">`);
												if (selectedAmmoIcon()) $$renderer.push(`<!--[0--><img${attr("src", selectedAmmoIcon())} alt="" class="h-6 w-6 shrink-0 rounded border border-goiyellow-header/45 bg-[#1c1b18] object-contain p-0.5"/>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> <span>Ammo: ${escape_html(selectedAmmo().nameEn || selectedAmmo().name)}</span></div> `);
												Button($$renderer, {
													variant: "outline",
													size: "sm",
													href: buildExplorerUrl("SkillConfig", String(selectedAmmo().activationId)),
													children: ($$renderer) => {
														$$renderer.push(`<!---->View Entity`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----></div> `);
												if (modList.length > 0) {
													$$renderer.push(`<!--[0--><div class="mt-1 flex flex-wrap gap-1"><!--[-->`);
													const each_array_7 = ensure_array_like(modList);
													for (let $$index_7 = 0, $$length = each_array_7.length; $$index_7 < $$length; $$index_7++) {
														let mod = each_array_7[$$index_7];
														Badge($$renderer, {
															variant: "outline",
															class: "text-[11px]",
															children: ($$renderer) => {
																$$renderer.push(`<!---->${escape_html(mod)}`);
															},
															$$slots: { default: true }
														});
													}
													$$renderer.push(`<!--]--></div>`);
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div>`);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--></div> <div class="rounded border p-2.5"><div class="mb-1.5 text-xs font-semibold">Firing &amp; Reload Timing</div> <div class="grid grid-cols-1 gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2"><div class="flex justify-between gap-2"><span class="text-muted-foreground">Clip Size:</span> <span class="font-mono">`);
											statCompare($$renderer, normalResult().clipSize, ammoResult()?.clipSize ?? null, 0);
											$$renderer.push(`<!----></span></div> <div class="flex justify-between gap-2"><span class="text-muted-foreground">Rate of Fire:</span> <span class="font-mono">`);
											statCompare($$renderer, normalResult().rateOfFire, ammoResult()?.rateOfFire ?? null, 2, "/s");
											$$renderer.push(`<!----></span></div> <div class="flex justify-between gap-2"><span class="text-muted-foreground">Reload Time:</span> <span class="font-mono">`);
											statCompare($$renderer, normalResult().reloadTime, ammoResult()?.reloadTime ?? null, 2, "s", 1, true);
											$$renderer.push(`<!----></span></div> <div class="flex justify-between gap-2"><span class="text-muted-foreground">Clip Fire Time:</span> <span class="font-mono">`);
											statCompare($$renderer, normalResult().clipFireTime, ammoResult()?.clipFireTime ?? null, 2, "s", 1, true);
											$$renderer.push(`<!----></span></div> <div class="flex justify-between gap-2"><span class="text-muted-foreground">Cycle Time:</span> <span class="font-mono">`);
											statCompare($$renderer, normalResult().cycleTime, ammoResult()?.cycleTime ?? null, 2, "s", 1, true);
											$$renderer.push(`<!----></span></div> <div class="flex justify-between gap-2"><span class="text-muted-foreground">Range:</span> <span class="font-mono">`);
											statCompare($$renderer, normalResult().effectiveRange, ammoResult()?.effectiveRange ?? null, 0, "m");
											$$renderer.push(`<!----></span></div> `);
											if (selectedGun().armingDelay > 0) {
												$$renderer.push(`<!--[0--><div class="flex justify-between gap-2"><span class="text-muted-foreground">Arming Dist.:</span> <span class="font-mono">`);
												statCompare($$renderer, normalResult().armingDistance, ammoResult()?.armingDistance ?? null, 1, "m");
												$$renderer.push(`<!----></span></div>`);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> `);
											if (selectedGun().aoeRadius > 0) {
												$$renderer.push(`<!--[0--><div class="flex justify-between gap-2"><span class="text-muted-foreground">AoE Radius:</span> <span class="font-mono">`);
												statCompare($$renderer, normalResult().effectiveAoeRadius, ammoResult()?.effectiveAoeRadius ?? null, 1, "m");
												$$renderer.push(`<!----></span></div>`);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> `);
											if (selectedGun().chargeUpTime > 0) $$renderer.push(`<!--[0--><div class="flex justify-between gap-2"><span class="text-muted-foreground">Warmup:</span> <span class="font-mono">${escape_html(formatStatNum(activeResult().warmupTime, 2))}s</span></div>`);
											else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> `);
											if (activeResult().chargeupModifier !== 1) {
												$$renderer.push(`<!--[0--><div class="flex justify-between gap-2"><span class="text-muted-foreground">Ramp-up Mod:</span> <span class="font-mono">`);
												statCompare($$renderer, normalResult().chargeupModifier, ammoResult()?.chargeupModifier ?? null, 1, "%", 100);
												$$renderer.push(`<!----></span></div>`);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> `);
											if (selectedGun().damageFalloff > 0) {
												$$renderer.push(`<!--[0--><div class="flex justify-between gap-2"><span class="text-muted-foreground">Falloff Mod:</span> <span class="font-mono">`);
												statCompare($$renderer, normalResult().distanceModifier, ammoResult()?.distanceModifier ?? null, 1, "%", 100);
												$$renderer.push(`<!----></span></div>`);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--></div></div></div>`);
										},
										$$slots: { default: true }
									});
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							},
							$$slots: { default: true }
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
					$$renderer.push(` `);
					if (Card) {
						$$renderer.push("<!--[-->");
						Card($$renderer, {
							class: "my-2.5 py-3",
							children: ($$renderer) => {
								if (Card_content) {
									$$renderer.push("<!--[-->");
									Card_content($$renderer, {
										class: "px-4",
										children: ($$renderer) => {
											const hasPrimary = selectedGun().directAmountPerProjectile > 0 && selectedGun().directType !== null;
											const hasAoe = selectedGun().burstAmountPerProjectile > 0 && selectedGun().burstType !== null;
											$$renderer.push(`<div class="mb-2 flex flex-wrap items-baseline justify-between gap-2"><h2 class="my-0! text-lg font-semibold">`);
											if (selectedAmmo()) $$renderer.push(`<!--[0-->${escape_html(selectedAmmo().nameEn || selectedAmmo().name)} vs Normal`);
											else $$renderer.push(`<!--[-1-->Damage Output (Normal Ammo)`);
											$$renderer.push(`<!--]--></h2> <span class="text-xs text-muted-foreground">DPS (1 clip) = Damage/Clip ÷ Clip Time · DPS (with Reload) = Damage/Clip ÷ Cycle Time</span></div>  `);
											if (hasPrimary || !hasAoe) {
												$$renderer.push("<!--[0-->");
												damageMetricsTable($$renderer, "Primary (Direct) Damage", selectedGun().directType ? DAMAGE_TYPE_LABELS[selectedGun().directType] : null, normalResult().primary, ammoResult()?.primary ?? null);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> `);
											if (hasAoe) {
												$$renderer.push("<!--[0-->");
												damageMetricsTable($$renderer, "AoE (Burst) Damage", selectedGun().burstType ? DAMAGE_TYPE_LABELS[selectedGun().burstType] : null, normalResult().aoe, ammoResult()?.aoe ?? null);
											} else $$renderer.push(`<!--[-1--><p class="mt-2.5 mb-0 text-xs text-muted-foreground">AoE / Burst Damage: None</p>`);
											$$renderer.push(`<!--]--> `);
											if (hasPrimary && hasAoe) {
												$$renderer.push("<!--[0-->");
												damageMetricsTable($$renderer, "Combined Total (Primary + AoE)", null, normalResult().total, ammoResult()?.total ?? null);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]-->`);
										},
										$$slots: { default: true }
									});
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							},
							$$slots: { default: true }
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]--> <div class="my-2.5 flex flex-wrap items-start gap-3">`);
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					class: "w-fit max-w-full py-3",
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								class: "px-4",
								children: ($$renderer) => {
									$$renderer.push(`<h3 class="mt-0! mb-1.5 text-base font-semibold">Damage Type Multipliers</h3> `);
									if (Table) {
										$$renderer.push("<!--[-->");
										Table($$renderer, {
											class: "w-auto",
											children: ($$renderer) => {
												if (Table_header) {
													$$renderer.push("<!--[-->");
													Table_header($$renderer, {
														children: ($$renderer) => {
															if (Table_row) {
																$$renderer.push("<!--[-->");
																Table_row($$renderer, {
																	children: ($$renderer) => {
																		if (Table_head) {
																			$$renderer.push("<!--[-->");
																			Table_head($$renderer, {
																				class: "h-7 px-2 py-1 text-xs",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Damage Type`);
																				},
																				$$slots: { default: true }
																			});
																			$$renderer.push("<!--]-->");
																		} else {
																			$$renderer.push("<!--[!-->");
																			$$renderer.push("<!--]-->");
																		}
																		$$renderer.push(` <!--[-->`);
																		const each_array_8 = ensure_array_like(TARGET_TYPE_ORDER);
																		for (let $$index_8 = 0, $$length = each_array_8.length; $$index_8 < $$length; $$index_8++) {
																			let target = each_array_8[$$index_8];
																			if (Table_head) {
																				$$renderer.push("<!--[-->");
																				Table_head($$renderer, {
																					class: "h-7 px-2 py-1 text-right text-xs",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(TARGET_TYPE_LABELS[target])}`);
																					},
																					$$slots: { default: true }
																				});
																				$$renderer.push("<!--]-->");
																			} else {
																				$$renderer.push("<!--[!-->");
																				$$renderer.push("<!--]-->");
																			}
																		}
																		$$renderer.push(`<!--]-->`);
																	},
																	$$slots: { default: true }
																});
																$$renderer.push("<!--]-->");
															} else {
																$$renderer.push("<!--[!-->");
																$$renderer.push("<!--]-->");
															}
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
												$$renderer.push(` `);
												if (Table_body) {
													$$renderer.push("<!--[-->");
													Table_body($$renderer, {
														children: ($$renderer) => {
															$$renderer.push(`<!--[-->`);
															const each_array_9 = ensure_array_like(DAMAGE_TYPE_ORDER);
															for (let $$index_10 = 0, $$length = each_array_9.length; $$index_10 < $$length; $$index_10++) {
																let dmgType = each_array_9[$$index_10];
																if (Table_row) {
																	$$renderer.push("<!--[-->");
																	Table_row($$renderer, {
																		children: ($$renderer) => {
																			if (Table_cell) {
																				$$renderer.push("<!--[-->");
																				Table_cell($$renderer, {
																					class: "px-2 py-1 text-xs font-medium",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(DAMAGE_TYPE_LABELS[dmgType])}`);
																					},
																					$$slots: { default: true }
																				});
																				$$renderer.push("<!--]-->");
																			} else {
																				$$renderer.push("<!--[!-->");
																				$$renderer.push("<!--]-->");
																			}
																			$$renderer.push(` <!--[-->`);
																			const each_array_10 = ensure_array_like(TARGET_TYPE_ORDER);
																			for (let $$index_9 = 0, $$length = each_array_10.length; $$index_9 < $$length; $$index_9++) {
																				let target = each_array_10[$$index_9];
																				const mult = DAMAGE_MULTIPLIERS[dmgType][target];
																				if (Table_cell) {
																					$$renderer.push("<!--[-->");
																					Table_cell($$renderer, {
																						class: `px-2 py-1 text-right font-mono text-xs ${effectivenessCellClass(mult)}`,
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->${escape_html(mult)}×`);
																						},
																						$$slots: { default: true }
																					});
																					$$renderer.push("<!--]-->");
																				} else {
																					$$renderer.push("<!--[!-->");
																					$$renderer.push("<!--]-->");
																				}
																			}
																			$$renderer.push(`<!--]-->`);
																		},
																		$$slots: { default: true }
																	});
																	$$renderer.push("<!--]-->");
																} else {
																	$$renderer.push("<!--[!-->");
																	$$renderer.push("<!--]-->");
																}
															}
															$$renderer.push(`<!--]-->`);
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
											},
											$$slots: { default: true }
										});
										$$renderer.push("<!--]-->");
									} else {
										$$renderer.push("<!--[!-->");
										$$renderer.push("<!--]-->");
									}
									$$renderer.push(` <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"><span class="inline-flex items-center gap-1"><span class="inline-block h-3 w-3 rounded-xs border bg-emerald-500/20"></span> ≥1.5×</span> <span class="inline-flex items-center gap-1"><span class="inline-block h-3 w-3 rounded-xs border bg-emerald-500/10"></span> >1×</span> <span class="inline-flex items-center gap-1"><span class="inline-block h-3 w-3 rounded-xs border bg-amber-500/10"></span> 0.5–1×</span> <span class="inline-flex items-center gap-1"><span class="inline-block h-3 w-3 rounded-xs border bg-red-500/12"></span> &lt;0.5×</span> <span class="inline-flex items-center gap-1"><span class="inline-block h-3 w-3 rounded-xs border bg-red-500/25"></span> 0×</span></div>`);
								},
								$$slots: { default: true }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					},
					$$slots: { default: true }
				});
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
			$$renderer.push(` `);
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					class: "w-fit max-w-full py-3",
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								class: "px-4",
								children: ($$renderer) => {
									$$renderer.push(`<h3 class="mt-0! mb-1.5 text-base font-semibold">Component HP Reference</h3> `);
									if (Table) {
										$$renderer.push("<!--[-->");
										Table($$renderer, {
											class: "w-auto",
											children: ($$renderer) => {
												if (Table_header) {
													$$renderer.push("<!--[-->");
													Table_header($$renderer, {
														children: ($$renderer) => {
															if (Table_row) {
																$$renderer.push("<!--[-->");
																Table_row($$renderer, {
																	children: ($$renderer) => {
																		if (Table_head) {
																			$$renderer.push("<!--[-->");
																			Table_head($$renderer, {
																				class: "h-7 px-2 py-1 text-xs",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Component`);
																				},
																				$$slots: { default: true }
																			});
																			$$renderer.push("<!--]-->");
																		} else {
																			$$renderer.push("<!--[!-->");
																			$$renderer.push("<!--]-->");
																		}
																		$$renderer.push(` `);
																		if (Table_head) {
																			$$renderer.push("<!--[-->");
																			Table_head($$renderer, {
																				class: "h-7 px-2 py-1 text-right text-xs",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->HP`);
																				},
																				$$slots: { default: true }
																			});
																			$$renderer.push("<!--]-->");
																		} else {
																			$$renderer.push("<!--[!-->");
																			$$renderer.push("<!--]-->");
																		}
																	},
																	$$slots: { default: true }
																});
																$$renderer.push("<!--]-->");
															} else {
																$$renderer.push("<!--[!-->");
																$$renderer.push("<!--]-->");
															}
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
												$$renderer.push(` `);
												if (Table_body) {
													$$renderer.push("<!--[-->");
													Table_body($$renderer, {
														children: ($$renderer) => {
															$$renderer.push(`<!--[-->`);
															const each_array_11 = ensure_array_like(COMPONENT_HP_REFERENCE);
															for (let $$index_11 = 0, $$length = each_array_11.length; $$index_11 < $$length; $$index_11++) {
																let item = each_array_11[$$index_11];
																if (Table_row) {
																	$$renderer.push("<!--[-->");
																	Table_row($$renderer, {
																		children: ($$renderer) => {
																			if (Table_cell) {
																				$$renderer.push("<!--[-->");
																				Table_cell($$renderer, {
																					class: "px-2 py-1 text-xs font-medium whitespace-nowrap",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(item.name)}`);
																					},
																					$$slots: { default: true }
																				});
																				$$renderer.push("<!--]-->");
																			} else {
																				$$renderer.push("<!--[!-->");
																				$$renderer.push("<!--]-->");
																			}
																			$$renderer.push(` `);
																			if (Table_cell) {
																				$$renderer.push("<!--[-->");
																				Table_cell($$renderer, {
																					class: "px-2 py-1 text-right font-mono text-xs whitespace-nowrap",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(item.hp.toLocaleString())} `);
																						if (item.note) $$renderer.push(`<!--[0--><span class="font-sans text-[11px] text-muted-foreground">(${escape_html(item.note)})</span>`);
																						else $$renderer.push("<!--[-1-->");
																						$$renderer.push(`<!--]-->`);
																					},
																					$$slots: { default: true }
																				});
																				$$renderer.push("<!--]-->");
																			} else {
																				$$renderer.push("<!--[!-->");
																				$$renderer.push("<!--]-->");
																			}
																		},
																		$$slots: { default: true }
																	});
																	$$renderer.push("<!--]-->");
																} else {
																	$$renderer.push("<!--[!-->");
																	$$renderer.push("<!--]-->");
																}
															}
															$$renderer.push(`<!--]-->`);
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
											},
											$$slots: { default: true }
										});
										$$renderer.push("<!--]-->");
									} else {
										$$renderer.push("<!--[!-->");
										$$renderer.push("<!--]-->");
									}
								},
								$$slots: { default: true }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					},
					$$slots: { default: true }
				});
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
			$$renderer.push(`</div>`);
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

//# sourceMappingURL=_page.svelte.js.map