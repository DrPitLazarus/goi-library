import { f as escape_html, k as ensure_array_like, E as attr_class, c as clsx$1, g as attr, i as derived } from './index.js-kKVsl7iS.js';
import { p as page, g as goto } from './state-BhvdH_mg.js';
import { f as formatDate } from './shared2-BSN17v0I.js';
import { C as Card } from './card-CKyXKv4V.js';
import { B as Button } from './button-Bixx7Jiz.js';
import { R as Root, S as Select_trigger, a as Select_content, b as Select_group, d as Select_item } from './select-bBfGrtp_.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import { F as FieldDiffTable } from './FieldDiffTable-D-ymyRao.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/routes/server-config/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		function sumCounts(counts) {
			return Object.values(counts).reduce((acc, n) => acc + n, 0);
		}
		function sumChanges(summary) {
			let added = 0;
			let modified = 0;
			let removed = 0;
			for (const c of Object.values(summary)) {
				added += c.added;
				modified += c.modified;
				removed += c.removed;
			}
			return {
				added,
				modified,
				removed
			};
		}
		function handleTypeFilterChange(value) {
			const params = new URLSearchParams(page.url.searchParams);
			if (!value || value === "ALL") params.delete("type");
			else params.set("type", value);
			goto(params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname, {
				});
		}
		function buildExplorerUrl(entityType, entityKey, versionId) {
			const params = new URLSearchParams({ type: entityType });
			if (entityKey) params.set("key", entityKey);
			if (versionId !== data.latestVersionId) params.set("v", String(versionId));
			return `/server-config/explorer?${params.toString()}`;
		}
		let changeTypeFilter = derived(() => data.changeTypeFilter);
		let diffs = derived(() => data.changelog);
		let totalFilteredCount = derived(() => data.totalFilteredCount);
		let loadingMore = false;
		let fetchError = null;
		let activeController = null;
		async function fetchMoreDiffs(limit) {
			if (!data.selectedVersion || data.prevVersionId === null) return;
			activeController?.abort();
			const controller = new AbortController();
			activeController = controller;
			fetchError = null;
			loadingMore = true;
			try {
				const params = new URLSearchParams({
					from: String(data.prevVersionId),
					to: String(data.selectedVersion.id),
					changeType: changeTypeFilter(),
					offset: String(diffs().length),
					limit: String(limit),
					includeSummary: "false"
				});
				if (data.entityTypeFilter) params.set("type", data.entityTypeFilter);
				const res = await fetch(`/api/server-config/compare?${params.toString()}`, { signal: controller.signal });
				if (!res.ok) throw new Error(`Failed to load diffs (HTTP ${res.status})`);
				const payload = await res.json();
				if (controller.signal.aborted) return;
				diffs([...diffs(), ...payload.diffs]);
				totalFilteredCount(payload.totalFilteredCount);
			} catch (err) {
				if (err instanceof DOMException && err.name === "AbortError") return;
				fetchError = err instanceof Error ? err.message : "Failed to load diffs.";
			} finally {
				if (activeController === controller) {
					activeController = null;
					loadingMore = false;
				}
			}
		}
		function buildInspectUrl(versionId) {
			const params = new URLSearchParams();
			if (versionId !== data.latestVersionId) params.set("v", String(versionId));
			if (data.entityTypeFilter) params.set("type", data.entityTypeFilter);
			if (changeTypeFilter() !== "all") params.set("changeType", changeTypeFilter());
			return params.size > 0 ? `/server-config?${params.toString()}` : "/server-config";
		}
		function setChangeTypeFilter(next) {
			if (changeTypeFilter() === next) return;
			changeTypeFilter(next);
			const params = new URLSearchParams(page.url.searchParams);
			if (next === "all") params.delete("changeType");
			else params.set("changeType", next);
			goto(params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname, {
				});
		}
		let selectedEntityCounts = derived(() => data.selectedVersion ? Object.entries(data.selectedVersion.entityCounts).sort((a, b) => a[0].localeCompare(b[0])) : []);
		let summaryTotals = derived(() => {
			const summary = data.selectedVersion?.changeSummary;
			if (!summary) return {
				added: 0,
				modified: 0,
				removed: 0
			};
			if (data.entityTypeFilter) {
				const c = summary[data.entityTypeFilter];
				return c ? { ...c } : {
					added: 0,
					modified: 0,
					removed: 0
				};
			}
			return sumChanges(summary);
		});
		let addedCount = derived(() => summaryTotals().added);
		let modifiedCount = derived(() => summaryTotals().modified);
		let removedCount = derived(() => summaryTotals().removed);
		let allChangesCount = derived(() => addedCount() + modifiedCount() + removedCount());
		function getTypeChangeCount(entityType) {
			const summary = data.selectedVersion?.changeSummary;
			if (!summary) return 0;
			if (entityType === "ALL") {
				const totals = sumChanges(summary);
				return totals.added + totals.modified + totals.removed;
			}
			const c = summary[entityType];
			return c ? c.added + c.modified + c.removed : 0;
		}
		function formatChangelogTypeLabel(entityType) {
			const count = getTypeChangeCount(entityType).toLocaleString();
			return entityType === "ALL" ? `All entity types (${count})` : `${entityType} (${count})`;
		}
		let changedEntityTypes = derived(() => data.availableEntityTypes.filter((t) => getTypeChangeCount(t) > 0 || t === data.entityTypeFilter));
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <div class="my-4 flex flex-wrap items-center gap-3">`);
		Button($$renderer, {
			variant: "outline",
			href: "/server-config/compare",
			children: ($$renderer) => {
				$$renderer.push(`<!---->Compare Versions`);
			},
			$$slots: { default: true }
		});
		$$renderer.push(`<!----> `);
		Button($$renderer, {
			variant: "outline",
			href: "/server-config/explorer",
			children: ($$renderer) => {
				$$renderer.push(`<!---->Entity Explorer`);
			},
			$$slots: { default: true }
		});
		$$renderer.push(`<!----></div> <div class="my-4">`);
		if (data.versions.length === 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="text-muted-foreground">No server config versions recorded yet.</p>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<h2>Version History</h2> <div class="overflow-x-auto"><table class="w-full svelte-13ajvu7"><thead class="svelte-13ajvu7"><tr><th class="svelte-13ajvu7">Version</th><th class="svelte-13ajvu7">Label</th><th class="svelte-13ajvu7">Dataset</th><th class="svelte-13ajvu7">First Seen</th><th class="svelte-13ajvu7">Last Seen</th><th class="text-right svelte-13ajvu7">Entities</th><th class="svelte-13ajvu7">Changes</th><th class="svelte-13ajvu7">Actions</th></tr></thead><tbody class="svelte-13ajvu7"><!--[-->`);
			const each_array = ensure_array_like(data.versions);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let version = each_array[i];
				const totalEntities = sumCounts(version.entityCounts);
				const totals = sumChanges(version.changeSummary);
				const prevVersion = data.versions[i + 1];
				const isSelected = data.selectedVersion?.id === version.id;
				$$renderer.push(`<tr${attr_class(clsx$1(isSelected ? "bg-muted/40" : ""))}><td class="font-medium whitespace-nowrap svelte-13ajvu7">v${escape_html(version.id)} `);
				if (version.id === data.latestVersionId) {
					$$renderer.push("<!--[0-->");
					Badge($$renderer, {
						class: "ml-1",
						children: ($$renderer) => {
							$$renderer.push(`<!---->Latest`);
						},
						$$slots: { default: true }
					});
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></td><td class="svelte-13ajvu7">${escape_html(version.label ?? "—")}</td><td class="text-muted-foreground text-sm svelte-13ajvu7">${escape_html(version.dataSetId ?? "—")}</td><td class="text-sm whitespace-nowrap svelte-13ajvu7">${escape_html(formatDate(new Date(version.firstSeenAt)))}</td><td class="text-sm whitespace-nowrap svelte-13ajvu7">${escape_html(formatDate(new Date(version.lastSeenAt)))}</td><td class="text-right svelte-13ajvu7">${escape_html(totalEntities.toLocaleString())}</td><td class="text-sm whitespace-nowrap svelte-13ajvu7">`);
				if (i === data.versions.length - 1) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<span class="text-muted-foreground">Initial</span>`);
				} else {
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<span class="text-green-600 dark:text-green-400">+${escape_html(totals.added)}</span> / <span class="text-amber-600 dark:text-amber-400">~${escape_html(totals.modified)}</span> / <span class="text-red-600 dark:text-red-400">-${escape_html(totals.removed)}</span>`);
				}
				$$renderer.push(`<!--]--></td><td class="whitespace-nowrap svelte-13ajvu7">`);
				Button($$renderer, {
					variant: "outline",
					size: "sm",
					href: buildInspectUrl(version.id),
					children: ($$renderer) => {
						$$renderer.push(`<!---->Inspect`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				if (prevVersion) {
					$$renderer.push("<!--[0-->");
					Button($$renderer, {
						variant: "outline",
						size: "sm",
						href: `/server-config/compare?from=${prevVersion.id}&to=${version.id}`,
						children: ($$renderer) => {
							$$renderer.push(`<!---->Compare vs v${escape_html(prevVersion.id)}`);
						},
						$$slots: { default: true }
					});
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table></div> `);
			if (data.selectedVersion) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<h2 class="mt-8">Version v${escape_html(data.selectedVersion.id)} Details `);
				if (data.selectedVersion.label) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<span class="text-muted-foreground text-base font-normal">— ${escape_html(data.selectedVersion.label)}</span>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></h2> <div class="my-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"><!--[-->`);
				const each_array_1 = ensure_array_like(selectedEntityCounts());
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let [entityType, count] = each_array_1[$$index_1];
					$$renderer.push(`<a${attr("href", buildExplorerUrl(entityType, null, data.selectedVersion.id))} class="block no-underline">`);
					if (Card) {
						$$renderer.push("<!--[-->");
						Card($$renderer, {
							class: "hover:bg-muted/50 p-3 transition-colors",
							children: ($$renderer) => {
								$$renderer.push(`<div class="text-muted-foreground truncate text-xs">${escape_html(entityType)}</div> <div class="text-lg font-semibold">${escape_html(count.toLocaleString())}</div>`);
							},
							$$slots: { default: true }
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
					$$renderer.push(`</a>`);
				}
				$$renderer.push(`<!--]--></div> <h3 class="mt-6">Changelog for v${escape_html(data.selectedVersion.id)}</h3> `);
				if (data.isInitialVersion) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<p class="text-muted-foreground text-sm">This is the initial baseline snapshot. All ${escape_html(sumCounts(data.selectedVersion.entityCounts).toLocaleString())} entities were recorded as initial state.</p>`);
				} else {
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<div class="my-3 flex flex-wrap items-center gap-3"><span class="text-sm font-medium">Entity Type:</span> `);
					if (Root) {
						$$renderer.push("<!--[-->");
						Root($$renderer, {
							type: "single",
							value: data.entityTypeFilter || "ALL",
							onValueChange: handleTypeFilterChange,
							children: ($$renderer) => {
								if (Select_trigger) {
									$$renderer.push("<!--[-->");
									Select_trigger($$renderer, {
										class: "min-w-56",
										children: ($$renderer) => {
											$$renderer.push(`<!---->${escape_html(formatChangelogTypeLabel(data.entityTypeFilter || "ALL"))}`);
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
														if (Select_item) {
															$$renderer.push("<!--[-->");
															Select_item($$renderer, {
																value: "ALL",
																label: formatChangelogTypeLabel("ALL"),
																children: ($$renderer) => {
																	$$renderer.push(`<!---->${escape_html(formatChangelogTypeLabel("ALL"))}`);
																},
																$$slots: { default: true }
															});
															$$renderer.push("<!--]-->");
														} else {
															$$renderer.push("<!--[!-->");
															$$renderer.push("<!--]-->");
														}
														$$renderer.push(` <!--[-->`);
														const each_array_2 = ensure_array_like(changedEntityTypes());
														for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
															let entityType = each_array_2[$$index_2];
															if (Select_item) {
																$$renderer.push("<!--[-->");
																Select_item($$renderer, {
																	value: entityType,
																	label: formatChangelogTypeLabel(entityType),
																	children: ($$renderer) => {
																		$$renderer.push(`<!---->${escape_html(formatChangelogTypeLabel(entityType))}`);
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
					$$renderer.push(` <div class="flex flex-wrap items-center gap-2">`);
					Button($$renderer, {
						variant: changeTypeFilter() === "all" ? "default" : "outline",
						size: "sm",
						onclick: () => setChangeTypeFilter("all"),
						children: ($$renderer) => {
							$$renderer.push(`<!---->All (${escape_html(allChangesCount().toLocaleString())})`);
						},
						$$slots: { default: true }
					});
					$$renderer.push(`<!----> `);
					Button($$renderer, {
						variant: changeTypeFilter() === "added" ? "default" : "outline",
						size: "sm",
						onclick: () => setChangeTypeFilter("added"),
						children: ($$renderer) => {
							$$renderer.push(`<!---->Added (${escape_html(addedCount().toLocaleString())})`);
						},
						$$slots: { default: true }
					});
					$$renderer.push(`<!----> `);
					Button($$renderer, {
						variant: changeTypeFilter() === "modified" ? "default" : "outline",
						size: "sm",
						onclick: () => setChangeTypeFilter("modified"),
						children: ($$renderer) => {
							$$renderer.push(`<!---->Modified (${escape_html(modifiedCount().toLocaleString())})`);
						},
						$$slots: { default: true }
					});
					$$renderer.push(`<!----> `);
					Button($$renderer, {
						variant: changeTypeFilter() === "removed" ? "default" : "outline",
						size: "sm",
						onclick: () => setChangeTypeFilter("removed"),
						children: ($$renderer) => {
							$$renderer.push(`<!---->Removed (${escape_html(removedCount().toLocaleString())})`);
						},
						$$slots: { default: true }
					});
					$$renderer.push(`<!----></div> <span class="text-muted-foreground text-sm">Showing ${escape_html(diffs().length.toLocaleString())} of ${escape_html(totalFilteredCount().toLocaleString())}
						changes</span></div> `);
					if (fetchError) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<p class="mb-3 text-sm text-red-600 dark:text-red-400">${escape_html(fetchError)}</p>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					if (totalFilteredCount() === 0) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<p class="text-muted-foreground text-sm">No changes match this filter.</p>`);
					} else {
						$$renderer.push("<!--[-1-->");
						$$renderer.push(`<div class="space-y-3"><!--[-->`);
						const each_array_3 = ensure_array_like(diffs());
						for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
							let diff = each_array_3[$$index_3];
							const explorerUrl = buildExplorerUrl(diff.entityType, diff.entityKey, data.selectedVersion.id);
							if (Card) {
								$$renderer.push("<!--[-->");
								Card($$renderer, {
									class: "p-4",
									children: ($$renderer) => {
										$$renderer.push(`<div class="flex flex-wrap items-center gap-2">`);
										Badge($$renderer, {
											variant: diff.changeType === "added" ? "default" : diff.changeType === "removed" ? "destructive" : "secondary",
											children: ($$renderer) => {
												$$renderer.push(`<!---->${escape_html(diff.changeType)}`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> <a${attr("href", explorerUrl)} class="font-mono text-sm font-semibold hover:underline">${escape_html(diff.entityType)}.${escape_html(diff.entityKey)}</a> `);
										if (diff.displayName) {
											$$renderer.push("<!--[0-->");
											$$renderer.push(`<span class="text-muted-foreground text-sm">(${escape_html(diff.displayName)})</span>`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--> `);
										Button($$renderer, {
											variant: "outline",
											size: "sm",
											class: "ml-auto",
											href: explorerUrl,
											children: ($$renderer) => {
												$$renderer.push(`<!---->View entity`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----></div> `);
										if (diff.changeType === "modified" && diff.fieldDiffs.length > 0) {
											$$renderer.push("<!--[0-->");
											FieldDiffTable($$renderer, {
												diffs: diff.fieldDiffs,
												oldLabel: "Old",
												newLabel: "New"
											});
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
						if (diffs().length < totalFilteredCount()) {
							$$renderer.push("<!--[0-->");
							$$renderer.push(`<div class="mt-4 flex flex-wrap items-center gap-2">`);
							Button($$renderer, {
								variant: "outline",
								size: "sm",
								disabled: loadingMore,
								onclick: () => fetchMoreDiffs(50),
								children: ($$renderer) => {
									$$renderer.push(`<!---->${escape_html(loadingMore ? "Loading..." : `Show 50 more (${(totalFilteredCount() - diffs().length).toLocaleString()} remaining)`)}`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> `);
							Button($$renderer, {
								variant: "outline",
								size: "sm",
								disabled: loadingMore,
								onclick: () => fetchMoreDiffs(0),
								children: ($$renderer) => {
									$$renderer.push(`<!---->Show all (${escape_html(totalFilteredCount().toLocaleString())})`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----></div>`);
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]-->`);
					}
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-Ba0QC2WJ.js.map
