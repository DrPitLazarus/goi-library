import { f as escape_html, k as ensure_array_like, E as attr_class, c as clsx$1, g as attr, i as derived } from './index.js-kKVsl7iS.js';
import { p as page, g as goto } from './state-BhvdH_mg.js';
import { f as formatDate, t as timeAgo } from './shared2-BSN17v0I.js';
import { C as Card } from './card-CKyXKv4V.js';
import { I as Input } from './input-Cpdmxo_q.js';
import { B as Button } from './button-Bixx7Jiz.js';
import { R as Root, S as Select_trigger, a as Select_content, b as Select_group, d as Select_item } from './select-bBfGrtp_.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import { S as ServerConfigVersionSelect } from './ServerConfigVersionSelect-D9FaCmSW.js';
import { F as FieldDiffTable } from './FieldDiffTable-D-ymyRao.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/routes/server-config/explorer/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let versionDateById = derived(() => new Map(data.serverConfig.versions.map((v) => [v.id, new Date(v.firstSeenAt)])));
		let searchQuery = "";
		let viewMode = "fields";
		let copied = false;
		let visibleLimit = 100;
		function sortIndicator(active, dir) {
			if (!active) return "";
			return " ▲" ;
		}
		function buildUrl(updates) {
			const params = new URLSearchParams();
			const nextType = updates.type !== void 0 ? updates.type : data.selectedType;
			const nextKey = updates.key !== void 0 ? updates.key : data.selectedKey;
			const nextV = updates.v !== void 0 ? updates.v : data.serverConfig.selectedVersion?.id ?? null;
			if (nextType) params.set("type", nextType);
			if (nextKey) params.set("key", nextKey);
			if (nextV !== null && nextV !== data.serverConfig.latestVersion?.id) params.set("v", String(nextV));
			return params.size > 0 ? `/server-config/explorer?${params.toString()}` : "/server-config/explorer";
		}
		function handleTypeChange(newType) {
			searchQuery = "";
			goto(buildUrl({
				type: newType,
				key: null
			}));
		}
		function formatTypeLabel(entityType) {
			const count = data.entityCounts[entityType];
			return count !== void 0 ? `${entityType} (${count.toLocaleString()})` : entityType;
		}
		function getDisplayName(obj) {
			if (!obj) return null;
			const nameText = obj.NameText;
			if (nameText && typeof nameText.En === "string" && nameText.En.length > 0) return nameText.En;
			if (typeof obj.Name === "string" && obj.Name.length > 0) return obj.Name;
			return null;
		}
		function getComplexSummary(val) {
			if (Array.isArray(val)) return `${val.length} items`;
			if (val && typeof val === "object") return `${Object.keys(val).length} keys`;
			return "";
		}
		async function copyJson(obj) {
			try {
				await navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
				copied = true;
				setTimeout(() => {
					copied = false;
				}, 1500);
			} catch {}
		}
		let showValueColumn = derived(() => data.summaries.length > 0 && data.summaries.every((item) => !item.displayName || item.displayName === item.entityKey) && data.summaries.some((item) => item.displayValue.length > 0));
		let filteredSummaries = derived(() => {
			const q = searchQuery.trim().toLowerCase();
			const list = q ? data.summaries.filter((item) => {
				const secondCol = showValueColumn() ? item.displayValue : item.displayName;
				return item.entityKey.toLowerCase().includes(q) || secondCol.toLowerCase().includes(q);
			}) : [...data.summaries];
			const dir = 1;
			return list.sort((a, b) => {
				let cmp = 0;
				cmp = a.entityKey.localeCompare(b.entityKey, void 0, {
					numeric: true,
					sensitivity: "base"
				});
				if (cmp !== 0) return cmp * dir;
				return a.entityKey.localeCompare(b.entityKey, void 0, {
					numeric: true,
					sensitivity: "base"
				});
			});
		});
		let visibleSummaries = derived(() => filteredSummaries().slice(0, visibleLimit));
		let activeData = derived(() => data.entityDetail?.activeRevision?.data ?? null);
		let latestDisplayName = derived(() => getDisplayName(activeData() ?? data.entityDetail?.revisions[0]?.data ?? null));
		let scalarFields = derived(() => {
			if (!activeData()) return [];
			const entries = Object.entries(activeData()).filter(([, val]) => val === null || typeof val !== "object");
			const dir = 1;
			return entries.sort(([keyA, valA], [keyB, valB]) => {
				return keyA.localeCompare(keyB, void 0, {
					numeric: true,
					sensitivity: "base"
				}) * dir;
			});
		});
		let complexFields = derived(() => {
			if (!activeData()) return [];
			return Object.entries(activeData()).filter(([, val]) => val !== null && typeof val === "object");
		});
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> `);
			ServerConfigVersionSelect($$renderer, {
				versions: data.serverConfig.versions,
				selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
				latestVersionId: data.serverConfig.latestVersion?.id ?? null
			});
			$$renderer.push(`<!----> <div class="my-4">`);
			if (data.serverConfig.selectedVersion) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<div class="my-4 flex flex-wrap items-center gap-3"><span class="text-sm font-medium">Entity Type:</span> `);
				if (Root) {
					$$renderer.push("<!--[-->");
					Root($$renderer, {
						type: "single",
						value: data.selectedType,
						onValueChange: handleTypeChange,
						children: ($$renderer) => {
							if (Select_trigger) {
								$$renderer.push("<!--[-->");
								Select_trigger($$renderer, {
									class: "min-w-64",
									children: ($$renderer) => {
										$$renderer.push(`<!---->${escape_html(data.selectedType ? formatTypeLabel(data.selectedType) : "Select entity type")}`);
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
													const each_array = ensure_array_like(data.availableEntityTypes);
													for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
														let entityType = each_array[$$index];
														if (Select_item) {
															$$renderer.push("<!--[-->");
															Select_item($$renderer, {
																value: entityType,
																label: formatTypeLabel(entityType),
																children: ($$renderer) => {
																	$$renderer.push(`<!---->${escape_html(formatTypeLabel(entityType))}`);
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
				Button($$renderer, {
					variant: "outline",
					size: "sm",
					href: "/server-config",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Version History`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				Button($$renderer, {
					variant: "outline",
					size: "sm",
					href: "/server-config/compare",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Compare Versions`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----></div> `);
				if (!data.selectedKey) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<div class="my-4 flex flex-wrap items-center gap-3">`);
					Input($$renderer, {
						type: "text",
						placeholder: showValueColumn() ? "Filter by key or value..." : "Filter by key or name...",
						class: "max-w-sm",
						get value() {
							return searchQuery;
						},
						set value($$value) {
							searchQuery = $$value;
							$$settled = false;
						}
					});
					$$renderer.push(`<!----> <span class="text-muted-foreground text-sm">Showing ${escape_html(visibleSummaries().length.toLocaleString())} of ${escape_html(filteredSummaries().length.toLocaleString())} `);
					if (filteredSummaries().length !== data.summaries.length) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`(${escape_html(data.summaries.length.toLocaleString())} total)`);
					} else {
						$$renderer.push("<!--[-1-->");
						$$renderer.push(`items`);
					}
					$$renderer.push(`<!--]--></span></div> `);
					if (filteredSummaries().length === 0) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<p class="text-muted-foreground text-sm">No matching entities found.</p>`);
					} else {
						$$renderer.push("<!--[-1-->");
						$$renderer.push(`<div class="overflow-x-auto"><table class="w-full text-sm svelte-1jgvrab"><thead class="svelte-1jgvrab"><tr><th class="svelte-1jgvrab"><button type="button" class="cursor-pointer font-semibold hover:underline">Key${escape_html(sortIndicator(true))}</button></th><th class="svelte-1jgvrab"><button type="button" class="cursor-pointer font-semibold hover:underline">${escape_html(showValueColumn() ? "Value" : "Name")}${escape_html(sortIndicator(false))}</button></th><th class="svelte-1jgvrab"><button type="button" class="cursor-pointer font-semibold hover:underline">Last Changed${escape_html(sortIndicator(false))}</button></th><th class="svelte-1jgvrab">Action</th></tr></thead><tbody class="svelte-1jgvrab"><!--[-->`);
						const each_array_1 = ensure_array_like(visibleSummaries());
						for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
							let item = each_array_1[$$index_1];
							const changedDate = versionDateById().get(item.validFromVersion);
							$$renderer.push(`<tr><td class="font-mono svelte-1jgvrab">${escape_html(item.entityKey)}</td><td${attr_class(clsx$1(showValueColumn() ? "font-mono" : ""), "svelte-1jgvrab")}>${escape_html((showValueColumn() ? item.displayValue : item.displayName) || "—")}</td><td class="text-muted-foreground whitespace-nowrap svelte-1jgvrab"${attr("title", changedDate ? formatDate(changedDate) : void 0)}>v${escape_html(item.validFromVersion)}`);
							if (changedDate) {
								$$renderer.push("<!--[0-->");
								$$renderer.push(` (${escape_html(timeAgo(changedDate))})`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></td><td class="svelte-1jgvrab">`);
							Button($$renderer, {
								variant: "outline",
								size: "sm",
								href: buildUrl({ key: item.entityKey }),
								children: ($$renderer) => {
									$$renderer.push(`<!---->Inspect`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----></td></tr>`);
						}
						$$renderer.push(`<!--]--></tbody></table></div> `);
						if (filteredSummaries().length > visibleLimit) {
							$$renderer.push("<!--[0-->");
							$$renderer.push(`<div class="mt-4 flex flex-wrap items-center gap-2">`);
							Button($$renderer, {
								variant: "outline",
								size: "sm",
								onclick: () => visibleLimit += 100,
								children: ($$renderer) => {
									$$renderer.push(`<!---->Show 100 more (${escape_html((filteredSummaries().length - visibleLimit).toLocaleString())} remaining)`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> `);
							Button($$renderer, {
								variant: "outline",
								size: "sm",
								onclick: () => visibleLimit = filteredSummaries().length,
								children: ($$renderer) => {
									$$renderer.push(`<!---->Show all (${escape_html(filteredSummaries().length.toLocaleString())})`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----></div>`);
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]-->`);
					}
					$$renderer.push(`<!--]-->`);
				} else {
					$$renderer.push("<!--[-1-->");
					$$renderer.push(`<div class="my-4 flex flex-wrap items-center gap-3">`);
					Button($$renderer, {
						variant: "outline",
						size: "sm",
						href: buildUrl({ key: null }),
						children: ($$renderer) => {
							$$renderer.push(`<!---->Back to ${escape_html(data.selectedType)} list`);
						},
						$$slots: { default: true }
					});
					$$renderer.push(`<!----> <h2 class="my-0 font-mono text-xl font-semibold">${escape_html(data.selectedType)}.${escape_html(data.selectedKey)}`);
					if (latestDisplayName()) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(` <span class="font-sans">(${escape_html(latestDisplayName())})</span>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></h2> `);
					if (data.entityDetail?.activeRevision) {
						$$renderer.push("<!--[0-->");
						Badge($$renderer, {
							children: ($$renderer) => {
								$$renderer.push(`<!---->Active in v${escape_html(data.serverConfig.selectedVersion.id)}`);
							},
							$$slots: { default: true }
						});
					} else {
						$$renderer.push("<!--[-1-->");
						Badge($$renderer, {
							variant: "destructive",
							children: ($$renderer) => {
								$$renderer.push(`<!---->Not present in v${escape_html(data.serverConfig.selectedVersion.id)}`);
							},
							$$slots: { default: true }
						});
					}
					$$renderer.push(`<!--]--></div> `);
					if (activeData()) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<div class="my-4 flex flex-wrap items-center gap-2">`);
						Button($$renderer, {
							variant: viewMode === "fields" ? "default" : "outline",
							size: "sm",
							onclick: () => viewMode = "fields",
							children: ($$renderer) => {
								$$renderer.push(`<!---->Fields`);
							},
							$$slots: { default: true }
						});
						$$renderer.push(`<!----> `);
						Button($$renderer, {
							variant: viewMode === "json" ? "default" : "outline",
							size: "sm",
							onclick: () => viewMode = "json",
							children: ($$renderer) => {
								$$renderer.push(`<!---->Raw JSON`);
							},
							$$slots: { default: true }
						});
						$$renderer.push(`<!----> `);
						Button($$renderer, {
							variant: "outline",
							size: "sm",
							onclick: () => copyJson(activeData()),
							children: ($$renderer) => {
								$$renderer.push(`<!---->${escape_html(copied ? "Copied!" : "Copy JSON")}`);
							},
							$$slots: { default: true }
						});
						$$renderer.push(`<!----></div> `);
						if (viewMode === "fields") {
							$$renderer.push("<!--[0-->");
							if (Card) {
								$$renderer.push("<!--[-->");
								Card($$renderer, {
									class: "p-4",
									children: ($$renderer) => {
										if (scalarFields().length > 0) {
											$$renderer.push("<!--[0-->");
											$$renderer.push(`<div class="overflow-x-auto"><table class="w-full text-sm svelte-1jgvrab"><thead class="svelte-1jgvrab"><tr><th class="svelte-1jgvrab"><button type="button" class="cursor-pointer font-semibold hover:underline">Field${escape_html(sortIndicator(true))}</button></th><th class="svelte-1jgvrab"><button type="button" class="cursor-pointer font-semibold hover:underline">Value${escape_html(sortIndicator(false))}</button></th></tr></thead><tbody class="svelte-1jgvrab"><!--[-->`);
											const each_array_2 = ensure_array_like(scalarFields());
											for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
												let [fieldKey, fieldValue] = each_array_2[$$index_2];
												$$renderer.push(`<tr><td class="font-mono font-medium svelte-1jgvrab">${escape_html(fieldKey)}</td><td class="font-mono break-all svelte-1jgvrab">${escape_html(fieldValue === null ? "null" : String(fieldValue))}</td></tr>`);
											}
											$$renderer.push(`<!--]--></tbody></table></div>`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--> `);
										if (complexFields().length > 0) {
											$$renderer.push("<!--[0-->");
											$$renderer.push(`<div class="mt-4 space-y-2"><!--[-->`);
											const each_array_3 = ensure_array_like(complexFields());
											for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
												let [fieldKey, fieldValue] = each_array_3[$$index_3];
												$$renderer.push(`<details class="rounded border p-2"><summary class="cursor-pointer font-mono text-sm font-medium">${escape_html(fieldKey)} <span class="text-muted-foreground ml-1 text-xs font-normal">(${escape_html(getComplexSummary(fieldValue))})</span></summary> <pre class="bg-muted mt-2 overflow-x-auto rounded p-2 text-xs">${escape_html(JSON.stringify(fieldValue, null, 2))}</pre></details>`);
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
						} else {
							$$renderer.push("<!--[-1-->");
							if (Card) {
								$$renderer.push("<!--[-->");
								Card($$renderer, {
									class: "p-4",
									children: ($$renderer) => {
										$$renderer.push(`<pre class="bg-muted overflow-x-auto rounded p-3 text-xs">${escape_html(JSON.stringify(activeData(), null, 2))}</pre>`);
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
					} else {
						$$renderer.push("<!--[-1-->");
						if (Card) {
							$$renderer.push("<!--[-->");
							Card($$renderer, {
								class: "p-4",
								children: ($$renderer) => {
									$$renderer.push(`<p class="text-muted-foreground text-sm">This entity does not exist in v${escape_html(data.serverConfig.selectedVersion.id)} (it may have
						been added in a later version or removed in an earlier version). Check the
						revision history below to inspect it at an active version.</p>`);
								},
								$$slots: { default: true }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					}
					$$renderer.push(`<!--]--> <h3 class="mt-8 mb-3">Revision History (${escape_html(data.entityDetail?.revisions.length ?? 0)})</h3> `);
					if (!data.entityDetail || data.entityDetail.revisions.length === 0) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<p class="text-muted-foreground text-sm">No revisions found for this entity.</p>`);
					} else {
						$$renderer.push("<!--[-1-->");
						$$renderer.push(`<div class="space-y-3"><!--[-->`);
						const each_array_4 = ensure_array_like(data.entityDetail.revisions);
						for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
							let rev = each_array_4[$$index_4];
							const isCurrentActive = data.entityDetail.activeRevision?.id === rev.id;
							const revDate = versionDateById().get(rev.validFromVersion);
							if (Card) {
								$$renderer.push("<!--[-->");
								Card($$renderer, {
									class: "p-4",
									children: ($$renderer) => {
										$$renderer.push(`<div class="flex flex-wrap items-center gap-2">`);
										Badge($$renderer, {
											variant: isCurrentActive ? "default" : "secondary",
											children: ($$renderer) => {
												$$renderer.push(`<!---->v${escape_html(rev.validFromVersion)} – ${escape_html(rev.validToVersion !== null ? `v${rev.validToVersion}` : "Latest")}`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> `);
										if (isCurrentActive) {
											$$renderer.push("<!--[0-->");
											Badge($$renderer, {
												variant: "outline",
												children: ($$renderer) => {
													$$renderer.push(`<!---->Selected`);
												},
												$$slots: { default: true }
											});
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--> `);
										if (revDate) {
											$$renderer.push("<!--[0-->");
											$$renderer.push(`<span class="text-muted-foreground text-xs"${attr("title", formatDate(revDate))}>${escape_html(formatDate(revDate, true))}</span>`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--> `);
										Button($$renderer, {
											variant: "outline",
											size: "sm",
											class: "ml-auto",
											href: buildUrl({ v: rev.validFromVersion }),
											children: ($$renderer) => {
												$$renderer.push(`<!---->View at v${escape_html(rev.validFromVersion)}`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----></div> `);
										if (rev.fieldDiffsFromPrevious.length > 0) {
											$$renderer.push("<!--[0-->");
											FieldDiffTable($$renderer, {
												diffs: rev.fieldDiffsFromPrevious,
												oldLabel: "Previous",
												newLabel: `New (v${rev.validFromVersion})`
											});
										} else {
											$$renderer.push("<!--[-1-->");
											$$renderer.push(`<p class="text-muted-foreground mt-2 text-xs">Initial recorded state.</p>`);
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
						$$renderer.push(`<!--]--></div>`);
					}
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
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
//# sourceMappingURL=_page.svelte-8JcVWp6B.js.map
