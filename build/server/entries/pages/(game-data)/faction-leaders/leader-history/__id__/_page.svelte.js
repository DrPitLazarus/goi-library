import { a as derived, f as stringify, kt as attr, s as ensure_array_like, zt as escape_html } from "../../../../../../chunks/server2.js";
import { t as page } from "../../../../../../chunks/state.js";
import { i as formatDate, r as factionNames, s as hidePcFromPlayerName } from "../../../../../../chunks/shared2.js";
import { a as Card, i as Card_content } from "../../../../../../chunks/card.js";
import { a as Table_cell, n as Table_header, o as Table_body, r as Table_head, s as Table, t as Table_row } from "../../../../../../chunks/table.js";
import { t as Input } from "../../../../../../chunks/input.js";
import { t as Button } from "../../../../../../chunks/button.js";
import "../../../../../../chunks/navigation.js";
// src/routes/(game-data)/faction-leaders/leader-history/[[id]]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let title = derived(() => data.title);
		let history = derived(() => data.history);
		let stats = derived(() => data.stats);
		let searchValue = page.url.searchParams.get("search") ?? "";
		let playerSearchResults = derived(() => data.playerSearchResults);
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(title())}</h1> <p>View a player's faction leader history. `);
			if (history()?.results.length) $$renderer.push(`<!--[0--><a${attr("href", `/players/${stringify(history().results[0].userId)}`)}>View player page.</a>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p> <div class="my-4 flex flex-col flex-wrap gap-2 sm:flex-row"><div class="flex w-full flex-col gap-2 sm:w-fit">`);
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
											placeholder: "Search by player name",
											class: "grow",
											get value() {
												return searchValue;
											},
											set value($$value) {
												searchValue = $$value;
												$$settled = false;
											}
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
											$$renderer.push(`<!--[0--><p class="mt-4">${escape_html(playerSearchResults().results.length.toLocaleString())} results found.</p> <div class="mt-2">`);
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
																						class: "min-w-18 px-2 text-right",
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
				$$renderer.push(`<!--[0--><div class="flex w-full flex-col gap-2 sm:w-fit">`);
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
																					class: "min-w-34 px-2",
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
																					class: "min-w-18 px-2 text-right",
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
																					class: "min-w-18 px-2 text-right",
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
																					class: "min-w-34 px-2",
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
																					class: "min-w-18 px-2 text-right",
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