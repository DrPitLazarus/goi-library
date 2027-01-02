import { a as derived, f as stringify, kt as attr, s as ensure_array_like, zt as escape_html } from "../../../../chunks/server2.js";
import { t as page } from "../../../../chunks/state.js";
import { n as goto } from "../../../../chunks/navigation.js";
import { a as formatDuration, c as parsePlayerName, l as timeAgo, o as formatLevels } from "../../../../chunks/shared2.js";
import { a as Card, i as Card_content } from "../../../../chunks/card.js";
import { t as Input } from "../../../../chunks/input.js";
import { t as Button } from "../../../../chunks/button.js";
import { a as Select_label, i as Select_item, n as Select_trigger, o as Select_group, r as Select_content, t as Root } from "../../../../chunks/select.js";
import { a as Pagination_item, i as Pagination_link, n as Pagination_next_button, o as Pagination_content, r as Pagination_prev_button, s as Pagination } from "../../../../chunks/pagination.js";
// src/routes/(game-data)/players/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const sortOptions = [
			{
				value: "totalPlayTime-desc",
				label: "Total Play Time"
			},
			{
				value: "totalLevels-desc",
				label: "Total Levels"
			},
			{
				value: "lastOnline-desc",
				label: "Last Online"
			},
			{
				value: "id",
				label: "Lowest ID"
			},
			{
				value: "id-desc",
				label: "Highest ID"
			},
			{
				value: "name",
				label: "Name A-Z"
			},
			{
				value: "name-desc",
				label: "Name Z-A"
			}
		];
		let getPageFromUrl = () => {
			const raw = page.url.searchParams.get("page");
			return raw && /^[1-9]\d*$/.test(raw) ? Number(raw) : 1;
		};
		let getSelectedSortFromUrl = () => sortOptions.find((option) => option.value === page.url.searchParams.get("sort"))?.value ?? sortOptions[0].value;
		let currentPage = getPageFromUrl();
		let searchValue = page.url.searchParams.get("search") || "";
		let selectedSort = getSelectedSortFromUrl();
		function handlePageChange(pageNumber) {
			const newSearchParams = new URLSearchParams(page.url.search);
			newSearchParams.set("page", pageNumber.toString());
			goto(`?${newSearchParams.toString()}`);
		}
		function displayFactionTag(tag) {
			if (tag === null) return "";
			return `[${tag}] `;
		}
		function displayPlayerSubtitle(playerObject) {
			let selectedSortOnLoad = getSelectedSortFromUrl();
			if (selectedSortOnLoad === "lastOnline-desc") return timeAgo(playerObject.lastOnline);
			if (selectedSortOnLoad === "totalLevels-desc") return `${formatLevels(playerObject.ranks)} T${playerObject.ranksTotal}`;
			return formatDuration(playerObject.playedTimeTotal);
		}
		let selectedSortLabel = derived(() => sortOptions.find((option) => option.value === selectedSort)?.label || sortOptions[0].label);
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>There are ${escape_html(data.players?.tableRowCount?.toLocaleString())} discovered players. Each page displays up
	to ${escape_html(data.players?.itemsPerPage?.toLocaleString())}
	items.</p> `);
			if (data.players.items !== data.players.tableRowCount) $$renderer.push(`<!--[0--><p>${escape_html(data.players.items?.toLocaleString())} items matched your search.</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					class: "my-4",
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<form class="grid max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2" action="">`);
									Input($$renderer, {
										type: "text",
										name: "search",
										placeholder: "Search by name",
										class: "basis-full sm:basis-1/2",
										get value() {
											return searchValue;
										},
										set value($$value) {
											searchValue = $$value;
											$$settled = false;
										}
									});
									$$renderer.push(`<!----> <div class="flex basis-1/2 gap-2">`);
									if (Root) {
										$$renderer.push("<!--[-->");
										Root($$renderer, {
											type: "single",
											name: "sort",
											get value() {
												return selectedSort;
											},
											set value($$value) {
												selectedSort = $$value;
												$$settled = false;
											},
											children: ($$renderer) => {
												if (Select_trigger) {
													$$renderer.push("<!--[-->");
													Select_trigger($$renderer, {
														class: "grow",
														children: ($$renderer) => {
															$$renderer.push(`<!---->${escape_html(selectedSortLabel())}`);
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
																		if (Select_label) {
																			$$renderer.push("<!--[-->");
																			Select_label($$renderer, {
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Sort by...`);
																				},
																				$$slots: { default: true }
																			});
																			$$renderer.push("<!--]-->");
																		} else {
																			$$renderer.push("<!--[!-->");
																			$$renderer.push("<!--]-->");
																		}
																		$$renderer.push(` <!--[-->`);
																		const each_array = ensure_array_like(sortOptions);
																		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
																			let option = each_array[$$index];
																			if (Select_item) {
																				$$renderer.push("<!--[-->");
																				Select_item($$renderer, {
																					value: option.value,
																					label: option.label,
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
										type: "submit",
										children: ($$renderer) => {
											$$renderer.push(`<!---->Search`);
										},
										$$slots: { default: true }
									});
									$$renderer.push(`<!----></div></form> `);
									if (data.players.success && data.players.results != null) {
										$$renderer.push(`<!--[0--><div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"><!--[-->`);
										const each_array_1 = ensure_array_like(data.players.results);
										for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
											let player = each_array_1[$$index_1];
											$$renderer.push(`<div class="mt-2"><a${attr("href", `/players/${stringify(player.id)}`)}><p class="m-0! text-xl">${escape_html(displayFactionTag(player.clanTag))}${escape_html(parsePlayerName(player.name).displayName)}</p> <p class="m-0!">${escape_html(displayPlayerSubtitle(player))}</p></a></div>`);
										}
										$$renderer.push(`<!--]--></div>`);
									} else $$renderer.push("<!--[-1-->");
									$$renderer.push(`<!--]--> `);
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
														const each_array_2 = ensure_array_like(pages);
														for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
															let page = each_array_2[$$index_2];
															if (page.type === "ellipsis") $$renderer.push("<!--[0-->");
															else {
																$$renderer.push("<!--[-1-->");
																if (Pagination_item) {
																	$$renderer.push("<!--[-->");
																	Pagination_item($$renderer, {
																		children: ($$renderer) => {
																			if (Pagination_link) {
																				$$renderer.push("<!--[-->");
																				Pagination_link($$renderer, {
																					page,
																					isActive: currentPage === page.value,
																					children: ($$renderer) => {
																						$$renderer.push(`<!---->${escape_html(page.value)}`);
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
												count: data.players.items ?? 1,
												perPage: data.players.itemsPerPage,
												onPageChange: handlePageChange,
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

//# sourceMappingURL=_page.svelte.js.map