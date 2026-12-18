import { h as head, b as attributes, c as clsx$1, d as bind_props, f as escape_html, g as attr, i as derived, k as ensure_array_like } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { a as appName } from './shared2-BSN17v0I.js';
import { c as cn } from './utils2-D48yj1HQ.js';
import { C as Chevron_right } from './chevron-right-CrF_3zwV.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './Icon-irmqY8TL.js';

//#region src/lib/assets/favicon.svg
var favicon_default = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20width='107'%20height='128'%20viewBox='0%200%20107%20128'%3e%3ctitle%3esvelte-logo%3c/title%3e%3cpath%20d='M94.157%2022.819c-10.4-14.885-30.94-19.297-45.792-9.835L22.282%2029.608A29.92%2029.92%200%200%200%208.764%2049.65a31.5%2031.5%200%200%200%203.108%2020.231%2030%2030%200%200%200-4.477%2011.183%2031.9%2031.9%200%200%200%205.448%2024.116c10.402%2014.887%2030.942%2019.297%2045.791%209.835l26.083-16.624A29.92%2029.92%200%200%200%2098.235%2078.35a31.53%2031.53%200%200%200-3.105-20.232%2030%2030%200%200%200%204.474-11.182%2031.88%2031.88%200%200%200-5.447-24.116'%20style='fill:%23ff3e00'/%3e%3cpath%20d='M45.817%20106.582a20.72%2020.72%200%200%201-22.237-8.243%2019.17%2019.17%200%200%201-3.277-14.503%2018%2018%200%200%201%20.624-2.435l.49-1.498%201.337.981a33.6%2033.6%200%200%200%2010.203%205.098l.97.294-.09.968a5.85%205.85%200%200%200%201.052%203.878%206.24%206.24%200%200%200%206.695%202.485%205.8%205.8%200%200%200%201.603-.704L69.27%2076.28a5.43%205.43%200%200%200%202.45-3.631%205.8%205.8%200%200%200-.987-4.371%206.24%206.24%200%200%200-6.698-2.487%205.7%205.7%200%200%200-1.6.704l-9.953%206.345a19%2019%200%200%201-5.296%202.326%2020.72%2020.72%200%200%201-22.237-8.243%2019.17%2019.17%200%200%201-3.277-14.502%2017.99%2017.99%200%200%201%208.13-12.052l26.081-16.623a19%2019%200%200%201%205.3-2.329%2020.72%2020.72%200%200%201%2022.237%208.243%2019.17%2019.17%200%200%201%203.277%2014.503%2018%2018%200%200%201-.624%202.435l-.49%201.498-1.337-.98a33.6%2033.6%200%200%200-10.203-5.1l-.97-.294.09-.968a5.86%205.86%200%200%200-1.052-3.878%206.24%206.24%200%200%200-6.696-2.485%205.8%205.8%200%200%200-1.602.704L37.73%2051.72a5.42%205.42%200%200%200-2.449%203.63%205.79%205.79%200%200%200%20.986%204.372%206.24%206.24%200%200%200%206.698%202.486%205.8%205.8%200%200%200%201.602-.704l9.952-6.342a19%2019%200%200%201%205.295-2.328%2020.72%2020.72%200%200%201%2022.237%208.242%2019.17%2019.17%200%200%201%203.277%2014.503%2018%2018%200%200%201-8.13%2012.053l-26.081%2016.622a19%2019%200%200%201-5.3%202.328'%20style='fill:%23fff'/%3e%3c/svg%3e";
//#endregion
//#region src/lib/components/ui/breadcrumb/breadcrumb.svelte
function Breadcrumb($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, children, $$slots, $$events, ...restProps } = $$props;
		$$renderer.push(`<nav${attributes({
			"data-slot": "breadcrumb",
			class: clsx$1(className),
			"aria-label": "breadcrumb",
			...restProps
		})}>`);
		children?.($$renderer);
		$$renderer.push(`<!----></nav>`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/lib/components/ui/breadcrumb/breadcrumb-item.svelte
function Breadcrumb_item($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, children, $$slots, $$events, ...restProps } = $$props;
		$$renderer.push(`<li${attributes({
			"data-slot": "breadcrumb-item",
			class: clsx$1(cn("inline-flex items-center gap-1.5", className)),
			...restProps
		})}>`);
		children?.($$renderer);
		$$renderer.push(`<!----></li>`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/lib/components/ui/breadcrumb/breadcrumb-separator.svelte
function Breadcrumb_separator($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, children, $$slots, $$events, ...restProps } = $$props;
		$$renderer.push(`<li${attributes({
			"data-slot": "breadcrumb-separator",
			role: "presentation",
			"aria-hidden": "true",
			class: clsx$1(cn("[&>svg]:size-3.5", className)),
			...restProps
		})}>`);
		if (children) {
			$$renderer.push("<!--[0-->");
			children?.($$renderer);
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push("<!--[-1-->");
			Chevron_right($$renderer, {});
		}
		$$renderer.push(`<!--]--></li>`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/lib/components/ui/breadcrumb/breadcrumb-link.svelte
function Breadcrumb_link($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, href = void 0, child, children, $$slots, $$events, ...restProps } = $$props;
		const attrs = derived(() => ({
			"data-slot": "breadcrumb-link",
			class: cn("hover:text-foreground transition-colors", className),
			href,
			...restProps
		}));
		if (child) {
			$$renderer.push("<!--[0-->");
			child($$renderer, { props: attrs() });
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<a${attributes({ ...attrs() })}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></a>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/lib/components/ui/breadcrumb/breadcrumb-list.svelte
function Breadcrumb_list($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = null, class: className, children, $$slots, $$events, ...restProps } = $$props;
		$$renderer.push(`<ol${attributes({
			"data-slot": "breadcrumb-list",
			class: clsx$1(cn("flex flex-wrap items-center gap-1.5 text-sm break-words text-muted-foreground sm:gap-2.5", className)),
			...restProps
		})}>`);
		children?.($$renderer);
		$$renderer.push(`<!----></ol>`);
		bind_props($$props, { ref });
	});
}
//#endregion
//#region src/routes/+layout.svelte
function _layout($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { children } = $$props;
		let fullTitle = derived(() => page.data?.title ? `${page.data.title} - ${appName}` : appName);
		head("12qhfyh", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>${escape_html(fullTitle())}</title>`);
			});
			$$renderer.push(`<link rel="icon"${attr("href", favicon_default)}/>`);
		});
		if (Breadcrumb) {
			$$renderer.push("<!--[-->");
			Breadcrumb($$renderer, {
				children: ($$renderer) => {
					if (Breadcrumb_list) {
						$$renderer.push("<!--[-->");
						Breadcrumb_list($$renderer, {
							class: "mt-4",
							children: ($$renderer) => {
								if (Breadcrumb_item) {
									$$renderer.push("<!--[-->");
									Breadcrumb_item($$renderer, {
										children: ($$renderer) => {
											if (Breadcrumb_link) {
												$$renderer.push("<!--[-->");
												Breadcrumb_link($$renderer, {
													href: "/",
													children: ($$renderer) => {
														$$renderer.push(`<!---->${escape_html(appName)}`);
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
								$$renderer.push(` <!--[-->`);
								const each_array = ensure_array_like(page.data.breadcrumbs);
								for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
									let breadcrumb = each_array[$$index];
									if (Breadcrumb_separator) {
										$$renderer.push("<!--[-->");
										Breadcrumb_separator($$renderer, {});
										$$renderer.push("<!--]-->");
									} else {
										$$renderer.push("<!--[!-->");
										$$renderer.push("<!--]-->");
									}
									$$renderer.push(` `);
									if (Breadcrumb_item) {
										$$renderer.push("<!--[-->");
										Breadcrumb_item($$renderer, {
											children: ($$renderer) => {
												if (Breadcrumb_link) {
													$$renderer.push("<!--[-->");
													Breadcrumb_link($$renderer, {
														href: breadcrumb.href,
														children: ($$renderer) => {
															$$renderer.push(`<!---->${escape_html(breadcrumb.name)}`);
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
		$$renderer.push(` `);
		children?.($$renderer);
		$$renderer.push(`<!---->`);
	});
}

export { _layout as default };
//# sourceMappingURL=_layout.svelte-eFqfc0ra.js.map
