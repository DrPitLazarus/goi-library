import { At as clsx, a as derived, s as ensure_array_like, t as attr_class, zt as escape_html } from "../../../../../chunks/server2.js";
import { t as page } from "../../../../../chunks/state.js";
import { i as formatDate, l as timeAgo, r as factionNames } from "../../../../../chunks/shared2.js";
import { t as slug } from "../../../../../chunks/slug.js";
import { t as cn } from "../../../../../chunks/utils.js";
import { n as goto } from "../../../../../chunks/navigation.js";
import { a as Card, i as Card_content } from "../../../../../chunks/card.js";
import { i as Select_item, n as Select_trigger, r as Select_content, t as Root } from "../../../../../chunks/select.js";
import { t as Label } from "../../../../../chunks/label.js";
import { t as Progress } from "../../../../../chunks/progress.js";
// src/lib/world-map-battles.ts
function getConflictProgress(item) {
	const totalGoal = item.goal + item.additionalGoal;
	return totalGoal > 0 ? item.efforts / totalGoal : 0;
}
/**
* Filter and sort territory conflicts for either the "all" perspective
* (factionId === null) or a single faction perspective.
*
* Returns:
* - territoryIds: unique territory IDs ordered by highest relevant progress descending
* - byTerritory: map of territoryId -> sorted conflict rows for that territory
* - attacksCount / defensesCount: counts for the selected perspective
*/
function buildBattlePerspectiveView(conflicts, selectedFactionId) {
	const isAll = selectedFactionId === null;
	const relevantTerritoryIds = isAll ? new Set(conflicts.map((item) => item.territoryId)) : new Set(conflicts.filter((item) => item.factionId === selectedFactionId).map((item) => item.territoryId));
	const byTerritory = /* @__PURE__ */ new Map();
	for (const item of conflicts) {
		if (!relevantTerritoryIds.has(item.territoryId)) continue;
		const list = byTerritory.get(item.territoryId);
		if (list) list.push(item);
		else byTerritory.set(item.territoryId, [item]);
	}
	const territoryScore = /* @__PURE__ */ new Map();
	for (const [territoryId, list] of byTerritory) if (isAll) {
		list.sort((a, b) => {
			if (a.isDefender !== b.isDefender) return a.isDefender ? 1 : -1;
			const progDiff = getConflictProgress(b) - getConflictProgress(a);
			if (progDiff !== 0) return progDiff;
			return a.id - b.id;
		});
		const maxProgress = Math.max(...list.map(getConflictProgress));
		territoryScore.set(territoryId, maxProgress);
	} else {
		list.sort((a, b) => {
			const aSelected = a.factionId === selectedFactionId;
			if (aSelected !== (b.factionId === selectedFactionId)) return aSelected ? -1 : 1;
			const progDiff = getConflictProgress(b) - getConflictProgress(a);
			if (progDiff !== 0) return progDiff;
			return a.id - b.id;
		});
		const factionRows = list.filter((item) => item.factionId === selectedFactionId);
		const maxFactionProgress = Math.max(...factionRows.map(getConflictProgress));
		territoryScore.set(territoryId, maxFactionProgress);
	}
	const territoryIds = [...byTerritory.keys()].sort((a, b) => {
		const scoreDiff = (territoryScore.get(b) ?? 0) - (territoryScore.get(a) ?? 0);
		if (scoreDiff !== 0) return scoreDiff;
		return a - b;
	});
	let attacksCount = 0;
	let defensesCount = 0;
	for (const list of byTerritory.values()) for (const item of list) {
		if (!isAll && item.factionId !== selectedFactionId) continue;
		if (item.isDefender) defensesCount += 1;
		else attacksCount += 1;
	}
	return {
		territoryIds,
		byTerritory,
		attacksCount,
		defensesCount
	};
}
var LOG_PAIR_GROUP = {
	StartAttack: {
		group: "start",
		priority: 2
	},
	StartExtraAttack: {
		group: "start",
		priority: 2
	},
	StartDefend: {
		group: "start",
		priority: 1
	},
	GainedControl: {
		group: "conquer",
		priority: 2
	},
	LostControl: {
		group: "conquer",
		priority: 1
	},
	SuccessDefend: {
		group: "defend",
		priority: 2
	},
	FailAttack: {
		group: "defend",
		priority: 1
	},
	Confiscated: {
		group: "confiscated",
		priority: 1
	}
};
function getLogTimeKey(time) {
	if (time instanceof Date) return String(time.getTime());
	const parsed = Date.parse(time);
	return Number.isNaN(parsed) ? String(time) : String(parsed);
}
/**
* Filter conflict event logs for the active perspective.
* - Single faction: returns logs belonging to that faction.
* - All perspective: deduplicates mirrored attacker/defender log pairs recorded
*   for the same territory, timestamp, and faction pair, keeping the primary event.
*/
function filterConflictLogsForPerspective(logs, selectedFactionId) {
	if (selectedFactionId !== null) return logs.filter((item) => item.factionId === selectedFactionId);
	const chosenByKey = /* @__PURE__ */ new Map();
	for (let i = 0; i < logs.length; i++) {
		const log = logs[i];
		const pairMeta = LOG_PAIR_GROUP[log.type];
		if (!pairMeta) {
			chosenByKey.set(`unique:${i}`, {
				index: i,
				priority: 0,
				log
			});
			continue;
		}
		const fMin = Math.min(log.factionId, log.targetFactionId);
		const fMax = Math.max(log.factionId, log.targetFactionId);
		const key = `${getLogTimeKey(log.time)}:${log.territoryId}:${fMin}:${fMax}:${pairMeta.group}`;
		const existing = chosenByKey.get(key);
		if (!existing) chosenByKey.set(key, {
			index: i,
			priority: pairMeta.priority,
			log
		});
		else if (pairMeta.priority > existing.priority) chosenByKey.set(key, {
			index: existing.index,
			priority: pairMeta.priority,
			log
		});
	}
	return [...chosenByKey.values()].sort((a, b) => a.index - b.index).map((entry) => entry.log);
}
// src/routes/(game-data)/world-map-battles/[[id]]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let title = derived(() => page.data.title);
		let conflicts = derived(() => data.conflicts.results);
		let createdAt = derived(() => data.conflicts.results[0].createdAt);
		let factionIdAndStyleClass = [
			"",
			"font-semibold text-fjord [&>*]:bg-fjord",
			"font-semibold text-anglea [&>*]:bg-anglea",
			"font-semibold text-chaladon [&>*]:bg-chaladon",
			"font-semibold text-merchant [&>*]:bg-merchant",
			"font-semibold text-arashi [&>*]:bg-arashi",
			"font-semibold text-yesha [&>*]:bg-yesha"
		];
		let perspectiveOptions = [{
			value: "all",
			label: "All"
		}, ...factionNames.slice(1).map((name) => ({
			value: slug(name),
			label: name
		}))];
		let getPerspectiveValueFromUrl = () => perspectiveOptions.find((item) => item.value === page.url.searchParams.get("faction"))?.value ?? perspectiveOptions[0].value;
		let selectedPerspectiveValue = getPerspectiveValueFromUrl();
		let selectedPerspectiveLabel = derived(() => perspectiveOptions.find((option) => option.value === selectedPerspectiveValue)?.label ?? perspectiveOptions[0].label);
		let isAllPerspective = derived(() => selectedPerspectiveValue === "all");
		let selectedPerspectiveFactionId = derived(() => isAllPerspective() ? null : factionNames.indexOf(selectedPerspectiveLabel()));
		function onPerspectiveValueChange(value) {
			const newSearchParams = new URLSearchParams(page.url.search);
			newSearchParams.set("faction", value);
			goto(`?${newSearchParams.toString()}`);
		}
		let battleView = derived(() => buildBattlePerspectiveView(conflicts(), selectedPerspectiveFactionId()));
		let uniqueTerritoryIdsFiltered = derived(() => battleView().territoryIds);
		let attacksCount = derived(() => battleView().attacksCount);
		let defensesCount = derived(() => battleView().defensesCount);
		let conflictLogsFiltered = derived(() => filterConflictLogsForPerspective(data.conflictLogs.results, selectedPerspectiveFactionId()));
		function getConflictsByTerritoryId(territoryId) {
			return battleView().byTerritory.get(territoryId) ?? [];
		}
		function getTerritoryNameById(territoryId) {
			return data.worldLocations.find((item) => item.Id === territoryId)?.Name ?? `Territory #${territoryId}`;
		}
		function getModifiersByConflictId(conflictId) {
			return data.conflictModifiers.results.filter((item) => item.conflictId === conflictId);
		}
		function getConflictLogTitle(conflictLog) {
			const territoryName = getTerritoryNameById(conflictLog.territoryId);
			switch (conflictLog.type) {
				case "StartAttack":
				case "StartExtraAttack": return `${territoryName} Attack Opened`;
				case "StartDefend": return `${territoryName} Defense Opened`;
				case "GainedControl": return `${territoryName} Won!`;
				case "LostControl": return `${territoryName} Lost...`;
				case "SuccessDefend": return `${territoryName} Defended!`;
				case "FailAttack": return `${territoryName} Attack Failed...`;
				case "Confiscated": return `${territoryName} Contest Canceled!`;
				default: return territoryName;
			}
		}
		function printLeaderDiamonds(leaderCount) {
			return leaderCount > 1 ? "✦".repeat(leaderCount - 1) : "";
		}
		function sumModifierAmounts(amounts) {
			let result = amounts.reduce((total, value) => total + value, 0);
			return Number(result.toFixed(2));
		}
		function formatPercentChange(percent, toFixed = 0) {
			let percentString = (percent * 100).toFixed(toFixed);
			return percent > 0 ? `+${percentString}%` : `${percentString}%`;
		}
		function factionBadge($$renderer, factionId) {
			$$renderer.push(`<span${attr_class(clsx(factionIdAndStyleClass[factionId] ?? ""), "svelte-2yqjqv")}>${escape_html(factionNames[factionId] ?? `Faction #${factionId}`)}</span>`);
		}
		function conflictLogMessage($$renderer, log) {
			const territoryName = getTerritoryNameById(log.territoryId);
			if (log.type === "StartAttack" || log.type === "StartExtraAttack") {
				$$renderer.push("<!--[0-->");
				factionBadge($$renderer, log.factionId);
				$$renderer.push(`<!----> has begun attacking `);
				factionBadge($$renderer, log.targetFactionId);
				$$renderer.push(`<!----> at ${escape_html(territoryName)}.`);
			} else if (log.type === "StartDefend") {
				$$renderer.push("<!--[1-->");
				factionBadge($$renderer, log.factionId);
				$$renderer.push(`<!----> has begun defending against `);
				factionBadge($$renderer, log.targetFactionId);
				$$renderer.push(`<!----> at ${escape_html(territoryName)}.`);
			} else if (log.type === "GainedControl") {
				$$renderer.push("<!--[2-->");
				factionBadge($$renderer, log.factionId);
				$$renderer.push(`<!----> has conquered `);
				factionBadge($$renderer, log.targetFactionId);
				$$renderer.push(`<!----> at
		${escape_html(territoryName)}.`);
			} else if (log.type === "LostControl") {
				$$renderer.push("<!--[3-->");
				factionBadge($$renderer, log.factionId);
				$$renderer.push(`<!----> has lost control of ${escape_html(territoryName)} to `);
				factionBadge($$renderer, log.targetFactionId);
				$$renderer.push(`<!---->.`);
			} else if (log.type === "SuccessDefend") {
				$$renderer.push("<!--[4-->");
				factionBadge($$renderer, log.factionId);
				$$renderer.push(`<!----> has successfully defended ${escape_html(territoryName)} against `);
				factionBadge($$renderer, log.targetFactionId);
				$$renderer.push(`<!---->.`);
			} else if (log.type === "FailAttack") {
				$$renderer.push("<!--[5-->");
				factionBadge($$renderer, log.factionId);
				$$renderer.push(`<!----> has failed in its attack on `);
				factionBadge($$renderer, log.targetFactionId);
				$$renderer.push(`<!----> at ${escape_html(territoryName)}.`);
			} else if (log.type === "Confiscated") {
				$$renderer.push(`<!--[6-->Contest between `);
				factionBadge($$renderer, log.factionId);
				$$renderer.push(`<!----> and `);
				factionBadge($$renderer, log.targetFactionId);
				$$renderer.push(`<!----> at ${escape_html(territoryName)} was removed because attacker was no longer adjacent to it. Efforts from both
		sides were moved to new contest.`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(title())}</h1> <p>Displays current battles on the world map and recent events. <br/> <strong>ID</strong>: ${escape_html(data.submissionId.toLocaleString())}. <strong>Date</strong>: ${escape_html(formatDate(createdAt()))} (${escape_html(timeAgo(createdAt()))})</p> `);
			Label($$renderer, {
				for: "faction-perspective",
				children: ($$renderer) => {
					$$renderer.push(`<!---->Faction Perspective:`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----> `);
			if (Root) {
				$$renderer.push("<!--[-->");
				Root($$renderer, {
					type: "single",
					name: "perspective",
					onValueChange: onPerspectiveValueChange,
					get value() {
						return selectedPerspectiveValue;
					},
					set value($$value) {
						selectedPerspectiveValue = $$value;
						$$settled = false;
					},
					children: ($$renderer) => {
						if (Select_trigger) {
							$$renderer.push("<!--[-->");
							Select_trigger($$renderer, {
								class: "w-[250px]",
								id: "faction-perspective",
								children: ($$renderer) => {
									$$renderer.push(`<!---->${escape_html(selectedPerspectiveLabel())}`);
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
									$$renderer.push(`<!--[-->`);
									const each_array = ensure_array_like(perspectiveOptions);
									for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
										let option = each_array[$$index];
										if (Select_item) {
											$$renderer.push("<!--[-->");
											Select_item($$renderer, {
												value: option.value,
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(option.label)}`);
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
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					class: "my-4",
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<h3 class="mt-0!">`);
									if (isAllPerspective()) $$renderer.push(`<!--[0-->${escape_html(uniqueTerritoryIdsFiltered().length)}
				${escape_html(uniqueTerritoryIdsFiltered().length === 1 ? "Battle" : "Battles")}`);
									else $$renderer.push(`<!--[-1-->${escape_html(attacksCount())} Attacks, ${escape_html(defensesCount())} Defenses`);
									$$renderer.push(`<!--]--></h3> <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 svelte-2yqjqv"><!--[-->`);
									const each_array_1 = ensure_array_like(uniqueTerritoryIdsFiltered());
									for (let $$index_3 = 0, $$length = each_array_1.length; $$index_3 < $$length; $$index_3++) {
										let territoryId = each_array_1[$$index_3];
										$$renderer.push(`<div class="mb-4 text-center"><h2 class="svelte-2yqjqv">${escape_html(getTerritoryNameById(territoryId))}</h2> <!--[-->`);
										const each_array_2 = ensure_array_like(getConflictsByTerritoryId(territoryId));
										for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
											let conflict = each_array_2[$$index_2];
											const totalGoal = conflict.goal + conflict.additionalGoal;
											const progress = getConflictProgress(conflict);
											const attackerDefenderText = conflict.isDefender ? "Defender" : "Attacker";
											const additionalGoalText = conflict.additionalGoal > 0 ? ` (+${conflict.additionalGoal.toLocaleString()})` : "";
											const modifiers = getModifiersByConflictId(conflict.id);
											$$renderer.push(`<p class="svelte-2yqjqv">${escape_html(attackerDefenderText)}: <span${attr_class(clsx(factionIdAndStyleClass[conflict.factionId]), "svelte-2yqjqv")}>${escape_html(factionNames[conflict.factionId])}</span> ${escape_html(printLeaderDiamonds(conflict.leadersDeployedCount))}</p> `);
											Progress($$renderer, {
												class: cn(`${factionIdAndStyleClass[conflict.factionId]} mx-auto w-[300px]`),
												value: progress * 100 || 2
											});
											$$renderer.push(`<!----> <p class="svelte-2yqjqv">Effort: ${escape_html(conflict.efforts.toLocaleString())} / ${escape_html(totalGoal.toLocaleString())}${escape_html(additionalGoalText)} <span>${escape_html(Math.floor(progress * 100).toFixed(0))}%</span></p> `);
											if (modifiers.length) {
												$$renderer.push("<!--[0-->");
												const modifiersSum = sumModifierAmounts(modifiers.map((item) => item.amount));
												if (modifiersSum != 0) $$renderer.push(`<!--[0--><p class="svelte-2yqjqv">${escape_html(formatPercentChange(modifiersSum))} Effort</p>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> <!--[-->`);
												const each_array_3 = ensure_array_like(modifiers);
												for (let $$index_1 = 0, $$length = each_array_3.length; $$index_1 < $$length; $$index_1++) {
													let modifier = each_array_3[$$index_1];
													$$renderer.push(`<p class="text-yellow-900 svelte-2yqjqv">${escape_html(formatPercentChange(modifier.amount))}
									${escape_html(modifier.modifier)}
									${escape_html(modifier.additionalInfo ?? "")}</p>`);
												}
												$$renderer.push(`<!--]-->`);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]--> `);
											if (!conflict.isDefender) $$renderer.push(`<!--[0--><div class="mt-2"></div>`);
											else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]-->`);
										}
										$$renderer.push(`<!--]--></div>`);
									}
									$$renderer.push(`<!--]--></div>`);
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
			$$renderer.push(`  `);
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					class: "my-4",
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<h2 class="mt-0!" id="event-log"><a href="#event-log">Event Log</a></h2> <!--[-->`);
									const each_array_4 = ensure_array_like(conflictLogsFiltered());
									for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
										let log = each_array_4[$$index_4];
										$$renderer.push(`<div class="event-entry svelte-2yqjqv"><h3 class="svelte-2yqjqv">${escape_html(getConflictLogTitle(log))}</h3> <p class="svelte-2yqjqv">`);
										conflictLogMessage($$renderer, log);
										$$renderer.push(`<!----></p> <p class="svelte-2yqjqv">${escape_html(timeAgo(log.time))} <span class="text-yellow-900">(${escape_html(formatDate(log.time))})</span></p></div>`);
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