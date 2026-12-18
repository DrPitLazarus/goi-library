import { f as escape_html, k as ensure_array_like, g as attr, i as derived, _ as __exportAll } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import { S as ServerConfigVersionSelect } from './ServerConfigVersionSelect-D9FaCmSW.js';
import { S as SafeFormattedText } from './SafeFormattedText-kXA87tYt.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './shared2-BSN17v0I.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './button-Bixx7Jiz.js';
import './select-bBfGrtp_.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/lib/assets/items/themes/item1199.webp
var item1199_exports = /* @__PURE__ */ __exportAll({ default: () => item1199_default });
var item1199_default = "/_app/immutable/assets/item1199.9MOIWbgF.webp";
//#endregion
//#region src/lib/assets/items/themes/item1205.webp
var item1205_exports = /* @__PURE__ */ __exportAll({ default: () => item1205_default });
var item1205_default = "/_app/immutable/assets/item1205.j08cDekT.webp";
//#endregion
//#region src/lib/assets/items/themes/item1224.webp
var item1224_exports = /* @__PURE__ */ __exportAll({ default: () => item1224_default });
var item1224_default = "/_app/immutable/assets/item1224.BXF_uwxo.webp";
//#endregion
//#region src/lib/assets/items/themes/item1225.webp
var item1225_exports = /* @__PURE__ */ __exportAll({ default: () => item1225_default });
var item1225_default = "/_app/immutable/assets/item1225.TnhOfso9.webp";
//#endregion
//#region src/lib/assets/items/themes/item1232.webp
var item1232_exports = /* @__PURE__ */ __exportAll({ default: () => item1232_default });
var item1232_default = "/_app/immutable/assets/item1232.l8soBYJ8.webp";
//#endregion
//#region src/lib/assets/items/themes/item1235.webp
var item1235_exports = /* @__PURE__ */ __exportAll({ default: () => item1235_default });
var item1235_default = "/_app/immutable/assets/item1235.CwyFVizh.webp";
//#endregion
//#region src/lib/assets/items/themes/item1271.webp
var item1271_exports = /* @__PURE__ */ __exportAll({ default: () => item1271_default });
var item1271_default = "/_app/immutable/assets/item1271.YxOuCsvl.webp";
//#endregion
//#region src/lib/assets/items/themes/item2117.webp
var item2117_exports = /* @__PURE__ */ __exportAll({ default: () => item2117_default });
var item2117_default = "/_app/immutable/assets/item2117.CmgmIH_W.webp";
//#endregion
//#region src/routes/reference/themes/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let themes = derived(() => data.themes);
		const assets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/themes/item1199.webp": item1199_exports,
			"/src/lib/assets/items/themes/item1205.webp": item1205_exports,
			"/src/lib/assets/items/themes/item1224.webp": item1224_exports,
			"/src/lib/assets/items/themes/item1225.webp": item1225_exports,
			"/src/lib/assets/items/themes/item1232.webp": item1232_exports,
			"/src/lib/assets/items/themes/item1235.webp": item1235_exports,
			"/src/lib/assets/items/themes/item1271.webp": item1271_exports,
			"/src/lib/assets/items/themes/item2117.webp": item2117_exports
		});
		function getImage(filename) {
			return assets[`/src/lib/assets/items/themes/item${filename}.webp`]?.default;
		}
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>Themes sorted by ID. There are ${escape_html(themes().length)} themes.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> <table class="svelte-145vtwt"><!--[-->`);
		const each_array = ensure_array_like(themes());
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let theme = each_array[$$index];
			$$renderer.push(`<tbody><tr><td><img${attr("src", getImage(theme.id.toString()))} alt="Theme." height="256" width="256" loading="lazy" class="svelte-145vtwt"/></td><td><h3 class="mt-0">${escape_html(theme.name)} `);
			if (theme.changeType === "added") {
				$$renderer.push("<!--[0-->");
				Badge($$renderer, {
					class: "ml-2",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Added`);
					},
					$$slots: { default: true }
				});
			} else if (theme.changeType === "modified") {
				$$renderer.push("<!--[1-->");
				Badge($$renderer, {
					variant: "secondary",
					class: "ml-2",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Modified`);
					},
					$$slots: { default: true }
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></h3> <p>`);
			SafeFormattedText($$renderer, { text: theme.descriptionTextEn });
			$$renderer.push(`<!----></p></td></tr></tbody>`);
		}
		$$renderer.push(`<!--]--></table>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-nqHrRNfu.js.map
