import { d as bind_props, s as spread_props, x as props_id, b as attributes, i as derived, c as clsx$1, f as escape_html } from './index.js-kKVsl7iS.js';
import { I as Icon } from './Icon-irmqY8TL.js';
import { c as cn } from './utils2-D48yj1HQ.js';
import { C as Chevron_right } from './chevron-right-CrF_3zwV.js';
import { b as buttonVariants } from './button-Bixx7Jiz.js';
import { c as createBitsAttrs, e as createId, b as boxWith, f as attachRef, m as mergeProps } from './create-id-C8wVB6oH.js';
import { n as noop, C as Context, u as useId, H as HOME, A as ARROW_UP, e as ARROW_RIGHT, f as ARROW_LEFT, g as ARROW_DOWN } from './select-bBfGrtp_.js';

//#region node_modules/.pnpm/bits-ui@2.18.1_@internation_a44775aed2dda47fc6b190a30548e459/node_modules/bits-ui/dist/internal/locale.js
/**
* Detects the text direction in the element.
* @returns {Direction} The text direction ('ltr' for left-to-right or 'rtl' for right-to-left).
*/
function getElemDirection(elem) {
	return window.getComputedStyle(elem).getPropertyValue("direction");
}
/**
* A utility function that returns the next key based on the direction and orientation.
*/
function getNextKey(dir = "ltr", orientation = "horizontal") {
	return {
		horizontal: dir === "rtl" ? ARROW_LEFT : ARROW_RIGHT,
		vertical: ARROW_DOWN
	}[orientation];
}
/**
* A utility function that returns the previous key based on the direction and orientation.
*/
function getPrevKey(dir = "ltr", orientation = "horizontal") {
	return {
		horizontal: dir === "rtl" ? ARROW_RIGHT : ARROW_LEFT,
		vertical: ARROW_UP
	}[orientation];
}
/**
* A utility function that returns the next and previous keys based on the direction
* and orientation.
*/
function getDirectionalKeys(dir = "ltr", orientation = "horizontal") {
	if (!["ltr", "rtl"].includes(dir)) dir = "ltr";
	if (!["horizontal", "vertical"].includes(orientation)) orientation = "horizontal";
	return {
		nextKey: getNextKey(dir, orientation),
		prevKey: getPrevKey(dir, orientation)
	};
}
//#endregion
//#region node_modules/.pnpm/bits-ui@2.18.1_@internation_a44775aed2dda47fc6b190a30548e459/node_modules/bits-ui/dist/bits/pagination/pagination.svelte.js
var paginationAttrs = createBitsAttrs({
	component: "pagination",
	parts: [
		"root",
		"page",
		"prev",
		"next"
	]
});
var PaginationRootContext = new Context("Pagination.Root");
var PaginationRootState = class PaginationRootState {
	static create(opts) {
		return PaginationRootContext.set(new PaginationRootState(opts));
	}
	opts;
	attachment;
	#totalPages = derived(() => {
		if (this.opts.count.current === 0) return 1;
		return Math.ceil(this.opts.count.current / this.opts.perPage.current);
	});
	get totalPages() {
		return this.#totalPages();
	}
	set totalPages($$value) {
		return this.#totalPages($$value);
	}
	#range = derived(() => {
		const start = (this.opts.page.current - 1) * this.opts.perPage.current;
		const end = Math.min(start + this.opts.perPage.current, this.opts.count.current);
		return {
			start: start + 1,
			end
		};
	});
	get range() {
		return this.#range();
	}
	set range($$value) {
		return this.#range($$value);
	}
	#pages = derived(() => getPageItems({
		page: this.opts.page.current,
		totalPages: this.totalPages,
		siblingCount: this.opts.siblingCount.current
	}));
	get pages() {
		return this.#pages();
	}
	set pages($$value) {
		return this.#pages($$value);
	}
	#hasPrevPage = derived(() => this.opts.page.current > 1);
	get hasPrevPage() {
		return this.#hasPrevPage();
	}
	set hasPrevPage($$value) {
		return this.#hasPrevPage($$value);
	}
	#hasNextPage = derived(() => this.opts.page.current < this.totalPages);
	get hasNextPage() {
		return this.#hasNextPage();
	}
	set hasNextPage($$value) {
		return this.#hasNextPage($$value);
	}
	constructor(opts) {
		this.opts = opts;
		this.attachment = attachRef(this.opts.ref);
	}
	setPage(page) {
		this.opts.page.current = page;
	}
	getPageTriggerNodes() {
		const node = this.opts.ref.current;
		if (!node) return [];
		return Array.from(node.querySelectorAll("[data-pagination-page]"));
	}
	getButtonNode(type) {
		const node = this.opts.ref.current;
		if (!node) return;
		return node.querySelector(paginationAttrs.selector(type));
	}
	prevPage() {
		this.opts.page.current = Math.max(this.opts.page.current - 1, 1);
	}
	nextPage() {
		this.opts.page.current = Math.min(this.opts.page.current + 1, this.totalPages);
	}
	#snippetProps = derived(() => ({
		pages: this.pages,
		range: this.range,
		currentPage: this.opts.page.current
	}));
	get snippetProps() {
		return this.#snippetProps();
	}
	set snippetProps($$value) {
		return this.#snippetProps($$value);
	}
	#props = derived(() => ({
		id: this.opts.id.current,
		"data-orientation": this.opts.orientation.current,
		[paginationAttrs.root]: "",
		...this.attachment
	}));
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
};
var PaginationPageState = class PaginationPageState {
	static create(opts) {
		return new PaginationPageState(opts, PaginationRootContext.get());
	}
	opts;
	root;
	attachment;
	#isSelected = derived(() => this.opts.page.current.value === this.root.opts.page.current);
	constructor(opts, root) {
		this.opts = opts;
		this.root = root;
		this.attachment = attachRef(this.opts.ref);
		this.onclick = this.onclick.bind(this);
		this.onkeydown = this.onkeydown.bind(this);
	}
	onclick(e) {
		if (this.opts.disabled.current) return;
		if (e.button !== 0) return;
		this.root.setPage(this.opts.page.current.value);
	}
	onkeydown(e) {
		if (e.key === " " || e.key === "Enter") {
			e.preventDefault();
			this.root.setPage(this.opts.page.current.value);
		} else handleTriggerKeydown(e, this.opts.ref.current, this.root);
	}
	#props = derived(() => ({
		id: this.opts.id.current,
		"aria-label": `Page ${this.opts.page.current.value}`,
		"data-value": `${this.opts.page.current.value}`,
		"data-selected": this.#isSelected() ? "" : void 0,
		[paginationAttrs.page]: "",
		onclick: this.onclick,
		onkeydown: this.onkeydown,
		...this.attachment
	}));
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
};
var PaginationButtonState = class PaginationButtonState {
	static create(opts) {
		return new PaginationButtonState(opts, PaginationRootContext.get());
	}
	opts;
	root;
	attachment;
	constructor(opts, root) {
		this.opts = opts;
		this.root = root;
		this.attachment = attachRef(this.opts.ref);
		this.onclick = this.onclick.bind(this);
		this.onkeydown = this.onkeydown.bind(this);
	}
	#action() {
		this.opts.type === "prev" ? this.root.prevPage() : this.root.nextPage();
	}
	#isDisabled = derived(() => {
		if (this.opts.disabled.current) return true;
		if (this.opts.type === "prev") return !this.root.hasPrevPage;
		if (this.opts.type === "next") return !this.root.hasNextPage;
		return false;
	});
	onclick(e) {
		if (this.opts.disabled.current) return;
		if (e.button !== 0) return;
		this.#action();
	}
	onkeydown(e) {
		if (e.key === " " || e.key === "Enter") {
			e.preventDefault();
			this.#action();
		} else handleTriggerKeydown(e, this.opts.ref.current, this.root);
	}
	#props = derived(() => ({
		id: this.opts.id.current,
		[paginationAttrs[this.opts.type]]: "",
		disabled: this.#isDisabled(),
		onclick: this.onclick,
		onkeydown: this.onkeydown,
		...this.attachment
	}));
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
};
function handleTriggerKeydown(e, node, root) {
	if (!node || !root.opts.ref.current) return;
	const items = root.getPageTriggerNodes();
	const nextButton = root.getButtonNode("next");
	const prevButton = root.getButtonNode("prev");
	if (prevButton) items.unshift(prevButton);
	if (nextButton) items.push(nextButton);
	const currentIndex = items.indexOf(node);
	const { nextKey, prevKey } = getDirectionalKeys(getElemDirection(root.opts.ref.current), root.opts.orientation.current);
	const loop = root.opts.loop.current;
	let itemIndex = {
		[nextKey]: currentIndex + 1,
		[prevKey]: currentIndex - 1,
		[HOME]: 0,
		["End"]: items.length - 1
	}[e.key];
	if (itemIndex === void 0) return;
	e.preventDefault();
	if (itemIndex < 0 && loop) itemIndex = items.length - 1;
	else if (itemIndex === items.length && loop) itemIndex = 0;
	const itemToFocus = items[itemIndex];
	if (!itemToFocus) return;
	itemToFocus.focus();
}
/**
* Returns an array of page items used to render out the
* pagination page triggers.
*
* Credit: https://github.com/melt-ui/melt-ui
*/
function getPageItems({ page = 1, totalPages, siblingCount = 1 }) {
	const pageItems = [];
	const pagesToShow = /* @__PURE__ */ new Set([1, totalPages]);
	const firstItemWithSiblings = 3 + siblingCount;
	const lastItemWithSiblings = totalPages - 2 - siblingCount;
	if (firstItemWithSiblings > lastItemWithSiblings) for (let i = 2; i <= totalPages - 1; i++) pagesToShow.add(i);
	else if (page < firstItemWithSiblings) for (let i = 2; i <= Math.min(firstItemWithSiblings, totalPages); i++) pagesToShow.add(i);
	else if (page > lastItemWithSiblings) for (let i = totalPages - 1; i >= Math.max(lastItemWithSiblings, 2); i--) pagesToShow.add(i);
	else for (let i = Math.max(page - siblingCount, 2); i <= Math.min(page + siblingCount, totalPages); i++) pagesToShow.add(i);
	function addPage(value) {
		pageItems.push({
			type: "page",
			value,
			key: `page-${value}`
		});
	}
	function addEllipsis() {
		const id = useId();
		pageItems.push({
			type: "ellipsis",
			key: `ellipsis-${id}`
		});
	}
	let lastNumber = 0;
	for (const p of Array.from(pagesToShow).sort((a, b) => a - b)) {
		if (p - lastNumber > 1) addEllipsis();
		addPage(p);
		lastNumber = p;
	}
	return pageItems;
}
//#endregion
//#region node_modules/.pnpm/bits-ui@2.18.1_@internation_a44775aed2dda47fc6b190a30548e459/node_modules/bits-ui/dist/bits/pagination/components/pagination.svelte
function Pagination$1($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId(uid), count, perPage = 1, page = 1, ref = null, siblingCount = 1, onPageChange = noop, loop = false, orientation = "horizontal", child, children, $$slots, $$events, ...restProps } = $$props;
		const rootState = PaginationRootState.create({
			id: boxWith(() => id),
			count: boxWith(() => count),
			perPage: boxWith(() => perPage),
			page: boxWith(() => page, (v) => {
				page = v;
				onPageChange?.(v);
			}),
			loop: boxWith(() => loop),
			siblingCount: boxWith(() => siblingCount),
			orientation: boxWith(() => orientation),
			ref: boxWith(() => ref, (v) => ref = v)
		});
		const mergedProps = derived(() => mergeProps(restProps, rootState.props));
		if (child) {
			$$renderer.push("<!--[0-->");
			child($$renderer, {
				props: mergedProps(),
				...rootState.snippetProps
			});
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<div${attributes({ ...mergedProps() })}>`);
			children?.($$renderer, rootState.snippetProps);
			$$renderer.push(`<!----></div>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, {
			page,
			ref
		});
	});
}
//#endregion
//#region node_modules/.pnpm/bits-ui@2.18.1_@internation_a44775aed2dda47fc6b190a30548e459/node_modules/bits-ui/dist/bits/pagination/components/pagination-prev-button.svelte
function Pagination_prev_button$1($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId(uid), child, children, ref = null, type = "button", disabled = false, $$slots, $$events, ...restProps } = $$props;
		const prevButtonState = PaginationButtonState.create({
			type: "prev",
			id: boxWith(() => id),
			ref: boxWith(() => ref, (v) => ref = v),
			disabled: boxWith(() => Boolean(disabled))
		});
		const mergedProps = derived(() => mergeProps(restProps, prevButtonState.props, { type }));
		if (child) {
			$$renderer.push("<!--[0-->");
			child($$renderer, { props: mergedProps() });
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<button${attributes({ ...mergedProps() })}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></button>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region node_modules/.pnpm/bits-ui@2.18.1_@internation_a44775aed2dda47fc6b190a30548e459/node_modules/bits-ui/dist/bits/pagination/components/pagination-next-button.svelte
function Pagination_next_button$1($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId(uid), child, children, ref = null, type = "button", disabled = false, $$slots, $$events, ...restProps } = $$props;
		const nextButtonState = PaginationButtonState.create({
			type: "next",
			id: boxWith(() => id),
			ref: boxWith(() => ref, (v) => ref = v),
			disabled: boxWith(() => Boolean(disabled))
		});
		const mergedProps = derived(() => mergeProps(restProps, nextButtonState.props, { type }));
		if (child) {
			$$renderer.push("<!--[0-->");
			child($$renderer, { props: mergedProps() });
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<button${attributes({ ...mergedProps() })}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></button>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region node_modules/.pnpm/bits-ui@2.18.1_@internation_a44775aed2dda47fc6b190a30548e459/node_modules/bits-ui/dist/bits/pagination/components/pagination-page.svelte
function Pagination_page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId(uid), page, child, children, type = "button", ref = null, disabled = false, $$slots, $$events, ...restProps } = $$props;
		const pageState = PaginationPageState.create({
			id: boxWith(() => id),
			page: boxWith(() => page),
			ref: boxWith(() => ref, (v) => ref = v),
			disabled: boxWith(() => Boolean(disabled))
		});
		const mergedProps = derived(() => mergeProps(restProps, pageState.props, { type }));
		if (child) {
			$$renderer.push("<!--[0-->");
			child($$renderer, { props: mergedProps() });
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<button${attributes({ ...mergedProps() })}>`);
			if (children) {
				$$renderer.push("<!--[0-->");
				children?.($$renderer);
				$$renderer.push(`<!---->`);
			} else {
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`${escape_html(page.value)}`);
			}
			$$renderer.push(`<!--]--></button>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/lib/components/ui/pagination/pagination.svelte
function Pagination($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, count = 0, perPage = 10, page = 1, siblingCount = 1, $$slots, $$events, ...restProps } = $$props;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (Pagination$1) {
				$$renderer.push("<!--[-->");
				Pagination$1($$renderer, spread_props([
					{
						role: "navigation",
						"aria-label": "pagination",
						"data-slot": "pagination",
						class: cn("mx-auto flex w-full justify-center", className),
						count,
						perPage,
						siblingCount
					},
					restProps,
					{
						get ref() {
							return ref;
						},
						set ref($$value) {
							ref = $$value;
							$$settled = false;
						},
						get page() {
							return page;
						},
						set page($$value) {
							page = $$value;
							$$settled = false;
						}
					}
				]));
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
		bind_props($$props, {
			ref,
			page
		});
	});
}
//#endregion
//#region src/lib/components/ui/pagination/pagination-content.svelte
function Pagination_content($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, children, $$slots, $$events, ...restProps } = $$props;
		$$renderer.push(`<ul${attributes({
			"data-slot": "pagination-content",
			class: clsx$1(cn("flex flex-row items-center gap-1", className)),
			...restProps
		})}>`);
		children?.($$renderer);
		$$renderer.push(`<!----></ul>`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/lib/components/ui/pagination/pagination-item.svelte
function Pagination_item($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, children, $$slots, $$events, ...restProps } = $$props;
		$$renderer.push(`<li${attributes({
			"data-slot": "pagination-item",
			...restProps
		})}>`);
		children?.($$renderer);
		$$renderer.push(`<!----></li>`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/lib/components/ui/pagination/pagination-link.svelte
function Pagination_link($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, size = "icon", isActive, page, children, $$slots, $$events, ...restProps } = $$props;
		function Fallback($$renderer) {
			$$renderer.push(`<!---->${escape_html(page.value)}`);
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (Pagination_page) {
				$$renderer.push("<!--[-->");
				Pagination_page($$renderer, spread_props([
					{
						page,
						"aria-current": isActive ? "page" : void 0,
						"data-slot": "pagination-link",
						"data-active": isActive,
						class: cn(buttonVariants({
							variant: isActive ? "outline" : "ghost",
							size
						}), className),
						children: children || Fallback
					},
					restProps,
					{
						get ref() {
							return ref;
						},
						set ref($$value) {
							ref = $$value;
							$$settled = false;
						}
					}
				]));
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
		bind_props($$props, { ref });
	});
}
//#endregion
//#region node_modules/.pnpm/@lucide+svelte@1.22.0_svelte@5.56.4/node_modules/@lucide/svelte/dist/icons/chevron-left.svelte
function Chevron_left($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Icon($$renderer, spread_props([
		{ name: "chevron-left" },
		props,
		{ iconNode: [["path", { "d": "m15 18-6-6 6-6" }]] }
	]));
}
//#endregion
//#region src/lib/components/ui/pagination/pagination-prev-button.svelte
function Fallback$1($$renderer) {
	Chevron_left($$renderer, { class: "size-4" });
}
function Pagination_prev_button($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, children, $$slots, $$events, ...restProps } = $$props;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (Pagination_prev_button$1) {
				$$renderer.push("<!--[-->");
				Pagination_prev_button$1($$renderer, spread_props([
					{
						"aria-label": "Go to previous page",
						class: cn(buttonVariants({
							size: "default",
							variant: "ghost",
							class: "gap-1 px-2.5 sm:pl-2.5"
						}), className),
						children: children || Fallback$1
					},
					restProps,
					{
						get ref() {
							return ref;
						},
						set ref($$value) {
							ref = $$value;
							$$settled = false;
						}
					}
				]));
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
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/lib/components/ui/pagination/pagination-next-button.svelte
function Fallback($$renderer) {
	Chevron_right($$renderer, { class: "size-4" });
}
function Pagination_next_button($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, children, $$slots, $$events, ...restProps } = $$props;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (Pagination_next_button$1) {
				$$renderer.push("<!--[-->");
				Pagination_next_button$1($$renderer, spread_props([
					{
						"aria-label": "Go to next page",
						class: cn(buttonVariants({
							size: "default",
							variant: "ghost",
							class: "gap-1 px-2.5 sm:pr-2.5"
						}), className),
						children: children || Fallback
					},
					restProps,
					{
						get ref() {
							return ref;
						},
						set ref($$value) {
							ref = $$value;
							$$settled = false;
						}
					}
				]));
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
		bind_props($$props, { ref });
	});
}

export { Pagination as P, Pagination_content as a, Pagination_item as b, Pagination_prev_button as c, Pagination_link as d, Pagination_next_button as e };
//# sourceMappingURL=pagination-CXDdGtkq.js.map
