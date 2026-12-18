import { f as escape_html, k as ensure_array_like, g as attr, t as stringify, i as derived } from './index.js-kKVsl7iS.js';
import { p as page, g as goto } from './state-BhvdH_mg.js';
import { C as Card, a as Card_content } from './card-CKyXKv4V.js';
import { I as Input } from './input-Cpdmxo_q.js';
import { B as Button } from './button-Bixx7Jiz.js';
import { R as Root, S as Select_trigger, a as Select_content, b as Select_group, c as Select_label, d as Select_item } from './select-bBfGrtp_.js';
import { P as Pagination, a as Pagination_content, b as Pagination_item, c as Pagination_prev_button, d as Pagination_link, e as Pagination_next_button } from './pagination-CXDdGtkq.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';
import './chevron-right-CrF_3zwV.js';

//#region src/routes/(game-data)/clans/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const sortOptions = [
			{
				value: "commendations-desc",
				label: "Most Commendations"
			},
			{
				value: "commendations",
				label: "Least Commendations"
			},
			{
				value: "members-desc",
				label: "Most Members"
			},
			{
				value: "members",
				label: "Least Members"
			},
			{
				value: "id-desc",
				label: "Highest ID"
			},
			{
				value: "id",
				label: "Lowest ID"
			},
			{
				value: "tag",
				label: "Tag A-Z"
			},
			{
				value: "tag-desc",
				label: "Tag Z-A"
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
		let { data } = $$props;
		let currentPage = 1;
		let searchValue = "";
		let sortValue = "";
		let selectedSort = sortOptions[0];
		function handlePageChange(pageNumber) {
			const newSearchParams = new URLSearchParams(page.url.searchParams);
			newSearchParams.set("page", pageNumber.toString());
			goto(`?${newSearchParams.toString()}`);
		}
		function updateValuesFromUrl() {
			currentPage = parseInt(page.url.searchParams.get("page") ?? "1");
			searchValue = page.url.searchParams.get("search") || "";
			sortValue = page.url.searchParams.get("sort") || "commendations-desc";
			selectedSort = sortOptions.find((option) => option.value === sortValue) || sortOptions[0];
		}
		updateValuesFromUrl();
		let selectedSortLabel = derived(() => sortOptions.find((option) => option.value === selectedSort.value)?.label || sortOptions[0].label);
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>There are ${escape_html(data.clans.tableRowCount?.toLocaleString())} clans created by players. Each page displays
	up to ${escape_html(data.clans.itemsPerPage?.toLocaleString())}
	items.</p> `);
			if (data.clans.items !== data.clans.tableRowCount) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<p>${escape_html(data.clans.items?.toLocaleString())} items matched your search.</p>`);
			} else $$renderer.push("<!--[-1-->");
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
										value: searchValue,
										placeholder: "Search by tag or name",
										class: "basis-full sm:basis-1/2"
									});
									$$renderer.push(`<!----> <div class="flex basis-1/2 gap-2">`);
									if (Root) {
										$$renderer.push("<!--[-->");
										Root($$renderer, {
											type: "single",
											name: "sort",
											get value() {
												return selectedSort.value;
											},
											set value($$value) {
												selectedSort.value = $$value;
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
									if (data.clans.success && data.clans.results != null) {
										$$renderer.push("<!--[0-->");
										$$renderer.push(`<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"><!--[-->`);
										const each_array_1 = ensure_array_like(data.clans.results);
										for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
											let clan = each_array_1[$$index_1];
											$$renderer.push(`<div class="mt-2"><a${attr("href", `/clans/${stringify(clan.id)}`)}><p class="m-0! text-xl">[${escape_html(clan.tag)}] ${escape_html(clan.name)}</p> <p class="m-0!">${escape_html(clan.memberCount.toLocaleString())} members
								${escape_html(clan.commendations.toLocaleString())} commendations</p></a></div>`);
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
												count: data.clans.items ?? 1,
												perPage: data.clans.itemsPerPage,
												page: currentPage,
												onPageChange: handlePageChange,
												class: "mt-4",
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
//# sourceMappingURL=_page.svelte-WOuwRem3.js.map
