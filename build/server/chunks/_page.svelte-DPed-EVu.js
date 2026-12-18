import { f as escape_html, i as derived, k as ensure_array_like, g as attr, t as stringify } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { d as toDate, e as constructFrom, t as timeAgo, f as formatDate, b as factionNames, p as parsePlayerName } from './shared2-BSN17v0I.js';
import { C as Card, a as Card_content } from './card-CKyXKv4V.js';
import { T as Table, a as Table_header, b as Table_row, d as Table_body, f as Table_footer, c as Table_head, e as Table_cell } from './table-DVQQ75YL.js';
import { s as slug } from './slug-DXGOF2_Z.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './utils2-D48yj1HQ.js';

/**
 * The {@link addDays} function options.
 */

/**
 * @name addDays
 * @category Day Helpers
 * @summary Add the specified number of days to the given date.
 *
 * @description
 * Add the specified number of days to the given date.
 *
 * **You don't need date-fns\***:
 *
 * Temporal has a built-in `add` method on all its classes:
 *
 * - [`Temporal.Instant.prototype.add()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/Instant/add)
 * - [`Temporal.PlainDate.prototype.add()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/PlainDate/add)
 * - [`Temporal.PlainDateTime.prototype.add()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/PlainDateTime/add)
 * - [`Temporal.PlainTime.prototype.add()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/PlainTime/add)
 * - [`Temporal.PlainYearMonth.prototype.add()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/PlainYearMonth/add)
 * - [`Temporal.ZonedDateTime.prototype.add()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/ZonedDateTime/add)
 *
 * \* **Not really**, see: https://date-fns.org/you-dont-need-date-fns
 *
 * @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
 * @typeParam ResultDate - The result `Date` type, it is the type returned from the context function if it is passed, or inferred from the arguments.
 *
 * @param date - The date to be changed
 * @param amount - The amount of days to be added.
 * @param options - An object with options
 *
 * @returns The new date with the days added
 *
 * @example
 * // Add 10 days to 1 September 2014:
 * const result = addDays(new Date(2014, 8, 1), 10)
 * //=> Thu Sep 11 2014 00:00:00
 *
 * @example
 * // Using Temporal:
 * // Add 10 days to 1 September 2014:
 * Temporal.PlainDate.from("2014-09-01").add({ days: 10 }).toString();
 * //=> "2014-09-11"
 */
function addDays(date, amount, options) {
  const _date = toDate(date, options?.in);
  if (isNaN(amount)) return constructFrom(date, NaN);

  // If 0 days, no-op to avoid changing times in the hour before end of DST
  if (!amount) return _date;

  _date.setDate(_date.getDate() + amount);
  return _date;
}

/**
 * The {@link addMonths} function options.
 */

/**
 * @name addMonths
 * @category Month Helpers
 * @summary Add the specified number of months to the given date.
 *
 * @description
 * Add the specified number of months to the given date.
 *
 * @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
 * @typeParam ResultDate - The result `Date` type, it is the type returned from the context function if it is passed, or inferred from the arguments.
 *
 * @param date - The date to be changed
 * @param amount - The amount of months to be added.
 * @param options - The options object
 *
 * @returns The new date with the months added
 *
 * @example
 * // Add 5 months to 1 September 2014:
 * const result = addMonths(new Date(2014, 8, 1), 5)
 * //=> Sun Feb 01 2015 00:00:00
 *
 * // Add one month to 30 January 2023:
 * const result = addMonths(new Date(2023, 0, 30), 1)
 * //=> Tue Feb 28 2023 00:00:00
 */
