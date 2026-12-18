import { f as escape_html, i as derived, k as ensure_array_like, E as attr_class, c as clsx$1 } from './index.js-kKVsl7iS.js';
import { p as page, g as goto } from './state-BhvdH_mg.js';
import { b as factionNames, f as formatDate, t as timeAgo } from './shared2-BSN17v0I.js';
import { c as cn } from './utils2-D48yj1HQ.js';
import { C as Card, a as Card_content } from './card-CKyXKv4V.js';
import { R as Root, S as Select_trigger, a as Select_content, d as Select_item } from './select-bBfGrtp_.js';
import { L as Label } from './label-DyUoMQpa.js';
import { P as Progress } from './progress-DZPxOQrU.js';
import { s as slug } from './slug-DXGOF2_Z.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/routes/(game-data)/world-map-battles/[[id]]/+page.svelte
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
		let perspectiveOptions = factionNames.slice(1).map((name) => ({
			value: slug(name),
			label: name
		}));
		let getPerspectiveValueFromUrl = () => perspectiveOptions.find((item) => item.value === page.url.searchParams.get("faction"))?.value ?? perspectiveOptions[0].value;
		let selectedPerspectiveValue = getPerspectiveValueFromUrl();
		let selectedPerspectiveLabel = derived(() => perspectiveOptions.find((option) => option.value === selectedPerspectiveValue)?.label ?? perspectiveOptions[0].label);
		let selectedPerspectiveFactionId = derived(() => factionNames.indexOf(selectedPerspectiveLabel()));
		function onPerspectiveValueChange(value) {
			const newSearchParams = new URLSearchParams(page.url.searchParams);
			newSearchParams.set("faction", value);
			goto(`?${newSearchParams.toString()}`);
		}
		let conflictsFiltered = derived(() => {
			let factionTerritoryIds = conflicts().filter((item) => item.factionId === selectedPerspectiveFactionId()).map((item) => item.territoryId);
			return conflicts().filter((item) => factionTerritoryIds.includes(item.territoryId)).sort((a, b) => {
				if (a.factionId === selectedPerspectiveFactionId() && b.factionId !== selectedPerspectiveFactionId()) return -1;
				if (a.factionId !== selectedPerspectiveFactionId() && b.factionId === selectedPerspectiveFactionId()) return 1;
				let aProgress = getProgress(a);
				let bProgress = getProgress(b);
				if (aProgress > bProgress) return -1;
				if (aProgress < bProgress) return 1;
				return 0;
			});
		});
		let uniqueTerritoryIdsFiltered = derived(() => [...new Set(conflictsFiltered().map((item) => item.territoryId))]);
		let attacksCount = derived(() => conflictsFiltered().filter((item) => !item.isDefender && item.factionId === selectedPerspectiveFactionId()).length);
		let defensesCount = derived(() => conflictsFiltered().filter((item) => item.isDefender && item.factionId === selectedPerspectiveFactionId()).length);
		function getConflictsByTerritoryId(territoryId) {
			return conflictsFiltered().filter((item) => item.territoryId === territoryId);
		}
		function getTerritoryNameById(territoryId) {
			return data.worldLocations.find((item) => item.Id === territoryId)?.Name ?? `Territory #${territoryId}`;
		}
		function getModifiersByConflictId(conflictId) {
			return data.conflictModifiers.results.filter((item) => item.conflictId === conflictId);
		}
		function territoryHasFactionConflict(territoryId, factionId) {
			return conflicts().some((item) => item.territoryId === territoryId && item.factionId === factionId);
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
		function getProgress(item) {
			return item.efforts / (item.goal + item.additionalGoal);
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
			$$renderer.push(`<span${attr_class(clsx$1(factionIdAndStyleClass[factionId] ?? ""), "svelte-2yqjqv")}>${escape_html(factionNames[factionId] ?? `Faction #${factionId}`)}</span>`);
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
				$$renderer.push(`<!----> at ${escape_html(territoryName)}.`);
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
				$$renderer.push("<!--[6-->");
				$$renderer.push(`Contest between `);
				factionBadge($$renderer, log.factionId);
				$$renderer.push(`<!----> and `);
				factionBadge($$renderer, log.targetFactionId);
				$$renderer.push(`<!----> at ${escape_html(territoryName)} was removed because attacker was no longer adjacent to it. Efforts from both sides were moved to new contest.`);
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
									$$renderer.push(`<h3 class="mt-0!">${escape_html(attacksCount())} Attacks, ${escape_html(defensesCount())} Defenses</h3> <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 svelte-2yqjqv"><!--[-->`);
									const each_array_1 = ensure_array_like(uniqueTerritoryIdsFiltered());
									for (let $$index_3 = 0, $$length = each_array_1.length; $$index_3 < $$length; $$index_3++) {
										let territoryId = each_array_1[$$index_3];
										if (territoryHasFactionConflict(territoryId, selectedPerspectiveFactionId())) {
											$$renderer.push("<!--[0-->");
											$$renderer.push(`<div class="mb-4 text-center"><h2 class="svelte-2yqjqv">${escape_html(getTerritoryNameById(territoryId))}</h2> <!--[-->`);
											const each_array_2 = ensure_array_like(getConflictsByTerritoryId(territoryId));
											for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
												let conflict = each_array_2[$$index_2];
												const totalGoal = conflict.goal + conflict.additionalGoal;
												const progress = conflict.efforts / totalGoal;
												const attackerDefenderText = conflict.isDefender ? "Defender" : "Attacker";
												const additionalGoalText = conflict.additionalGoal > 0 ? ` (+${conflict.additionalGoal.toLocaleString()})` : "";
												const modifiers = getModifiersByConflictId(conflict.id);
												$$renderer.push(`<p class="svelte-2yqjqv">${escape_html(attackerDefenderText)}: <span${attr_class(clsx$1(factionIdAndStyleClass[conflict.factionId]), "svelte-2yqjqv")}>${escape_html(factionNames[conflict.factionId])}</span> ${escape_html(printLeaderDiamonds(conflict.leadersDeployedCount))}</p> `);
												Progress($$renderer, {
													class: cn(`${factionIdAndStyleClass[conflict.factionId]} mx-auto w-[300px]`),
													value: progress * 100 || 2
												});
												$$renderer.push(`<!----> <p class="svelte-2yqjqv">Effort: ${escape_html(conflict.efforts.toLocaleString())} / ${escape_html(totalGoal.toLocaleString())}${escape_html(additionalGoalText)} <span>${escape_html(Math.floor(progress * 100).toFixed(0))}%</span></p> `);
												if (modifiers.length) {
													$$renderer.push("<!--[0-->");
													const modifiersSum = sumModifierAmounts(modifiers.map((item) => item.amount));
													if (modifiersSum != 0) {
														$$renderer.push("<!--[0-->");
														$$renderer.push(`<p class="svelte-2yqjqv">${escape_html(formatPercentChange(modifiersSum))} Effort</p>`);
													} else $$renderer.push("<!--[-1-->");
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
												if (!conflict.isDefender) {
													$$renderer.push("<!--[0-->");
													$$renderer.push(`<div class="mt-2"></div>`);
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]-->`);
											}
											$$renderer.push(`<!--]--></div>`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]-->`);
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
									const each_array_4 = ensure_array_like(data.conflictLogs.results.filter((item) => item.factionId === selectedPerspectiveFactionId()));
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
//# sourceMappingURL=_page.svelte-DQ-OlsZx.js.map
