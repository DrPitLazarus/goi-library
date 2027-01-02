import { a as derived, f as stringify, kt as attr, s as ensure_array_like, t as attr_class, zt as escape_html } from "../../../../chunks/server2.js";
import "../../../../chunks/forms.js";
import "../../../../chunks/index-server.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as Button } from "../../../../chunks/button.js";
import { a as Card, i as Card_content, n as Card_header, r as Card_description, t as Card_title } from "../../../../chunks/card.js";
import { t as Input } from "../../../../chunks/input.js";
import { t as Label } from "../../../../chunks/label.js";
import { a as Pagination_item, i as Pagination_link, n as Pagination_next_button, o as Pagination_content, r as Pagination_prev_button, s as Pagination, t as Pagination_ellipsis } from "../../../../chunks/pagination.js";
import { i as formatDate } from "../../../../chunks/shared2.js";
// src/routes/admin/server-config/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const PER_PAGE = 20;
		let { data, form } = $$props;
		let searchQuery = "";
		let visibilityFilter = "all";
		let currentPage = 1;
		let selectedIds = [];
		let drafts = {};
		function getDraft(version) {
			return drafts[version.id] ?? {
				label: version.label ?? "",
				dataSetId: version.dataSetId ?? ""
			};
		}
		function setDraftField(version, field, value) {
			const current = getDraft(version);
			drafts[version.id] = {
				...current,
				[field]: value
			};
		}
		function isDirty(version) {
			const draft = drafts[version.id];
			if (!draft) return false;
			return draft.label.trim() !== (version.label ?? "") || draft.dataSetId.trim() !== (version.dataSetId ?? "");
		}
		let filteredVersions = derived(() => {
			const q = searchQuery.trim().toLowerCase();
			return data.versions.filter((v) => {
				if (visibilityFilter === "visible" && v.isHidden) return false;
				if (visibilityFilter === "hidden" && !v.isHidden) return false;
				if (!q) return true;
				return `v${v.id}`.includes(q) || String(v.id).includes(q) || (v.label?.toLowerCase().includes(q) ?? false) || (v.dataSetId?.toLowerCase().includes(q) ?? false) || (v.submitterName?.toLowerCase().includes(q) ?? false) || v.submitterId !== null && String(v.submitterId).includes(q) || v.contentHash.toLowerCase().includes(q);
			});
		});
		derived(() => Math.max(1, Math.ceil(filteredVersions().length / PER_PAGE)));
		let pageStart = derived(() => (currentPage - 1) * PER_PAGE);
		let pageEnd = derived(() => Math.min(filteredVersions().length, pageStart() + PER_PAGE));
		let pagedVersions = derived(() => filteredVersions().slice(pageStart(), pageEnd()));
		let selectedIdSet = derived(() => new Set(selectedIds));
		let allOnPageSelected = derived(() => pagedVersions().length > 0 && pagedVersions().every((v) => selectedIdSet().has(v.id)));
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="mx-auto max-w-6xl space-y-6 px-4 py-6"><div class="flex flex-wrap items-center justify-between gap-4"><div><h1 class="text-2xl font-bold tracking-tight">Server Config Admin</h1> <p class="text-sm text-muted-foreground">Edit version labels and dataset IDs, or hide spammy test configs from public views.</p></div> <div class="flex flex-wrap items-center gap-2">`);
			Button($$renderer, {
				href: "/server-config",
				variant: "outline",
				size: "sm",
				children: ($$renderer) => {
					$$renderer.push(`<!---->Public Versions`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----> `);
			if (data.authenticated) {
				$$renderer.push("<!--[0-->");
				Button($$renderer, {
					href: "/admin/customkit",
					variant: "outline",
					size: "sm",
					children: ($$renderer) => {
						$$renderer.push(`<!---->CustomKit Admin`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> <form method="POST" action="?/logout">`);
				Button($$renderer, {
					type: "submit",
					variant: "outline",
					size: "sm",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Sign Out`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----></form>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div></div> `);
			if (form?.error) $$renderer.push(`<!--[0--><div class="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">${escape_html(form.error)}</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (form?.message) $$renderer.push(`<!--[0--><div class="rounded-md border border-border bg-secondary/40 px-4 py-3 text-sm">${escape_html(form.message)}</div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (!data.adminConfigured) {
				$$renderer.push("<!--[0-->");
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									children: ($$renderer) => {
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Admin Secret Not Configured`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(` `);
										if (Card_description) {
											$$renderer.push("<!--[-->");
											Card_description($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Set <code>ADMIN_SECRET</code> (or <code>CUSTOMKIT_ADMIN_SECRET</code>) in your <code>.env</code> / Coolify environment variables and restart the server to enable <code>/admin/server-config</code>.`);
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
			} else if (!data.authenticated) {
				$$renderer.push("<!--[1-->");
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						class: "mx-auto max-w-md",
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									children: ($$renderer) => {
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Admin Sign In`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(` `);
										if (Card_description) {
											$$renderer.push("<!--[-->");
											Card_description($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Enter your admin secret to manage server config versions.`);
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
							if (Card_content) {
								$$renderer.push("<!--[-->");
								Card_content($$renderer, {
									children: ($$renderer) => {
										$$renderer.push(`<form method="POST" action="?/login" class="space-y-4"><div class="space-y-2">`);
										Label($$renderer, {
											for: "admin-secret",
											children: ($$renderer) => {
												$$renderer.push(`<!---->Admin Secret`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> `);
										Input($$renderer, {
											id: "admin-secret",
											name: "secret",
											type: "password",
											required: true,
											autocomplete: "current-password",
											placeholder: "Enter admin secret"
										});
										$$renderer.push(`<!----></div> `);
										Button($$renderer, {
											type: "submit",
											class: "w-full",
											children: ($$renderer) => {
												$$renderer.push(`<!---->Sign In`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----></form>`);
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
			} else if (data.stats) {
				$$renderer.push(`<!--[2--><div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">`);
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									class: "pb-2",
									children: ($$renderer) => {
										if (Card_description) {
											$$renderer.push("<!--[-->");
											Card_description($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Total Versions`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(` `);
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												class: "text-xl",
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(data.stats.totalVersions.toLocaleString())}`);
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
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									class: "pb-2",
									children: ($$renderer) => {
										if (Card_description) {
											$$renderer.push("<!--[-->");
											Card_description($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Visible Versions`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(` `);
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												class: "text-xl",
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(data.stats.visibleVersions.toLocaleString())}`);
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
							if (data.stats.totalVersions > 0 && data.stats.visibleVersions === 0) {
								$$renderer.push("<!--[0-->");
								if (Card_content) {
									$$renderer.push("<!--[-->");
									Card_content($$renderer, {
										class: "pt-0",
										children: ($$renderer) => {
											Badge($$renderer, {
												variant: "destructive",
												children: ($$renderer) => {
													$$renderer.push(`<!---->All versions hidden`);
												},
												$$slots: { default: true }
											});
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
				$$renderer.push(` `);
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									class: "pb-2",
									children: ($$renderer) => {
										if (Card_description) {
											$$renderer.push("<!--[-->");
											Card_description($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Hidden Versions`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(` `);
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												class: "text-xl",
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(data.stats.hiddenVersions.toLocaleString())}`);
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
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									class: "pb-2",
									children: ($$renderer) => {
										if (Card_description) {
											$$renderer.push("<!--[-->");
											Card_description($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Latest Visible`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(` `);
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												class: "text-xl",
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(data.stats.latestVisibleVersionId !== null ? `v${data.stats.latestVisibleVersionId}` : "—")}`);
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
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									children: ($$renderer) => {
										$$renderer.push(`<div class="flex flex-wrap items-center justify-between gap-3"><div>`);
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Versions (${escape_html(filteredVersions().length.toLocaleString())})`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(` `);
										if (Card_description) {
											$$renderer.push("<!--[-->");
											Card_description($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Hidden versions stay in the database to preserve entity history and raw hash
							deduplication, but are omitted from public pages and version dropdowns.`);
												},
												$$slots: { default: true }
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
										$$renderer.push(`</div> <div class="flex flex-wrap items-center gap-2">`);
										Input($$renderer, {
											type: "search",
											placeholder: "Filter v#, label, dataset, submitter...",
											class: "w-64",
											get value() {
												return searchQuery;
											},
											set value($$value) {
												searchQuery = $$value;
												$$settled = false;
											}
										});
										$$renderer.push(`<!----> <div class="flex flex-wrap gap-1"><!--[-->`);
										const each_array = ensure_array_like([
											"all",
											"visible",
											"hidden"
										]);
										for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
											let f = each_array[$$index];
											Button($$renderer, {
												size: "sm",
												variant: visibilityFilter === f ? "default" : "outline",
												onclick: () => visibilityFilter = f,
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(f[0].toUpperCase() + f.slice(1))}`);
												},
												$$slots: { default: true }
											});
										}
										$$renderer.push(`<!--]--></div></div></div> `);
										if (selectedIds.length > 0) {
											$$renderer.push(`<!--[0--><div class="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-border bg-secondary/40 px-3 py-2 text-sm"><span class="font-medium">${escape_html(selectedIds.length)} selected</span> <form method="POST" action="?/bulkSetHidden"><input type="hidden" name="versionIds"${attr("value", selectedIds.join(","))}/> <input type="hidden" name="isHidden" value="true"/> `);
											Button($$renderer, {
												type: "submit",
												variant: "destructive",
												size: "sm",
												children: ($$renderer) => {
													$$renderer.push(`<!---->Hide Selected`);
												},
												$$slots: { default: true }
											});
											$$renderer.push(`<!----></form> <form method="POST" action="?/bulkSetHidden"><input type="hidden" name="versionIds"${attr("value", selectedIds.join(","))}/> <input type="hidden" name="isHidden" value="false"/> `);
											Button($$renderer, {
												type: "submit",
												variant: "outline",
												size: "sm",
												children: ($$renderer) => {
													$$renderer.push(`<!---->Unhide Selected`);
												},
												$$slots: { default: true }
											});
											$$renderer.push(`<!----></form> `);
											Button($$renderer, {
												type: "button",
												variant: "ghost",
												size: "sm",
												onclick: () => selectedIds = [],
												children: ($$renderer) => {
													$$renderer.push(`<!---->Clear`);
												},
												$$slots: { default: true }
											});
											$$renderer.push(`<!----></div>`);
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
							$$renderer.push(` `);
							if (Card_content) {
								$$renderer.push("<!--[-->");
								Card_content($$renderer, {
									children: ($$renderer) => {
										if (filteredVersions().length === 0) $$renderer.push(`<!--[0--><p class="py-6 text-center text-sm text-muted-foreground">No server config versions match the current filter.</p>`);
										else {
											$$renderer.push(`<!--[-1--><div class="mb-2 text-xs text-muted-foreground">Showing ${escape_html(pageStart() + 1)}–${escape_html(pageEnd())} of ${escape_html(filteredVersions().length.toLocaleString())} versions</div> <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="border-b border-border text-xs text-muted-foreground uppercase"><tr><th class="w-8 py-2 pr-2"><input type="checkbox" aria-label="Select all versions on this page"${attr("checked", allOnPageSelected(), true)}/></th><th class="py-2 pr-3">Version</th><th class="min-w-44 py-2 pr-3">Label</th><th class="min-w-40 py-2 pr-3">Dataset</th><th class="py-2 pr-3">Seen / Submitter</th><th class="py-2 pr-3">Changes</th><th class="py-2 text-right">Actions</th></tr></thead><tbody class="divide-y divide-border"><!--[-->`);
											const each_array_1 = ensure_array_like(pagedVersions());
											for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
												let v = each_array_1[$$index_1];
												const formId = `version-meta-${v.id}`;
												const draft = getDraft(v);
												const dirty = isDirty(v);
												$$renderer.push(`<tr${attr_class(`align-middle ${v.isHidden ? "bg-muted/30 opacity-75" : ""}`)}><td class="py-3 pr-2"><input type="checkbox"${attr("aria-label", `Select v${v.id}`)}${attr("checked", selectedIdSet().has(v.id), true)}/> <form${attr("id", formId)} method="POST" action="?/updateMetadata" class="hidden"><input type="hidden" name="versionId"${attr("value", v.id)}/></form></td><td class="py-3 pr-3 whitespace-nowrap"><div class="flex flex-wrap items-center gap-1.5 font-medium"><span>v${escape_html(v.id)}</span> `);
												if (v.id === data.stats.latestVisibleVersionId) {
													$$renderer.push("<!--[0-->");
													Badge($$renderer, {
														variant: "default",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Latest`);
														},
														$$slots: { default: true }
													});
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> `);
												if (v.isHidden) {
													$$renderer.push("<!--[0-->");
													Badge($$renderer, {
														variant: "destructive",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Hidden`);
														},
														$$slots: { default: true }
													});
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div> <div class="font-mono text-xs text-muted-foreground"${attr("title", v.contentHash)}>${escape_html(v.contentHash.slice(0, 10))}… · ${escape_html(v.rawHashCount)} hash${escape_html(v.rawHashCount === 1 ? "" : "es")}</div></td><td class="py-3 pr-3">`);
												Input($$renderer, {
													form: formId,
													name: "label",
													"aria-label": `Label for v${v.id}`,
													placeholder: "Optional label",
													maxlength: 255,
													value: draft.label,
													oninput: (e) => setDraftField(v, "label", e.currentTarget.value),
													class: "h-8 text-sm"
												});
												$$renderer.push(`<!----></td><td class="py-3 pr-3">`);
												Input($$renderer, {
													form: formId,
													name: "dataSetId",
													"aria-label": `Dataset ID for v${v.id}`,
													placeholder: "Dataset ID",
													maxlength: 128,
													value: draft.dataSetId,
													oninput: (e) => setDraftField(v, "dataSetId", e.currentTarget.value),
													class: "h-8 font-mono text-xs"
												});
												$$renderer.push(`<!----></td><td class="py-3 pr-3 text-xs whitespace-nowrap text-muted-foreground"><div>${escape_html(formatDate(new Date(v.firstSeenAt)))}</div> `);
												if (v.lastSeenAt !== v.firstSeenAt) $$renderer.push(`<!--[0--><div class="opacity-80">Last: ${escape_html(formatDate(new Date(v.lastSeenAt)))}</div>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> `);
												if (v.submitterId !== null) {
													$$renderer.push(`<!--[0--><div>`);
													if (v.submitterName) $$renderer.push(`<!--[0--><a${attr("href", `/players/${stringify(v.submitterId)}`)} class="underline hover:opacity-80">${escape_html(v.submitterName)}</a> <span>(#${escape_html(v.submitterId)})</span>`);
													else $$renderer.push(`<!--[-1--><span>User #${escape_html(v.submitterId)}</span>`);
													$$renderer.push(`<!--]--></div>`);
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></td><td class="py-3 pr-3 text-xs whitespace-nowrap">`);
												if (v.isInitial) $$renderer.push(`<!--[0--><span class="text-muted-foreground">Initial</span>`);
												else $$renderer.push(`<!--[-1--><span class="text-green-600 dark:text-green-400">+${escape_html(v.changeTotals.added)}</span> / <span class="text-amber-600 dark:text-amber-400">~${escape_html(v.changeTotals.modified)}</span> / <span class="text-red-600 dark:text-red-400">-${escape_html(v.changeTotals.removed)}</span>`);
												$$renderer.push(`<!--]--> <div class="text-muted-foreground">${escape_html(v.entityCount.toLocaleString())} entities</div></td><td class="py-3 text-right whitespace-nowrap"><div class="flex flex-wrap justify-end gap-1.5">`);
												Button($$renderer, {
													form: formId,
													type: "submit",
													variant: dirty ? "default" : "outline",
													size: "sm",
													disabled: !dirty,
													children: ($$renderer) => {
														$$renderer.push(`<!---->Save`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----> <form method="POST" action="?/toggleHidden"><input type="hidden" name="versionId"${attr("value", v.id)}/> <input type="hidden" name="isHidden"${attr("value", String(!v.isHidden))}/> `);
												Button($$renderer, {
													type: "submit",
													variant: v.isHidden ? "outline" : "destructive",
													size: "sm",
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(v.isHidden ? "Unhide" : "Hide")}`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----></form> `);
												if (!v.isHidden) {
													$$renderer.push("<!--[0-->");
													Button($$renderer, {
														href: `/server-config?v=${stringify(v.id)}`,
														variant: "ghost",
														size: "sm",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Inspect`);
														},
														$$slots: { default: true }
													});
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div></td></tr>`);
											}
											$$renderer.push(`<!--]--></tbody></table></div> `);
											if (filteredVersions().length > PER_PAGE) {
												$$renderer.push("<!--[0-->");
												{
													function children($$renderer, { pages, currentPage: activePage }) {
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
																	const each_array_2 = ensure_array_like(pages);
																	for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
																		let p = each_array_2[$$index_2];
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
																								isActive: activePage === p.value,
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
															count: filteredVersions().length,
															perPage: PER_PAGE,
															class: "mt-4",
															get page() {
																return currentPage;
															},
															set page($$value) {
																currentPage = $$value;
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

//# sourceMappingURL=_page.svelte.js.map