function addMonths(date, amount, options) {
  const _date = toDate(date, options?.in);
  if (isNaN(amount)) return constructFrom(date, NaN);
  if (!amount) {
    // If 0 months, no-op to avoid changing times in the hour before end of DST
    return _date;
  }
  const dayOfMonth = _date.getDate();

  // The JS Date object supports date math by accepting out-of-bounds values for
  // month, day, etc. For example, new Date(2020, 0, 0) returns 31 Dec 2019 and
  // new Date(2020, 13, 1) returns 1 Feb 2021.  This is *almost* the behavior we
  // want except that dates will wrap around the end of a month, meaning that
  // new Date(2020, 13, 31) will return 3 Mar 2021 not 28 Feb 2021 as desired. So
  // we'll default to the end of the desired month by adding 1 to the desired
  // month and using a date of 0 to back up one day to the end of the desired
  // month.
  const endOfDesiredMonth = constructFrom(date, _date.getTime());
  endOfDesiredMonth.setMonth(_date.getMonth() + amount + 1, 0);
  const daysInMonth = endOfDesiredMonth.getDate();
  if (dayOfMonth >= daysInMonth) {
    // If we're already at the end of the month, then this is the correct date
    // and we're done.
    return endOfDesiredMonth;
  } else {
    // Otherwise, we now know that setting the original day-of-month value won't
    // cause an overflow, so set the desired day-of-month. Note that we can't
    // just set the date of `endOfDesiredMonth` because that object may have had
    // its time changed in the unusual case where where a DST transition was on
    // the last day of the month and its local time was in the hour skipped or
    // repeated next to a DST transition.  So we use `date` instead which is
    // guaranteed to still have the original time.
    _date.setFullYear(
      endOfDesiredMonth.getFullYear(),
      endOfDesiredMonth.getMonth(),
      dayOfMonth,
    );
    return _date;
  }
}

/**
 * @name isBefore
 * @category Common Helpers
 * @summary Is the first date before the second one?
 *
 * @description
 * Is the first date before the second one?
 *
 * @param date - The date that should be before the other one to return true
 * @param dateToCompare - The date to compare with
 *
 * @returns The first date is before the second date
 *
 * @example
 * // Is 10 July 1989 before 11 February 1987?
 * const result = isBefore(new Date(1989, 6, 10), new Date(1987, 1, 11))
 * //=> false
 */
function isBefore(date, dateToCompare) {
  return +toDate(date) < +toDate(dateToCompare);
}

/**
 * The {@link subDays} function options.
 */

/**
 * @name subDays
 * @category Day Helpers
 * @summary Subtract the specified number of days from the given date.
 *
 * @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
 * @typeParam ResultDate - The result `Date` type, it is the type returned from the context function if it is passed, or inferred from the arguments.
 *
 * @param date - The date to be changed
 * @param amount - The amount of days to be subtracted.
 * @param options - An object with options
 *
 * @returns The new date with the days subtracted
 *
 * @example
 * // Subtract 10 days from 1 September 2014:
 * const result = subDays(new Date(2014, 8, 1), 10)
 * //=> Fri Aug 22 2014 00:00:00
 */
function subDays(date, amount, options) {
  return addDays(date, -amount, options);
}

/**
 * The subMonths function options.
 */

/**
 * @name subMonths
 * @category Month Helpers
 * @summary Subtract the specified number of months from the given date.
 *
 * @description
 * Subtract the specified number of months from the given date.
 *
 * @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
 * @typeParam ResultDate - The result `Date` type, it is the type returned from the context function if it is passed, or inferred from the arguments.
 *
 * @param date - The date to be changed
 * @param amount - The amount of months to be subtracted.
 * @param options - An object with options
 *
 * @returns The new date with the months subtracted
 *
 * @example
 * // Subtract 5 months from 1 February 2015:
 * const result = subMonths(new Date(2015, 1, 1), 5)
 * //=> Mon Sep 01 2014 00:00:00
 */
function subMonths(date, amount, options) {
  return addMonths(date, -amount, options);
}

/**
 * The {@link sub} function options.
 */

/**
 * @name sub
 * @category Common Helpers
 * @summary Subtract the specified years, months, weeks, days, hours, minutes and seconds from the given date.
 *
 * @description
 * Subtract the specified years, months, weeks, days, hours, minutes and seconds from the given date.
 *
 * @typeParam DateType - The `Date` type, the function operates on. Gets inferred from passed arguments. Allows to use extensions like [`UTCDate`](https://github.com/date-fns/utc).
 * @typeParam ResultDate - The result `Date` type, it is the type returned from the context function if it is passed, or inferred from the arguments.
 *
 * @param date - The date to be changed
 * @param duration - The object with years, months, weeks, days, hours, minutes and seconds to be subtracted
 * @param options - An object with options
 *
 * | Key     | Description                        |
 * |---------|------------------------------------|
 * | years   | Amount of years to be subtracted   |
 * | months  | Amount of months to be subtracted  |
 * | weeks   | Amount of weeks to be subtracted   |
 * | days    | Amount of days to be subtracted    |
 * | hours   | Amount of hours to be subtracted   |
 * | minutes | Amount of minutes to be subtracted |
 * | seconds | Amount of seconds to be subtracted |
 *
 * All values default to 0
 *
 * @returns The new date with the seconds subtracted
 *
 * @example
 * // Subtract the following duration from 15 June 2017 15:29:20
 * const result = sub(new Date(2017, 5, 15, 15, 29, 20), {
 *   years: 2,
 *   months: 9,
 *   weeks: 1,
 *   days: 7,
 *   hours: 5,
 *   minutes: 9,
 *   seconds: 30
 * })
 * //=> Mon Sep 1 2014 10:19:50
 */
