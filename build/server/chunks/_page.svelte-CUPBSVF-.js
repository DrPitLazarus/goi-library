import { f as escape_html, k as ensure_array_like, g as attr, i as derived } from './index.js-kKVsl7iS.js';
import { p as page, g as goto } from './state-BhvdH_mg.js';
import { f as formatDate } from './shared2-BSN17v0I.js';
import { C as Card } from './card-CKyXKv4V.js';
import { I as Input } from './input-Cpdmxo_q.js';
import { B as Button } from './button-Bixx7Jiz.js';
import { R as Root, S as Select_trigger, a as Select_content, b as Select_group, d as Select_item } from './select-bBfGrtp_.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import { F as FieldDiffTable } from './FieldDiffTable-D-ymyRao.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/routes/server-config/compare/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let selectedType = derived(() => data.entityTypeFilter);
		let changeTypeFilter = derived(() => data.changeTypeFilter);
		let searchQuery = derived(() => data.searchFilter);
		let diffs = derived(() => data.diffs);
		let totalFilteredCount = derived(() => data.totalFilteredCount);
		let loadingMore = false;
		let fetchError = null;
		let activeController = null;
		let searchDebounceTimer = null;
		function buildCurrentUrl(updates) {
			const params = new URLSearchParams(page.url.searchParams);
			if (updates?.from !== void 0) if (updates.from === null) params.delete("from");
			else params.set("from", String(updates.from));
			if (updates?.to !== void 0) if (updates.to === null) params.delete("to");
			else params.set("to", String(updates.to));
			const nextType = updates?.type !== void 0 ? updates.type : selectedType();
			if (!nextType || nextType === "ALL") params.delete("type");
			else params.set("type", nextType);
			const nextChangeType = updates?.changeType !== void 0 ? updates.changeType : changeTypeFilter();
			if (!nextChangeType || nextChangeType === "all") params.delete("changeType");
			else params.set("changeType", nextChangeType);
			const nextQ = (updates?.q !== void 0 ? updates.q : searchQuery()).trim();
			if (!nextQ) params.delete("q");
			else params.set("q", nextQ);
			return params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname;
		}
		async function fetchMoreDiffs(limit) {
			if (data.fromId === null || data.toId === null || data.fromId === data.toId) return;
			activeController?.abort();
			const controller = new AbortController();
			activeController = controller;
			fetchError = null;
			loadingMore = true;
			try {
				const params = new URLSearchParams({
					from: String(data.fromId),
					to: String(data.toId),
					changeType: changeTypeFilter(),
					offset: String(diffs().length),
					limit: String(limit),
					includeSummary: "false"
				});
				if (selectedType()) params.set("type", selectedType());
				const trimmedQuery = searchQuery().trim();
				if (trimmedQuery) params.set("q", trimmedQuery);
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
		function setChangeTypeFilter(next) {
			if (changeTypeFilter() === next) return;
			changeTypeFilter(next);
			goto(buildCurrentUrl({ changeType: next }), {
				});
		}
		function setSelectedType(nextType) {
			const normalized = !nextType || nextType === "ALL" ? "" : nextType;
			if (selectedType() === normalized) return;
			selectedType(normalized);
			goto(buildCurrentUrl({ type: normalized }), {
				});
		}
		function handleSearchInput() {
			if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
			searchDebounceTimer = setTimeout(() => {
				searchDebounceTimer = null;
				goto(buildCurrentUrl({ q: searchQuery() }), {
					});
			}, 200);
		}
		function formatVersionLabel(id) {
			if (id === null) return "Select version";
			const v = data.versions.find((item) => item.id === id);
			if (!v) return `v${id}`;
			const parts = [`v${v.id}`];
			if (v.label) parts.push(`— ${v.label}`);
			parts.push(`(${formatDate(new Date(v.firstSeenAt), true)})`);
			return parts.join(" ");
		}
		function navigateWithParams(updates) {
			goto(buildCurrentUrl(updates));
		}
		let summaryTotals = derived(() => {
			if (selectedType()) {
				const c = data.summary[selectedType()];
				return c ? { ...c } : {
					added: 0,
					modified: 0,
					removed: 0
				};
			}
			let added = 0;
			let modified = 0;
			let removed = 0;
			for (const c of Object.values(data.summary)) {
				added += c.added;
				modified += c.modified;
				removed += c.removed;
			}
			return {
				added,
				modified,
				removed
			};
		});
		let typeTotalCount = derived(() => summaryTotals().added + summaryTotals().modified + summaryTotals().removed);
		let summaryEntries = derived(() => Object.entries(data.summary).sort((a, b) => a[0].localeCompare(b[0])));
		function buildExplorerUrl(entityType, entityKey, changeType) {
			const targetVersionId = changeType === "removed" ? data.fromId : data.toId;
			const params = new URLSearchParams({
				type: entityType,
				key: entityKey
			});
			if (targetVersionId !== null) params.set("v", String(targetVersionId));
			return `/server-config/explorer?${params.toString()}`;
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <div class="my-4">`);
			if (data.versions.length === 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<p class="text-muted-foreground mt-4">No server config versions available to compare.</p>`);
			} else {
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<div class="my-4 flex flex-wrap items-center gap-3"><div class="flex items-center gap-2"><span class="text-sm font-medium">From:</span> `);
				if (Root) {
					$$renderer.push("<!--[-->");
					Root($$renderer, {
						type: "single",
						value: data.fromId !== null ? String(data.fromId) : "",
						onValueChange: (val) => navigateWithParams({ from: Number(val) }),
						children: ($$renderer) => {
							if (Select_trigger) {
								$$renderer.push("<!--[-->");
								Select_trigger($$renderer, {
									class: "min-w-56",
									children: ($$renderer) => {
										$$renderer.push(`<!---->${escape_html(formatVersionLabel(data.fromId))}`);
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
													$$renderer.push(`<!--[-->`);
													const each_array = ensure_array_like(data.versions);
													for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
														let version = each_array[$$index];
														if (Select_item) {
															$$renderer.push("<!--[-->");
															Select_item($$renderer, {
																value: String(version.id),
																label: formatVersionLabel(version.id),
																children: ($$renderer) => {
																	$$renderer.push(`<!---->${escape_html(formatVersionLabel(version.id))}`);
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
				$$renderer.push(`</div> `);
				Button($$renderer, {
					variant: "outline",
					size: "sm",
					onclick: () => navigateWithParams({
						from: data.toId,
						to: data.fromId
					}),
					children: ($$renderer) => {
						$$renderer.push(`<!---->Swap`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> <div class="flex items-center gap-2"><span class="text-sm font-medium">To:</span> `);
				if (Root) {
					$$renderer.push("<!--[-->");
					Root($$renderer, {
						type: "single",
						value: data.toId !== null ? String(data.toId) : "",
						onValueChange: (val) => navigateWithParams({ to: Number(val) }),
						children: ($$renderer) => {
							if (Select_trigger) {
								$$renderer.push("<!--[-->");
								Select_trigger($$renderer, {
									class: "min-w-56",
									children: ($$renderer) => {
										$$renderer.push(`<!---->${escape_html(formatVersionLabel(data.toId))}`);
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
													$$renderer.push(`<!--[-->`);
													const each_array_1 = ensure_array_like(data.versions);
													for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
														let version = each_array_1[$$index_1];
														if (Select_item) {
															$$renderer.push("<!--[-->");
															Select_item($$renderer, {
																value: String(version.id),
																label: formatVersionLabel(version.id),
																children: ($$renderer) => {
																	$$renderer.push(`<!---->${escape_html(formatVersionLabel(version.id))}`);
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
				$$renderer.push(`</div> <div class="flex items-center gap-2"><span class="text-sm font-medium">Type:</span> `);
				if (Root) {
					$$renderer.push("<!--[-->");
					Root($$renderer, {
						type: "single",
						value: selectedType() || "ALL",
						onValueChange: setSelectedType,
						children: ($$renderer) => {
							if (Select_trigger) {
								$$renderer.push("<!--[-->");
								Select_trigger($$renderer, {
									class: "min-w-48",
									children: ($$renderer) => {
										$$renderer.push(`<!---->${escape_html(selectedType() || "All entity types")}`);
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
															label: "All entity types",
															children: ($$renderer) => {
																$$renderer.push(`<!---->All entity types`);
															},
															$$slots: { default: true }
														});
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
													$$renderer.push(` <!--[-->`);
													const each_array_2 = ensure_array_like(data.entityTypes);
													for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
														let entityType = each_array_2[$$index_2];
														if (Select_item) {
															$$renderer.push("<!--[-->");
															Select_item($$renderer, {
																value: entityType,
																label: entityType,
																children: ($$renderer) => {
																	$$renderer.push(`<!---->${escape_html(entityType)}`);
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
				$$renderer.push(`</div></div> <div class="my-4 flex flex-wrap items-center gap-2">`);
				Button($$renderer, {
					variant: changeTypeFilter() === "all" ? "default" : "outline",
					size: "sm",
					onclick: () => setChangeTypeFilter("all"),
					children: ($$renderer) => {
						$$renderer.push(`<!---->All (${escape_html(typeTotalCount().toLocaleString())})`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				Button($$renderer, {
					variant: changeTypeFilter() === "added" ? "default" : "outline",
					size: "sm",
					onclick: () => setChangeTypeFilter("added"),
					children: ($$renderer) => {
						$$renderer.push(`<!---->Added (${escape_html(summaryTotals().added.toLocaleString())})`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				Button($$renderer, {
					variant: changeTypeFilter() === "modified" ? "default" : "outline",
					size: "sm",
					onclick: () => setChangeTypeFilter("modified"),
					children: ($$renderer) => {
						$$renderer.push(`<!---->Modified (${escape_html(summaryTotals().modified.toLocaleString())})`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				Button($$renderer, {
					variant: changeTypeFilter() === "removed" ? "default" : "outline",
					size: "sm",
					onclick: () => setChangeTypeFilter("removed"),
					children: ($$renderer) => {
						$$renderer.push(`<!---->Removed (${escape_html(summaryTotals().removed.toLocaleString())})`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				Input($$renderer, {
					type: "text",
					oninput: handleSearchInput,
					placeholder: "Filter by key or name...",
					class: "ml-auto max-w-xs",
					get value() {
						return searchQuery();
					},
					set value($$value) {
						searchQuery($$value);
						$$settled = false;
					}
				});
				$$renderer.push(`<!----></div> `);
				if (summaryEntries().length > 0) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<div class="mb-4 flex flex-wrap gap-2"><!--[-->`);
					const each_array_3 = ensure_array_like(summaryEntries());
					for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
						let [type, counts] = each_array_3[$$index_3];
						Button($$renderer, {
							variant: selectedType() === type ? "default" : "outline",
							size: "sm",
							onclick: () => setSelectedType(selectedType() === type ? "" : type),
							children: ($$renderer) => {
								$$renderer.push(`<!---->${escape_html(type)}: +${escape_html(counts.added)} / ~${escape_html(counts.modified)} / -${escape_html(counts.removed)}`);
							},
							$$slots: { default: true }
						});
					}
					$$renderer.push(`<!--]--></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (fetchError) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<p class="mb-3 text-sm text-red-600 dark:text-red-400">${escape_html(fetchError)}</p>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (data.fromId === data.toId) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<p class="text-muted-foreground text-sm">Select two different versions to compare.</p>`);
				} else if (totalFilteredCount() === 0) {
					$$renderer.push("<!--[1-->");
					$$renderer.push(`<p class="text-muted-foreground text-sm">No differences found.</p>`);
				} else {
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<p class="text-muted-foreground mb-3 text-sm">Showing ${escape_html(diffs().length.toLocaleString())} of ${escape_html(totalFilteredCount().toLocaleString())}
				changes `);
					if (totalFilteredCount() !== data.totalDiffCount) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`(${escape_html(data.totalDiffCount.toLocaleString())} total)`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></p> <div class="space-y-3"><!--[-->`);
					const each_array_4 = ensure_array_like(diffs());
					for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
						let diff = each_array_4[$$index_4];
						const explorerUrl = buildExplorerUrl(diff.entityType, diff.entityKey, diff.changeType);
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
											oldLabel: `v${data.fromId}`,
											newLabel: `v${data.toId}`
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
			$$renderer.push(`<!--]--></div>`);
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
//# sourceMappingURL=_page.svelte-CUPBSVF-.js.map
