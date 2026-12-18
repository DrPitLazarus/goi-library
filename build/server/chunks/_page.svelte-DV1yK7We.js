import { f as escape_html, i as derived, k as ensure_array_like } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { t as timeAgo, f as formatDate, b as factionNames, i as formatDuration } from './shared2-BSN17v0I.js';
import { C as Card, a as Card_content } from './card-CKyXKv4V.js';
import { P as Progress } from './progress-DZPxOQrU.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './utils2-D48yj1HQ.js';
import './create-id-C8wVB6oH.js';

//#region src/routes/(game-data)/world-map-missions/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let title = derived(() => page.data.title);
		let updatedAt = derived(() => data.worldEvents.results[0]?.updatedAt ?? null);
		$$renderer.push(`<h1>${escape_html(title())}</h1> `);
		if (data.worldEvents.results.length === 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="text-muted-foreground">No world map missions recorded yet.</p>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<p>Displays world map missions and their status. There are ${escape_html(data.worldEvents.results.length)} missions;
	ordered by active first, newest completion time, then newest start time. `);
			if (updatedAt()) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<br/> Updated ${escape_html(timeAgo(updatedAt()))} (${escape_html(formatDate(updatedAt()))}).`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p> `);
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					id: "mission-card",
					class: "my-4",
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<!--[-->`);
									const each_array = ensure_array_like(data.worldEvents.results);
									for (let $$index_3 = 0, $$length = each_array.length; $$index_3 < $$length; $$index_3++) {
										let event = each_array[$$index_3];
										const isStarted = event.startTime <= /* @__PURE__ */ new Date();
										const isEnded = event.endTime <= /* @__PURE__ */ new Date();
										const isEventTypeAllianceGoal = event.eventType === "AllianceGoal";
										$$renderer.push(`<div class="event-entry svelte-19pdnox"><h3 class="event-name svelte-19pdnox">${escape_html(isEventTypeAllianceGoal ? `✦ ${event.name}` : `${event.name}`)}</h3> <p class="event-objectives svelte-19pdnox">${escape_html(event.objectives)}`);
										if (!event.objectives.trim().endsWith(".")) {
											$$renderer.push("<!--[0-->");
											$$renderer.push(`.`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--></p> <p class="event-time svelte-19pdnox"><span class="text-yellow-900">Start${escape_html(isStarted ? "ed" : "ing")}
						${escape_html(timeAgo(event.startTime))}, End${escape_html(isEnded ? "ed" : "s")}
						${escape_html(timeAgo(event.endTime))} (${escape_html(formatDate(event.startTime))} to ${escape_html(formatDate(event.endTime))})
						ID: ${escape_html(event.id.toLocaleString())}</span></p> `);
										if (event.completeTime === null && isStarted && event.progress.length > 0 && event.type !== "WorldEventControlLocationsAtEndObjective") {
											$$renderer.push("<!--[0-->");
											$$renderer.push(`<div class="event-progress"><!--[-->`);
											const each_array_1 = ensure_array_like(event.progress);
											for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
												let faction = each_array_1[$$index];
												const current = faction?.Current ?? 2;
												const goal = faction?.Goal ?? 100;
												const percent = current / goal * 100;
												const factions = faction.FactionIds.map((id) => factionNames[id]).join(", ");
												$$renderer.push(`<p class="svelte-19pdnox">Progress: ${escape_html(current.toLocaleString())} / ${escape_html(goal.toLocaleString())}
								${escape_html(Math.floor(percent))}%</p> `);
												Progress($$renderer, {
													value: percent,
													class: "w-75"
												});
												$$renderer.push(`<!----> `);
												if (event.progress.length > 1) {
													$$renderer.push("<!--[0-->");
													$$renderer.push(`<p class="svelte-19pdnox">Faction${escape_html(faction.FactionIds.length > 1 ? "s" : "")}: ${escape_html(factions)}</p>`);
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]-->`);
											}
											$$renderer.push(`<!--]--></div>`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--> `);
										if (event.progressHistory.length > 0) {
											$$renderer.push("<!--[0-->");
											const progressHistoryCount = event.progressHistory.length;
											$$renderer.push(`<div class="event-progress-history"><details><summary>Progress History (${escape_html(progressHistoryCount.toLocaleString())})</summary> <ol class="ml-6 list-decimal"><!--[-->`);
											const each_array_2 = ensure_array_like(event.progressHistory);
											for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
												let history = each_array_2[$$index_2];
												$$renderer.push(`<li><!--[-->`);
												const each_array_3 = ensure_array_like(history.progress);
												for (let $$index_1 = 0, $$length = each_array_3.length; $$index_1 < $$length; $$index_1++) {
													let faction = each_array_3[$$index_1];
													const current = faction?.Current ?? 2;
													const goal = faction?.Goal ?? 100;
													const percent = current / goal * 100;
													const factions = faction.FactionIds.map((id) => factionNames[id]).join(", ");
													$$renderer.push(`<p class="svelte-19pdnox">${escape_html(current.toLocaleString())} / ${escape_html(goal.toLocaleString())}
												${escape_html(Math.floor(percent))}%</p> `);
													Progress($$renderer, {
														value: percent,
														class: "w-75"
													});
													$$renderer.push(`<!----> `);
													if (history.progress.length > 1) {
														$$renderer.push("<!--[0-->");
														$$renderer.push(`<p class="svelte-19pdnox">Faction${escape_html(faction.FactionIds.length > 1 ? "s" : "")}: ${escape_html(factions)}</p>`);
													} else $$renderer.push("<!--[-1-->");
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
											} else {
												$$renderer.push("<!--[-1-->");
												$$renderer.push(`<p class="text-yellow-900 svelte-19pdnox">No winning factions... :(</p>`);
											}
											$$renderer.push(`<!--]--> <p class="svelte-19pdnox"><span class="text-green-500">Completed ${escape_html(timeAgo(event.completeTime))} and lasted ${escape_html(formatDuration(duration))} (${escape_html(formatDate(event.completeTime))})</span></p></div>`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--></div>`);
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
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-DV1yK7We.js.map
