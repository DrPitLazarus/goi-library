import { a as derived, f as stringify, kt as attr, n as attr_style, s as ensure_array_like, t as attr_class, zt as escape_html } from "../../../../chunks/server2.js";
import "../../../../chunks/forms.js";
import { t as Badge } from "../../../../chunks/badge.js";
import { t as Button } from "../../../../chunks/button.js";
import { a as Card, i as Card_content, n as Card_header, r as Card_description, t as Card_title } from "../../../../chunks/card.js";
import { t as Input } from "../../../../chunks/input.js";
import { t as Label } from "../../../../chunks/label.js";
// src/routes/admin/customkit/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data, form } = $$props;
		let searchQuery = "";
		let statusFilter = "all";
		let cleanupDays = "30";
		let banSteamInput = "";
		let banReasonInput = "";
		function formatBytes(bytes) {
			if (bytes < 1024) return `${bytes} B`;
			if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
			return `${(bytes / 1048576).toFixed(2)} MB`;
		}
		function formatDate(iso) {
			const d = new Date(iso);
			if (Number.isNaN(d.getTime())) return iso;
			return d.toLocaleString();
		}
		let usagePercent = derived(() => {
			if (!data.stats || data.stats.maxTotalBytes <= 0) return 0;
			return Math.min(100, Math.round(data.stats.totalBytes / data.stats.maxTotalBytes * 100));
		});
		let filteredModels = derived(() => {
			const q = searchQuery.trim().toLowerCase();
			return data.models.filter((m) => {
				if (statusFilter === "public" && (!m.isPublic || m.isBanned)) return false;
				if (statusFilter === "private" && (m.isPublic || m.isBanned)) return false;
				if (statusFilter === "equipped" && m.equippedCount === 0) return false;
				if (statusFilter === "banned" && !m.isBanned) return false;
				if (!q) return true;
				return m.displayName.toLowerCase().includes(q) || m.modelId.toLowerCase().includes(q) || m.format.toLowerCase().includes(q) || String(m.uploaderId).includes(q) || (m.uploaderName?.toLowerCase().includes(q) ?? false) || (m.uploaderSteamId?.toLowerCase().includes(q) ?? false);
			});
		});
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<div class="mx-auto max-w-6xl space-y-6 px-4 py-6"><div class="flex flex-wrap items-center justify-between gap-4"><div><h1 class="text-2xl font-bold tracking-tight">CustomKit Admin</h1> <p class="text-sm text-muted-foreground">Manage uploaded player models, public server catalog, storage quota, and bans.</p></div> `);
			if (data.authenticated) {
				$$renderer.push(`<!--[0--><div class="flex flex-wrap items-center gap-2">`);
				Button($$renderer, {
					href: "/admin/server-config",
					variant: "outline",
					size: "sm",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Server Config Admin`);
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
				$$renderer.push(`<!----></form></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> `);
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
													$$renderer.push(`<!---->Set <code>CUSTOMKIT_ADMIN_SECRET</code> in your <code>.env</code> / Coolify environment
					variables and restart the server to enable <code>/admin/customkit</code>.`);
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
													$$renderer.push(`<!---->Enter your <code>CUSTOMKIT_ADMIN_SECRET</code> to manage CustomKit.`);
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
											placeholder: "Enter CUSTOMKIT_ADMIN_SECRET"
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
				$$renderer.push(`<!--[2--><div class="grid gap-4 md:grid-cols-3">`);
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
													$$renderer.push(`<!---->Storage Usage`);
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
													$$renderer.push(`<!---->${escape_html(formatBytes(data.stats.totalBytes))} / ${escape_html(formatBytes(data.stats.maxTotalBytes))}`);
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
									class: "space-y-2",
									children: ($$renderer) => {
										$$renderer.push(`<div class="h-2 w-full overflow-hidden rounded-full bg-secondary"><div${attr_class(`h-full transition-all ${usagePercent() >= 90 ? "bg-destructive" : "bg-primary"}`)}${attr_style(`width: ${stringify(usagePercent())}%`)}></div></div> <p class="truncate text-xs text-muted-foreground"${attr("title", data.stats.storageDir)}>${escape_html(usagePercent())}% used · Max upload ${escape_html(formatBytes(data.stats.maxUploadBytes))} ·
						${escape_html(data.stats.storageDir)}</p>`);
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
													$$renderer.push(`<!---->Stored Models`);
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
													$$renderer.push(`<!---->${escape_html(data.stats.totalModels)}`);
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
									class: "flex flex-wrap gap-2",
									children: ($$renderer) => {
										Badge($$renderer, {
											variant: "default",
											children: ($$renderer) => {
												$$renderer.push(`<!---->${escape_html(data.stats.publicModels)} Public`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> `);
										Badge($$renderer, {
											variant: "secondary",
											children: ($$renderer) => {
												$$renderer.push(`<!---->${escape_html(data.stats.activeLoadouts)} Active Loadouts`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> `);
										if (data.stats.bannedModels > 0) {
											$$renderer.push("<!--[0-->");
											Badge($$renderer, {
												variant: "destructive",
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(data.stats.bannedModels)} Banned`);
												},
												$$slots: { default: true }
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
													$$renderer.push(`<!---->Maintenance`);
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
												class: "text-base",
												children: ($$renderer) => {
													$$renderer.push(`<!---->Cleanup &amp; Rate Limits`);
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
									class: "space-y-2.5",
									children: ($$renderer) => {
										$$renderer.push(`<form method="POST" action="?/cleanup" class="flex items-center gap-2">`);
										Input($$renderer, {
											name: "maxAgeDays",
											type: "number",
											min: "1",
											max: "365",
											class: "w-20",
											get value() {
												return cleanupDays;
											},
											set value($$value) {
												cleanupDays = $$value;
												$$settled = false;
											}
										});
										$$renderer.push(`<!----> <span class="text-xs text-muted-foreground">days</span> `);
										Button($$renderer, {
											type: "submit",
											variant: "outline",
											size: "sm",
											children: ($$renderer) => {
												$$renderer.push(`<!---->Prune Unused`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----></form> <div class="flex flex-wrap items-center justify-between gap-2 pt-1"><span class="text-xs text-muted-foreground">Uploads: ${escape_html(data.stats.uploadLimit === 0 ? "∞" : `${data.stats.uploadLimit}/hr`)}
							· Trusted (${escape_html(data.stats.trustedUserCount)}): ${escape_html(data.stats.trustedUploadLimit === 0 ? "∞" : `${data.stats.trustedUploadLimit}/hr`)}</span> <form method="POST" action="?/clearRateLimits">`);
										Button($$renderer, {
											type: "submit",
											variant: "outline",
											size: "sm",
											children: ($$renderer) => {
												$$renderer.push(`<!---->Reset Limits`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----></form></div>`);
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
													$$renderer.push(`<!---->Models (${escape_html(filteredModels().length)})`);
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
													$$renderer.push(`<!---->Toggle Public to feature models in the in-game Server Catalog, or Ban/Delete unwanted
							files.`);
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
											placeholder: "Filter name, hash, uploader...",
											class: "w-60",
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
											"public",
											"private",
											"equipped",
											"banned"
										]);
										for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
											let f = each_array[$$index];
											Button($$renderer, {
												size: "sm",
												variant: statusFilter === f ? "default" : "outline",
												onclick: () => statusFilter = f,
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(f[0].toUpperCase() + f.slice(1))}`);
												},
												$$slots: { default: true }
											});
										}
										$$renderer.push(`<!--]--></div></div></div>`);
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
										if (filteredModels().length === 0) $$renderer.push(`<!--[0--><p class="py-6 text-center text-sm text-muted-foreground">No models match the current filter.</p>`);
										else {
											$$renderer.push(`<!--[-1--><div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="border-b border-border text-xs text-muted-foreground uppercase"><tr><th class="py-2 pr-3">Model</th><th class="py-2 pr-3">Format / Size</th><th class="py-2 pr-3">Uploader</th><th class="py-2 pr-3">Status</th><th class="py-2 pr-3">Last Accessed</th><th class="py-2 text-right">Actions</th></tr></thead><tbody class="divide-y divide-border"><!--[-->`);
											const each_array_1 = ensure_array_like(filteredModels());
											for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
												let m = each_array_1[$$index_1];
												$$renderer.push(`<tr class="align-middle"><td class="py-3 pr-3"><div class="font-medium">${escape_html(m.displayName)}</div> <div class="font-mono text-xs text-muted-foreground"${attr("title", m.sha256)}>${escape_html(m.sha256.slice(0, 12))}...</div></td><td class="py-3 pr-3 whitespace-nowrap">`);
												Badge($$renderer, {
													variant: "outline",
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(m.format.toUpperCase())}`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----> <span class="ml-1 text-xs">${escape_html(formatBytes(m.fileSize))}</span> `);
												if (!m.isBanned && !m.filePresentOnDisk) {
													$$renderer.push("<!--[0-->");
													Badge($$renderer, {
														variant: "destructive",
														class: "ml-1",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Missing on Disk`);
														},
														$$slots: { default: true }
													});
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></td><td class="py-3 pr-3 text-xs">`);
												if (m.uploaderName) $$renderer.push(`<!--[0--><a${attr("href", `/players/${stringify(m.uploaderId)}`)} class="underline hover:opacity-80">${escape_html(m.uploaderName)}</a> <span class="text-muted-foreground">(#${escape_html(m.uploaderId)})</span>`);
												else $$renderer.push(`<!--[-1--><span>User #${escape_html(m.uploaderId)}</span>`);
												$$renderer.push(`<!--]--> `);
												if (m.uploaderSteamId) $$renderer.push(`<!--[0--><div class="font-mono text-muted-foreground">${escape_html(m.uploaderSteamId)}</div>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></td><td class="py-3 pr-3"><div class="flex flex-wrap gap-1">`);
												if (m.isBanned) {
													$$renderer.push("<!--[0-->");
													Badge($$renderer, {
														variant: "destructive",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Banned`);
														},
														$$slots: { default: true }
													});
												} else if (m.isPublic) {
													$$renderer.push("<!--[1-->");
													Badge($$renderer, {
														variant: "default",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Public`);
														},
														$$slots: { default: true }
													});
												} else {
													$$renderer.push("<!--[-1-->");
													Badge($$renderer, {
														variant: "secondary",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Private`);
														},
														$$slots: { default: true }
													});
												}
												$$renderer.push(`<!--]--> `);
												if (m.equippedCount > 0) {
													$$renderer.push("<!--[0-->");
													Badge($$renderer, {
														variant: "outline",
														children: ($$renderer) => {
															$$renderer.push(`<!---->${escape_html(m.equippedCount)} equipped`);
														},
														$$slots: { default: true }
													});
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div></td><td class="py-3 pr-3 text-xs whitespace-nowrap text-muted-foreground">${escape_html(formatDate(m.lastAccessedAt))}</td><td class="py-3 text-right"><div class="flex flex-wrap justify-end gap-1.5">`);
												if (!m.isBanned) {
													$$renderer.push("<!--[0-->");
													Button($$renderer, {
														href: `/api/customkit/models/${stringify(m.modelId)}/download`,
														variant: "ghost",
														size: "sm",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Download`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----> <form method="POST" action="?/togglePublic"><input type="hidden" name="modelId"${attr("value", m.modelId)}/> <input type="hidden" name="isPublic"${attr("value", String(!m.isPublic))}/> `);
													Button($$renderer, {
														type: "submit",
														variant: "outline",
														size: "sm",
														children: ($$renderer) => {
															$$renderer.push(`<!---->${escape_html(m.isPublic ? "Unpublish" : "Publish")}`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----></form> <form method="POST" action="?/banModel"><input type="hidden" name="modelId"${attr("value", m.modelId)}/> `);
													Button($$renderer, {
														type: "submit",
														variant: "destructive",
														size: "sm",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Ban`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----></form>`);
												} else {
													$$renderer.push(`<!--[-1--><form method="POST" action="?/unbanModel"><input type="hidden" name="modelId"${attr("value", m.modelId)}/> `);
													Button($$renderer, {
														type: "submit",
														variant: "outline",
														size: "sm",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Unban`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----></form>`);
												}
												$$renderer.push(`<!--]--> <form method="POST" action="?/deleteModel"><input type="hidden" name="modelId"${attr("value", m.modelId)}/> `);
												Button($$renderer, {
													type: "submit",
													variant: "ghost",
													size: "sm",
													children: ($$renderer) => {
														$$renderer.push(`<!---->Delete`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----></form></div></td></tr>`);
											}
											$$renderer.push(`<!--]--></tbody></table></div>`);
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
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									children: ($$renderer) => {
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Player Loadouts (${escape_html(data.loadouts.length)})`);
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
													$$renderer.push(`<!---->Equipped models and client token locks. Use Reset Token if a player wiped their
					CustomKit.cfg.`);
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
										if (data.loadouts.length === 0) $$renderer.push(`<!--[0--><p class="py-4 text-center text-sm text-muted-foreground">No player loadouts recorded yet.</p>`);
										else {
											$$renderer.push(`<!--[-1--><div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="border-b border-border text-xs text-muted-foreground uppercase"><tr><th class="py-2 pr-3">Player</th><th class="py-2 pr-3">SteamID</th><th class="py-2 pr-3">Equipped Model</th><th class="py-2 pr-3">Token</th><th class="py-2 pr-3">Updated</th><th class="py-2 text-right">Actions</th></tr></thead><tbody class="divide-y divide-border"><!--[-->`);
											const each_array_2 = ensure_array_like(data.loadouts);
											for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
												let l = each_array_2[$$index_2];
												$$renderer.push(`<tr class="align-middle"><td class="py-2.5 pr-3"><div class="flex flex-wrap items-center gap-1.5">`);
												if (l.playerName) $$renderer.push(`<!--[0--><a${attr("href", `/players/${stringify(l.userId)}`)} class="font-medium underline hover:opacity-80">${escape_html(l.playerName)}</a> <span class="text-xs text-muted-foreground">(#${escape_html(l.userId)})</span>`);
												else $$renderer.push(`<!--[-1--><span class="font-medium">User #${escape_html(l.userId)}</span>`);
												$$renderer.push(`<!--]--> `);
												if (l.isTrusted) {
													$$renderer.push("<!--[0-->");
													Badge($$renderer, {
														variant: "default",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Trusted`);
														},
														$$slots: { default: true }
													});
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div></td><td class="py-2.5 pr-3 font-mono text-xs text-muted-foreground">${escape_html(l.steamId ?? "—")}</td><td class="py-2.5 pr-3 text-xs">`);
												if (l.modelId) {
													$$renderer.push(`<!--[0--><div class="font-medium">${escape_html(l.modelDisplayName ?? "Unknown")}</div> <div class="flex flex-wrap items-center gap-1.5"><span class="font-mono text-muted-foreground">${escape_html(l.modelId.slice(0, 12))}...</span> `);
													if (l.faceEnabled === false) {
														$$renderer.push("<!--[0-->");
														Badge($$renderer, {
															variant: "outline",
															children: ($$renderer) => {
																$$renderer.push(`<!---->Face Off`);
															},
															$$slots: { default: true }
														});
													} else if (l.faceExpression) {
														$$renderer.push("<!--[1-->");
														Badge($$renderer, {
															variant: "outline",
															children: ($$renderer) => {
																$$renderer.push(`<!---->${escape_html(l.faceExpression)}${escape_html(l.faceBlink === false ? " · no blink" : "")}`);
															},
															$$slots: { default: true }
														});
													} else $$renderer.push("<!--[-1-->");
													$$renderer.push(`<!--]--></div>`);
												} else $$renderer.push(`<!--[-1--><span class="text-muted-foreground">Vanilla</span>`);
												$$renderer.push(`<!--]--></td><td class="py-2.5 pr-3">`);
												Badge($$renderer, {
													variant: l.hasAuthToken ? "secondary" : "outline",
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(l.hasAuthToken ? "Bound" : "Unbound")}`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----></td><td class="py-2.5 pr-3 text-xs whitespace-nowrap text-muted-foreground">${escape_html(formatDate(l.updatedAt))}</td><td class="py-2.5 text-right"><div class="flex flex-wrap justify-end gap-1.5">`);
												if (l.modelId) {
													$$renderer.push(`<!--[0--><form method="POST" action="?/unequipPlayer"><input type="hidden" name="userId"${attr("value", l.userId)}/> `);
													Button($$renderer, {
														type: "submit",
														variant: "outline",
														size: "sm",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Unequip`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----></form>`);
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> `);
												if (l.hasAuthToken) {
													$$renderer.push(`<!--[0--><form method="POST" action="?/resetUserToken"><input type="hidden" name="userId"${attr("value", l.userId)}/> `);
													Button($$renderer, {
														type: "submit",
														variant: "outline",
														size: "sm",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Reset Token`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----></form>`);
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> `);
												if (l.steamId) {
													$$renderer.push(`<!--[0--><form method="POST" action="?/banSteam"><input type="hidden" name="steamId"${attr("value", l.steamId)}/> <input type="hidden" name="reason" value="Banned via CustomKit Admin"/> `);
													Button($$renderer, {
														type: "submit",
														variant: "destructive",
														size: "sm",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Ban Steam`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----></form>`);
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--></div></td></tr>`);
											}
											$$renderer.push(`<!--]--></tbody></table></div>`);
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
						children: ($$renderer) => {
							if (Card_header) {
								$$renderer.push("<!--[-->");
								Card_header($$renderer, {
									children: ($$renderer) => {
										if (Card_title) {
											$$renderer.push("<!--[-->");
											Card_title($$renderer, {
												children: ($$renderer) => {
													$$renderer.push(`<!---->Banned SteamIDs (${escape_html(data.bannedSteam.length)})`);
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
													$$renderer.push(`<!---->Block abusive accounts from uploading or syncing custom models.`);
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
									class: "space-y-4",
									children: ($$renderer) => {
										$$renderer.push(`<form method="POST" action="?/banSteam" class="flex flex-wrap items-end gap-3"><div class="space-y-1">`);
										Label($$renderer, {
											for: "ban-steam-id",
											children: ($$renderer) => {
												$$renderer.push(`<!---->SteamID`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> `);
										Input($$renderer, {
											id: "ban-steam-id",
											name: "steamId",
											required: true,
											placeholder: "7656119...",
											class: "w-52 font-mono",
											get value() {
												return banSteamInput;
											},
											set value($$value) {
												banSteamInput = $$value;
												$$settled = false;
											}
										});
										$$renderer.push(`<!----></div> <div class="min-w-56 flex-1 space-y-1">`);
										Label($$renderer, {
											for: "ban-reason",
											children: ($$renderer) => {
												$$renderer.push(`<!---->Reason (optional)`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----> `);
										Input($$renderer, {
											id: "ban-reason",
											name: "reason",
											placeholder: "Reason for ban",
											get value() {
												return banReasonInput;
											},
											set value($$value) {
												banReasonInput = $$value;
												$$settled = false;
											}
										});
										$$renderer.push(`<!----></div> `);
										Button($$renderer, {
											type: "submit",
											variant: "destructive",
											children: ($$renderer) => {
												$$renderer.push(`<!---->Ban SteamID`);
											},
											$$slots: { default: true }
										});
										$$renderer.push(`<!----></form> `);
										if (data.bannedSteam.length > 0) {
											$$renderer.push(`<!--[0--><div class="divide-y divide-border rounded-md border"><!--[-->`);
											const each_array_3 = ensure_array_like(data.bannedSteam);
											for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
												let b = each_array_3[$$index_3];
												$$renderer.push(`<div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"><div><span class="font-mono font-medium">${escape_html(b.steamId)}</span> `);
												if (b.reason) $$renderer.push(`<!--[0--><span class="ml-2 text-xs text-muted-foreground">— ${escape_html(b.reason)}</span>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> <span class="ml-2 text-xs text-muted-foreground">(${escape_html(formatDate(b.createdAt))})</span></div> <form method="POST" action="?/unbanSteam"><input type="hidden" name="steamId"${attr("value", b.steamId)}/> `);
												Button($$renderer, {
													type: "submit",
													variant: "outline",
													size: "sm",
													children: ($$renderer) => {
														$$renderer.push(`<!---->Unban`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----></form></div>`);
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