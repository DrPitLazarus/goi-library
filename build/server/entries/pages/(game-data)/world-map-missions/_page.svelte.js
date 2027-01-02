import { At as clsx, a as derived, f as stringify, kt as attr, n as attr_style, s as ensure_array_like, t as attr_class, zt as escape_html } from "../../../../chunks/server2.js";
import { n as goto } from "../../../../chunks/navigation.js";
import { t as page } from "../../../../chunks/state.js";
import { a as formatDuration, i as formatDate, l as timeAgo, r as factionNames } from "../../../../chunks/shared2.js";
import { a as formatWorldMapResourceName, i as findMatchingResourceGroup, l as sumTerritoryResourcesForFactions, n as computeResourceBreakdown, t as WORLD_MAP_RESOURCES } from "../../../../chunks/world-event-resources.js";
import { n as computeWorldEventTiming, r as describeWorldEventItemLog } from "../../../../chunks/world-event-timing.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as Button } from "../../../../chunks/button.js";
import { a as Card, i as Card_content } from "../../../../chunks/card.js";
import { t as Progress } from "../../../../chunks/progress.js";
import { a as Table_cell, n as Table_header, o as Table_body, r as Table_head, s as Table, t as Table_row } from "../../../../chunks/table.js";
// src/routes/(game-data)/world-map-missions/+page.svelte
function resourceGoalSummary($$renderer, resources, prefix) {
	$$renderer.push(`<p class="mt-1 flex flex-wrap gap-x-2 text-sm text-muted-foreground svelte-19pdnox">`);
	if (prefix) $$renderer.push(`<!--[0--><span>${escape_html(prefix)}:</span>`);
	else $$renderer.push("<!--[-1-->");
	$$renderer.push(`<!--]--> <!--[-->`);
	const each_array_1 = ensure_array_like(resources);
	for (let idx = 0, $$length = each_array_1.length; idx < $$length; idx++) {
		let res = each_array_1[idx];
		const isMet = res.Goal > 0 && res.Current >= res.Goal;
		$$renderer.push(`<span${attr_class(clsx(isMet ? "text-green-500" : ""))}>${escape_html(formatWorldMapResourceName(res.Resource))}
				${escape_html(res.Current.toLocaleString())}/${escape_html(res.Goal.toLocaleString())}`);
		if (isMet) $$renderer.push(`<!--[0-->✓`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if (idx < resources.length - 1) $$renderer.push(`<!--[0--><span class="ml-2 text-muted-foreground">·</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></span>`);
	}
	$$renderer.push(`<!--]--></p>`);
}
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let title = derived(() => page.data.title);
		let currentUrl = derived(() => page.shallow?.url ?? page.url);
		let showTerritoryResources = derived(() => currentUrl().searchParams.get("territories") === "1");
		let events = derived(() => data.worldEvents.results);
		let updatedAt = derived(() => events()[0]?.updatedAt ?? null);
		let territoryResources = derived(() => data.territoryResources);
		let hasTerritoryResources = derived(() => territoryResources().totalTerritories > 0);
		let territoryUpdatedAt = derived(() => territoryResources().updatedAt ? new Date(territoryResources().updatedAt) : null);
		let activeWarGoals = derived(() => events().filter((event) => event.completeTime === null && event.eventType === "AllianceGoal"));
		let activeMissions = derived(() => events().filter((event) => event.completeTime === null && event.eventType !== "AllianceGoal"));
		let completedMissions = derived(() => events().filter((event) => event.completeTime !== null));
		const factionTextClasses = [
			"",
			"font-semibold text-fjord",
			"font-semibold text-anglea",
			"font-semibold text-chaladon",
			"font-semibold text-merchant",
			"font-semibold text-arashi",
			"font-semibold text-yesha"
		];
		let territoryFactionGroups = derived(() => {
			const entries = Object.values(territoryResources().byFaction).sort((a, b) => a.factionId - b.factionId);
			const allianceBuckets = /* @__PURE__ */ new Map();
			const standalone = [];
			for (const entry of entries) if (entry.allianceId > 0) {
				const list = allianceBuckets.get(entry.allianceId) ?? [];
				list.push(entry);
				allianceBuckets.set(entry.allianceId, list);
			} else standalone.push(entry);
			const groups = [];
			const sortedAlliances = [...allianceBuckets.entries()].sort(([, a], [, b]) => a[0].factionId - b[0].factionId);
			for (const [allianceId, members] of sortedAlliances) if (members.length > 1) {
				const memberIds = members.map((m) => m.factionId);
				groups.push({
					key: `alliance-${allianceId}`,
					label: members.map((m) => factionNames[m.factionId] ?? `Faction ${m.factionId}`).join(" / "),
					factions: members,
					subtotal: sumTerritoryResourcesForFactions(territoryResources().byFaction, memberIds)
				});
			} else standalone.push(...members);
			if (standalone.length > 0) {
				standalone.sort((a, b) => a.factionId - b.factionId);
				groups.push({
					key: "standalone",
					label: null,
					factions: standalone,
					subtotal: null
				});
			}
			return groups;
		});
		function toggleTerritoryResources() {
			const next = !showTerritoryResources();
			showTerritoryResources(next);
			const params = new URLSearchParams(currentUrl().search);
			if (next) params.set("territories", "1");
			else params.delete("territories");
			const target = params.size > 0 ? `${currentUrl().pathname}?${params.toString()}` : currentUrl().pathname;
			goto(target, {
				shallow: true,
				replace: true,
				state: page.state
			});
		}
		function formatFactionList(factionIds) {
			if (!Array.isArray(factionIds)) return "";
			return factionIds.map((id) => factionNames[id] ?? `Faction ${id}`).join(", ");
		}
		function clampPercent(current, goal) {
			if (goal <= 0) return 0;
			return Math.min(100, Math.max(0, current / goal * 100));
		}
		function rawPercent(current, goal) {
			if (goal <= 0) return 0;
			return Math.floor(current / goal * 100);
		}
		function formatShift(seconds) {
			return `${seconds > 0 ? "+" : "-"}${formatDuration(Math.abs(seconds))}`;
		}
		function formatMultiplier(mult) {
			return `${mult.toFixed(2)}×`;
		}
		function resourceGoalBars($$renderer, resources, factionIds) {
			const groupTerritories = showTerritoryResources() && hasTerritoryResources() && factionIds && factionIds.length > 0 ? sumTerritoryResourcesForFactions(territoryResources().byFaction, factionIds) : null;
			if (groupTerritories) $$renderer.push(`<!--[0--><div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground"><span class="inline-flex items-center gap-1.5"><span class="inline-block h-2 w-2 rounded-full bg-sky-500"></span> Territories (${escape_html(groupTerritories.territoryCount)} controlled)</span> <span class="inline-flex items-center gap-1.5"><span class="inline-block h-2 w-2 rounded-full bg-amber-500"></span> Missions</span></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="mt-2 grid max-w-3xl grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 md:grid-cols-3"><!--[-->`);
			const each_array = ensure_array_like(resources);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let res = each_array[$$index];
				const isMet = res.Goal > 0 && res.Current >= res.Goal;
				const pct = rawPercent(res.Current, res.Goal);
				const breakdown = groupTerritories ? computeResourceBreakdown(res.Current, res.Goal, groupTerritories.resources[res.Resource]) : null;
				$$renderer.push(`<div><p${attr_class(`text-sm ${isMet ? "text-green-500" : ""}`, "svelte-19pdnox")}>${escape_html(formatWorldMapResourceName(res.Resource))}:
					${escape_html(res.Current.toLocaleString())} / ${escape_html(res.Goal.toLocaleString())}
					${escape_html(pct)}%`);
				if (isMet) $$renderer.push(`<!--[0-->✓`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></p> `);
				if (breakdown) {
					$$renderer.push(`<!--[0--><div role="progressbar"${attr("aria-label", formatWorldMapResourceName(res.Resource))}${attr("aria-valuemin", 0)}${attr("aria-valuemax", res.Goal)}${attr("aria-valuenow", res.Current)} class="relative mt-1 flex h-2 w-full overflow-hidden rounded-full bg-primary/20">`);
					if (breakdown.territoryPercent > 0) $$renderer.push(`<!--[0--><div class="h-full bg-sky-500 transition-all"${attr_style("", { width: `${stringify(breakdown.territoryPercent)}%` })}></div>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					if (breakdown.missionPercent > 0) $$renderer.push(`<!--[0--><div class="h-full bg-amber-500 transition-all"${attr_style("", { width: `${stringify(breakdown.missionPercent)}%` })}></div>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></div> <p class="mt-0.5 text-xs text-muted-foreground svelte-19pdnox">Territories: <span class="text-sky-400">${escape_html(breakdown.fromTerritories.toLocaleString())}</span> · Missions: <span class="text-amber-400">${escape_html(breakdown.fromMissions.toLocaleString())}</span></p>`);
				} else {
					$$renderer.push("<!--[-1-->");
					Progress($$renderer, {
						value: clampPercent(res.Current, res.Goal),
						class: `mt-1 w-full ${isMet ? "[&>*]:bg-green-500" : ""}`
					});
				}
				$$renderer.push(`<!--]--></div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		function eventEntry($$renderer, event) {
			const timing = computeWorldEventTiming(event);
			const isStarted = event.startTime <= /* @__PURE__ */ new Date();
			const isEnded = event.endTime <= /* @__PURE__ */ new Date();
			const isEventTypeAllianceGoal = event.eventType === "AllianceGoal";
			$$renderer.push(`<div class="event-entry svelte-19pdnox"><div class="flex flex-wrap items-center gap-2"><h3 class="event-name svelte-19pdnox">${escape_html(isEventTypeAllianceGoal ? `✦ ${event.name}` : `${event.name}`)}</h3> `);
			if (timing.hasStartAdjustment) {
				$$renderer.push("<!--[0-->");
				Badge($$renderer, {
					variant: "outline",
					class: "text-xs",
					children: ($$renderer) => {
						$$renderer.push(`<!---->${escape_html(timing.startShiftSeconds < 0 ? `Started ${formatDuration(Math.abs(timing.startShiftSeconds))} early` : `Start delayed ${formatDuration(timing.startShiftSeconds)}`)}`);
					},
					$$slots: { default: true }
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (timing.hasDurationAdjustment) {
				$$renderer.push("<!--[0-->");
				const durationBadgeDelta = event.durationModifier !== 0 && timing.expectedDurationSeconds !== null ? timing.expectedDurationSeconds - timing.originalDurationSeconds : timing.durationDeltaSeconds;
				Badge($$renderer, {
					variant: "outline",
					class: `text-xs ${(durationBadgeDelta ?? event.durationModifier) >= 0 ? "text-green-500" : "text-amber-500"}`,
					children: ($$renderer) => {
						if (durationBadgeDelta !== null && Math.abs(durationBadgeDelta) >= 60) $$renderer.push(`<!--[0-->Duration ${escape_html(formatShift(durationBadgeDelta))} (${escape_html(formatMultiplier(timing.durationMultiplier))})`);
						else $$renderer.push(`<!--[-1-->Duration ${escape_html(formatMultiplier(timing.durationMultiplier))}`);
						$$renderer.push(`<!--]-->`);
					},
					$$slots: { default: true }
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (timing.hasRewardAdjustment) {
				$$renderer.push("<!--[0-->");
				Badge($$renderer, {
					variant: "outline",
					class: "text-xs",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Reward ${escape_html(formatMultiplier(timing.rewardMultiplier))}`);
					},
					$$slots: { default: true }
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <p class="event-objectives svelte-19pdnox">${escape_html(event.objectives)}`);
			if (!event.objectives.trim().endsWith(".")) $$renderer.push(`<!--[0-->.`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p> <p class="event-time svelte-19pdnox"><span class="text-yellow-900">Start${escape_html(isStarted ? "ed" : "ing")}
				${escape_html(timeAgo(event.startTime))}, End${escape_html(isEnded ? "ed" : "s")}
				${escape_html(timeAgo(event.endTime))} (${escape_html(formatDate(event.startTime))} to ${escape_html(formatDate(event.endTime))}) ID: ${escape_html(event.id.toLocaleString())}</span></p> `);
			if (event.completeTime === null && isStarted && event.type !== "WorldEventControlLocationsAtEndObjective") {
				$$renderer.push("<!--[0-->");
				if (event.progress.length > 0) {
					$$renderer.push(`<!--[0--><div class="event-progress"><!--[-->`);
					const each_array_2 = ensure_array_like(event.progress);
					for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
						let faction = each_array_2[$$index_2];
						const current = faction?.Current ?? 2;
						const goal = faction?.Goal ?? 100;
						const percent = rawPercent(current, goal);
						const factions = formatFactionList(faction.FactionIds);
						const resourceGroup = findMatchingResourceGroup(event.resourceProgress, faction.FactionIds);
						$$renderer.push(`<div class="mt-2"><p class="svelte-19pdnox">Progress: ${escape_html(current.toLocaleString())} / ${escape_html(goal.toLocaleString())}
								${escape_html(percent)}%</p> `);
						Progress($$renderer, {
							value: clampPercent(current, goal),
							class: "w-75"
						});
						$$renderer.push(`<!----> `);
						if (resourceGroup && resourceGroup.Resources.length > 0) {
							$$renderer.push("<!--[0-->");
							resourceGoalBars($$renderer, resourceGroup.Resources, resourceGroup.FactionIds);
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> `);
						if (event.progress.length > 1) $$renderer.push(`<!--[0--><p class="svelte-19pdnox">Faction${escape_html(faction.FactionIds.length > 1 ? "s" : "")}: ${escape_html(factions)}</p>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--></div>`);
					}
					$$renderer.push(`<!--]--></div>`);
				} else if (event.resourceProgress.length > 0) {
					$$renderer.push(`<!--[1--><div class="event-progress"><!--[-->`);
					const each_array_3 = ensure_array_like(event.resourceProgress);
					for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
						let resourceGroup = each_array_3[$$index_3];
						$$renderer.push(`<div class="mt-2">`);
						resourceGoalBars($$renderer, resourceGroup.Resources, resourceGroup.FactionIds);
						$$renderer.push(`<!----> `);
						if (event.resourceProgress.length > 1) $$renderer.push(`<!--[0--><p class="svelte-19pdnox">Faction${escape_html(resourceGroup.FactionIds.length > 1 ? "s" : "")}: ${escape_html(formatFactionList(resourceGroup.FactionIds))}</p>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--></div>`);
					}
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (event.progressHistory.length > 0) {
				$$renderer.push("<!--[0-->");
				const progressHistoryCount = event.progressHistory.length;
				$$renderer.push(`<div class="event-progress-history"><details><summary>Progress History (${escape_html(progressHistoryCount.toLocaleString())})</summary> <ol class="ml-6 list-decimal"><!--[-->`);
				const each_array_4 = ensure_array_like(event.progressHistory);
				for (let $$index_5 = 0, $$length = each_array_4.length; $$index_5 < $$length; $$index_5++) {
					let history = each_array_4[$$index_5];
					$$renderer.push(`<li><!--[-->`);
					const each_array_5 = ensure_array_like(history.progress);
					for (let $$index_4 = 0, $$length = each_array_5.length; $$index_4 < $$length; $$index_4++) {
						let faction = each_array_5[$$index_4];
						const current = faction?.Current ?? 2;
						const goal = faction?.Goal ?? 100;
						const percent = rawPercent(current, goal);
						const factions = formatFactionList(faction.FactionIds);
						const resourceGroup = findMatchingResourceGroup(history.resourceProgress, faction.FactionIds);
						$$renderer.push(`<p class="svelte-19pdnox">${escape_html(current.toLocaleString())} / ${escape_html(goal.toLocaleString())}
										${escape_html(percent)}%</p> `);
						Progress($$renderer, {
							value: clampPercent(current, goal),
							class: "w-75"
						});
						$$renderer.push(`<!----> `);
						if (resourceGroup && resourceGroup.Resources.length > 0) {
							$$renderer.push("<!--[0-->");
							resourceGoalSummary($$renderer, resourceGroup.Resources);
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> `);
						if (history.progress.length > 1) $$renderer.push(`<!--[0--><p class="svelte-19pdnox">Faction${escape_html(faction.FactionIds.length > 1 ? "s" : "")}: ${escape_html(factions)}</p>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]-->`);
					}
					$$renderer.push(`<!--]--> <span class="text-yellow-900">${escape_html(timeAgo(new Date(history.date)))} (${escape_html(formatDate(new Date(history.date)))})</span></li>`);
				}
				$$renderer.push(`<!--]--></ol></details></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (event.completeTime !== null) {
				$$renderer.push("<!--[0-->");
				const duration = (event.completeTime.getTime() - event.startTime.getTime()) / 1e3;
				$$renderer.push(`<div class="event-completed">`);
				if (event.completedFactions.length > 0) {
					$$renderer.push("<!--[0-->");
					const factions = event.completedFactions.map((id) => factionNames[id]).join(", ");
					$$renderer.push(`<p class="text-green-500 svelte-19pdnox">Winning Faction${escape_html(event.completedFactions.length > 1 ? "s" : "")}: ${escape_html(factions)}</p>`);
				} else $$renderer.push(`<!--[-1--><p class="text-yellow-900 svelte-19pdnox">No winning factions... :(</p>`);
				$$renderer.push(`<!--]--> <p class="svelte-19pdnox"><span class="text-green-500">Completed ${escape_html(timeAgo(event.completeTime))} and lasted ${escape_html(formatDuration(duration))} (${escape_html(formatDate(event.completeTime))})</span></p> `);
				if (event.resourceProgress.length > 0) {
					$$renderer.push(`<!--[0--><!--[-->`);
					const each_array_6 = ensure_array_like(event.resourceProgress);
					for (let $$index_6 = 0, $$length = each_array_6.length; $$index_6 < $$length; $$index_6++) {
						let resourceGroup = each_array_6[$$index_6];
						const prefix = event.resourceProgress.length > 1 ? `Final (${formatFactionList(resourceGroup.FactionIds)})` : "Final";
						resourceGoalSummary($$renderer, resourceGroup.Resources, prefix);
					}
					$$renderer.push(`<!--]-->`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (event.logs && event.logs.length > 0) {
				$$renderer.push(`<!--[0--><div class="event-coin-logs mt-1"><details><summary class="text-sm">Coin Activity (${escape_html(event.logs.length.toLocaleString())})</summary> <ul class="mt-1 ml-6 list-disc text-sm text-muted-foreground"><!--[-->`);
				const each_array_7 = ensure_array_like(event.logs);
				for (let idx = 0, $$length = each_array_7.length; idx < $$length; idx++) {
					let log = each_array_7[idx];
					$$renderer.push(`<li><span class="text-foreground">${escape_html(describeWorldEventItemLog(log))}</span> <span class="text-xs">— ${escape_html(timeAgo(new Date(log.time)))} (${escape_html(formatDate(new Date(log.time)))})</span></li>`);
				}
				$$renderer.push(`<!--]--></ul></details></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		}
		function missionCard($$renderer, id, heading, items, emptyMessage) {
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					id,
					class: "my-4",
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<h2 class="mt-0!"><a${attr("href", `#${stringify(id)}`)}>${escape_html(heading)} (${escape_html(items.length.toLocaleString())})</a></h2> `);
									if (items.length === 0) $$renderer.push(`<!--[0--><p class="my-0 text-muted-foreground svelte-19pdnox">${escape_html(emptyMessage)}</p>`);
									else {
										$$renderer.push(`<!--[-1--><!--[-->`);
										const each_array_8 = ensure_array_like(items);
										for (let $$index_8 = 0, $$length = each_array_8.length; $$index_8 < $$length; $$index_8++) eventEntry($$renderer, each_array_8[$$index_8]);
										$$renderer.push(`<!--]-->`);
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
		}
		$$renderer.push(`<h1>${escape_html(title())}</h1> `);
		if (events().length === 0) $$renderer.push(`<!--[0--><p class="text-muted-foreground">No world map missions recorded yet.</p>`);
		else {
			$$renderer.push(`<!--[-1--><p>Displays world map missions and their status. There are ${escape_html(events().length)} missions; grouped by active
		war goals, active missions, and completed missions, ordered by newest completion time, then newest
		start time. `);
			if (updatedAt()) $$renderer.push(`<!--[0--><br/> Updated ${escape_html(timeAgo(updatedAt()))} (${escape_html(formatDate(updatedAt()))}).`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p> `);
			if (hasTerritoryResources()) {
				$$renderer.push(`<!--[0--><div class="my-4 flex flex-wrap items-center gap-3">`);
				Button($$renderer, {
					variant: showTerritoryResources() ? "default" : "outline",
					size: "sm",
					onclick: toggleTerritoryResources,
					children: ($$renderer) => {
						$$renderer.push(`<!---->Territory Resource Breakdown`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				if (showTerritoryResources() && territoryUpdatedAt()) $$renderer.push(`<!--[0--><span class="text-xs text-muted-foreground">Territory ownership updated ${escape_html(timeAgo(territoryUpdatedAt()))} (${escape_html(formatDate(territoryUpdatedAt()))})</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			missionCard($$renderer, "active-war-goals", "Active War Goals", activeWarGoals(), "No active war goals.");
			$$renderer.push(`<!----> `);
			if (showTerritoryResources() && hasTerritoryResources()) {
				$$renderer.push("<!--[0-->");
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						id: "territory-resources",
						class: "my-4",
						children: ($$renderer) => {
							if (Card_content) {
								$$renderer.push("<!--[-->");
								Card_content($$renderer, {
									children: ($$renderer) => {
										$$renderer.push(`<h2 class="mt-0!"><a href="#territory-resources">Resources from Territory Ownership</a></h2> <p class="mt-1 mb-3 text-sm text-muted-foreground">Current resources granted by controlled territories on the world map, separate from
					mission rewards. `);
										if (territoryUpdatedAt()) $$renderer.push(`<!--[0-->Territory ownership updated ${escape_html(timeAgo(territoryUpdatedAt()))} (${escape_html(formatDate(territoryUpdatedAt()))}).`);
										else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--></p> <div class="overflow-x-auto">`);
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
																					class: "px-2",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->Faction`);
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
																					class: "px-2 text-right",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->Territories`);
																					},
																					$$slots: { default: true }
																				});
																				$$renderer.push("<!--]-->");
																			} else {
																				$$renderer.push("<!--[!-->");
																				$$renderer.push("<!--]-->");
																			}
																			$$renderer.push(` <!--[-->`);
																			const each_array_9 = ensure_array_like(WORLD_MAP_RESOURCES);
																			for (let $$index_9 = 0, $$length = each_array_9.length; $$index_9 < $$length; $$index_9++) {
																				let resource = each_array_9[$$index_9];
																				if (Table_head) {
																					$$renderer.push("<!--[-->");
																					Table_head($$renderer, {
																						class: "px-2 text-right",
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->${escape_html(formatWorldMapResourceName(resource))}`);
																						},
																						$$slots: { default: true }
																					});
																					$$renderer.push("<!--]-->");
																				} else {
																					$$renderer.push("<!--[!-->");
																					$$renderer.push("<!--]-->");
																				}
																			}
																			$$renderer.push(`<!--]--> `);
																			if (Table_head) {
																				$$renderer.push("<!--[-->");
																				Table_head($$renderer, {
																					class: "px-2 text-right",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->Total`);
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
																const each_array_10 = ensure_array_like(territoryFactionGroups());
																for (let $$index_13 = 0, $$length = each_array_10.length; $$index_13 < $$length; $$index_13++) {
																	let group = each_array_10[$$index_13];
																	$$renderer.push(`<!--[-->`);
																	const each_array_11 = ensure_array_like(group.factions);
																	for (let $$index_11 = 0, $$length = each_array_11.length; $$index_11 < $$length; $$index_11++) {
																		let faction = each_array_11[$$index_11];
																		if (Table_row) {
																			$$renderer.push("<!--[-->");
																			Table_row($$renderer, {
																				children: ($$renderer) => {
																					if (Table_cell) {
																						$$renderer.push("<!--[-->");
																						Table_cell($$renderer, {
																							class: "px-2",
																							children: ($$renderer) => {
																								$$renderer.push(`<span${attr_class(clsx(factionTextClasses[faction.factionId] ?? ""), "svelte-19pdnox")}>${escape_html(factionNames[faction.factionId] ?? `Faction ${faction.factionId}`)}</span>`);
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
																							class: "px-2 text-right font-mono",
																							children: ($$renderer) => {
																								$$renderer.push(`<!---->${escape_html(faction.territoryCount.toLocaleString())}`);
																							},
																							$$slots: { default: true }
																						});
																						$$renderer.push("<!--]-->");
																					} else {
																						$$renderer.push("<!--[!-->");
																						$$renderer.push("<!--]-->");
																					}
																					$$renderer.push(` <!--[-->`);
																					const each_array_12 = ensure_array_like(WORLD_MAP_RESOURCES);
																					for (let $$index_10 = 0, $$length = each_array_12.length; $$index_10 < $$length; $$index_10++) {
																						let resource = each_array_12[$$index_10];
																						if (Table_cell) {
																							$$renderer.push("<!--[-->");
																							Table_cell($$renderer, {
																								class: "px-2 text-right font-mono",
																								children: ($$renderer) => {
																									$$renderer.push(`<!---->${escape_html(faction.resources[resource].toLocaleString())}`);
																								},
																								$$slots: { default: true }
																							});
																							$$renderer.push("<!--]-->");
																						} else {
																							$$renderer.push("<!--[!-->");
																							$$renderer.push("<!--]-->");
																						}
																					}
																					$$renderer.push(`<!--]--> `);
																					if (Table_cell) {
																						$$renderer.push("<!--[-->");
																						Table_cell($$renderer, {
																							class: "px-2 text-right font-mono font-semibold",
																							children: ($$renderer) => {
																								$$renderer.push(`<!---->${escape_html(faction.totalResources.toLocaleString())}`);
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
																	$$renderer.push(`<!--]--> `);
																	if (group.subtotal) {
																		$$renderer.push("<!--[0-->");
																		if (Table_row) {
																			$$renderer.push("<!--[-->");
																			Table_row($$renderer, {
																				class: "bg-muted/30 font-semibold",
																				children: ($$renderer) => {
																					if (Table_cell) {
																						$$renderer.push("<!--[-->");
																						Table_cell($$renderer, {
																							class: "px-2",
																							children: ($$renderer) => {
																								$$renderer.push(`<!---->Alliance Subtotal`);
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
																							class: "px-2 text-right font-mono",
																							children: ($$renderer) => {
																								$$renderer.push(`<!---->${escape_html(group.subtotal.territoryCount.toLocaleString())}`);
																							},
																							$$slots: { default: true }
																						});
																						$$renderer.push("<!--]-->");
																					} else {
																						$$renderer.push("<!--[!-->");
																						$$renderer.push("<!--]-->");
																					}
																					$$renderer.push(` <!--[-->`);
																					const each_array_13 = ensure_array_like(WORLD_MAP_RESOURCES);
																					for (let $$index_12 = 0, $$length = each_array_13.length; $$index_12 < $$length; $$index_12++) {
																						let resource = each_array_13[$$index_12];
																						if (Table_cell) {
																							$$renderer.push("<!--[-->");
																							Table_cell($$renderer, {
																								class: "px-2 text-right font-mono",
																								children: ($$renderer) => {
																									$$renderer.push(`<!---->${escape_html(group.subtotal.resources[resource].toLocaleString())}`);
																								},
																								$$slots: { default: true }
																							});
																							$$renderer.push("<!--]-->");
																						} else {
																							$$renderer.push("<!--[!-->");
																							$$renderer.push("<!--]-->");
																						}
																					}
																					$$renderer.push(`<!--]--> `);
																					if (Table_cell) {
																						$$renderer.push("<!--[-->");
																						Table_cell($$renderer, {
																							class: "px-2 text-right font-mono",
																							children: ($$renderer) => {
																								$$renderer.push(`<!---->${escape_html(group.subtotal.totalResources.toLocaleString())}`);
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
																$$renderer.push(`<!--]--> `);
																if (Table_row) {
																	$$renderer.push("<!--[-->");
																	Table_row($$renderer, {
																		class: "border-t-2 font-semibold",
																		children: ($$renderer) => {
																			if (Table_cell) {
																				$$renderer.push("<!--[-->");
																				Table_cell($$renderer, {
																					class: "px-2",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->Map Total`);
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
																					class: "px-2 text-right font-mono",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(territoryResources().totalTerritories.toLocaleString())}`);
																					},
																					$$slots: { default: true }
																				});
																				$$renderer.push("<!--]-->");
																			} else {
																				$$renderer.push("<!--[!-->");
																				$$renderer.push("<!--]-->");
																			}
																			$$renderer.push(` <!--[-->`);
																			const each_array_14 = ensure_array_like(WORLD_MAP_RESOURCES);
																			for (let $$index_14 = 0, $$length = each_array_14.length; $$index_14 < $$length; $$index_14++) {
																				let resource = each_array_14[$$index_14];
																				if (Table_cell) {
																					$$renderer.push("<!--[-->");
																					Table_cell($$renderer, {
																						class: "px-2 text-right font-mono",
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->${escape_html(territoryResources().totalByResource[resource].toLocaleString())}`);
																						},
																						$$slots: { default: true }
																					});
																					$$renderer.push("<!--]-->");
																				} else {
																					$$renderer.push("<!--[!-->");
																					$$renderer.push("<!--]-->");
																				}
																			}
																			$$renderer.push(`<!--]--> `);
																			if (Table_cell) {
																				$$renderer.push("<!--[-->");
																				Table_cell($$renderer, {
																					class: "px-2 text-right font-mono",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(territoryResources().totalResources.toLocaleString())}`);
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
			$$renderer.push(`<!--]--> `);
			missionCard($$renderer, "active-missions", "Active Missions", activeMissions(), "No active missions.");
			$$renderer.push(`<!----> `);
			missionCard($$renderer, "completed-missions", "Completed Missions", completedMissions(), "No completed missions.");
			$$renderer.push(`<!---->`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map