import { k as ensure_array_like, g as attr, f as escape_html } from './index.js-kKVsl7iS.js';

//#region src/lib/components/TOC.svelte
function TOC($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { $$slots, $$events, ...props } = $$props;
		$$renderer.push(`<details class="dashed"><summary>Table of Contents</summary> <div><ol class="m-4 list-decimal"><!--[-->`);
		const each_array = ensure_array_like(props.toc);
		for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
			let link = each_array[$$index_1];
			$$renderer.push(`<li><a${attr("href", link.link)}>${escape_html(link.name)}</a> `);
			if (link.children) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<ol><!--[-->`);
				const each_array_1 = ensure_array_like(link.children);
				for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
					let link2 = each_array_1[$$index];
					$$renderer.push(`<li><a${attr("href", link2.link)}>${escape_html(link2.name)}</a></li>`);
				}
				$$renderer.push(`<!--]--></ol>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></li>`);
		}
		$$renderer.push(`<!--]--></ol></div></details>`);
	});
}

export { TOC as T };
//# sourceMappingURL=TOC-BJ7d_Gnu.js.map
