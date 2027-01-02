import { a as createEmptyCrewPreset, c as encodeShipBuild, d as mergeSavedBuilds, f as parseBuildsImportText, h as serializeSavedBuildsExport, i as createDefaultShipBuild, l as formatGunSize, m as sanitizeShipBuild, n as SAVED_BUILDS_STORAGE_KEY, o as createSavedBuildEntry, r as computeSideViewReaches, s as decodeShipBuild, u as hasPveSelection, v as willDescriptionFitInEmbed, y as willTitleFitInEmbed } from "./ship-builder.js";
import { It as run, a as derived, c as head, d as spread_props, i as bind_props, kt as attr, l as props_id, n as attr_style, r as attributes, s as ensure_array_like, t as attr_class, zt as escape_html } from "./server2.js";
import "./index-server.js";
import { t as page } from "./state.js";
import { t as appName } from "./shared2.js";
import { t as Icon } from "./Icon.js";
import { a as Card } from "./card.js";
import { t as Input } from "./input.js";
import { t as Button } from "./button.js";
import { c as getDataTransitionAttrs, d as mergeProps, g as boxWith, l as attachRef, n as boolToEmptyStrOrUndef, o as createBitsAttrs, s as getDataOpenClosed, t as createId } from "./create-id.js";
import { c as Scroll_lock, d as Escape_layer, f as Dismissible_layer, i as Select_item, l as Text_selection_layer, m as PresenceManager, n as Select_trigger, o as Select_group, p as Portal, r as Select_content, s as Select_trigger$1, t as Root, u as Focus_scope } from "./select.js";
import { D as Context, E as watch, n as noop$1, r as registerBitAgent } from "./use-id.js";
import { t as Label } from "./label.js";
import { n as goto } from "./navigation.js";
import { a as pyramidion_exports, c as junker_exports, d as galleon_exports, f as crusader_exports, i as shrike_exports, l as judgement_exports, n as squid_exports, o as mobula_exports, p as corsair_exports, r as spire_exports, s as magnate_exports, t as stormbreaker_exports, u as goldfish_exports } from "./stormbreaker.js";
import { S as item1013_exports, _ as item1374_exports, a as item198_exports, b as item117_exports, c as item194_exports, d as item1776_exports, f as item1775_exports, g as item1411_exports, h as item171_exports, i as item199_exports, l as item1884_exports, m as item172_exports, n as item206_exports, o as item195_exports, p as item1773_exports, r as item204_exports, s as item1943_exports, t as item951_exports, u as item1777_exports, v as item1329_exports, x as item114_exports, y as item1328_exports } from "./item951.js";
import { a as item1885_exports, c as item1774_exports, d as item1660_exports, f as item1086_exports, i as item203_exports, l as item173_exports, n as item838_exports, o as item1779_exports, r as item2069_exports, s as item1778_exports, t as item920_exports, u as item1661_exports } from "./item920.js";
import { A as skill25_exports, B as skill14_exports, C as skill4_exports, D as skill3_exports, E as skill32_exports, F as skill19_exports, G as skill1_exports, H as skill12_exports, I as skill18_exports, K as skill0_exports, L as skill17_exports, M as skill23_exports, N as skill22_exports, O as skill27_exports, P as skill21_exports, R as skill16_exports, S as skill5_exports, T as skill33_exports, U as skill11_exports, V as skill13_exports, W as skill10_exports, _ as skill55_exports, a as skill7_exports, b as skill51_exports, c as skill67_exports, d as skill61_exports, f as skill60_exports, g as skill56_exports, h as skill57_exports, i as skill70_exports, j as skill24_exports, k as skill26_exports, l as skill63_exports, m as skill58_exports, n as skill76_exports, o as skill69_exports, p as skill59_exports, r as skill71_exports, s as skill68_exports, t as skill9_exports, u as skill62_exports, v as skill54_exports, w as skill35_exports, x as skill50_exports, y as skill52_exports, z as skill15_exports } from "./skill9.js";
import { t as ServerConfigVersionSelect } from "./ServerConfigVersionSelect.js";
import { t as GUN_DIAGRAM_COLORS } from "./ShipGunArcDiagram.js";
// node_modules/.pnpm/bits-ui@2.24.2_@internation_667546661d423f451f5ad865addfff0d/node_modules/bits-ui/dist/bits/dialog/dialog.svelte.js
var dialogAttrs = createBitsAttrs({
	component: "dialog",
	parts: [
		"content",
		"trigger",
		"overlay",
		"title",
		"description",
		"close",
		"cancel",
		"action"
	]
});
var DialogRootContext = new Context("Dialog.Root | AlertDialog.Root");
var DialogRootState = class DialogRootState {
	static create(opts) {
		const parent = DialogRootContext.getOr(null);
		return DialogRootContext.set(new DialogRootState(opts, parent));
	}
	opts;
	triggerNode = null;
	contentNode = null;
	overlayNode = null;
	descriptionNode = null;
	contentId = void 0;
	titleId = void 0;
	triggerId = void 0;
	descriptionId = void 0;
	cancelNode = null;
	nestedOpenCount = 0;
	depth;
	parent;
	contentPresence;
	overlayPresence;
	constructor(opts, parent) {
		this.opts = opts;
		this.parent = parent;
		this.depth = parent ? parent.depth + 1 : 0;
		this.handleOpen = this.handleOpen.bind(this);
		this.handleClose = this.handleClose.bind(this);
		this.contentPresence = new PresenceManager({
			ref: boxWith(() => this.contentNode),
			open: this.opts.open,
			enabled: true,
			onComplete: () => {
				this.opts.onOpenChangeComplete.current(this.opts.open.current);
			}
		});
		this.overlayPresence = new PresenceManager({
			ref: boxWith(() => this.overlayNode),
			open: this.opts.open,
			enabled: true
		});
		watch(() => this.opts.open.current, (isOpen) => {
			if (!this.parent) return;
			if (isOpen) this.parent.incrementNested();
			else this.parent.decrementNested();
		}, { lazy: true });
		registerBitAgent(this, {
			component: this.opts.variant.current,
			getElements: () => [...this.opts.open.current && this.contentNode ? [this.contentNode] : [], this.triggerNode],
			getState: () => ({ open: this.opts.open.current }),
			getText: () => {
				if (!this.opts.open.current || !this.contentNode) return [];
				const doc = this.contentNode.ownerDocument;
				return [this.titleId ? doc.getElementById(this.titleId) : null, this.descriptionNode];
			},
			pressTarget: {
				getContainer: () => this.contentNode,
				exposeButtons: true,
				open: () => this.handleOpen()
			},
			actions: {
				setOpen: (open) => {
					if (open) this.handleOpen();
					else this.handleClose();
				},
				open: () => this.handleOpen(),
				close: () => this.handleClose()
			}
		});
	}
	handleOpen() {
		if (this.opts.open.current) return;
		this.opts.open.current = true;
	}
	handleClose() {
		if (!this.opts.open.current) return;
		this.opts.open.current = false;
	}
	getBitsAttr = (part) => {
		return dialogAttrs.getAttr(part, this.opts.variant.current);
	};
	incrementNested() {
		this.nestedOpenCount++;
		this.parent?.incrementNested();
	}
	decrementNested() {
		if (this.nestedOpenCount === 0) return;
		this.nestedOpenCount--;
		this.parent?.decrementNested();
	}
	#sharedProps = derived(() => ({ "data-state": getDataOpenClosed(this.opts.open.current) }));
	get sharedProps() {
		return this.#sharedProps();
	}
	set sharedProps($$value) {
		return this.#sharedProps($$value);
	}
};
var DialogCloseState = class DialogCloseState {
	static create(opts) {
		return new DialogCloseState(opts, DialogRootContext.get());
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
	onclick(e) {
		if (this.opts.disabled.current) return;
		if (e.button > 0) return;
		this.root.handleClose();
	}
	onkeydown(e) {
		if (this.opts.disabled.current) return;
		if (e.key === " " || e.key === "Enter") {
			e.preventDefault();
			this.root.handleClose();
		}
	}
	#props = derived(() => ({
		id: this.opts.id.current,
		[this.root.getBitsAttr(this.opts.variant.current)]: "",
		onclick: this.onclick,
		onkeydown: this.onkeydown,
		disabled: this.opts.disabled.current ? true : void 0,
		tabindex: 0,
		...this.root.sharedProps,
		...this.attachment
	}));
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
};
var DialogTitleState = class DialogTitleState {
	static create(opts) {
		return new DialogTitleState(opts, DialogRootContext.get());
	}
	opts;
	root;
	attachment;
	constructor(opts, root) {
		this.opts = opts;
		this.root = root;
		this.root.titleId = this.opts.id.current;
		this.attachment = attachRef(this.opts.ref);
		watch.pre(() => this.opts.id.current, (id) => {
			this.root.titleId = id;
		});
	}
	#props = derived(() => ({
		id: this.opts.id.current,
		role: "heading",
		"aria-level": this.opts.level.current,
		[this.root.getBitsAttr("title")]: "",
		...this.root.sharedProps,
		...this.attachment
	}));
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
};
var DialogDescriptionState = class DialogDescriptionState {
	static create(opts) {
		return new DialogDescriptionState(opts, DialogRootContext.get());
	}
	opts;
	root;
	attachment;
	constructor(opts, root) {
		this.opts = opts;
		this.root = root;
		this.root.descriptionId = this.opts.id.current;
		this.attachment = attachRef(this.opts.ref, (v) => {
			this.root.descriptionNode = v;
		});
		watch.pre(() => this.opts.id.current, (id) => {
			this.root.descriptionId = id;
		});
	}
	#props = derived(() => ({
		id: this.opts.id.current,
		[this.root.getBitsAttr("description")]: "",
		...this.root.sharedProps,
		...this.attachment
	}));
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
};
var DialogContentState = class DialogContentState {
	static create(opts) {
		return new DialogContentState(opts, DialogRootContext.get());
	}
	opts;
	root;
	attachment;
	constructor(opts, root) {
		this.opts = opts;
		this.root = root;
		this.attachment = attachRef(this.opts.ref, (v) => {
			this.root.contentNode = v;
			this.root.contentId = v?.id;
		});
	}
	#snippetProps = derived(() => ({ open: this.root.opts.open.current }));
	get snippetProps() {
		return this.#snippetProps();
	}
	set snippetProps($$value) {
		return this.#snippetProps($$value);
	}
	#props = derived(() => ({
		id: this.opts.id.current,
		role: this.root.opts.variant.current === "alert-dialog" ? "alertdialog" : "dialog",
		"aria-modal": "true",
		"aria-describedby": this.root.descriptionId,
		"aria-labelledby": this.root.titleId,
		[this.root.getBitsAttr("content")]: "",
		style: {
			pointerEvents: "auto",
			outline: this.root.opts.variant.current === "alert-dialog" ? "none" : void 0,
			"--bits-dialog-depth": this.root.depth,
			"--bits-dialog-nested-count": this.root.nestedOpenCount,
			contain: "layout style"
		},
		tabindex: this.root.opts.variant.current === "alert-dialog" ? -1 : void 0,
		"data-nested-open": boolToEmptyStrOrUndef(this.root.nestedOpenCount > 0),
		"data-nested": boolToEmptyStrOrUndef(this.root.parent !== null),
		...getDataTransitionAttrs(this.root.contentPresence.transitionStatus),
		...this.root.sharedProps,
		...this.attachment
	}));
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
	get shouldRender() {
		return this.root.contentPresence.shouldRender;
	}
};
var DialogOverlayState = class DialogOverlayState {
	static create(opts) {
		return new DialogOverlayState(opts, DialogRootContext.get());
	}
	opts;
	root;
	attachment;
	constructor(opts, root) {
		this.opts = opts;
		this.root = root;
		this.attachment = attachRef(this.opts.ref, (v) => this.root.overlayNode = v);
	}
	#snippetProps = derived(() => ({ open: this.root.opts.open.current }));
	get snippetProps() {
		return this.#snippetProps();
	}
	set snippetProps($$value) {
		return this.#snippetProps($$value);
	}
	#props = derived(() => ({
		id: this.opts.id.current,
		[this.root.getBitsAttr("overlay")]: "",
		style: {
			pointerEvents: "auto",
			"--bits-dialog-depth": this.root.depth,
			"--bits-dialog-nested-count": this.root.nestedOpenCount
		},
		"data-nested-open": boolToEmptyStrOrUndef(this.root.nestedOpenCount > 0),
		"data-nested": boolToEmptyStrOrUndef(this.root.parent !== null),
		...getDataTransitionAttrs(this.root.overlayPresence.transitionStatus),
		...this.root.sharedProps,
		...this.attachment
	}));
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
	get shouldRender() {
		return this.root.overlayPresence.shouldRender;
	}
};
// node_modules/.pnpm/bits-ui@2.24.2_@internation_667546661d423f451f5ad865addfff0d/node_modules/bits-ui/dist/bits/dialog/components/dialog-title.svelte
function Dialog_title($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId(uid), ref = null, child, children, level = 2, $$slots, $$events, ...restProps } = $$props;
		const titleState = DialogTitleState.create({
			id: boxWith(() => id),
			level: boxWith(() => level),
			ref: boxWith(() => ref, (v) => ref = v)
		});
		const mergedProps = derived(() => mergeProps(restProps, titleState.props));
		if (child) {
			$$renderer.push("<!--[0-->");
			child($$renderer, { props: mergedProps() });
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push(`<!--[-1--><div${attributes({ ...mergedProps() })}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></div>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
// node_modules/.pnpm/bits-ui@2.24.2_@internation_667546661d423f451f5ad865addfff0d/node_modules/bits-ui/dist/bits/dialog/components/dialog-overlay.svelte
function Dialog_overlay($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId(uid), forceMount = false, child, children, ref = null, $$slots, $$events, ...restProps } = $$props;
		const overlayState = DialogOverlayState.create({
			id: boxWith(() => id),
			ref: boxWith(() => ref, (v) => ref = v)
		});
		const mergedProps = derived(() => mergeProps(restProps, overlayState.props));
		if (overlayState.shouldRender || forceMount) {
			$$renderer.push("<!--[0-->");
			if (child) {
				$$renderer.push("<!--[0-->");
				child($$renderer, {
					props: mergeProps(mergedProps()),
					...overlayState.snippetProps
				});
				$$renderer.push(`<!---->`);
			} else {
				$$renderer.push(`<!--[-1--><div${attributes({ ...mergeProps(mergedProps()) })}>`);
				children?.($$renderer, overlayState.snippetProps);
				$$renderer.push(`<!----></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
// node_modules/.pnpm/bits-ui@2.24.2_@internation_667546661d423f451f5ad865addfff0d/node_modules/bits-ui/dist/bits/dialog/components/dialog-description.svelte
function Dialog_description($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId(uid), children, child, ref = null, $$slots, $$events, ...restProps } = $$props;
		const descriptionState = DialogDescriptionState.create({
			id: boxWith(() => id),
			ref: boxWith(() => ref, (v) => ref = v)
		});
		const mergedProps = derived(() => mergeProps(restProps, descriptionState.props));
		if (child) {
			$$renderer.push("<!--[0-->");
			child($$renderer, { props: mergedProps() });
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push(`<!--[-1--><div${attributes({ ...mergedProps() })}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></div>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
// node_modules/.pnpm/bits-ui@2.24.2_@internation_667546661d423f451f5ad865addfff0d/node_modules/bits-ui/dist/bits/dialog/components/dialog.svelte
function Dialog($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { open = false, onOpenChange = noop$1, onOpenChangeComplete = noop$1, children } = $$props;
		DialogRootState.create({
			variant: boxWith(() => "dialog"),
			open: boxWith(() => open, (v) => {
				open = v;
				onOpenChange(v);
			}),
			onOpenChangeComplete: boxWith(() => onOpenChangeComplete)
		});
		children?.($$renderer);
		$$renderer.push(`<!---->`);
		bind_props($$props, { open });
	});
}
// node_modules/.pnpm/bits-ui@2.24.2_@internation_667546661d423f451f5ad865addfff0d/node_modules/bits-ui/dist/bits/dialog/components/dialog-close.svelte
function Dialog_close($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { children, child, id = createId(uid), ref = null, disabled = false, $$slots, $$events, ...restProps } = $$props;
		const closeState = DialogCloseState.create({
			variant: boxWith(() => "close"),
			id: boxWith(() => id),
			ref: boxWith(() => ref, (v) => ref = v),
			disabled: boxWith(() => Boolean(disabled))
		});
		const mergedProps = derived(() => mergeProps(restProps, closeState.props));
		if (child) {
			$$renderer.push("<!--[0-->");
			child($$renderer, { props: mergedProps() });
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push(`<!--[-1--><button${attributes({ ...mergedProps() })}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></button>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
// node_modules/.pnpm/bits-ui@2.24.2_@internation_667546661d423f451f5ad865addfff0d/node_modules/bits-ui/dist/bits/dialog/components/dialog-content.svelte
function Dialog_content($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId(uid), children, child, ref = null, forceMount = false, onCloseAutoFocus = noop$1, onOpenAutoFocus = noop$1, onEscapeKeydown = noop$1, onInteractOutside = noop$1, trapFocus = true, preventScroll = true, preventOverflowTextSelection = true, restoreScrollDelay = null, preventBodyPointerEvents = true, $$slots, $$events, ...restProps } = $$props;
		const contentState = DialogContentState.create({
			id: boxWith(() => id),
			ref: boxWith(() => ref, (v) => ref = v)
		});
		const blockPointer = () => preventBodyPointerEvents || !contentState.root.overlayNode;
		const mergedProps = derived(() => mergeProps(restProps, contentState.props));
		if (contentState.shouldRender || forceMount) {
			$$renderer.push("<!--[0-->");
			{
				function focusScope($$renderer, { props: focusScopeProps }) {
					Escape_layer($$renderer, spread_props([mergedProps(), {
						enabled: contentState.root.opts.open.current,
						ref: contentState.opts.ref,
						onEscapeKeydown: (e) => {
							onEscapeKeydown(e);
							if (e.defaultPrevented) return;
							contentState.root.handleClose();
						},
						children: ($$renderer) => {
							Dismissible_layer($$renderer, spread_props([mergedProps(), {
								ref: contentState.opts.ref,
								enabled: contentState.root.opts.open.current,
								onInteractOutside: (e) => {
									onInteractOutside(e);
									if (e.defaultPrevented) return;
									contentState.root.handleClose();
								},
								children: ($$renderer) => {
									Text_selection_layer($$renderer, spread_props([mergedProps(), {
										preventOverflowTextSelection,
										ref: contentState.opts.ref,
										enabled: contentState.root.opts.open.current,
										children: ($$renderer) => {
											if (child) {
												$$renderer.push("<!--[0-->");
												if (contentState.root.opts.open.current) {
													$$renderer.push("<!--[0-->");
													Scroll_lock($$renderer, {
														preventScroll,
														restoreScrollDelay,
														blockPointer
													});
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> `);
												child($$renderer, {
													props: mergeProps(mergedProps(), focusScopeProps),
													...contentState.snippetProps
												});
												$$renderer.push(`<!---->`);
											} else {
												$$renderer.push("<!--[-1-->");
												Scroll_lock($$renderer, {
													preventScroll,
													blockPointer
												});
												$$renderer.push(`<!----> <div${attributes({ ...mergeProps(mergedProps(), focusScopeProps) })}>`);
												children?.($$renderer);
												$$renderer.push(`<!----></div>`);
											}
											$$renderer.push(`<!--]-->`);
										},
										$$slots: { default: true }
									}]));
								},
								$$slots: { default: true }
							}]));
						},
						$$slots: { default: true }
					}]));
				}
				Focus_scope($$renderer, {
					ref: contentState.opts.ref,
					loop: true,
					trapFocus,
					enabled: contentState.root.opts.open.current,
					onOpenAutoFocus,
					onCloseAutoFocus,
					focusScope,
					$$slots: { focusScope: true }
				});
			}
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
// src/lib/components/ShipBuilderArcViews.svelte
function ShipBuilderArcViews($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ship, equippedGuns, highlightedSlot = null } = $$props;
		const RANGE_OPTIONS = [
			{
				value: "auto",
				label: "Auto"
			},
			{
				value: 500,
				label: "500m"
			},
			{
				value: 1e3,
				label: "1000m"
			},
			{
				value: 1500,
				label: "1500m"
			},
			{
				value: 2500,
				label: "2500m"
			},
			{
				value: 3e3,
				label: "3000m"
			}
		];
		const AUTO_CEILINGS = [
			500,
			750,
			1e3,
			1500,
			2e3,
			2500,
			3e3
		];
		let rangeScale = "auto";
		const VIEW_SIZE = 440;
		const CENTER = VIEW_SIZE / 2;
		const MAX_RADIUS = 180;
		const HULL_HALF_MAX = 36;
		const EMPTY_ARROW_LEN = 24;
		let maxEquippedRange = derived(() => {
			let max = 0;
			for (const gun of equippedGuns) if (gun && gun.range > max) max = gun.range;
			return max;
		});
		let displayMaxRange = derived(() => {
			if (rangeScale !== "auto") return rangeScale;
			if (maxEquippedRange() <= 0) return 1e3;
			return AUTO_CEILINGS.find((c) => c >= maxEquippedRange()) ?? Math.ceil(maxEquippedRange() / 500) * 500;
		});
		let rangeRings = derived(() => [
			.25,
			.5,
			.75,
			1
		].map((frac) => ({
			r: MAX_RADIUS * frac,
			label: `${Math.round(displayMaxRange() * frac)}m`
		})));
		function topDirVector(deg) {
			const rad = deg * Math.PI / 180;
			return {
				dx: Math.sin(rad),
				dy: -Math.cos(rad)
			};
		}
		function buildTopArcPath(cx, cy, facingYaw, minYaw, maxYaw, radius) {
			const startVec = topDirVector(facingYaw + minYaw);
			const endVec = topDirVector(facingYaw + maxYaw);
			const x1 = cx + startVec.dx * radius;
			const y1 = cy + startVec.dy * radius;
			const x2 = cx + endVec.dx * radius;
			const y2 = cy + endVec.dy * radius;
			const largeArc = maxYaw - minYaw > 180 ? 1 : 0;
			return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
		}
		function buildSidePitchPath(cx, cy, direction, minPitch, maxPitch, radius) {
			const toRad = Math.PI / 180;
			const xSign = direction === "forward" ? 1 : -1;
			const startPitch = direction === "forward" ? maxPitch : minPitch;
			const endPitch = direction === "forward" ? minPitch : maxPitch;
			const x1 = cx + xSign * Math.cos(startPitch * toRad) * radius;
			const y1 = cy - Math.sin(startPitch * toRad) * radius;
			const x2 = cx + xSign * Math.cos(endPitch * toRad) * radius;
			const y2 = cy - Math.sin(endPitch * toRad) * radius;
			const largeArc = Math.max(0, maxPitch - minPitch) > 180 ? 1 : 0;
			return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
		}
		function buildArrowPoints(gx, gy, dx, dy, length) {
			const tipX = gx + dx * length;
			const tipY = gy + dy * length;
			const baseLen = Math.max(0, length - 6);
			const baseX = gx + dx * baseLen;
			const baseY = gy + dy * baseLen;
			const perpX = -dy * 3.5;
			const perpY = dx * 3.5;
			return {
				lineX: baseX,
				lineY: baseY,
				headPoints: `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(baseX + perpX).toFixed(2)},${(baseY + perpY).toFixed(2)} ${(baseX - perpX).toFixed(2)},${(baseY - perpY).toFixed(2)}`
			};
		}
		let topLayout = derived(() => {
			let maxAbsX = ship.extentsX > 0 ? ship.extentsX : 0;
			let maxAbsZ = ship.extentsZ > 0 ? ship.extentsZ : 0;
			for (const slot of ship.gunSlots) {
				maxAbsX = Math.max(maxAbsX, Math.abs(slot.positionX));
				maxAbsZ = Math.max(maxAbsZ, Math.abs(slot.positionZ));
			}
			const hullScale = HULL_HALF_MAX / Math.max(maxAbsX, maxAbsZ, 1);
			const rangeToPx = MAX_RADIUS / displayMaxRange();
			const rawHalfW = (ship.extentsX > 0 ? ship.extentsX : maxAbsX * .65) * hullScale;
			const rawHalfL = (ship.extentsZ > 0 ? ship.extentsZ : maxAbsZ * .85) * hullScale;
			const halfW = Math.max(10, Math.min(HULL_HALF_MAX, rawHalfW));
			const halfL = Math.max(18, Math.min(HULL_HALF_MAX, rawHalfL));
			return {
				hullPoints: [
					`${CENTER},${(CENTER - halfL).toFixed(2)}`,
					`${(CENTER + halfW * .85).toFixed(2)},${(CENTER - halfL * .45).toFixed(2)}`,
					`${(CENTER + halfW).toFixed(2)},${(CENTER + halfL * .25).toFixed(2)}`,
					`${(CENTER + halfW * .65).toFixed(2)},${(CENTER + halfL).toFixed(2)}`,
					`${CENTER},${(CENTER + halfL * .92).toFixed(2)}`,
					`${(CENTER - halfW * .65).toFixed(2)},${(CENTER + halfL).toFixed(2)}`,
					`${(CENTER - halfW).toFixed(2)},${(CENTER + halfL * .25).toFixed(2)}`,
					`${(CENTER - halfW * .85).toFixed(2)},${(CENTER - halfL * .45).toFixed(2)}`
				].join(" "),
				plotted: ship.gunSlots.map((slot, idx) => {
					const gx = CENTER + slot.positionX * hullScale;
					const gy = CENTER - slot.positionZ * hullScale;
					const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
					const gun = equippedGuns[idx] ?? null;
					const facingDir = topDirVector(slot.facingYaw);
					if (!gun) return {
						slot,
						gun: null,
						number: idx + 1,
						gx,
						gy,
						color,
						hasArc: false,
						isFullCircle: false,
						arcRadius: 0,
						arcPath: "",
						centerlineX: gx,
						centerlineY: gy,
						arrow: buildArrowPoints(gx, gy, facingDir.dx, facingDir.dy, EMPTY_ARROW_LEN)
					};
					const sweep = gun.maxYaw - gun.minYaw;
					const isFullCircle = sweep >= 360;
					const arcRadius = Math.max(12, gun.range * rangeToPx);
					return {
						slot,
						gun,
						number: idx + 1,
						gx,
						gy,
						color,
						hasArc: sweep > 0,
						isFullCircle,
						arcRadius,
						arcPath: !isFullCircle && sweep > 0 ? buildTopArcPath(gx, gy, slot.facingYaw, gun.minYaw, gun.maxYaw, arcRadius) : "",
						centerlineX: gx + facingDir.dx * arcRadius,
						centerlineY: gy + facingDir.dy * arcRadius,
						arrow: null
					};
				})
			};
		});
		let sideLayout = derived(() => {
			let maxAbsZ = ship.extentsZ > 0 ? ship.extentsZ : 0;
			let maxAbsY = ship.extentsY > 0 ? ship.extentsY : 0;
			for (const slot of ship.gunSlots) {
				maxAbsZ = Math.max(maxAbsZ, Math.abs(slot.positionZ));
				maxAbsY = Math.max(maxAbsY, Math.abs(slot.positionY));
			}
			const maxCoord = Math.max(maxAbsZ, maxAbsY * 1.1, 1);
			const hullScale = HULL_HALF_MAX / maxCoord;
			const rangeToPx = MAX_RADIUS / displayMaxRange();
			return {
				halfL: Math.max(18, Math.min(HULL_HALF_MAX, (ship.extentsZ || maxAbsZ) * hullScale)),
				halfH: Math.max(12, Math.min(HULL_HALF_MAX * .85, (ship.extentsY || maxAbsY) * hullScale * .7)),
				plotted: ship.gunSlots.map((slot, idx) => {
					const gx = CENTER + slot.positionZ * hullScale;
					const gy = CENTER - slot.positionY * hullScale;
					const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
					const gun = equippedGuns[idx] ?? null;
					const facesRight = Math.abs(slot.facingYaw) <= 90;
					if (!gun) return {
						slot,
						gun: null,
						number: idx + 1,
						gx,
						gy,
						color,
						forwardPath: "",
						aftPath: "",
						forwardRange: 0,
						aftRange: 0,
						arrow: buildArrowPoints(gx, gy, facesRight ? 1 : -1, 0, EMPTY_ARROW_LEN)
					};
					const { forwardReach, aftReach } = computeSideViewReaches(slot.facingYaw, gun.minYaw, gun.maxYaw);
					const forwardRange = gun.range * forwardReach;
					const aftRange = gun.range * aftReach;
					const forwardRadius = forwardReach > .05 ? Math.max(10, forwardRange * rangeToPx) : 0;
					const aftRadius = aftReach > .05 ? Math.max(10, aftRange * rangeToPx) : 0;
					return {
						slot,
						gun,
						number: idx + 1,
						gx,
						gy,
						color,
						forwardPath: forwardRadius > 0 ? buildSidePitchPath(gx, gy, "forward", gun.minPitch, gun.maxPitch, forwardRadius) : "",
						aftPath: aftRadius > 0 ? buildSidePitchPath(gx, gy, "aft", gun.minPitch, gun.maxPitch, aftRadius) : "",
						forwardRange,
						aftRange,
						arrow: null
					};
				})
			};
		});
		function getOpacity(slotName, active, dimmed) {
			if (!highlightedSlot) return active;
			return highlightedSlot === slotName ? Math.min(1, active + .15) : dimmed;
		}
		$$renderer.push(`<div class="mb-3 flex flex-wrap items-center gap-2"><span class="text-sm font-medium">Range Scale:</span> <!--[-->`);
		const each_array = ensure_array_like(RANGE_OPTIONS);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let opt = each_array[$$index];
			Button($$renderer, {
				variant: rangeScale === opt.value ? "default" : "outline",
				size: "sm",
				onclick: () => rangeScale = opt.value,
				children: ($$renderer) => {
					$$renderer.push(`<!---->${escape_html(opt.label)}`);
				},
				$$slots: { default: true }
			});
		}
		$$renderer.push(`<!--]--> <span class="ml-auto text-xs text-muted-foreground">Max ring: ${escape_html(displayMaxRange().toLocaleString())}m `);
		if (rangeScale !== "auto" && maxEquippedRange() > displayMaxRange()) $$renderer.push(`<!--[0-->(clipped — longest gun is ${escape_html(Math.round(maxEquippedRange()).toLocaleString())}m)`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></span></div> <div class="grid grid-cols-1 gap-4 lg:grid-cols-2"><div class="flex flex-col items-center"><div class="mb-1 text-sm font-medium">Top View (Yaw Arc &amp; Range)</div> <svg viewBox="0 0 440 440" class="aspect-square w-full max-w-[440px] rounded border bg-muted/20" role="img" aria-label="Top-down ship gun yaw arc and range diagram"><defs><clipPath id="sb-top-clip"><rect x="0" y="0"${attr("width", VIEW_SIZE)}${attr("height", VIEW_SIZE)}></rect></clipPath></defs><!--[-->`);
		const each_array_1 = ensure_array_like(rangeRings());
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let ring = each_array_1[$$index_1];
			$$renderer.push(`<circle${attr("cx", CENTER)}${attr("cy", CENTER)}${attr("r", ring.r)} fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="3 3"></circle><text${attr("x", 224)}${attr("y", CENTER - ring.r + 10)} font-size="9" fill="currentColor" fill-opacity="0.55">${escape_html(ring.label)}</text>`);
		}
		$$renderer.push(`<!--]--><line${attr("x1", CENTER)}${attr("y1", 24)}${attr("x2", CENTER)}${attr("y2", 416)} stroke="currentColor" stroke-opacity="0.12"></line><line${attr("x1", 24)}${attr("y1", CENTER)}${attr("x2", 416)}${attr("y2", CENTER)} stroke="currentColor" stroke-opacity="0.12"></line><text${attr("x", CENTER)}${attr("y", 16)} text-anchor="middle" font-size="10" font-weight="600" fill="currentColor" fill-opacity="0.65" letter-spacing="0.08em">BOW</text><text${attr("x", CENTER)}${attr("y", 432)} text-anchor="middle" font-size="10" font-weight="600" fill="currentColor" fill-opacity="0.55" letter-spacing="0.08em">STERN</text><text${attr("x", 14)}${attr("y", 223)} text-anchor="start" font-size="9" font-weight="600" fill="currentColor" fill-opacity="0.55">PORT</text><text${attr("x", 426)}${attr("y", 223)} text-anchor="end" font-size="9" font-weight="600" fill="currentColor" fill-opacity="0.55">STBD</text><g clip-path="url(#sb-top-clip)"><!--[-->`);
		const each_array_2 = ensure_array_like(topLayout().plotted);
		for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
			let p = each_array_2[$$index_2];
			if (p.gun && p.hasArc) {
				$$renderer.push("<!--[0-->");
				if (p.isFullCircle) $$renderer.push(`<!--[0--><circle${attr("cx", p.gx)}${attr("cy", p.gy)}${attr("r", p.arcRadius)}${attr("fill", p.color)}${attr("fill-opacity", getOpacity(p.slot.slot, .16, .04))}${attr("stroke", p.color)}${attr("stroke-opacity", getOpacity(p.slot.slot, .75, .2))}${attr("stroke-width", highlightedSlot === p.slot.slot ? 2 : 1.1)}></circle>`);
				else $$renderer.push(`<!--[-1--><path${attr("d", p.arcPath)}${attr("fill", p.color)}${attr("fill-opacity", getOpacity(p.slot.slot, .18, .04))}${attr("stroke", p.color)}${attr("stroke-opacity", getOpacity(p.slot.slot, .8, .2))}${attr("stroke-width", highlightedSlot === p.slot.slot ? 2 : 1.1)}></path>`);
				$$renderer.push(`<!--]--><line${attr("x1", p.gx)}${attr("y1", p.gy)}${attr("x2", p.centerlineX)}${attr("y2", p.centerlineY)}${attr("stroke", p.color)}${attr("stroke-opacity", getOpacity(p.slot.slot, .7, .15))} stroke-width="1" stroke-dasharray="4 3"></line>`);
			} else if (p.arrow) $$renderer.push(`<!--[1--><line${attr("x1", p.gx)}${attr("y1", p.gy)}${attr("x2", p.arrow.lineX)}${attr("y2", p.arrow.lineY)}${attr("stroke", p.color)}${attr("stroke-opacity", getOpacity(p.slot.slot, .9, .25))} stroke-width="1.75"></line><polygon${attr("points", p.arrow.headPoints)}${attr("fill", p.color)}${attr("fill-opacity", getOpacity(p.slot.slot, .9, .25))}></polygon>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></g><polygon${attr("points", topLayout().hullPoints)} fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.5"></polygon><!--[-->`);
		const each_array_3 = ensure_array_like(topLayout().plotted);
		for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
			let p = each_array_3[$$index_3];
			$$renderer.push(`<g class="cursor-pointer" role="presentation"${attr("opacity", getOpacity(p.slot.slot, 1, .35))}><title>#${escape_html(p.number)}
						${escape_html(p.slot.slot)} (${escape_html(formatGunSize(p.slot.size))}) — ${escape_html(p.gun ? `${p.gun.nameEn} (${Math.round(p.gun.range)}m, ${p.gun.minYaw}°/${p.gun.maxYaw}°)` : "Empty")}</title><circle${attr("cx", p.gx)}${attr("cy", p.gy)}${attr("r", highlightedSlot === p.slot.slot ? 9.5 : 8)}${attr("fill", p.color)} stroke="white" stroke-width="1.5"></circle><text${attr("x", p.gx)}${attr("y", p.gy + .5)} text-anchor="middle" dominant-baseline="central" font-size="9.5" font-weight="700" fill="white">${escape_html(p.number)}</text></g>`);
		}
		$$renderer.push(`<!--]--></svg></div> <div class="flex flex-col items-center"><div class="mb-1 text-sm font-medium">Side View (Pitch Arc &amp; Projected Range)</div> <svg viewBox="0 0 440 440" class="aspect-square w-full max-w-[440px] rounded border bg-muted/20" role="img" aria-label="Side-profile ship gun pitch arc and projected range diagram"><defs><clipPath id="sb-side-clip"><rect x="0" y="0"${attr("width", VIEW_SIZE)}${attr("height", VIEW_SIZE)}></rect></clipPath></defs><!--[-->`);
		const each_array_4 = ensure_array_like(rangeRings());
		for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
			let ring = each_array_4[$$index_4];
			$$renderer.push(`<circle${attr("cx", CENTER)}${attr("cy", CENTER)}${attr("r", ring.r)} fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="3 3"></circle><text${attr("x", 224)}${attr("y", CENTER - ring.r + 10)} font-size="9" fill="currentColor" fill-opacity="0.55">${escape_html(ring.label)}</text>`);
		}
		$$renderer.push(`<!--]--><line${attr("x1", 24)}${attr("y1", CENTER)}${attr("x2", 416)}${attr("y2", CENTER)} stroke="currentColor" stroke-opacity="0.18" stroke-dasharray="4 3"></line><line${attr("x1", CENTER)}${attr("y1", 24)}${attr("x2", CENTER)}${attr("y2", 416)} stroke="currentColor" stroke-opacity="0.12"></line><text${attr("x", 426)}${attr("y", 214)} text-anchor="end" font-size="10" font-weight="600" fill="currentColor" fill-opacity="0.65" letter-spacing="0.08em">BOW</text><text${attr("x", 14)}${attr("y", 214)} text-anchor="start" font-size="10" font-weight="600" fill="currentColor" fill-opacity="0.55" letter-spacing="0.08em">STERN</text><text${attr("x", CENTER)}${attr("y", 16)} text-anchor="middle" font-size="9" font-weight="600" fill="currentColor" fill-opacity="0.55">UP</text><text${attr("x", CENTER)}${attr("y", 432)} text-anchor="middle" font-size="9" font-weight="600" fill="currentColor" fill-opacity="0.55">DOWN</text><g clip-path="url(#sb-side-clip)"><!--[-->`);
		const each_array_5 = ensure_array_like(sideLayout().plotted);
		for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
			let p = each_array_5[$$index_5];
			if (p.gun) {
				$$renderer.push("<!--[0-->");
				if (p.forwardPath) $$renderer.push(`<!--[0--><path${attr("d", p.forwardPath)}${attr("fill", p.color)}${attr("fill-opacity", getOpacity(p.slot.slot, .18, .04))}${attr("stroke", p.color)}${attr("stroke-opacity", getOpacity(p.slot.slot, .8, .2))}${attr("stroke-width", highlightedSlot === p.slot.slot ? 2 : 1.1)}></path>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
				if (p.aftPath) $$renderer.push(`<!--[0--><path${attr("d", p.aftPath)}${attr("fill", p.color)}${attr("fill-opacity", getOpacity(p.slot.slot, .14, .03))}${attr("stroke", p.color)}${attr("stroke-opacity", getOpacity(p.slot.slot, .65, .15))}${attr("stroke-width", highlightedSlot === p.slot.slot ? 2 : 1)} stroke-dasharray="4 2"></path>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			} else if (p.arrow) $$renderer.push(`<!--[1--><line${attr("x1", p.gx)}${attr("y1", p.gy)}${attr("x2", p.arrow.lineX)}${attr("y2", p.arrow.lineY)}${attr("stroke", p.color)}${attr("stroke-opacity", getOpacity(p.slot.slot, .9, .25))} stroke-width="1.75"></line><polygon${attr("points", p.arrow.headPoints)}${attr("fill", p.color)}${attr("fill-opacity", getOpacity(p.slot.slot, .9, .25))}></polygon>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></g><ellipse${attr("cx", CENTER)}${attr("cy", CENTER - sideLayout().halfH * .45)}${attr("rx", sideLayout().halfL * .92)}${attr("ry", sideLayout().halfH * .55)} fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.25"></ellipse><path${attr("d", `M ${(CENTER - sideLayout().halfL * .68).toFixed(2)} ${(CENTER + sideLayout().halfH * .18).toFixed(2)} L ${(CENTER + sideLayout().halfL * .8).toFixed(2)} ${(CENTER + sideLayout().halfH * .18).toFixed(2)} L ${(CENTER + sideLayout().halfL * .52).toFixed(2)} ${(CENTER + sideLayout().halfH * .72).toFixed(2)} L ${(CENTER - sideLayout().halfL * .58).toFixed(2)} ${(CENTER + sideLayout().halfH * .72).toFixed(2)} Z`)} fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.5"></path><!--[-->`);
		const each_array_6 = ensure_array_like(sideLayout().plotted);
		for (let $$index_6 = 0, $$length = each_array_6.length; $$index_6 < $$length; $$index_6++) {
			let p = each_array_6[$$index_6];
			$$renderer.push(`<g class="cursor-pointer" role="presentation"${attr("opacity", getOpacity(p.slot.slot, 1, .35))}><title>#${escape_html(p.number)}
						${escape_html(p.slot.slot)} (${escape_html(formatGunSize(p.slot.size))}) — ${escape_html(p.gun ? `${p.gun.nameEn} (pitch ${p.gun.minPitch}°/${p.gun.maxPitch}°, fwd ${Math.round(p.forwardRange)}m / aft ${Math.round(p.aftRange)}m)` : "Empty")}</title><circle${attr("cx", p.gx)}${attr("cy", p.gy)}${attr("r", highlightedSlot === p.slot.slot ? 9.5 : 8)}${attr("fill", p.color)} stroke="white" stroke-width="1.5"></circle><text${attr("x", p.gx)}${attr("y", p.gy + .5)} text-anchor="middle" dominant-baseline="central" font-size="9.5" font-weight="700" fill="white">${escape_html(p.number)}</text></g>`);
		}
		$$renderer.push(`<!--]--></svg></div></div> <p class="mt-2 text-xs text-muted-foreground">Side View projects each gun's pitch arc and effective forward/aft range onto the bow-stern plane
	based on its horizontal yaw sweep (dashed wedges indicate aft reach). Hover a slot row or marker
	to isolate it.</p>`);
		bind_props($$props, { highlightedSlot });
	});
}
// node_modules/.pnpm/@lucide+svelte@1.94.0_svelt_c9b9e8fe4946a04a89b1f889d1325dc6/node_modules/@lucide/svelte/dist/icons/x.svelte
var __iconData = {
	"name": "x",
	"size": 24,
	"node": [["path", { "d": "M18 6 6 18" }], ["path", { "d": "m6 6 12 12" }]]
};
__iconData.node;
function X($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Icon($$renderer, spread_props([props, { icon: __iconData }]));
}
// src/lib/components/ShipBuilderSavedBuilds.svelte
function ShipBuilderSavedBuilds($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { open = false, savedBuilds, shipNameById, canSave, onSave, onLoad, onDelete, onCopyLink, onImport, externalStatus = null } = $$props;
		let showImportText = false;
		let importText = "";
		let statusMessage = null;
		let statusTone = "info";
		let copiedId = null;
		let copiedExport = false;
		function showStatus(msg, tone = "info") {
			statusMessage = msg;
			statusTone = tone;
		}
		function formatSavedAt(iso) {
			const date = new Date(iso);
			if (Number.isNaN(date.getTime())) return iso;
			return date.toLocaleString(void 0, {
				year: "numeric",
				month: "short",
				day: "numeric",
				hour: "2-digit",
				minute: "2-digit"
			});
		}
		async function handleRowCopyLink(entry) {
			if (!await onCopyLink(entry)) return;
			copiedId = entry.id;
			setTimeout(() => {
				if (copiedId === entry.id) copiedId = null;
			}, 1500);
		}
		function handleExportFile() {
			if (savedBuilds.length === 0) return;
			const json = serializeSavedBuildsExport(savedBuilds);
			const blob = new Blob([json], { type: "application/json" });
			const url = URL.createObjectURL(blob);
			const dateStamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
			const anchor = document.createElement("a");
			anchor.href = url;
			anchor.download = `goi-ship-builds-${dateStamp}.json`;
			anchor.click();
			URL.revokeObjectURL(url);
			showStatus(`Exported ${savedBuilds.length} build${savedBuilds.length === 1 ? "" : "s"} to JSON file.`);
		}
		async function handleCopyJson() {
			if (savedBuilds.length === 0) return;
			const json = serializeSavedBuildsExport(savedBuilds);
			try {
				await navigator.clipboard.writeText(json);
				copiedExport = true;
				showStatus(`Copied JSON for ${savedBuilds.length} build${savedBuilds.length === 1 ? "" : "s"}.`);
				setTimeout(() => {
					copiedExport = false;
				}, 1500);
			} catch {
				showStatus("Could not access clipboard. Try Export File instead.", "error");
			}
		}
		function applyImport(raw, sourceLabel) {
			const { builds, error } = parseBuildsImportText(raw, shipNameById);
			if (error || builds.length === 0) {
				showStatus(error ?? "No valid builds found.", "error");
				return;
			}
			const { added, updated } = onImport(builds);
			const parts = [];
			if (added > 0) parts.push(`added ${added}`);
			if (updated > 0) parts.push(`updated ${updated}`);
			showStatus(`Imported from ${sourceLabel}: ${parts.join(", ")}.`);
			importText = "";
			showImportText = false;
		}
		function handleSaveClick() {
			statusMessage = null;
			onSave();
		}
		function handleDeleteClick(id) {
			statusMessage = null;
			onDelete(id);
		}
		function handleImportTextSubmit() {
			applyImport(importText, "text");
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (Dialog) {
				$$renderer.push("<!--[-->");
				Dialog($$renderer, {
					get open() {
						return open;
					},
					set open($$value) {
						open = $$value;
						$$settled = false;
					},
					children: ($$renderer) => {
						if (Portal) {
							$$renderer.push("<!--[-->");
							Portal($$renderer, {
								children: ($$renderer) => {
									if (Dialog_overlay) {
										$$renderer.push("<!--[-->");
										Dialog_overlay($$renderer, { class: "fixed inset-0 z-50 bg-black/70 backdrop-blur-xs" });
										$$renderer.push("<!--]-->");
									} else {
										$$renderer.push("<!--[!-->");
										$$renderer.push("<!--]-->");
									}
									$$renderer.push(` `);
									if (Dialog_content) {
										$$renderer.push("<!--[-->");
										Dialog_content($$renderer, {
											class: "fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[min(94vw,56rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl outline-none",
											children: ($$renderer) => {
												$$renderer.push(`<div class="flex items-start justify-between gap-4"><div>`);
												if (Dialog_title) {
													$$renderer.push("<!--[-->");
													Dialog_title($$renderer, {
														class: "m-0 text-xl font-semibold",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Saved Builds (${escape_html(savedBuilds.length)})`);
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
												$$renderer.push(` `);
												if (Dialog_description) {
													$$renderer.push("<!--[-->");
													Dialog_description($$renderer, {
														class: "mt-0.5 mb-0 text-xs text-muted-foreground",
														children: ($$renderer) => {
															$$renderer.push(`<!---->Saved locally in your browser. Export to back up or share across devices.`);
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
												$$renderer.push(`</div> `);
												if (Dialog_close) {
													$$renderer.push("<!--[-->");
													Dialog_close($$renderer, {
														class: "rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground",
														"aria-label": "Close saved builds",
														children: ($$renderer) => {
															X($$renderer, { class: "size-4" });
														},
														$$slots: { default: true }
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
												$$renderer.push(`</div> <div class="mt-4 flex flex-wrap items-center gap-2">`);
												Button($$renderer, {
													variant: "default",
													size: "sm",
													disabled: !canSave,
													onclick: handleSaveClick,
													children: ($$renderer) => {
														$$renderer.push(`<!---->Save Current Build`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----> `);
												Button($$renderer, {
													variant: "outline",
													size: "sm",
													disabled: savedBuilds.length === 0,
													onclick: handleExportFile,
													children: ($$renderer) => {
														$$renderer.push(`<!---->Export JSON`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----> `);
												Button($$renderer, {
													variant: "outline",
													size: "sm",
													disabled: savedBuilds.length === 0,
													onclick: handleCopyJson,
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(copiedExport ? "Copied JSON!" : "Copy JSON")}`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----> `);
												Button($$renderer, {
													variant: "outline",
													size: "sm",
													onclick: () => void 0,
													children: ($$renderer) => {
														$$renderer.push(`<!---->Import File`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----> `);
												Button($$renderer, {
													variant: "outline",
													size: "sm",
													onclick: () => {
														showImportText = !showImportText;
													},
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(showImportText ? "Hide Import" : "Import Text")}`);
													},
													$$slots: { default: true }
												});
												$$renderer.push(`<!----> <input type="file" accept=".json,application/json,text/plain" class="hidden"/></div> `);
												if (statusMessage || externalStatus) $$renderer.push(`<!--[0--><p${attr_class(`mt-2.5 mb-0 text-xs ${statusMessage && statusTone === "error" ? "text-red-400" : "text-muted-foreground"}`)} role="status">${escape_html(statusMessage ?? externalStatus)}</p>`);
												else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> `);
												if (showImportText) {
													$$renderer.push(`<!--[0--><div class="mt-3 rounded-lg border border-border/70 bg-muted/10 p-3"><label for="saved-builds-import" class="block text-xs font-medium">Paste exported JSON, a Ship Builder share link, or a build code</label> <textarea id="saved-builds-import" rows="4" placeholder="Paste JSON export, https://.../ship-builder?b=..., or raw build code" class="mt-1.5 w-full resize-y rounded-md border border-input bg-background px-3 py-2 font-mono text-xs shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50">`);
													const $$body = escape_html(importText);
													if ($$body) $$renderer.push(`${$$body}`);
													$$renderer.push(`</textarea> <div class="mt-2 flex items-center gap-2">`);
													Button($$renderer, {
														size: "sm",
														onclick: handleImportTextSubmit,
														children: ($$renderer) => {
															$$renderer.push(`<!---->Import`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----> `);
													Button($$renderer, {
														variant: "outline",
														size: "sm",
														onclick: () => {
															showImportText = false;
															importText = "";
														},
														children: ($$renderer) => {
															$$renderer.push(`<!---->Cancel`);
														},
														$$slots: { default: true }
													});
													$$renderer.push(`<!----></div></div>`);
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> `);
												if (savedBuilds.length === 0) $$renderer.push(`<!--[0--><p class="mt-4 mb-0 text-sm text-muted-foreground">No saved builds yet. Click <strong>Save Current Build</strong> or import a build file or link.</p>`);
												else {
													$$renderer.push(`<!--[-1--><div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr><th class="border-b border-goiyellow-header text-left">Name</th><th class="border-b border-goiyellow-header text-left">Ship</th><th class="border-b border-goiyellow-header text-left">Mode</th><th class="border-b border-goiyellow-header text-left">Saved</th><th class="border-b border-goiyellow-header text-right">Actions</th></tr></thead><tbody><!--[-->`);
													const each_array = ensure_array_like(savedBuilds);
													for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
														let entry = each_array[$$index];
														$$renderer.push(`<tr><td class="font-medium">${escape_html(entry.name)} `);
														if (entry.versionId !== null) $$renderer.push(`<!--[0--><span class="ml-1.5 text-xs font-normal text-muted-foreground">v${escape_html(entry.versionId)}</span>`);
														else $$renderer.push("<!--[-1-->");
														$$renderer.push(`<!--]--></td><td class="text-xs whitespace-nowrap text-muted-foreground">${escape_html(shipNameById.get(entry.shipId) ?? `Ship #${entry.shipId}`)}</td><td class="whitespace-nowrap"><span${attr_class(`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold text-white ${entry.mode === "pve" ? "bg-[#2F617F]" : "bg-[#743535]"}`)}>${escape_html(entry.mode === "pve" ? "PvE" : "PvP")}</span></td><td class="text-xs whitespace-nowrap text-muted-foreground"${attr("title", entry.savedAt)}>${escape_html(formatSavedAt(entry.savedAt))}</td><td class="text-right whitespace-nowrap"><div class="inline-flex items-center gap-1.5">`);
														Button($$renderer, {
															variant: "outline",
															size: "sm",
															onclick: () => onLoad(entry),
															children: ($$renderer) => {
																$$renderer.push(`<!---->Load`);
															},
															$$slots: { default: true }
														});
														$$renderer.push(`<!----> `);
														Button($$renderer, {
															variant: "outline",
															size: "sm",
															onclick: () => handleRowCopyLink(entry),
															children: ($$renderer) => {
																$$renderer.push(`<!---->${escape_html(copiedId === entry.id ? "Copied!" : "Copy Link")}`);
															},
															$$slots: { default: true }
														});
														$$renderer.push(`<!----> `);
														Button($$renderer, {
															variant: "outline",
															size: "sm",
															onclick: () => handleDeleteClick(entry.id),
															children: ($$renderer) => {
																$$renderer.push(`<!---->Delete`);
															},
															$$slots: { default: true }
														});
														$$renderer.push(`<!----></div></td></tr>`);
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
		bind_props($$props, { open });
	});
}
// src/routes/ship-builder/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const skillAssets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/equipment/skill0.png": skill0_exports,
			"/src/lib/assets/items/equipment/skill1.png": skill1_exports,
			"/src/lib/assets/items/equipment/skill10.png": skill10_exports,
			"/src/lib/assets/items/equipment/skill11.png": skill11_exports,
			"/src/lib/assets/items/equipment/skill12.png": skill12_exports,
			"/src/lib/assets/items/equipment/skill13.png": skill13_exports,
			"/src/lib/assets/items/equipment/skill14.png": skill14_exports,
			"/src/lib/assets/items/equipment/skill15.png": skill15_exports,
			"/src/lib/assets/items/equipment/skill16.png": skill16_exports,
			"/src/lib/assets/items/equipment/skill17.png": skill17_exports,
			"/src/lib/assets/items/equipment/skill18.png": skill18_exports,
			"/src/lib/assets/items/equipment/skill19.png": skill19_exports,
			"/src/lib/assets/items/equipment/skill21.png": skill21_exports,
			"/src/lib/assets/items/equipment/skill22.png": skill22_exports,
			"/src/lib/assets/items/equipment/skill23.png": skill23_exports,
			"/src/lib/assets/items/equipment/skill24.png": skill24_exports,
			"/src/lib/assets/items/equipment/skill25.png": skill25_exports,
			"/src/lib/assets/items/equipment/skill26.png": skill26_exports,
			"/src/lib/assets/items/equipment/skill27.png": skill27_exports,
			"/src/lib/assets/items/equipment/skill3.png": skill3_exports,
			"/src/lib/assets/items/equipment/skill32.png": skill32_exports,
			"/src/lib/assets/items/equipment/skill33.png": skill33_exports,
			"/src/lib/assets/items/equipment/skill35.png": skill35_exports,
			"/src/lib/assets/items/equipment/skill4.png": skill4_exports,
			"/src/lib/assets/items/equipment/skill5.png": skill5_exports,
			"/src/lib/assets/items/equipment/skill50.png": skill50_exports,
			"/src/lib/assets/items/equipment/skill51.png": skill51_exports,
			"/src/lib/assets/items/equipment/skill52.png": skill52_exports,
			"/src/lib/assets/items/equipment/skill54.png": skill54_exports,
			"/src/lib/assets/items/equipment/skill55.png": skill55_exports,
			"/src/lib/assets/items/equipment/skill56.png": skill56_exports,
			"/src/lib/assets/items/equipment/skill57.png": skill57_exports,
			"/src/lib/assets/items/equipment/skill58.png": skill58_exports,
			"/src/lib/assets/items/equipment/skill59.png": skill59_exports,
			"/src/lib/assets/items/equipment/skill60.png": skill60_exports,
			"/src/lib/assets/items/equipment/skill61.png": skill61_exports,
			"/src/lib/assets/items/equipment/skill62.png": skill62_exports,
			"/src/lib/assets/items/equipment/skill63.png": skill63_exports,
			"/src/lib/assets/items/equipment/skill67.png": skill67_exports,
			"/src/lib/assets/items/equipment/skill68.png": skill68_exports,
			"/src/lib/assets/items/equipment/skill69.png": skill69_exports,
			"/src/lib/assets/items/equipment/skill7.png": skill7_exports,
			"/src/lib/assets/items/equipment/skill70.png": skill70_exports,
			"/src/lib/assets/items/equipment/skill71.png": skill71_exports,
			"/src/lib/assets/items/equipment/skill76.png": skill76_exports,
			"/src/lib/assets/items/equipment/skill9.png": skill9_exports
		});
		const gunLightAssets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/guns-light/item1013.webp": item1013_exports,
			"/src/lib/assets/items/guns-light/item114.webp": item114_exports,
			"/src/lib/assets/items/guns-light/item117.webp": item117_exports,
			"/src/lib/assets/items/guns-light/item1328.webp": item1328_exports,
			"/src/lib/assets/items/guns-light/item1329.webp": item1329_exports,
			"/src/lib/assets/items/guns-light/item1374.webp": item1374_exports,
			"/src/lib/assets/items/guns-light/item1411.webp": item1411_exports,
			"/src/lib/assets/items/guns-light/item171.webp": item171_exports,
			"/src/lib/assets/items/guns-light/item172.webp": item172_exports,
			"/src/lib/assets/items/guns-light/item1773.webp": item1773_exports,
			"/src/lib/assets/items/guns-light/item1775.webp": item1775_exports,
			"/src/lib/assets/items/guns-light/item1776.webp": item1776_exports,
			"/src/lib/assets/items/guns-light/item1777.webp": item1777_exports,
			"/src/lib/assets/items/guns-light/item1884.webp": item1884_exports,
			"/src/lib/assets/items/guns-light/item194.webp": item194_exports,
			"/src/lib/assets/items/guns-light/item1943.webp": item1943_exports,
			"/src/lib/assets/items/guns-light/item195.webp": item195_exports,
			"/src/lib/assets/items/guns-light/item198.webp": item198_exports,
			"/src/lib/assets/items/guns-light/item199.webp": item199_exports,
			"/src/lib/assets/items/guns-light/item204.webp": item204_exports,
			"/src/lib/assets/items/guns-light/item206.webp": item206_exports,
			"/src/lib/assets/items/guns-light/item951.webp": item951_exports
		});
		const gunHeavyAssets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/guns-heavy/item1086.webp": item1086_exports,
			"/src/lib/assets/items/guns-heavy/item1660.webp": item1660_exports,
			"/src/lib/assets/items/guns-heavy/item1661.webp": item1661_exports,
			"/src/lib/assets/items/guns-heavy/item173.webp": item173_exports,
			"/src/lib/assets/items/guns-heavy/item1774.webp": item1774_exports,
			"/src/lib/assets/items/guns-heavy/item1778.webp": item1778_exports,
			"/src/lib/assets/items/guns-heavy/item1779.webp": item1779_exports,
			"/src/lib/assets/items/guns-heavy/item1885.webp": item1885_exports,
			"/src/lib/assets/items/guns-heavy/item203.webp": item203_exports,
			"/src/lib/assets/items/guns-heavy/item2069.webp": item2069_exports,
			"/src/lib/assets/items/guns-heavy/item838.webp": item838_exports,
			"/src/lib/assets/items/guns-heavy/item920.webp": item920_exports
		});
		const shipAssets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/ships/corsair.webp": corsair_exports,
			"/src/lib/assets/ships/crusader.webp": crusader_exports,
			"/src/lib/assets/ships/galleon.webp": galleon_exports,
			"/src/lib/assets/ships/goldfish.webp": goldfish_exports,
			"/src/lib/assets/ships/judgement.webp": judgement_exports,
			"/src/lib/assets/ships/junker.webp": junker_exports,
			"/src/lib/assets/ships/magnate.webp": magnate_exports,
			"/src/lib/assets/ships/mobula.webp": mobula_exports,
			"/src/lib/assets/ships/pyramidion.webp": pyramidion_exports,
			"/src/lib/assets/ships/shrike.webp": shrike_exports,
			"/src/lib/assets/ships/spire.webp": spire_exports,
			"/src/lib/assets/ships/squid.webp": squid_exports,
			"/src/lib/assets/ships/stormbreaker.webp": stormbreaker_exports
		});
		function getShipImage(nameEn) {
			if (!nameEn) return void 0;
			return shipAssets[`/src/lib/assets/ships/${nameEn.toLowerCase()}.webp`]?.default;
		}
		function getSkillIcon(id) {
			if (id === null) return void 0;
			return skillAssets[`/src/lib/assets/items/equipment/skill${id}.png`]?.default;
		}
		function getGunIcon(id, size) {
			if (id === null) return void 0;
			const lightKey = `/src/lib/assets/items/guns-light/item${id}.webp`;
			const heavyKey = `/src/lib/assets/items/guns-heavy/item${id}.webp`;
			const primary = size === "MEDIUM" ? gunHeavyAssets[heavyKey] : gunLightAssets[lightKey];
			const fallback = size === "MEDIUM" ? gunLightAssets[lightKey] : gunHeavyAssets[heavyKey];
			return (primary ?? fallback)?.default;
		}
		function cloneBuild(src) {
			return {
				shipId: src.shipId,
				mode: src.mode,
				guns: [...src.guns],
				name: src.name,
				description: src.description,
				pilotRole: src.pilotRole,
				pilotSkills: [...src.pilotSkills],
				crew: [
					{
						role: src.crew[0].role,
						skills: [...src.crew[0].skills]
					},
					{
						role: src.crew[1].role,
						skills: [...src.crew[1].skills]
					},
					{
						role: src.crew[2].role,
						skills: [...src.crew[2].skills]
					}
				]
			};
		}
		let currentUrl = derived(() => page.shallow?.url ?? page.url);
		function resolveBuildFromUrl() {
			const rawB = currentUrl().searchParams.get("b");
			if (!rawB) return cloneBuild(data.initialBuild);
			const decoded = decodeShipBuild(rawB);
			return sanitizeShipBuild(decoded, data.ships, data.guns, data.classSkillSlots, data.skillsByType);
		}
		let build = run(() => resolveBuildFromUrl());
		let highlightedSlot = null;
		let copied = false;
		let sharingLink = false;
		let savedBuildsOpen = false;
		let pvpDisabledNotice = false;
		let savedBuilds = [];
		let savedStatus = null;
		let urlDebounceTimer = null;
		run(() => data.serverConfig.selectedVersion?.id ?? null);
		run(() => data.shortCode ?? null);
		run(() => currentUrl().searchParams.get("b") ?? "");
		function persistSavedBuilds(next) {
			savedBuilds = next;
			try {
				localStorage.setItem(SAVED_BUILDS_STORAGE_KEY, JSON.stringify(next));
			} catch {
				savedStatus = "Could not save to browser local storage.";
			}
		}
		let shipNameById = derived(() => new Map(data.ships.map((s) => [s.id, s.nameEn])));
		function buildSavedShareUrl(entry) {
			const params = new URLSearchParams();
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			if (entry.versionId !== null && entry.versionId !== latestVersionId) params.set("v", String(entry.versionId));
			params.set("b", entry.encoded);
			return `/ship-builder?${params.toString()}`;
		}
		function handleSaveCurrentBuild() {
			if (!selectedShip()) return;
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			const versionId = selectedVersionId !== null && selectedVersionId !== latestVersionId ? selectedVersionId : null;
			const entry = createSavedBuildEntry(build, selectedShip().nameEn, versionId);
			persistSavedBuilds([entry, ...savedBuilds]);
			savedStatus = `Saved "${entry.name}".`;
		}
		function handleLoadSavedBuild(entry) {
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			const targetVersionId = entry.versionId ?? latestVersionId;
			savedBuildsOpen = false;
			if (targetVersionId !== null && targetVersionId !== selectedVersionId) {
				goto(buildSavedShareUrl(entry));
				return;
			}
			const decoded = decodeShipBuild(entry.encoded);
			build = sanitizeShipBuild(decoded, data.ships, data.guns, data.classSkillSlots, data.skillsByType);
			highlightedSlot = null;
			pvpDisabledNotice = false;
			syncUrl(true);
			savedStatus = `Loaded "${entry.name}".`;
		}
		function handleDeleteSavedBuild(id) {
			const target = savedBuilds.find((b) => b.id === id);
			persistSavedBuilds(savedBuilds.filter((b) => b.id !== id));
			if (target) savedStatus = `Deleted "${target.name}".`;
		}
		async function requestShortShareUrl(encoded, versionId) {
			try {
				const res = await fetch("/api/ship-builder/share", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						encoded,
						versionId
					})
				});
				if (!res.ok) return null;
				const json = await res.json();
				return typeof json.url === "string" && json.url ? json.url : null;
			} catch {
				return null;
			}
		}
		async function handleCopySavedShareLink(entry) {
			const fallbackUrl = `${currentUrl().origin}${buildSavedShareUrl(entry)}`;
			const url = await requestShortShareUrl(entry.encoded, entry.versionId) ?? fallbackUrl;
			try {
				await navigator.clipboard.writeText(url);
				return true;
			} catch {
				savedStatus = "Could not copy link to clipboard.";
				return false;
			}
		}
		function handleImportSavedBuilds(incoming) {
			const result = mergeSavedBuilds(savedBuilds, incoming);
			persistSavedBuilds(result.merged);
			return {
				added: result.added,
				updated: result.updated
			};
		}
		let selectedShip = derived(() => data.ships.find((s) => s.id === build.shipId) ?? data.ships[0] ?? null);
		let gunsById = derived(() => new Map(data.guns.map((g) => [g.id, g])));
		let gunsBySize = derived(() => {
			const map = /* @__PURE__ */ new Map();
			for (const gun of data.guns) {
				const list = map.get(gun.size) ?? [];
				list.push(gun);
				map.set(gun.size, list);
			}
			return map;
		});
		let equippedGuns = derived(() => selectedShip() ? selectedShip().gunSlots.map((_, idx) => {
			const gunId = build.guns[idx] ?? null;
			return gunId !== null ? gunsById().get(gunId) ?? null : null;
		}) : []);
		let hasPveEquipped = derived(() => hasPveSelection(build.guns, build.pilotSkills, build.crew, gunsById(), data.classSkillSlots, data.skillsByType, build.pilotRole));
		let titleFitsInEmbed = derived(() => willTitleFitInEmbed(build.name));
		let descriptionFitsInEmbed = derived(() => willDescriptionFitInEmbed(build.description));
		let ogImageUrl = derived(() => {
			const params = new URLSearchParams();
			if (build.shipId > 0) params.set("b", encodeShipBuild(build));
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			if (selectedVersionId !== null && selectedVersionId !== latestVersionId) params.set("v", String(selectedVersionId));
			return params.size > 0 ? `/api/ship-builder/og.png?${params.toString()}` : "/api/ship-builder/og.png";
		});
		function buildShareUrl() {
			const params = new URLSearchParams();
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			if (selectedVersionId !== null && selectedVersionId !== latestVersionId) params.set("v", String(selectedVersionId));
			if (build.shipId > 0) params.set("b", encodeShipBuild(build));
			return params.size > 0 ? `/ship-builder?${params.toString()}` : "/ship-builder";
		}
		function syncUrl(immediate = false) {
			if (urlDebounceTimer) {
				clearTimeout(urlDebounceTimer);
				urlDebounceTimer = null;
			}
			const run = () => {
				build.shipId > 0 && encodeShipBuild(build);
				const target = buildShareUrl();
				if (currentUrl().pathname === "/ship-builder") goto(target, {
					shallow: true,
					replace: true,
					state: page.state
				});
				else goto(target, { replace: true });
			};
			if (immediate) run();
			else urlDebounceTimer = setTimeout(run, 250);
		}
		function isPveSkill(slotType, skillId) {
			if (skillId === null) return false;
			if (slotType.startsWith("Special")) return true;
			return (data.skillsByType[slotType] ?? []).some((skill) => skill.id === skillId && skill.coopOnly);
		}
		function handleShipChange(val) {
			const nextId = Number(val);
			const nextShip = data.ships.find((s) => s.id === nextId);
			if (!nextShip) return;
			build.shipId = nextShip.id;
			build.guns = nextShip.gunSlots.map(() => null);
			highlightedSlot = null;
			pvpDisabledNotice = false;
			syncUrl(true);
		}
		function handleGunChange(slotIdx, val) {
			const nextGuns = [...build.guns];
			const gunId = val === "EMPTY" ? null : Number(val);
			nextGuns[slotIdx] = gunId;
			build.guns = nextGuns;
			if (gunId !== null && gunsById().get(gunId)?.coopOnly) build.mode = "pve";
			syncUrl(true);
		}
		function handlePilotRoleChange(val) {
			if (val !== "Pilot" && val !== "Engineer" && val !== "Gunner") return;
			const role = val;
			build.pilotRole = role;
			build.pilotSkills = (data.classSkillSlots[role] ?? []).map(() => null);
			syncUrl(true);
		}
		function handlePilotSkillChange(slotIdx, val) {
			const next = [...build.pilotSkills];
			const skillId = val === "EMPTY" ? null : Number(val);
			next[slotIdx] = skillId;
			build.pilotSkills = next;
			if (isPveSkill((data.classSkillSlots[build.pilotRole] ?? [])[slotIdx] ?? "", skillId)) build.mode = "pve";
			syncUrl(true);
		}
		function handleCrewRoleChange(crewIdx, val) {
			if (val !== "Engineer" && val !== "Gunner") return;
			const role = val;
			const nextCrew = [
				build.crew[0],
				build.crew[1],
				build.crew[2]
			];
			nextCrew[crewIdx] = createEmptyCrewPreset(role, data.classSkillSlots);
			build.crew = nextCrew;
			syncUrl(true);
		}
		function handleCrewSkillChange(crewIdx, slotIdx, val) {
			const current = build.crew[crewIdx];
			const nextSkills = [...current.skills];
			const skillId = val === "EMPTY" ? null : Number(val);
			nextSkills[slotIdx] = skillId;
			const nextCrew = [
				build.crew[0],
				build.crew[1],
				build.crew[2]
			];
			nextCrew[crewIdx] = {
				role: current.role,
				skills: nextSkills
			};
			build.crew = nextCrew;
			if (isPveSkill((data.classSkillSlots[current.role] ?? [])[slotIdx] ?? "", skillId)) build.mode = "pve";
			syncUrl(true);
		}
		function handleReset() {
			if (!selectedShip()) return;
			build = createDefaultShipBuild(selectedShip(), data.classSkillSlots);
			highlightedSlot = null;
			pvpDisabledNotice = false;
			syncUrl(true);
		}
		async function copyShareLink() {
			let targetUrl = `${currentUrl().origin}${buildShareUrl()}`;
			if (build.shipId > 0) {
				const encoded = encodeShipBuild(build);
				const initialEncoded = encodeShipBuild(data.initialBuild);
				const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
				const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
				const versionId = selectedVersionId !== null && selectedVersionId !== latestVersionId ? selectedVersionId : null;
				if (data.shortCode && encoded === initialEncoded && !currentUrl().searchParams.get("v")) targetUrl = `${currentUrl().origin}/ship-builder/${data.shortCode}`;
				else {
					sharingLink = true;
					try {
						const shortUrl = await requestShortShareUrl(encoded, versionId);
						if (shortUrl) targetUrl = shortUrl;
					} finally {
						sharingLink = false;
					}
				}
			}
			try {
				await navigator.clipboard.writeText(targetUrl);
				copied = true;
				setTimeout(() => {
					copied = false;
				}, 1500);
			} catch {}
		}
		function buildShipExplorerUrl(shipId) {
			const params = new URLSearchParams({
				type: "ShipModel",
				key: String(shipId)
			});
			const selectedVersionId = data.serverConfig.selectedVersion?.id ?? null;
			const latestVersionId = data.serverConfig.latestVersion?.id ?? null;
			if (selectedVersionId !== null && selectedVersionId !== latestVersionId) params.set("v", String(selectedVersionId));
			return `/server-config/explorer?${params.toString()}`;
		}
		function formatNum(value, decimals = 2) {
			if (!Number.isFinite(value)) return "0";
			return Number(value.toFixed(decimals)).toLocaleString(void 0, { maximumFractionDigits: decimals });
		}
		function getBalloonEhpInfo(parts) {
			const zeppelinParts = parts.filter((p) => p.type === "ZEPPELIN");
			if (zeppelinParts.length === 0) return null;
			let rawHp = 0;
			let ehp = 0;
			for (const part of zeppelinParts) {
				rawHp += part.maxHealth;
				ehp += part.damageResistance > 0 && part.damageResistance < 1 ? part.maxHealth / (1 - part.damageResistance) : part.maxHealth;
			}
			const drPct = rawHp > 0 ? (1 - rawHp / ehp) * 100 : 0;
			if (drPct <= .05) return null;
			return {
				ehp,
				drPct
			};
		}
		function formatFacing(deg) {
			if (!Number.isFinite(deg)) return "0° (Front)";
			const rounded = Math.round(deg * 10) / 10;
			const cleanDeg = Object.is(rounded, -0) ? 0 : rounded;
			let dir;
			if (Math.abs(cleanDeg) <= 22.5) dir = "Front";
			else if (cleanDeg > 22.5 && cleanDeg <= 67.5) dir = "Front-Right";
			else if (cleanDeg > 67.5 && cleanDeg <= 112.5) dir = "Right";
			else if (cleanDeg > 112.5 && cleanDeg <= 157.5) dir = "Rear-Right";
			else if (cleanDeg < -22.5 && cleanDeg >= -67.5) dir = "Front-Left";
			else if (cleanDeg < -67.5 && cleanDeg >= -112.5) dir = "Left";
			else if (cleanDeg < -112.5 && cleanDeg >= -157.5) dir = "Rear-Left";
			else dir = "Rear";
			return `${formatNum(cleanDeg, 1)}° (${dir})`;
		}
		function formatArcRange(min, max) {
			if (min === 0 && max === 0) return "—";
			const fmt = (n) => `${n > 0 ? "+" : ""}${formatNum(n, 1)}°`;
			return `${fmt(min)} / ${fmt(max)}`;
		}
		function formatSlotTypeLabel(slotType) {
			if (slotType === "Helm") return "Pilot";
			if (slotType === "Gun") return "Gunner";
			if (slotType === "Repair") return "Engineer";
			if (slotType.startsWith("Special")) return "PvE Special";
			return slotType;
		}
		function formatSlotTypeShort(slotType) {
			if (slotType === "Helm") return "Pilot";
			if (slotType === "Gun") return "Gun";
			if (slotType === "Repair") return "Eng";
			if (slotType.startsWith("Special")) return "PvE";
			return slotType.slice(0, 3);
		}
		function getCrewSummaryText(slotTypes, skills) {
			const names = [];
			for (let i = 0; i < slotTypes.length; i++) {
				const id = skills[i] ?? null;
				if (id === null) continue;
				const matched = (data.skillsByType[slotTypes[i]] ?? []).find((s) => s.id === id);
				if (matched) names.push(matched.nameEn);
			}
			return names.length > 0 ? names.join(", ") : "None";
		}
		function getSkillLabel(slotType, skillId) {
			if (skillId === null) return "— None —";
			const matched = (data.skillsByType[slotType] ?? []).find((s) => s.id === skillId);
			if (!matched) return "— None —";
			return matched.coopOnly ? `${matched.nameEn} (PvE)` : matched.nameEn;
		}
		function getSkillOptions(slotType) {
			return data.skillsByType[slotType] ?? [];
		}
		function formatDefaultLoadoutLabel(loadout) {
			return `${loadout.gameType} #${loadout.loadoutIndex + 1}`;
		}
		let matchedDefaultLoadoutKey = derived(() => {
			if (!selectedShip()) return "";
			for (const loadout of selectedShip().defaultGunLoadouts) if (selectedShip().gunSlots.every((slot, idx) => {
				const rawId = loadout.guns[slot.slot];
				const g = rawId !== void 0 ? gunsById().get(rawId) : void 0;
				const expected = g && g.size === slot.size ? g.id : null;
				return (build.guns[idx] ?? null) === expected;
			})) return loadout.key;
			return "";
		});
		let selectedDefaultLoadout = derived(() => selectedShip()?.defaultGunLoadouts.find((l) => l.key === matchedDefaultLoadoutKey()) ?? null);
		function handleDefaultLoadoutChange(key) {
			if (!selectedShip()) return;
			const loadout = selectedShip().defaultGunLoadouts.find((l) => l.key === key);
			if (!loadout) return;
			const nextGuns = selectedShip().gunSlots.map((slot) => {
				const rawId = loadout.guns[slot.slot];
				const g = rawId !== void 0 ? gunsById().get(rawId) : void 0;
				return g && g.size === slot.size ? g.id : null;
			});
			build.guns = nextGuns;
			if (loadout.gameType === "Coop" || nextGuns.some((gunId) => gunId !== null && gunsById().get(gunId)?.coopOnly)) build.mode = "pve";
			syncUrl(true);
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			head("1u24v3h", $$renderer, ($$renderer) => {
				if (data.og) $$renderer.push(`<!--[0--><meta name="description"${attr("content", data.og.description)}/> <meta name="theme-color"${attr("content", data.og.themeColor)}/> <meta property="og:type" content="website"/> <meta property="og:site_name"${attr("content", appName)}/> <meta property="og:title"${attr("content", data.og.title)}/> <meta property="og:description"${attr("content", data.og.description)}/> <meta property="og:url"${attr("content", page.url.href)}/> <meta property="og:image"${attr("content", `${page.url.origin}${data.og.imagePath}`)}/> <meta property="og:image:width" content="1200"/> <meta property="og:image:height" content="630"/> <meta property="og:image:type" content="image/png"/> <meta name="twitter:card" content="summary_large_image"/> <meta name="twitter:title"${attr("content", data.og.title)}/> <meta name="twitter:description"${attr("content", data.og.description)}/> <meta name="twitter:image"${attr("content", `${page.url.origin}${data.og.imagePath}`)}/>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]-->`);
			});
			$$renderer.push(`<div class="flex flex-wrap items-center gap-3"><h1>Ship Builder</h1></div> <p class="my-1! text-sm">Design a ship loadout, inspect top and side firing arcs and range, recommend crew loadouts, and
	share builds via URL.</p> <div class="flex flex-wrap items-center gap-3">`);
			ServerConfigVersionSelect($$renderer, {
				versions: data.serverConfig.versions,
				selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
				latestVersionId: data.serverConfig.latestVersion?.id ?? null
			});
			$$renderer.push(`<!----> <div class="ml-auto flex flex-wrap items-center gap-2">`);
			Button($$renderer, {
				variant: "default",
				size: "sm",
				disabled: sharingLink,
				onclick: copyShareLink,
				children: ($$renderer) => {
					$$renderer.push(`<!---->${escape_html(sharingLink ? "Copying..." : copied ? "Copied!" : "Copy Share Link")}`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----> `);
			Button($$renderer, {
				variant: "outline",
				size: "sm",
				onclick: () => {
					savedStatus = null;
					savedBuildsOpen = true;
				},
				children: ($$renderer) => {
					$$renderer.push(`<!---->Save / Load Build${escape_html(savedBuilds.length > 0 ? ` (${savedBuilds.length})` : "")}`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----> `);
			Button($$renderer, {
				variant: "outline",
				size: "sm",
				onclick: handleReset,
				children: ($$renderer) => {
					$$renderer.push(`<!---->Reset Build`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----> `);
			if (selectedShip()) {
				$$renderer.push("<!--[0-->");
				Button($$renderer, {
					variant: "outline",
					size: "sm",
					href: ogImageUrl(),
					rel: "noopener noreferrer",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Open Embed Image`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!----> `);
				Button($$renderer, {
					variant: "outline",
					size: "sm",
					href: buildShipExplorerUrl(selectedShip().id),
					children: ($$renderer) => {
						$$renderer.push(`<!---->View Ship Entity`);
					},
					$$slots: { default: true }
				});
				$$renderer.push(`<!---->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div></div> <div class="mb-4">`);
			if (!selectedShip()) $$renderer.push(`<!--[0--><p class="text-muted-foreground">No ship data available for this server config version.</p>`);
			else {
				$$renderer.push(`<!--[-1--><div class="space-y-6">`);
				if (Card) {
					$$renderer.push("<!--[-->");
					Card($$renderer, {
						class: "gap-0 p-4",
						children: ($$renderer) => {
							$$renderer.push(`<h2 class="mt-0! mb-3 text-xl font-semibold">Build &amp; Loadout</h2> <div class="grid grid-cols-1 gap-4 md:grid-cols-2"><div><div class="flex items-baseline justify-between gap-2">`);
							Label($$renderer, {
								for: "build-name",
								children: ($$renderer) => {
									$$renderer.push(`<!---->Ship / Build Name`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> <span${attr_class(`text-xs tabular-nums ${titleFitsInEmbed() ? "text-muted-foreground" : "font-medium text-amber-400"}`)}>${escape_html(build.name.length)} / ${escape_html(80)}</span></div> `);
							Input($$renderer, {
								id: "build-name",
								type: "text",
								maxlength: 80,
								oninput: () => syncUrl(false),
								placeholder: "e.g. Brawling Goldfish",
								class: "mt-1",
								get value() {
									return build.name;
								},
								set value($$value) {
									build.name = $$value;
									$$settled = false;
								}
							});
							$$renderer.push(`<!----> `);
							if (!titleFitsInEmbed()) $$renderer.push(`<!--[0--><p class="mt-1 mb-0 text-xs text-amber-400" role="status">Title exceeds ${escape_html(42)} characters and will be truncated in the embed image.</p>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></div> <div><div class="flex items-baseline justify-between gap-2">`);
							Label($$renderer, {
								for: "build-desc",
								children: ($$renderer) => {
									$$renderer.push(`<!---->Short Description`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> <span${attr_class(`text-xs tabular-nums ${descriptionFitsInEmbed() ? "text-muted-foreground" : "font-medium text-amber-400"}`)}>${escape_html(build.description.length)} / ${escape_html(280)}</span></div> <textarea id="build-desc" rows="3"${attr("maxlength", 280)} placeholder="Optional notes, tactics, or target range..." class="mt-1 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs ring-offset-background transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50">`);
							const $$body = escape_html(build.description);
							if ($$body) $$renderer.push(`${$$body}`);
							$$renderer.push(`</textarea> `);
							if (!descriptionFitsInEmbed()) $$renderer.push(`<!--[0--><p class="mt-1 mb-0 text-xs text-amber-400" role="status">Description won't fit on 2 lines (~${escape_html(132)} chars) and will be
								truncated in the embed image.</p>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></div></div> <div class="mt-4 flex flex-wrap items-center gap-4">`);
							if (getShipImage(selectedShip().nameEn)) $$renderer.push(`<!--[0--><img${attr("src", getShipImage(selectedShip().nameEn))}${attr("alt", selectedShip().nameEn)} class="h-24 w-24 shrink-0 rounded border bg-muted/20 object-contain sm:h-28 sm:w-28"/>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> <div class="min-w-60">`);
							Label($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<!---->Ship`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> <div class="mt-1">`);
							if (Root) {
								$$renderer.push("<!--[-->");
								Root($$renderer, {
									type: "single",
									value: String(selectedShip().id),
									onValueChange: handleShipChange,
									children: ($$renderer) => {
										if (Select_trigger) {
											$$renderer.push("<!--[-->");
											Select_trigger($$renderer, {
												class: "min-w-60",
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(selectedShip().nameEn)}`);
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
																const each_array = ensure_array_like(data.ships);
																for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
																	let s = each_array[$$index];
																	if (Select_item) {
																		$$renderer.push("<!--[-->");
																		Select_item($$renderer, {
																			value: String(s.id),
																			label: s.nameEn,
																			children: ($$renderer) => {
																				$$renderer.push(`<!---->${escape_html(s.nameEn)}`);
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
							$$renderer.push(`</div></div> <div>`);
							Label($$renderer, {
								children: ($$renderer) => {
									$$renderer.push(`<!---->Mode`);
								},
								$$slots: { default: true }
							});
							$$renderer.push(`<!----> <div class="mt-1 inline-flex rounded-md border border-border bg-muted/20 p-0.5" role="group" aria-label="Build mode"><button type="button"${attr_class(`rounded px-4 py-1.5 text-sm font-semibold transition-colors ${hasPveEquipped() ? "cursor-not-allowed border border-transparent text-muted-foreground opacity-45" : build.mode === "pvp" ? "border border-[#9e4f4f] bg-[#743535] text-white" : "border border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground"}`)}${attr("aria-pressed", build.mode === "pvp")}${attr("aria-disabled", hasPveEquipped())}${attr("title", hasPveEquipped() ? "Remove PvE guns or abilities to switch to PvP." : void 0)}>PvP</button> <button type="button"${attr_class(`rounded px-4 py-1.5 text-sm font-semibold transition-colors ${build.mode === "pve" ? "border border-[#4b8ab0] bg-[#2F617F] text-white" : "border border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground"}`)}${attr("aria-pressed", build.mode === "pve")}>PvE</button></div> `);
							if (pvpDisabledNotice && hasPveEquipped()) $$renderer.push(`<!--[0--><p class="mt-1 mb-0 text-xs text-muted-foreground" role="status">PvP is unavailable while PvE guns or abilities are equipped.</p>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></div></div> <div class="mt-6 mb-2 flex flex-wrap items-center gap-3"><h3 class="my-0! text-base font-semibold">Gun Loadout (${escape_html(selectedShip().gunSlots.length)})</h3> `);
							if (selectedShip().defaultGunLoadouts.length > 0) {
								$$renderer.push(`<!--[0--><div class="ml-auto flex items-center gap-2">`);
								Label($$renderer, {
									class: "text-xs text-muted-foreground",
									children: ($$renderer) => {
										$$renderer.push(`<!---->Default Loadout:`);
									},
									$$slots: { default: true }
								});
								$$renderer.push(`<!----> `);
								if (Root) {
									$$renderer.push("<!--[-->");
									Root($$renderer, {
										type: "single",
										value: matchedDefaultLoadoutKey(),
										onValueChange: handleDefaultLoadoutChange,
										children: ($$renderer) => {
											if (Select_trigger) {
												$$renderer.push("<!--[-->");
												Select_trigger($$renderer, {
													class: "h-8 min-w-44 text-xs",
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(selectedDefaultLoadout() ? formatDefaultLoadoutLabel(selectedDefaultLoadout()) : "Select default loadout...")}`);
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
																	const each_array_1 = ensure_array_like(selectedShip().defaultGunLoadouts);
																	for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
																		let loadout = each_array_1[$$index_1];
																		if (Select_item) {
																			$$renderer.push("<!--[-->");
																			Select_item($$renderer, {
																				value: loadout.key,
																				label: formatDefaultLoadoutLabel(loadout),
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->${escape_html(formatDefaultLoadoutLabel(loadout))}`);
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
								$$renderer.push(`</div>`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></div> <div class="flex flex-wrap items-center gap-3"><!--[-->`);
							const each_array_2 = ensure_array_like(selectedShip().gunSlots);
							for (let idx = 0, $$length = each_array_2.length; idx < $$length; idx++) {
								let slot = each_array_2[idx];
								const equipped = equippedGuns()[idx] ?? null;
								const gunIconSrc = getGunIcon(equipped?.id ?? null, slot.size);
								const options = gunsBySize().get(slot.size) ?? [];
								const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
								const isHighlighted = highlightedSlot === slot.slot;
								const sizeLabel = formatGunSize(slot.size);
								if (Root) {
									$$renderer.push("<!--[-->");
									Root($$renderer, {
										type: "single",
										value: equipped ? String(equipped.id) : "EMPTY",
										onValueChange: (val) => handleGunChange(idx, val),
										children: ($$renderer) => {
											if (Select_trigger$1) {
												$$renderer.push("<!--[-->");
												Select_trigger$1($$renderer, {
													class: `relative flex h-22 w-22 shrink-0 cursor-pointer items-center justify-center rounded-lg p-1.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-24 sm:w-24 ${equipped ? "border-2 bg-[#170c0b]" : "border border-dashed border-muted-foreground/35 bg-muted/10 hover:bg-muted/25"} ${isHighlighted ? "ring-2 ring-goiyellow-header" : ""}`,
													style: equipped ? `border-color: ${color};` : void 0,
													title: `Slot ${idx + 1} (${sizeLabel}, ${formatFacing(slot.facingYaw)}): ${equipped ? equipped.nameEn : "Click to select gun"}`,
													"aria-label": `Gun slot ${idx + 1} (${sizeLabel}): ${equipped ? equipped.nameEn : "Empty"}`,
													onmouseenter: () => highlightedSlot = slot.slot,
													onmouseleave: () => {
														if (highlightedSlot === slot.slot) highlightedSlot = null;
													},
													onfocus: () => highlightedSlot = slot.slot,
													onblur: () => {
														if (highlightedSlot === slot.slot) highlightedSlot = null;
													},
													children: ($$renderer) => {
														if (gunIconSrc) $$renderer.push(`<!--[0--><img${attr("src", gunIconSrc)} alt="" class="pointer-events-none h-full w-full object-contain"/>`);
														else $$renderer.push(`<!--[-1--><span class="text-xs font-medium text-muted-foreground">${escape_html(sizeLabel)}</span>`);
														$$renderer.push(`<!--]--> <span class="pointer-events-none absolute top-1 left-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/90 text-xs font-bold text-white"${attr_style("", { "background-color": color })}>${escape_html(idx + 1)}</span> `);
														if (equipped) $$renderer.push(`<!--[0--><span class="pointer-events-none absolute right-1 bottom-1 rounded bg-black/75 px-1 text-[10px] font-semibold text-muted-foreground">${escape_html(slot.size === "MEDIUM" ? "H" : "L")}</span>`);
														else $$renderer.push("<!--[-1-->");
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
																			value: "EMPTY",
																			label: "— Empty —",
																			children: ($$renderer) => {
																				$$renderer.push(`<!---->— Empty —`);
																			},
																			$$slots: { default: true }
																		});
																		$$renderer.push("<!--]-->");
																	} else {
																		$$renderer.push("<!--[!-->");
																		$$renderer.push("<!--]-->");
																	}
																	$$renderer.push(` <!--[-->`);
																	const each_array_3 = ensure_array_like(options);
																	for (let $$index_2 = 0, $$length = each_array_3.length; $$index_2 < $$length; $$index_2++) {
																		let gun = each_array_3[$$index_2];
																		const optionIcon = getGunIcon(gun.id, gun.size);
																		if (Select_item) {
																			$$renderer.push("<!--[-->");
																			Select_item($$renderer, {
																				value: String(gun.id),
																				label: gun.coopOnly ? `${gun.nameEn} (PvE)` : gun.nameEn,
																				children: ($$renderer) => {
																					$$renderer.push(`<span class="flex items-center gap-2">`);
																					if (optionIcon) $$renderer.push(`<!--[0--><img${attr("src", optionIcon)} alt="" class="h-6 w-6 shrink-0 rounded bg-[#170c0b] object-contain"/>`);
																					else $$renderer.push("<!--[-1-->");
																					$$renderer.push(`<!--]--> <span>${escape_html(gun.nameEn)}</span> `);
																					if (gun.coopOnly) $$renderer.push(`<!--[0--><span class="text-xs text-muted-foreground">(PvE)</span>`);
																					else $$renderer.push("<!--[-1-->");
																					$$renderer.push(`<!--]--> <span class="text-xs text-muted-foreground">(${escape_html(Math.round(gun.range))}m)</span></span>`);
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
							}
							$$renderer.push(`<!--]--></div> <div class="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-border/50 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-3"><!--[-->`);
							const each_array_4 = ensure_array_like(selectedShip().gunSlots);
							for (let idx = 0, $$length = each_array_4.length; idx < $$length; idx++) {
								let slot = each_array_4[idx];
								const equipped = equippedGuns()[idx] ?? null;
								const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
								$$renderer.push(`<div${attr_class(`flex items-center gap-1.5 rounded px-1 py-0.5 transition-colors ${highlightedSlot === slot.slot ? "bg-muted/40" : ""}`)} role="presentation"><span class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"${attr_style("", { "background-color": color })}>${escape_html(idx + 1)}</span> <span${attr_class(`truncate font-medium ${equipped ? "" : "text-muted-foreground"}`)}>${escape_html(equipped ? equipped.nameEn : "Empty")}</span> <span class="shrink-0 text-muted-foreground">(${escape_html(formatGunSize(slot.size))}, ${escape_html(formatFacing(slot.facingYaw))}${escape_html(equipped ? `, ${formatNum(equipped.range, 0)}m` : "")})</span></div>`);
							}
							$$renderer.push(`<!--]--></div>`);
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
						class: "gap-0 p-4",
						children: ($$renderer) => {
							$$renderer.push(`<h2 class="mt-0! mb-3 text-xl font-semibold">Gun Arcs &amp; Range</h2> `);
							ShipBuilderArcViews($$renderer, {
								ship: selectedShip(),
								equippedGuns: equippedGuns(),
								get highlightedSlot() {
									return highlightedSlot;
								},
								set highlightedSlot($$value) {
									highlightedSlot = $$value;
									$$settled = false;
								}
							});
							$$renderer.push(`<!---->`);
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
						class: "gap-0 p-4",
						children: ($$renderer) => {
							$$renderer.push(`<div class="mb-3 flex flex-wrap items-baseline gap-2"><h2 class="my-0! text-xl font-semibold">Crew Loadout Recommendations</h2></div> <div class="space-y-1.5"><div class="flex flex-wrap items-center gap-3 rounded-lg bg-muted/15 px-3 py-2"><div class="flex w-40 shrink-0 items-center gap-2 sm:w-48"><span class="text-sm font-semibold whitespace-nowrap">Captain</span> `);
							if (Root) {
								$$renderer.push("<!--[-->");
								Root($$renderer, {
									type: "single",
									value: build.pilotRole,
									onValueChange: handlePilotRoleChange,
									children: ($$renderer) => {
										if (Select_trigger) {
											$$renderer.push("<!--[-->");
											Select_trigger($$renderer, {
												class: "h-8 w-28 text-xs",
												children: ($$renderer) => {
													$$renderer.push(`<!---->${escape_html(build.pilotRole)}`);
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
																		value: "Pilot",
																		label: "Pilot",
																		children: ($$renderer) => {
																			$$renderer.push(`<!---->Pilot`);
																		},
																		$$slots: { default: true }
																	});
																	$$renderer.push("<!--]-->");
																} else {
																	$$renderer.push("<!--[!-->");
																	$$renderer.push("<!--]-->");
																}
																$$renderer.push(` `);
																if (Select_item) {
																	$$renderer.push("<!--[-->");
																	Select_item($$renderer, {
																		value: "Gunner",
																		label: "Gunner",
																		children: ($$renderer) => {
																			$$renderer.push(`<!---->Gunner`);
																		},
																		$$slots: { default: true }
																	});
																	$$renderer.push("<!--]-->");
																} else {
																	$$renderer.push("<!--[!-->");
																	$$renderer.push("<!--]-->");
																}
																$$renderer.push(` `);
																if (Select_item) {
																	$$renderer.push("<!--[-->");
																	Select_item($$renderer, {
																		value: "Engineer",
																		label: "Engineer",
																		children: ($$renderer) => {
																			$$renderer.push(`<!---->Engineer`);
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
							$$renderer.push(`</div> <div class="flex flex-wrap items-center gap-2"><!--[-->`);
							const each_array_5 = ensure_array_like(data.classSkillSlots[build.pilotRole] ?? []);
							for (let sIdx = 0, $$length = each_array_5.length; sIdx < $$length; sIdx++) {
								let slotType = each_array_5[sIdx];
								const selectedSkillId = build.pilotSkills[sIdx] ?? null;
								const iconSrc = getSkillIcon(selectedSkillId);
								const options = getSkillOptions(slotType);
								const skillLabel = getSkillLabel(slotType, selectedSkillId);
								if (Root) {
									$$renderer.push("<!--[-->");
									Root($$renderer, {
										type: "single",
										value: selectedSkillId !== null ? String(selectedSkillId) : "EMPTY",
										onValueChange: (val) => handlePilotSkillChange(sIdx, val),
										children: ($$renderer) => {
											if (Select_trigger$1) {
												$$renderer.push("<!--[-->");
												Select_trigger$1($$renderer, {
													class: `flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-12 sm:w-12 ${selectedSkillId !== null ? "border border-goiyellow-header/45 bg-[#1c1b18] hover:border-goiyellow-header/80" : "border border-dashed border-muted-foreground/35 bg-muted/10 hover:bg-muted/25"}`,
													title: `Slot ${sIdx + 1} (${formatSlotTypeLabel(slotType)}): ${skillLabel}`,
													"aria-label": `Captain slot ${sIdx + 1} (${formatSlotTypeLabel(slotType)}): ${skillLabel}`,
													children: ($$renderer) => {
														if (iconSrc) $$renderer.push(`<!--[0--><img${attr("src", iconSrc)} alt="" class="pointer-events-none h-8 w-8 object-contain sm:h-9 sm:w-9"/>`);
														else $$renderer.push(`<!--[-1--><span class="text-[10px] font-medium text-muted-foreground">${escape_html(formatSlotTypeShort(slotType))}</span>`);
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
																			value: "EMPTY",
																			label: "— None —",
																			children: ($$renderer) => {
																				$$renderer.push(`<!---->— None —`);
																			},
																			$$slots: { default: true }
																		});
																		$$renderer.push("<!--]-->");
																	} else {
																		$$renderer.push("<!--[!-->");
																		$$renderer.push("<!--]-->");
																	}
																	$$renderer.push(` <!--[-->`);
																	const each_array_6 = ensure_array_like(options);
																	for (let $$index_5 = 0, $$length = each_array_6.length; $$index_5 < $$length; $$index_5++) {
																		let skill = each_array_6[$$index_5];
																		const optionIcon = getSkillIcon(skill.id);
																		if (Select_item) {
																			$$renderer.push("<!--[-->");
																			Select_item($$renderer, {
																				value: String(skill.id),
																				label: skill.coopOnly ? `${skill.nameEn} (PvE)` : skill.nameEn,
																				children: ($$renderer) => {
																					$$renderer.push(`<span class="flex items-center gap-2">`);
																					if (optionIcon) $$renderer.push(`<!--[0--><img${attr("src", optionIcon)} alt="" class="h-5 w-5 shrink-0 object-contain"/>`);
																					else $$renderer.push("<!--[-1-->");
																					$$renderer.push(`<!--]--> <span>${escape_html(skill.nameEn)}</span> `);
																					if (skill.coopOnly) $$renderer.push(`<!--[0--><span class="text-xs text-muted-foreground">(PvE)</span>`);
																					else $$renderer.push("<!--[-1-->");
																					$$renderer.push(`<!--]--></span>`);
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
							}
							$$renderer.push(`<!--]--></div></div> <!--[-->`);
							const each_array_7 = ensure_array_like(build.crew);
							for (let cIdx = 0, $$length = each_array_7.length; cIdx < $$length; cIdx++) {
								let preset = each_array_7[cIdx];
								const slotTypes = data.classSkillSlots[preset.role] ?? [];
								$$renderer.push(`<div${attr_class(`flex flex-wrap items-center gap-3 rounded-lg px-3 py-2 ${cIdx % 2 === 1 ? "bg-muted/15" : ""}`)}><div class="flex w-40 shrink-0 items-center gap-2 sm:w-48"><span class="text-sm font-semibold whitespace-nowrap">Crew ${escape_html(cIdx + 1)}</span> `);
								if (Root) {
									$$renderer.push("<!--[-->");
									Root($$renderer, {
										type: "single",
										value: preset.role,
										onValueChange: (val) => handleCrewRoleChange(cIdx, val),
										children: ($$renderer) => {
											if (Select_trigger) {
												$$renderer.push("<!--[-->");
												Select_trigger($$renderer, {
													class: "h-8 w-28 text-xs",
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(preset.role)}`);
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
																			value: "Engineer",
																			label: "Engineer",
																			children: ($$renderer) => {
																				$$renderer.push(`<!---->Engineer`);
																			},
																			$$slots: { default: true }
																		});
																		$$renderer.push("<!--]-->");
																	} else {
																		$$renderer.push("<!--[!-->");
																		$$renderer.push("<!--]-->");
																	}
																	$$renderer.push(` `);
																	if (Select_item) {
																		$$renderer.push("<!--[-->");
																		Select_item($$renderer, {
																			value: "Gunner",
																			label: "Gunner",
																			children: ($$renderer) => {
																				$$renderer.push(`<!---->Gunner`);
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
								$$renderer.push(`</div> <div class="flex flex-wrap items-center gap-2"><!--[-->`);
								const each_array_8 = ensure_array_like(slotTypes);
								for (let sIdx = 0, $$length = each_array_8.length; sIdx < $$length; sIdx++) {
									let slotType = each_array_8[sIdx];
									const selectedSkillId = preset.skills[sIdx] ?? null;
									const iconSrc = getSkillIcon(selectedSkillId);
									const options = getSkillOptions(slotType);
									const skillLabel = getSkillLabel(slotType, selectedSkillId);
									if (Root) {
										$$renderer.push("<!--[-->");
										Root($$renderer, {
											type: "single",
											value: selectedSkillId !== null ? String(selectedSkillId) : "EMPTY",
											onValueChange: (val) => handleCrewSkillChange(cIdx, sIdx, val),
											children: ($$renderer) => {
												if (Select_trigger$1) {
													$$renderer.push("<!--[-->");
													Select_trigger$1($$renderer, {
														class: `flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-12 sm:w-12 ${selectedSkillId !== null ? "border border-goiyellow-header/45 bg-[#1c1b18] hover:border-goiyellow-header/80" : "border border-dashed border-muted-foreground/35 bg-muted/10 hover:bg-muted/25"}`,
														title: `Slot ${sIdx + 1} (${formatSlotTypeLabel(slotType)}): ${skillLabel}`,
														"aria-label": `Crew ${cIdx + 1} slot ${sIdx + 1} (${formatSlotTypeLabel(slotType)}): ${skillLabel}`,
														children: ($$renderer) => {
															if (iconSrc) $$renderer.push(`<!--[0--><img${attr("src", iconSrc)} alt="" class="pointer-events-none h-8 w-8 object-contain sm:h-9 sm:w-9"/>`);
															else $$renderer.push(`<!--[-1--><span class="text-[10px] font-medium text-muted-foreground">${escape_html(formatSlotTypeShort(slotType))}</span>`);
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
																				value: "EMPTY",
																				label: "— None —",
																				children: ($$renderer) => {
																					$$renderer.push(`<!---->— None —`);
																				},
																				$$slots: { default: true }
																			});
																			$$renderer.push("<!--]-->");
																		} else {
																			$$renderer.push("<!--[!-->");
																			$$renderer.push("<!--]-->");
																		}
																		$$renderer.push(` <!--[-->`);
																		const each_array_9 = ensure_array_like(options);
																		for (let $$index_7 = 0, $$length = each_array_9.length; $$index_7 < $$length; $$index_7++) {
																			let skill = each_array_9[$$index_7];
																			const optionIcon = getSkillIcon(skill.id);
																			if (Select_item) {
																				$$renderer.push("<!--[-->");
																				Select_item($$renderer, {
																					value: String(skill.id),
																					label: skill.coopOnly ? `${skill.nameEn} (PvE)` : skill.nameEn,
																					children: ($$renderer) => {
																						$$renderer.push(`<span class="flex items-center gap-2">`);
																						if (optionIcon) $$renderer.push(`<!--[0--><img${attr("src", optionIcon)} alt="" class="h-5 w-5 shrink-0 object-contain"/>`);
																						else $$renderer.push("<!--[-1-->");
																						$$renderer.push(`<!--]--> <span>${escape_html(skill.nameEn)}</span> `);
																						if (skill.coopOnly) $$renderer.push(`<!--[0--><span class="text-xs text-muted-foreground">(PvE)</span>`);
																						else $$renderer.push("<!--[-1-->");
																						$$renderer.push(`<!--]--></span>`);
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
								}
								$$renderer.push(`<!--]--></div></div>`);
							}
							$$renderer.push(`<!--]--></div> <div class="mt-3 space-y-1 border-t border-border/50 pt-3 text-xs"><div class="flex flex-wrap gap-x-2"><span class="w-40 shrink-0 font-semibold">Captain (${escape_html(build.pilotRole)})</span> <span class="text-muted-foreground">${escape_html(getCrewSummaryText(data.classSkillSlots[build.pilotRole] ?? [], build.pilotSkills))}</span></div> <!--[-->`);
							const each_array_10 = ensure_array_like(build.crew);
							for (let cIdx = 0, $$length = each_array_10.length; cIdx < $$length; cIdx++) {
								let preset = each_array_10[cIdx];
								const slotTypes = data.classSkillSlots[preset.role] ?? [];
								$$renderer.push(`<div class="flex flex-wrap gap-x-2"><span class="w-40 shrink-0 font-semibold">Crew ${escape_html(cIdx + 1)} (${escape_html(preset.role)})</span> <span class="text-muted-foreground">${escape_html(getCrewSummaryText(slotTypes, preset.skills))}</span></div>`);
							}
							$$renderer.push(`<!--]--></div>`);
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
						class: "gap-0 p-4",
						children: ($$renderer) => {
							$$renderer.push(`<h2 class="mt-0! mb-3 text-xl font-semibold">Ship Stats — ${escape_html(selectedShip().nameEn)}</h2> `);
							if (selectedShip().descriptionEn) $$renderer.push(`<!--[0--><p class="mt-0 text-sm text-muted-foreground">${escape_html(selectedShip().descriptionEn)}</p>`);
							else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> <div class="mt-4 flex flex-wrap items-start gap-6"><table class="inline-table text-sm"><thead><tr><th class="border-b border-goiyellow-header text-left">Flight / Physics</th><th class="border-b border-goiyellow-header text-right">Value</th></tr></thead><tbody><tr><td>Top Speed</td><td class="text-right">${escape_html(formatNum(selectedShip().topSpeed, 2))} m/s</td></tr><tr><td>Acceleration</td><td class="text-right">${escape_html(formatNum(selectedShip().acceleration, 2))} m/s²</td></tr><tr><td>Turn Speed</td><td class="text-right">${escape_html(formatNum(selectedShip().turnSpeed, 2))} deg/s</td></tr><tr><td>Turn Acceleration</td><td class="text-right">${escape_html(formatNum(selectedShip().turnAcceleration, 2))} deg/s²</td></tr><tr><td>Vertical Speed</td><td class="text-right">${escape_html(formatNum(selectedShip().verticalSpeed, 2))} m/s</td></tr><tr><td>Vertical Acceleration</td><td class="text-right">${escape_html(formatNum(selectedShip().verticalAcceleration, 2))} m/s²</td></tr><tr><td>Mass</td><td class="text-right">${escape_html(formatNum(selectedShip().massTonnes, 2))} t</td></tr></tbody></table> <table class="inline-table text-sm"><thead><tr><th class="border-b border-goiyellow-header text-left">Health / Rebuild</th><th class="border-b border-goiyellow-header text-right">Value</th></tr></thead><tbody><tr><td>Hull Health</td><td class="text-right">${escape_html(formatNum(selectedShip().hullHealth, 0))}</td></tr><tr><td>Armor Health</td><td class="text-right">${escape_html(formatNum(selectedShip().armorHealth, 0))}</td></tr><tr><td>Rebuild Required</td><td class="text-right">${escape_html(selectedShip().rebuildRequired)}</td></tr>`);
							if (selectedShip().balloonHealth > 0) {
								$$renderer.push("<!--[0-->");
								const balloonEhp = getBalloonEhpInfo(selectedShip().parts);
								$$renderer.push(`<tr><td>Balloon Health</td><td class="text-right">${escape_html(formatNum(selectedShip().balloonHealth, 0))}</td></tr> `);
								if (balloonEhp) $$renderer.push(`<!--[0--><tr><td>Balloon EHP (${escape_html(formatNum(balloonEhp.drPct, 0))}% DR)</td><td class="text-right">${escape_html(formatNum(balloonEhp.ehp, 0))}</td></tr>`);
								else $$renderer.push("<!--[-1-->");
								$$renderer.push(`<!--]-->`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></tbody></table> `);
							if (selectedShip().engines.length > 0) {
								$$renderer.push(`<!--[0--><div class="overflow-x-auto"><table class="inline-table text-sm"><thead><tr><th class="border-b border-goiyellow-header text-left">Slot</th><th class="border-b border-goiyellow-header text-left">Engine</th><th class="border-b border-goiyellow-header text-left">Size</th><th class="border-b border-goiyellow-header text-right">Thrust</th><th class="border-b border-goiyellow-header text-right">Health</th><th class="border-b border-goiyellow-header text-right">Lever Arm |X|</th><th class="border-b border-goiyellow-header text-right">Dmg Res</th></tr></thead><tbody><!--[-->`);
								const each_array_11 = ensure_array_like(selectedShip().engines);
								for (let $$index_11 = 0, $$length = each_array_11.length; $$index_11 < $$length; $$index_11++) {
									let engine = each_array_11[$$index_11];
									$$renderer.push(`<tr><td class="font-mono text-xs">${escape_html(engine.slot)}</td><td>${escape_html(engine.nameEn)}</td><td>${escape_html(engine.size)}</td><td class="text-right">${escape_html(engine.maxSpeed.toLocaleString())}</td><td class="text-right">${escape_html(engine.maxHealth.toLocaleString())}</td><td class="text-right">${escape_html(formatNum(Math.abs(engine.positionX), 2))}</td><td class="text-right">${escape_html(engine.damageResistance > 0 ? `${formatNum(engine.damageResistance * 100, 1)}%` : "0%")}</td></tr>`);
								}
								$$renderer.push(`<!--]--></tbody></table></div>`);
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--></div> <h3 class="mt-6 mb-2 text-base font-semibold">Equipped Guns Summary</h3> <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr><th class="border-b border-goiyellow-header text-left">#</th><th class="border-b border-goiyellow-header text-left">Slot</th><th class="border-b border-goiyellow-header text-left">Gun</th><th class="border-b border-goiyellow-header text-left">Size</th><th class="border-b border-goiyellow-header text-left">Facing</th><th class="border-b border-goiyellow-header text-left">Yaw Arc</th><th class="border-b border-goiyellow-header text-left">Pitch Arc</th><th class="border-b border-goiyellow-header text-right">Range</th><th class="border-b border-goiyellow-header text-left">Direct</th><th class="border-b border-goiyellow-header text-left">Burst / AoE</th><th class="border-b border-goiyellow-header text-right">Clip</th><th class="border-b border-goiyellow-header text-right">Reload</th></tr></thead><tbody><!--[-->`);
							const each_array_12 = ensure_array_like(selectedShip().gunSlots);
							for (let idx = 0, $$length = each_array_12.length; idx < $$length; idx++) {
								let slot = each_array_12[idx];
								const gun = equippedGuns()[idx] ?? null;
								const color = GUN_DIAGRAM_COLORS[idx % GUN_DIAGRAM_COLORS.length];
								$$renderer.push(`<tr><td class="font-mono text-xs whitespace-nowrap"><span class="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle"${attr_style("", { "background-color": color })}></span>${escape_html(idx + 1)}</td><td class="font-mono text-xs">${escape_html(slot.slot)}</td><td>${escape_html(gun ? gun.nameEn : "— Empty —")}</td><td class="text-xs">${escape_html(formatGunSize(slot.size))}</td><td class="whitespace-nowrap">${escape_html(formatFacing(slot.facingYaw))}</td><td class="whitespace-nowrap">${escape_html(gun ? formatArcRange(gun.minYaw, gun.maxYaw) : "—")}</td><td class="whitespace-nowrap">${escape_html(gun ? formatArcRange(gun.minPitch, gun.maxPitch) : "—")}</td><td class="text-right">${escape_html(gun ? `${formatNum(gun.range, 0)}m` : "—")}</td><td>${escape_html(gun && gun.directAmount > 0 ? `${formatNum(gun.directAmount, 1)} ${gun.directType}` : "—")}</td><td>${escape_html(gun && gun.burstAmount > 0 ? `${formatNum(gun.burstAmount, 1)} ${gun.burstType}` : "—")}</td><td class="text-right">${escape_html(gun ? gun.clipSize : "—")}</td><td class="text-right">${escape_html(gun ? `${formatNum(gun.reloadTime, 2)}s` : "—")}</td></tr>`);
							}
							$$renderer.push(`<!--]--></tbody></table></div>`);
						},
						$$slots: { default: true }
					});
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
				$$renderer.push(`</div>`);
			}
			$$renderer.push(`<!--]--></div> `);
			ShipBuilderSavedBuilds($$renderer, {
				savedBuilds,
				shipNameById: shipNameById(),
				canSave: selectedShip() !== null,
				onSave: handleSaveCurrentBuild,
				onLoad: handleLoadSavedBuild,
				onDelete: handleDeleteSavedBuild,
				onCopyLink: handleCopySavedShareLink,
				onImport: handleImportSavedBuilds,
				externalStatus: savedStatus,
				get open() {
					return savedBuildsOpen;
				},
				set open($$value) {
					savedBuildsOpen = $$value;
					$$settled = false;
				}
			});
			$$renderer.push(`<!---->`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
	});
}
export { _page as t };

//# sourceMappingURL=_page.js.map