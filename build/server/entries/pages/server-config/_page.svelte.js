import { At as clsx, a as derived, kt as attr, s as ensure_array_like, t as attr_class, zt as escape_html } from "../../../chunks/server2.js";
import { n as goto } from "../../../chunks/navigation.js";
import { t as page } from "../../../chunks/state.js";
import { t as Badge } from "../../../chunks/badge.js";
import { t as Button } from "../../../chunks/button.js";
import { a as Card } from "../../../chunks/card.js";
import { a as Pagination_item, i as Pagination_link, n as Pagination_next_button, o as Pagination_content, r as Pagination_prev_button, s as Pagination, t as Pagination_ellipsis } from "../../../chunks/pagination.js";
import { i as Select_item, n as Select_trigger, o as Select_group, r as Select_content, t as Root } from "../../../chunks/select.js";
import { t as FieldDiffTable } from "../../../chunks/FieldDiffTable.js";
import { i as formatDate } from "../../../chunks/shared2.js";
// src/routes/server-config/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const VERSIONS_PER_PAGE = 10;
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
			const params = new URLSearchParams(page.url.search);
			if (!value || value === "ALL") params.delete("type");
			else params.set("type", value);
			goto(params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname, {
				replace: true,
				reset: false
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
		function getVersionPageFromUrl() {
			const totalPages = Math.max(1, Math.ceil(data.versions.length / VERSIONS_PER_PAGE));
			const raw = page.url.searchParams.get("page");
			if (raw && /^[1-9]\d*$/.test(raw)) return Math.min(totalPages, Number(raw));
			if (data.selectedVersion) {
				const idx = data.versions.findIndex((v) => v.id === data.selectedVersion.id);
				if (idx >= 0) return Math.floor(idx / VERSIONS_PER_PAGE) + 1;
			}
			return 1;
		}
		let versionsPage = getVersionPageFromUrl();
		function handleVersionsPageChange(nextPage) {
			const totalPages = Math.max(1, Math.ceil(data.versions.length / VERSIONS_PER_PAGE));
			const clamped = Math.max(1, Math.min(totalPages, nextPage));
			versionsPage = clamped;
			const params = new URLSearchParams(page.url.search);
			if (clamped <= 1) params.delete("page");
			else params.set("page", String(clamped));
			const target = params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname;
			goto(target, {
				replace: true,
				reset: false
			});
		}
		let pageStart = derived(() => (versionsPage - 1) * VERSIONS_PER_PAGE);
		let pageEnd = derived(() => Math.min(data.versions.length, pageStart() + VERSIONS_PER_PAGE));
		let pagedVersions = derived(() => data.versions.slice(pageStart(), pageEnd()));
		function buildInspectUrl(versionId) {
			const params = new URLSearchParams();
			if (versionId !== data.latestVersionId) params.set("v", String(versionId));
			const idx = data.versions.findIndex((v) => v.id === versionId);
			const targetPage = idx >= 0 ? Math.floor(idx / VERSIONS_PER_PAGE) + 1 : 1;
			if (targetPage > 1) params.set("page", String(targetPage));
			if (data.entityTypeFilter) params.set("type", data.entityTypeFilter);
			if (changeTypeFilter() !== "all") params.set("changeType", changeTypeFilter());
			return params.size > 0 ? `/server-config?${params.toString()}` : "/server-config";
		}
		function setChangeTypeFilter(next) {
			if (changeTypeFilter() === next) return;
			changeTypeFilter(next);
			const params = new URLSearchParams(page.url.search);
			if (next === "all") params.delete("changeType");
			else params.set("changeType", next);
			const target = params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname;
			goto(target, {
				replace: true,
				reset: false
			});
		}
		let summaryTotals = derived(() => {
			const summary = data.selectedChangeSummary;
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
			const summary = data.selectedChangeSummary;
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
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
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
			if (data.versions.length === 0) $$renderer.push(`<!--[0--><p class="text-muted-foreground">No server config versions recorded yet.</p>`);
			else {
				$$renderer.push(`<!--[-1--><div class="flex flex-wrap items-baseline justify-between gap-2"><h2>Version History</h2> <span class="text-sm text-muted-foreground">Showing ${escape_html(pageStart() + 1)}–${escape_html(pageEnd())} of ${escape_html(data.versions.length.toLocaleString())} versions</span></div> <div class="overflow-x-auto"><table class="w-full svelte-13ajvu7"><thead class="svelte-13ajvu7"><tr><th class="svelte-13ajvu7">Version</th><th class="svelte-13ajvu7">Label</th><th class="svelte-13ajvu7">Dataset</th><th class="svelte-13ajvu7">First Seen</th><th class="svelte-13ajvu7">Last Seen</th><th class="text-right svelte-13ajvu7">Entities</th><th class="svelte-13ajvu7">Changes</th><th class="svelte-13ajvu7">Actions</th></tr></thead><tbody class="svelte-13ajvu7"><!--[-->`);
				const each_array = ensure_array_like(pagedVersions());
				for (let i = 0, $$length = each_array.length; i < $$length; i++) {
					let version = each_array[i];
					const globalIndex = pageStart() + i;
					const totalEntities = sumCounts(version.entityCounts);
					const totals = sumChanges(version.changeSummary);
					const prevVersion = data.versions[globalIndex + 1];
					const isSelected = data.selectedVersion?.id === version.id;
					$$renderer.push(`<tr${attr_class(clsx(isSelected ? "bg-muted/40" : ""))}><td class="font-medium whitespace-nowrap svelte-13ajvu7">v${escape_html(version.id)} `);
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
					$$renderer.push(`<!--]--></td><td class="svelte-13ajvu7">${escape_html(version.label ?? "—")}</td><td class="text-sm text-muted-foreground svelte-13ajvu7">${escape_html(version.dataSetId ?? "—")}</td><td class="text-sm whitespace-nowrap svelte-13ajvu7">${escape_html(formatDate(new Date(version.firstSeenAt)))}</td><td class="text-sm whitespace-nowrap svelte-13ajvu7">${escape_html(formatDate(new Date(version.lastSeenAt)))}</td><td class="text-right svelte-13ajvu7">${escape_html(totalEntities.toLocaleString())}</td><td class="text-sm whitespace-nowrap svelte-13ajvu7">`);
					if (version.id === data.initialVersionId) $$renderer.push(`<!--[0--><span class="text-muted-foreground">Initial</span>`);
					else $$renderer.push(`<!--[-1--><span class="text-green-600 dark:text-green-400">+${escape_html(totals.added)}</span> / <span class="text-amber-600 dark:text-amber-400">~${escape_html(totals.modified)}</span> / <span class="text-red-600 dark:text-red-400">-${escape_html(totals.removed)}</span>`);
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
				if (data.versions.length > VERSIONS_PER_PAGE) {
					$$renderer.push("<!--[0-->");
					{
						function children($$renderer, { pages, currentPage }) {
							if (Pagination_content) {
								$$renderer.push("<!--[-->");
								Pagination_content($$renderer, {
									children: ($$renderer) => {
										if (Pagination_item) {
											$$renderer.push("<!--[-->");
											Pagination_item($$renderer, {
												children: ($$renderer) => {
													if (Pagination_prev_button) {
														$$renderer.push("<!--[-->");
														Pagination_prev_button($$renderer, {});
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
										$$renderer.push(` <!--[-->`);
										const each_array_1 = ensure_array_like(pages);
										for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
											let p = each_array_1[$$index_1];
											if (p.type === "ellipsis") {
												$$renderer.push("<!--[0-->");
												if (Pagination_item) {
													$$renderer.push("<!--[-->");
													Pagination_item($$renderer, {
														children: ($$renderer) => {
															if (Pagination_ellipsis) {
																$$renderer.push("<!--[-->");
																Pagination_ellipsis($$renderer, {});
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
											} else {
												$$renderer.push("<!--[-1-->");
												if (Pagination_item) {
													$$renderer.push("<!--[-->");
													Pagination_item($$renderer, {
														children: ($$renderer) => {
															if (Pagination_link) {
																$$renderer.push("<!--[-->");
																Pagination_link($$renderer, {
																	page: p,
																	isActive: currentPage === p.value,
																	children: ($$renderer) => {
																		$$renderer.push(`<!---->${escape_html(p.value)}`);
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
										}
										$$renderer.push(`<!--]--> `);
										if (Pagination_item) {
											$$renderer.push("<!--[-->");
											Pagination_item($$renderer, {
												children: ($$renderer) => {
													if (Pagination_next_button) {
														$$renderer.push("<!--[-->");
														Pagination_next_button($$renderer, {});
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
						}
						if (Pagination) {
							$$renderer.push("<!--[-->");
							Pagination($$renderer, {
								count: data.versions.length,
								perPage: VERSIONS_PER_PAGE,
								onPageChange: handleVersionsPageChange,
								class: "mt-4",
								get page() {
									return versionsPage;
								},
								set page($$value) {
									versionsPage = $$value;
									$$settled = false;
								},
								children,
								$$slots: { default: true }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					}
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (data.selectedVersion) {
					$$renderer.push(`<!--[0--><h2 class="mt-8">Changelog for v${escape_html(data.selectedVersion.id)} `);
					if (data.selectedVersion.label) $$renderer.push(`<!--[0--><span class="text-base font-normal text-muted-foreground">— ${escape_html(data.selectedVersion.label)}</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></h2> `);
					if (data.isInitialVersion) $$renderer.push(`<!--[0--><p class="text-sm text-muted-foreground">This is the initial baseline snapshot. All ${escape_html(sumCounts(data.selectedVersion.entityCounts).toLocaleString())} entities were recorded as initial state.</p>`);
					else {
						$$renderer.push(`<!--[-1--><div class="my-3 flex flex-wrap items-center gap-3"><span class="text-sm font-medium">Entity Type:</span> `);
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
						$$renderer.push(`<!----></div> <span class="text-sm text-muted-foreground">Showing ${escape_html(diffs().length.toLocaleString())} of ${escape_html(totalFilteredCount().toLocaleString())}
						changes</span></div> `);
						if (fetchError) $$renderer.push(`<!--[0--><p class="mb-3 text-sm text-red-600 dark:text-red-400">${escape_html(fetchError)}</p>`);
						else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> `);
						if (totalFilteredCount() === 0) $$renderer.push(`<!--[0--><p class="text-sm text-muted-foreground">No changes match this filter.</p>`);
						else {
							$$renderer.push(`<!--[-1--><div class="space-y-3"><!--[-->`);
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
											if (diff.displayName) $$renderer.push(`<!--[0--><span class="text-sm text-muted-foreground">(${escape_html(diff.displayName)})</span>`);
											else $$renderer.push("<!--[-1-->");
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
								$$renderer.push(`<!--[0--><div class="mt-4 flex flex-wrap items-center gap-2">`);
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