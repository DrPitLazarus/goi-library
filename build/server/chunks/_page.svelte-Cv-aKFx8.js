import { f as escape_html, g as attr, t as stringify, i as derived, k as ensure_array_like } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { h as hidePcFromPlayerName, b as factionNames, f as formatDate } from './shared2-BSN17v0I.js';
import { C as Card, a as Card_content } from './card-CKyXKv4V.js';
import { I as Input } from './input-Cpdmxo_q.js';
import { B as Button } from './button-Bixx7Jiz.js';
import { T as Table, a as Table_header, d as Table_body, b as Table_row, c as Table_head, e as Table_cell } from './table-DVQQ75YL.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';

//#region src/routes/(game-data)/faction-leaders/leader-history/[[id]]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let title = derived(() => data.title);
		let history = derived(() => data.history);
		let stats = derived(() => data.stats);
		let searchValue = page.url.searchParams.get("search") ?? "";
		let playerSearchResults = derived(() => data.playerSearchResults);
		$$renderer.push(`<h1>${escape_html(title())}</h1> <p>View a player's faction leader history. `);
		if (history()?.results.length) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<a${attr("href", `/players/${stringify(history().results[0].userId)}`)}>View player page.</a>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></p> <div class="flex gap-2 flex-col sm:flex-row flex-wrap my-4"><div class="flex gap-2 flex-col w-full sm:w-fit">`);
		if (!history()?.results) {
			$$renderer.push("<!--[0-->");
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<form class="flex gap-2">`);
									Input($$renderer, {
										type: "text",
										name: "search",
										value: searchValue,
										placeholder: "Search by player name",
										class: "grow"
									});
									$$renderer.push(`<!----> <div class="flex gap-2">`);
									Button($$renderer, {
										variant: "outline",
										type: "submit",
										children: ($$renderer) => {
											$$renderer.push(`<!---->Search`);
										},
										$$slots: { default: true }
									});
									$$renderer.push(`<!----></div></form> `);
									if (playerSearchResults().results?.length >= 0) {
										$$renderer.push("<!--[0-->");
										$$renderer.push(`<p class="mt-4">${escape_html(playerSearchResults().results.length.toLocaleString())} results found.</p> <div class="mt-2">`);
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
																						$$renderer.push(`<!---->Player`);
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
																					class: "px-2",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->Times`);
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
																						$$renderer.push(`<!---->Top Effort`);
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
																					class: "px-2 min-w-18 text-right",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->Effort`);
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
																const each_array = ensure_array_like(playerSearchResults().results);
																for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
																	let player = each_array[$$index];
																	if (Table_row) {
																		$$renderer.push("<!--[-->");
																		Table_row($$renderer, {
																			children: ($$renderer) => {
																				if (Table_cell) {
																					$$renderer.push("<!--[-->");
																					Table_cell($$renderer, {
																						class: "p-2",
																						children: ($$renderer) => {
																							$$renderer.push(`<a${attr("href", `/faction-leaders/leader-history/${player.userId}`)} title="View player's leader history.">${escape_html(hidePcFromPlayerName(player.userName))}</a>`);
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
																						class: "p-2",
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->${escape_html(player.timesAsLeader)}`);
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
																						class: "p-2 text-right",
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->${escape_html(player.topEffort.toLocaleString())}`);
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
																						class: "p-2 text-right",
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->${escape_html(player.effort.toLocaleString())}`);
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
		$$renderer.push(`<!--]--> `);
		if (history()?.results) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="flex gap-2 flex-col w-full sm:w-fit">`);
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<h3 class="mt-0!">Lifetime Stats</h3> <ul><li><span class="font-medium">Total Effort:</span> ${escape_html(stats().lifetime.totalEffort.toLocaleString())}</li> <li><span class="font-medium">Times as Leader:</span> ${escape_html(stats().lifetime.timesAsLeader.toLocaleString())}</li></ul> <div class="mt-2 overflow-auto">`);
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
																				class: "px-2 min-w-34",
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
																					$$renderer.push(`<!---->Times`);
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
																				class: "px-2 min-w-18 text-right",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Top Effort`);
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
																				class: "px-2 min-w-18 text-right",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Effort`);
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
															const each_array_1 = ensure_array_like(stats().lifetime.factionStats);
															for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
																let entry = each_array_1[$$index_1];
																if (Table_row) {
																	$$renderer.push("<!--[-->");
																	Table_row($$renderer, {
																		children: ($$renderer) => {
																			if (Table_cell) {
																				$$renderer.push("<!--[-->");
																				Table_cell($$renderer, {
																					class: "p-2",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(factionNames[entry.factionId])}`);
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
																					class: "p-2 text-right",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(entry.timesAsLeader.toLocaleString())}`);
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
																					class: "p-2 text-right",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(entry.topEffort.toLocaleString())}`);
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
																					class: "p-2 text-right",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(entry.totalEffort.toLocaleString())}`);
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
			$$renderer.push(`</div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (history()?.results) {
			$$renderer.push("<!--[0-->");
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<h3 class="mt-0!">Leader History</h3> <p>${escape_html(history().results.length.toLocaleString())} result${escape_html(history().results.length === 1 ? "" : "s")} found.</p> <div class="mt-2">`);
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
																					$$renderer.push(`<!---->Date`);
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
																				class: "px-2 min-w-34",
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
																					$$renderer.push(`<!---->Rank`);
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
																				class: "px-2 min-w-18 text-right",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Effort`);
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
															const each_array_2 = ensure_array_like(history().results);
															for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
																let entry = each_array_2[$$index_2];
																if (Table_row) {
																	$$renderer.push("<!--[-->");
																	Table_row($$renderer, {
																		children: ($$renderer) => {
																			if (Table_cell) {
																				$$renderer.push("<!--[-->");
																				Table_cell($$renderer, {
																					class: "p-2",
																					children: ($$renderer) => {
																						$$renderer.push(`<a${attr("href", `/faction-leaders/${entry.submissionId}`)} title="View faction leader list.">${escape_html(formatDate(entry.updatedAt, true))}</a>`);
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
																					class: "p-2",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(factionNames[entry.factionId])}`);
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
																					class: "p-2 text-right",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(entry.rank)}`);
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
																					class: "p-2 text-right",
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(entry.efforts.toLocaleString())}`);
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
		$$renderer.push(`<!--]--></div></div>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-Cv-aKFx8.js.map
