import { It as run, a as derived, n as attr_style, s as ensure_array_like, zt as escape_html } from "../../../../chunks/server2.js";
import "../../../../chunks/index-server.js";
import { n as goto } from "../../../../chunks/navigation.js";
import { t as page } from "../../../../chunks/state.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as Button } from "../../../../chunks/button.js";
import { a as Card } from "../../../../chunks/card.js";
import { t as Input } from "../../../../chunks/input.js";
import { t as ServerConfigVersionSelect } from "../../../../chunks/ServerConfigVersionSelect.js";
import { t as VersionChangeSummary } from "../../../../chunks/VersionChangeSummary.js";
import { n as ShipGunArcDiagram, t as GUN_DIAGRAM_COLORS } from "../../../../chunks/ShipGunArcDiagram.js";
// src/routes/game-data/ship-models/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let currentUrl = derived(() => page.shallow?.url ?? page.url);
		let categoryFilter = derived(() => {
			const raw = currentUrl().searchParams.get("category");
			if (raw === "player" || raw === "npc") return raw;
			return "all";
		});
		let urlSearchQuery = derived(() => currentUrl().searchParams.get("q") ?? "");
		let searchQuery = run(() => urlSearchQuery());
		run(() => urlSearchQuery());
		let searchDebounceTimer = null;
		function buildCurrentUrl(updates) {
			const params = new URLSearchParams(currentUrl().search);
			const nextCategory = updates?.category !== void 0 ? updates.category : categoryFilter();
			if (!nextCategory || nextCategory === "all") params.delete("category");
			else params.set("category", nextCategory);
			const nextQ = (updates?.q !== void 0 ? updates.q : searchQuery).trim();
			if (!nextQ) params.delete("q");
			else params.set("q", nextQ);
			return params.size > 0 ? `${currentUrl().pathname}?${params.toString()}` : currentUrl().pathname;
		}
		function setCategoryFilter(next) {
			if (categoryFilter() === next) return;
			categoryFilter(next);
			goto(buildCurrentUrl({ category: next }), {
				shallow: true,
				replace: true,
				state: page.state
			});
		}
		function handleSearchInput() {
			if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
			searchDebounceTimer = setTimeout(() => {
				searchDebounceTimer = null;
				const trimmed = searchQuery.trim();
				goto(buildCurrentUrl({ q: trimmed }), {
					shallow: true,
					replace: true,
					state: page.state
				});
			}, 200);
		}
		let playerCount = derived(() => data.ships.filter((s) => s.isPlayerShip).length);
		let npcCount = derived(() => data.ships.filter((s) => !s.isPlayerShip).length);
		let addedCount = derived(() => data.ships.filter((s) => s.changeType === "added").length);
		let modifiedCount = derived(() => data.ships.filter((s) => s.changeType === "modified").length);
		let removedCount = derived(() => data.removedShips.length);
		let filteredShips = derived(() => {
			const q = searchQuery.trim().toLowerCase();
			return data.ships.filter((ship) => {
				if (categoryFilter() === "player" && !ship.isPlayerShip) return false;
				if (categoryFilter() === "npc" && ship.isPlayerShip) return false;
				if (!q) return true;
				return ship.name.toLowerCase().includes(q) || ship.nameEn.toLowerCase().includes(q) || String(ship.id).includes(q);
			});
		});
		function formatNum(value, decimals = 2) {
			if (!Number.isFinite(value)) return "0";
			return Number(value.toFixed(decimals)).toLocaleString(void 0, { maximumFractionDigits: decimals });
		}
		function formatFacing(deg) {
			if (!Number.isFinite(deg)) return "0° (Front)";
			const rounded = Math.round(deg * 10) / 10;
			const cleanDeg = Object.is(rounded, -0) ? 0 : rounded;
			let dir;
			if (Math.abs(cleanDeg) <= 22.5) dir = "Front";
			else if (cleanDeg > 22.5 && cleanDeg <= 67.5) dir = "Front-Right";
			else if (cleanDeg > 67.5 && cleanDeg <= 112.5) dir = "Right";
			else if (cleanDeg > 112.5 && cleanDeg <= 157.5) dir = "Rear-Right";
			else if (cleanDeg < -22.5 && cleanDeg >= -67.5) dir = "Front-Left";
			else if (cleanDeg < -67.5 && cleanDeg >= -112.5) dir = "Left";
			else if (cleanDeg < -112.5 && cleanDeg >= -157.5) dir = "Rear-Left";
			else dir = "Rear";
			return `${formatNum(cleanDeg, 1)}° (${dir})`;
		}
		function formatArcRange(min, max) {
			if (min === 0 && max === 0) return "—";
			const fmt = (n) => `${n > 0 ? "+" : ""}${formatNum(n, 1)}°`;
			return `${fmt(min)} / ${fmt(max)}`;
		}
		function buildExplorerUrl(shipId) {
			const params = new URLSearchParams({
				type: "ShipModel",
				key: String(shipId)
			});
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			if (selectedVersionId !== null && selectedVersionId !== latestVersionId) params.set("v", String(selectedVersionId));
			return `/server-config/explorer?${params.toString()}`;
		}
		function getBalloonEhpInfo(parts) {
			const zeppelinParts = parts.filter((p) => p.type === "ZEPPELIN");
			if (zeppelinParts.length === 0) return null;
			let rawHp = 0;
			let ehp = 0;
			for (const part of zeppelinParts) {
				rawHp += part.maxHealth;
				ehp += part.damageResistance > 0 && part.damageResistance < 1 ? part.maxHealth / (1 - part.damageResistance) : part.maxHealth;
			}
			const drPct = rawHp > 0 ? (1 - rawHp / ehp) * 100 : 0;
			if (drPct <= .05) return null;
			return {
				ehp,
				drPct
			};
		}
		function partsTable($$renderer, parts) {
			$$renderer.push(`<div class="overflow-x-auto"><table class="w-full text-sm svelte-1ntyuz2"><thead class="svelte-1ntyuz2"><tr><th class="svelte-1ntyuz2">ID</th><th class="svelte-1ntyuz2">Name</th><th class="svelte-1ntyuz2">Type</th><th class="text-right svelte-1ntyuz2">Max Health</th><th class="text-right svelte-1ntyuz2">ArmorNum</th><th class="text-right svelte-1ntyuz2">Dmg Res</th><th class="text-right svelte-1ntyuz2">Weight</th><th class="text-right svelte-1ntyuz2">Drag</th><th class="text-right svelte-1ntyuz2">Disable After</th><th class="text-right svelte-1ntyuz2">Hitboxes</th></tr></thead><tbody class="svelte-1ntyuz2"><!--[-->`);
			const each_array = ensure_array_like(parts);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let part = each_array[$$index];
				$$renderer.push(`<tr><td class="svelte-1ntyuz2">${escape_html(part.id)}</td><td class="svelte-1ntyuz2">${escape_html(part.name || "—")}</td><td class="font-mono text-xs svelte-1ntyuz2">${escape_html(part.type)}</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(part.maxHealth, 0))}</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(part.armorNum, 0))}</td><td class="text-right svelte-1ntyuz2">${escape_html(part.damageResistance > 0 ? `${formatNum(part.damageResistance * 100, 1)}%` : "0%")}</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(part.weight, 2))}</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(part.drag, 2))}</td><td class="text-right svelte-1ntyuz2">${escape_html(part.disableAfterStage)}</td><td class="text-right svelte-1ntyuz2">${escape_html(part.boxCount)}</td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table></div>`);
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>All ship models, flight physics stats, engines, and component parts from server config.</p> `);
			ServerConfigVersionSelect($$renderer, {
				versions: data.serverConfig.versions,
				selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
				latestVersionId: data.serverConfig.latestVersion?.id ?? null
			});
			$$renderer.push(`<!----> `);
			VersionChangeSummary($$renderer, {
				show: Boolean(data.serverConfig.selectedVersion),
				totalCount: data.ships.length,
				addedCount: addedCount(),
				modifiedCount: modifiedCount(),
				removedCount: removedCount(),
				isInitialVersion: data.serverConfig.isInitialVersion
			});
			$$renderer.push(`<!----> <div class="my-4 flex flex-wrap items-center gap-2">`);
			Button($$renderer, {
				variant: categoryFilter() === "all" ? "default" : "outline",
				size: "sm",
				onclick: () => setCategoryFilter("all"),
				children: ($$renderer) => {
					$$renderer.push(`<!---->All (${escape_html(data.ships.length)})`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----> `);
			Button($$renderer, {
				variant: categoryFilter() === "player" ? "default" : "outline",
				size: "sm",
				onclick: () => setCategoryFilter("player"),
				children: ($$renderer) => {
					$$renderer.push(`<!---->Player Ships (${escape_html(playerCount())})`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----> `);
			Button($$renderer, {
				variant: categoryFilter() === "npc" ? "default" : "outline",
				size: "sm",
				onclick: () => setCategoryFilter("npc"),
				children: ($$renderer) => {
					$$renderer.push(`<!---->Alliance / NPC (${escape_html(npcCount())})`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----> `);
			Input($$renderer, {
				type: "text",
				oninput: handleSearchInput,
				placeholder: "Search by name or ID...",
				class: "ml-auto max-w-xs",
				get value() {
					return searchQuery;
				},
				set value($$value) {
					searchQuery = $$value;
					$$settled = false;
				}
			});
			$$renderer.push(`<!----></div> <p class="mb-4 text-sm text-muted-foreground">Showing ${escape_html(filteredShips().length.toLocaleString())} of ${escape_html(data.ships.length.toLocaleString())} ships</p> <div class="space-y-6"><!--[-->`);
			const each_array_1 = ensure_array_like(filteredShips());
			for (let $$index_4 = 0, $$length = each_array_1.length; $$index_4 < $$length; $$index_4++) {
				let ship = each_array_1[$$index_4];
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						class: "p-4",
						children: ($$renderer) => {
							$$renderer.push(`<div class="flex flex-wrap items-center gap-2"><h2 class="my-0! text-xl font-semibold">${escape_html(ship.nameEn || ship.name)}</h2> `);
							if (ship.nameEn && ship.nameEn !== ship.name) $$renderer.push(`<!--[0--><span class="font-mono text-sm text-muted-foreground">(${escape_html(ship.name)})</span>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> <span class="font-mono text-sm text-muted-foreground">#${escape_html(ship.id)}</span> `);
							Badge($$renderer, {
								variant: ship.isPlayerShip ? "default" : "secondary",
								children: ($$renderer) => {
									$$renderer.push(`<!---->${escape_html(ship.isPlayerShip ? "Player" : "Alliance / NPC")}`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> `);
							if (ship.coopOnly) {
								$$renderer.push("<!--[0-->");
								Badge($$renderer, {
									variant: "outline",
									children: ($$renderer) => {
										$$renderer.push(`<!---->Coop Only`);
									},
									$$slots: { default: true }
								});
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> `);
							if (ship.changeType === "added") {
								$$renderer.push("<!--[0-->");
								Badge($$renderer, {
									children: ($$renderer) => {
										$$renderer.push(`<!---->Added`);
									},
									$$slots: { default: true }
								});
							} else if (ship.changeType === "modified") {
								$$renderer.push("<!--[1-->");
								Badge($$renderer, {
									variant: "secondary",
									children: ($$renderer) => {
										$$renderer.push(`<!---->Modified`);
									},
									$$slots: { default: true }
								});
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> <div class="ml-auto flex flex-wrap items-center gap-2"><span class="text-sm text-muted-foreground">Crew: ${escape_html(ship.crewLimit)} `);
							if (ship.difficulty) $$renderer.push(`<!--[0-->· ${escape_html(ship.difficulty)}`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></span> `);
							Button($$renderer, {
								variant: "outline",
								size: "sm",
								href: buildExplorerUrl(ship.id),
								children: ($$renderer) => {
									$$renderer.push(`<!---->View Entity`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----></div></div> `);
							if (ship.descriptionEn) $$renderer.push(`<!--[0--><p class="mt-2 text-sm text-muted-foreground">${escape_html(ship.descriptionEn)}</p>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> <div class="mt-4 flex flex-wrap items-start gap-6"><table class="inline-table text-sm svelte-1ntyuz2"><thead class="svelte-1ntyuz2"><tr><th class="svelte-1ntyuz2">Stat</th><th class="text-right svelte-1ntyuz2">Value</th></tr></thead><tbody class="svelte-1ntyuz2"><tr><td class="svelte-1ntyuz2">Top Speed</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.topSpeed, 2))} m/s</td></tr><tr><td class="svelte-1ntyuz2">Acceleration</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.acceleration, 2))} m/s²</td></tr><tr><td class="svelte-1ntyuz2">Turn Speed</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.turnSpeed, 2))} deg/s</td></tr><tr><td class="svelte-1ntyuz2">Turn Speed Acceleration</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.turnAcceleration, 2))} deg/s²</td></tr><tr><td class="svelte-1ntyuz2">Vertical Speed</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.verticalSpeed, 2))} m/s</td></tr><tr><td class="svelte-1ntyuz2">Vertical Acceleration</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.verticalAcceleration, 2))} m/s²</td></tr><tr><td class="svelte-1ntyuz2">Mass</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.massTonnes, 2))} t</td></tr></tbody></table> <table class="inline-table text-sm svelte-1ntyuz2"><thead class="svelte-1ntyuz2"><tr><th class="svelte-1ntyuz2">Health / Rebuild</th><th class="text-right svelte-1ntyuz2">Value</th></tr></thead><tbody class="svelte-1ntyuz2"><tr><td class="svelte-1ntyuz2">Hull Health</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.hullHealth, 0))}</td></tr><tr><td class="svelte-1ntyuz2">Armor Health</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.armorHealth, 0))}</td></tr><tr><td class="svelte-1ntyuz2">Rebuild Required</td><td class="text-right svelte-1ntyuz2">${escape_html(ship.rebuildRequired)}</td></tr>`);
							if (ship.balloonHealth > 0) {
								$$renderer.push("<!--[0-->");
								const balloonEhp = getBalloonEhpInfo(ship.parts);
								$$renderer.push(`<tr><td class="svelte-1ntyuz2">Balloon Health</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(ship.balloonHealth, 0))}</td></tr> `);
								if (balloonEhp) $$renderer.push(`<!--[0--><tr><td class="svelte-1ntyuz2">Balloon EHP (${escape_html(formatNum(balloonEhp.drPct, 0))}% DR)</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(balloonEhp.ehp, 0))}</td></tr>`);
								else $$renderer.push("<!--[-1-->");
								$$renderer.push(`<!--]-->`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></tbody></table> `);
							if (ship.engines.length > 0) {
								$$renderer.push(`<!--[0--><div class="overflow-x-auto"><table class="inline-table text-sm svelte-1ntyuz2"><thead class="svelte-1ntyuz2"><tr><th class="svelte-1ntyuz2">Slot</th><th class="svelte-1ntyuz2">Engine</th><th class="svelte-1ntyuz2">Size</th><th class="text-right svelte-1ntyuz2">Thrust</th><th class="text-right svelte-1ntyuz2">Health</th><th class="text-right svelte-1ntyuz2">Lever Arm |X|</th><th class="text-right svelte-1ntyuz2">Dmg Res</th></tr></thead><tbody class="svelte-1ntyuz2"><!--[-->`);
								const each_array_2 = ensure_array_like(ship.engines);
								for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
									let engine = each_array_2[$$index_1];
									$$renderer.push(`<tr><td class="font-mono text-xs svelte-1ntyuz2">${escape_html(engine.slot)}</td><td class="svelte-1ntyuz2">${escape_html(engine.nameEn)} `);
									if (engine.name !== engine.nameEn) $$renderer.push(`<!--[0--><span class="text-xs text-muted-foreground">(${escape_html(engine.name)})</span>`);
									else $$renderer.push("<!--[-1-->");
									$$renderer.push(`<!--]--></td><td class="svelte-1ntyuz2">${escape_html(engine.size)}</td><td class="text-right svelte-1ntyuz2">${escape_html(engine.maxSpeed.toLocaleString())}</td><td class="text-right svelte-1ntyuz2">${escape_html(engine.maxHealth.toLocaleString())}</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(Math.abs(engine.positionX), 2))}</td><td class="text-right svelte-1ntyuz2">${escape_html(engine.damageResistance > 0 ? `${formatNum(engine.damageResistance * 100, 1)}%` : "0%")}</td></tr>`);
								}
								$$renderer.push(`<!--]--></tbody></table></div>`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> `);
							if (ship.isPlayerShip && ship.gunSlots.length > 0) {
								$$renderer.push(`<!--[0--><div class="overflow-x-auto"><table class="inline-table text-sm svelte-1ntyuz2"><thead class="svelte-1ntyuz2"><tr><th class="svelte-1ntyuz2">#</th><th class="svelte-1ntyuz2">Gun Slot</th><th class="svelte-1ntyuz2">Size</th><th class="svelte-1ntyuz2">Facing</th><th class="text-right svelte-1ntyuz2">Dmg Res</th></tr></thead><tbody class="svelte-1ntyuz2"><!--[-->`);
								const each_array_3 = ensure_array_like(ship.gunSlots);
								for (let i = 0, $$length = each_array_3.length; i < $$length; i++) {
									let slot = each_array_3[i];
									$$renderer.push(`<tr><td class="font-mono text-xs whitespace-nowrap svelte-1ntyuz2"><span class="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle"${attr_style("", { "background-color": GUN_DIAGRAM_COLORS[i % GUN_DIAGRAM_COLORS.length] })}></span>${escape_html(i + 1)}</td><td class="font-mono text-xs svelte-1ntyuz2">${escape_html(slot.slot)}</td><td class="font-mono text-xs svelte-1ntyuz2">${escape_html(slot.size)}</td><td class="whitespace-nowrap svelte-1ntyuz2">${escape_html(formatFacing(slot.facingYaw))}</td><td class="text-right svelte-1ntyuz2">${escape_html(slot.damageResistance > 0 ? `${formatNum(slot.damageResistance * 100, 1)}%` : "0%")}</td></tr>`);
								}
								$$renderer.push(`<!--]--></tbody></table></div> `);
								ShipGunArcDiagram($$renderer, {
									items: ship.gunSlots.map((slot) => ({
										slot: slot.slot,
										label: `${slot.size} slot`,
										size: slot.size,
										positionX: slot.positionX,
										positionZ: slot.positionZ,
										facingYaw: slot.facingYaw
									})),
									extentsX: ship.extentsX,
									extentsZ: ship.extentsZ
								});
								$$renderer.push(`<!---->`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></div> `);
							if (!ship.isPlayerShip && ship.guns.length > 0) {
								$$renderer.push(`<!--[0--><div class="mt-4"><h3 class="mt-2 mb-2 text-sm font-semibold">Guns (${escape_html(ship.guns.length)})</h3> <div class="flex flex-wrap items-start gap-4">`);
								ShipGunArcDiagram($$renderer, {
									items: ship.guns.map((gun) => ({
										slot: gun.slot,
										label: gun.nameEn,
										size: gun.size,
										positionX: gun.positionX,
										positionZ: gun.positionZ,
										facingYaw: gun.facingYaw,
										yawMin: gun.yawMin,
										yawMax: gun.yawMax
									})),
									extentsX: ship.extentsX,
									extentsZ: ship.extentsZ
								});
								$$renderer.push(`<!----> <div class="min-w-0 flex-1 overflow-x-auto"><table class="w-full text-sm svelte-1ntyuz2"><thead class="svelte-1ntyuz2"><tr><th class="svelte-1ntyuz2">#</th><th class="svelte-1ntyuz2">Slot</th><th class="svelte-1ntyuz2">Gun</th><th class="svelte-1ntyuz2">Size</th><th class="svelte-1ntyuz2">Facing</th><th class="svelte-1ntyuz2">Yaw Arc</th><th class="svelte-1ntyuz2">Pitch Arc</th><th class="text-right svelte-1ntyuz2">Health</th><th class="svelte-1ntyuz2">Direct</th><th class="svelte-1ntyuz2">Burst / AoE</th><th class="text-right svelte-1ntyuz2">Clip</th><th class="text-right svelte-1ntyuz2">Cooldown</th><th class="text-right svelte-1ntyuz2">Reload</th><th class="text-right svelte-1ntyuz2">Range</th><th class="text-right svelte-1ntyuz2">Dmg Res</th></tr></thead><tbody class="svelte-1ntyuz2"><!--[-->`);
								const each_array_4 = ensure_array_like(ship.guns);
								for (let i = 0, $$length = each_array_4.length; i < $$length; i++) {
									let gun = each_array_4[i];
									$$renderer.push(`<tr><td class="font-mono text-xs whitespace-nowrap svelte-1ntyuz2"><span class="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle"${attr_style("", { "background-color": GUN_DIAGRAM_COLORS[i % GUN_DIAGRAM_COLORS.length] })}></span>${escape_html(i + 1)}</td><td class="font-mono text-xs svelte-1ntyuz2">${escape_html(gun.slot)}</td><td class="svelte-1ntyuz2">${escape_html(gun.nameEn)} `);
									if (gun.name !== gun.nameEn) $$renderer.push(`<!--[0--><span class="text-xs text-muted-foreground">(${escape_html(gun.name)})</span>`);
									else $$renderer.push("<!--[-1-->");
									$$renderer.push(`<!--]--></td><td class="font-mono text-xs svelte-1ntyuz2">${escape_html(gun.size)}</td><td class="whitespace-nowrap svelte-1ntyuz2">${escape_html(formatFacing(gun.facingYaw))}</td><td class="whitespace-nowrap svelte-1ntyuz2">${escape_html(formatArcRange(gun.yawMin, gun.yawMax))}</td><td class="whitespace-nowrap svelte-1ntyuz2">${escape_html(formatArcRange(gun.pitchMin, gun.pitchMax))}</td><td class="text-right svelte-1ntyuz2">${escape_html(gun.maxHealth.toLocaleString())}</td><td class="svelte-1ntyuz2">${escape_html(gun.directAmount > 0 ? `${formatNum(gun.directAmount, 1)} ${gun.directType}` : "—")}</td><td class="svelte-1ntyuz2">${escape_html(gun.burstAmount > 0 ? `${formatNum(gun.burstAmount, 1)} ${gun.burstType}` : "—")}</td><td class="text-right svelte-1ntyuz2">${escape_html(gun.clipSize)}</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(gun.cooldownTime, 2))}s</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(gun.reloadTime, 2))}s</td><td class="text-right svelte-1ntyuz2">${escape_html(formatNum(gun.range, 0))}m</td><td class="text-right svelte-1ntyuz2">${escape_html(gun.damageResistance > 0 ? `${formatNum(gun.damageResistance * 100, 1)}%` : "0%")}</td></tr>`);
								}
								$$renderer.push(`<!--]--></tbody></table></div></div></div>`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> `);
							if (ship.parts.length > 0) {
								$$renderer.push(`<!--[0--><div class="mt-4">`);
								if (ship.isPlayerShip) {
									$$renderer.push(`<!--[0--><details><summary class="cursor-pointer text-sm font-medium text-muted-foreground">Component Parts (${escape_html(ship.parts.length)})</summary> <div class="mt-2">`);
									partsTable($$renderer, ship.parts);
									$$renderer.push(`<!----></div></details>`);
								} else {
									$$renderer.push(`<!--[-1--><h3 class="mt-2 mb-2 text-sm font-semibold">Component Parts (${escape_html(ship.parts.length)})</h3> `);
									partsTable($$renderer, ship.parts);
									$$renderer.push(`<!---->`);
								}
								$$renderer.push(`<!--]--></div>`);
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
			}
			$$renderer.push(`<!--]--></div> `);
			if (data.removedShips.length > 0) {
				$$renderer.push(`<!--[0--><h3 class="mt-6 mb-2">Removed in this version (${escape_html(data.removedShips.length)})</h3> <ul class="ml-6 list-disc"><!--[-->`);
				const each_array_5 = ensure_array_like(data.removedShips);
				for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
					let removed = each_array_5[$$index_5];
					$$renderer.push(`<li>${escape_html(removed.name)} (ID ${escape_html(removed.id)})</li>`);
				}
				$$renderer.push(`<!--]--></ul>`);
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

//# sourceMappingURL=_page.svelte.js.map