function sub(date, duration, options) {
  const {
    years = 0,
    months = 0,
    weeks = 0,
    days = 0,
    hours = 0,
    minutes = 0,
    seconds = 0,
  } = duration;

  const withoutMonths = subMonths(date, months + years * 12, options);
  const withoutDays = subDays(withoutMonths, days + weeks * 7, options);

  const minutesToSub = minutes + hours * 60;
  const secondsToSub = seconds + minutesToSub * 60;
  const msToSub = secondsToSub * 1000;

  return constructFrom(date, +withoutDays - msToSub);
}

//#region src/routes/(game-data)/faction-leaders/[[id]]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let title = derived(() => page.data.title);
		let updatedAt = derived(() => data.leaders.results[0].updatedAt);
		let nextLeaderDate = derived(() => page.url && nextLeaderCycleDate());
		let isOutdated = derived(() => page.url && isUpdatedAtOutdated());
		let totalPastLeaderListEfforts = derived(() => page.url && getTotalPastLeaderListEfforts());
		function isUpdatedAtOutdated() {
			const outdatedDate = sub(nextLeaderDate(), { days: 7 });
			return isBefore(updatedAt(), outdatedDate);
		}
		function factionTotalLeaderEffort(factionId) {
			return data.leaders.results.filter((leader) => leader.factionId === factionId).reduce((total, leader) => total + leader.efforts, 0);
		}
		function getTotalPastLeaderListEfforts() {
			return data.pastLeaderLists.results.reduce((total, list) => total + list.totalEfforts, 0);
		}
		function nextLeaderCycleDate() {
			const now = /* @__PURE__ */ new Date();
			const nextTuesday = new Date(now);
			const daysUntilNextTuesday = (9 - now.getUTCDay()) % 7;
			nextTuesday.setUTCDate(now.getUTCDate() + daysUntilNextTuesday);
			nextTuesday.setUTCHours(9, 21, 0, 0);
			if (isBefore(nextTuesday, now)) nextTuesday.setUTCDate(nextTuesday.getUTCDate() + 7);
			return nextTuesday;
		}
		$$renderer.push(`<h1>${escape_html(title())}</h1> `);
		if (!data.isHistoricSubmissionId) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p>Displays current faction leaders. Updated ${escape_html(timeAgo(updatedAt()))}. New leaders are chosen ${escape_html(timeAgo(nextLeaderDate()))}.</p> `);
			if (isOutdated()) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<p>Leader list is OUTDATED! Please wait for the next scan.</p>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<p>You are viewing a past leader list. <a href="/faction-leaders">Click here</a> for the current leader
		list.</p> <p><span class="font-medium">Date:</span> ${escape_html(formatDate(updatedAt()))} (${escape_html(timeAgo(updatedAt()))})</p>`);
		}
		$$renderer.push(`<!--]--> <ul class="mt-2 ml-6 list-disc"><li><a href="/faction-leaders/faction-effort">Faction Effort</a></li> <li><a href="/faction-leaders/leader-history">Leader History</a></li></ul> `);
		if (Card) {
			$$renderer.push("<!--[-->");
			Card($$renderer, {
				class: "my-4",
				children: ($$renderer) => {
					if (Card_content) {
						$$renderer.push("<!--[-->");
						Card_content($$renderer, {
							children: ($$renderer) => {
								if (data.leaders.success && data.leaders.results != null) {
									$$renderer.push("<!--[0-->");
									$$renderer.push(`<div class="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3"><!--[-->`);
									const each_array = ensure_array_like(factionNames);
									for (let factionIndex = 0, $$length = each_array.length; factionIndex < $$length; factionIndex++) {
										let faction = each_array[factionIndex];
										if (factionIndex !== 0) {
											$$renderer.push("<!--[0-->");
											const factionSlug = slug(faction);
											$$renderer.push(`<div><h2${attr("id", factionSlug)} class="mt-0!"><a${attr("href", `#${stringify(factionSlug)}`)}>${escape_html(faction)}</a></h2> `);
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
																						class: "w-full px-2",
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->Name`);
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
																	const each_array_1 = ensure_array_like(data.leaders.results.filter((leader) => leader.factionId === factionIndex));
																	for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
																		let leader = each_array_1[$$index];
																		if (Table_row) {
																			$$renderer.push("<!--[-->");
																			Table_row($$renderer, {
																				children: ($$renderer) => {
																					if (Table_cell) {
																						$$renderer.push("<!--[-->");
																						Table_cell($$renderer, {
																							class: "p-2 text-center font-medium",
																							children: ($$renderer) => {
																								$$renderer.push(`<!---->${escape_html(leader.rank)}`);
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
																								$$renderer.push(`<a${attr("href", `/players/${stringify(leader.userId)}`)}>${escape_html(parsePlayerName(leader.userName).displayName)}</a>`);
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
																								$$renderer.push(`<!---->${escape_html(leader.efforts.toLocaleString())}`);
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
														$$renderer.push(` `);
														if (Table_footer) {
															$$renderer.push("<!--[-->");
															Table_footer($$renderer, {
																children: ($$renderer) => {
																	if (Table_row) {
																		$$renderer.push("<!--[-->");
																		Table_row($$renderer, {
																			children: ($$renderer) => {
																				if (Table_cell) {
																					$$renderer.push("<!--[-->");
																					Table_cell($$renderer, {
																						class: "p-2",
																						colspan: 2,
																						children: ($$renderer) => {
																							$$renderer.push(`<!---->Total Effort`);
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
																							$$renderer.push(`<!---->${escape_html(page.url && factionTotalLeaderEffort(factionIndex).toLocaleString())}`);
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
		$$renderer.push(` `);
		if (data.pastLeaderLists.results) {
			$$renderer.push("<!--[0-->");
			if (Card) {
				$$renderer.push("<!--[-->");
				Card($$renderer, {
					class: "my-4 sm:w-fit max-h-svh overflow-auto scrollbar-thumb-accent",
					children: ($$renderer) => {
						if (Card_content) {
							$$renderer.push("<!--[-->");
							Card_content($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<h2 id="past-leader-lists" class="mt-0!"><a href="#past-leader-lists">Past Leader Lists</a></h2> `);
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
																					$$renderer.push(`<!---->ID`);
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
																				class: "min-w-24 px-2",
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
																				class: "px-2",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Top Faction`);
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
																				class: "px-2 text-right",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Total Effort`);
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
															const each_array_2 = ensure_array_like(data.pastLeaderLists.results);
															for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
																let list = each_array_2[$$index_2];
																if (Table_row) {
																	$$renderer.push("<!--[-->");
																	Table_row($$renderer, {
																		class: data.leaders.results[0].submissionId === list.submissionId ? "bg-muted/50" : "",
																		children: ($$renderer) => {
																			if (Table_cell) {
																				$$renderer.push("<!--[-->");
																				Table_cell($$renderer, {
																					class: "p-2 text-center font-medium",
																					children: ($$renderer) => {
																						$$renderer.push(`<a${attr("href", `/faction-leaders/${stringify(list.submissionId)}`)}>${escape_html(list.submissionId)}</a>`);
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
																						$$renderer.push(`<a${attr("href", `/faction-leaders/${stringify(list.submissionId)}`)}>${escape_html(formatDate(list.updatedAt, true))}</a>`);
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
																						$$renderer.push(`<!---->${escape_html(factionNames[list.topFactionEffortsId ?? 0])}`);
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
																						$$renderer.push(`<!---->${escape_html(list.topFactionEfforts.toLocaleString())}`);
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
																						$$renderer.push(`<!---->${escape_html(list.totalEfforts.toLocaleString())}`);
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
												$$renderer.push(` `);
												if (Table_footer) {
													$$renderer.push("<!--[-->");
													Table_footer($$renderer, {
														children: ($$renderer) => {
															if (Table_row) {
																$$renderer.push("<!--[-->");
																Table_row($$renderer, {
																	children: ($$renderer) => {
																		if (Table_cell) {
																			$$renderer.push("<!--[-->");
																			Table_cell($$renderer, {
																				class: "p-2",
																				colspan: 4,
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->Total Effort`);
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
																					$$renderer.push(`<!---->${escape_html(totalPastLeaderListEfforts().toLocaleString())}`);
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
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-DPed-EVu.js.map
