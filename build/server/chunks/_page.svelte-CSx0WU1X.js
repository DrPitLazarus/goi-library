import { f as escape_html, k as ensure_array_like, g as attr, i as derived, _ as __exportAll } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { B as Badge } from './badge-BlWVBKl4.js';
import { S as ServerConfigVersionSelect } from './ServerConfigVersionSelect-D9FaCmSW.js';
import './utils2-D48yj1HQ.js';
import './index-Cd8WHggS.js';
import './shared2-BSN17v0I.js';
import './_commonjsHelpers-BFTU3MAI.js';
import './button-Bixx7Jiz.js';
import './select-bBfGrtp_.js';
import './Icon-irmqY8TL.js';
import './create-id-C8wVB6oH.js';

//#region src/lib/assets/items/figureheads/item1208.webp
var item1208_exports = /* @__PURE__ */ __exportAll({ default: () => item1208_default });
var item1208_default = "/_app/immutable/assets/item1208.0YWYpGns.webp";
//#endregion
//#region src/lib/assets/items/figureheads/item1209.webp
var item1209_exports = /* @__PURE__ */ __exportAll({ default: () => item1209_default });
var item1209_default = "/_app/immutable/assets/item1209.CY0Cqkl7.webp";
//#endregion
//#region src/lib/assets/items/figureheads/item1222.webp
var item1222_exports = /* @__PURE__ */ __exportAll({ default: () => item1222_default });
var item1222_default = "/_app/immutable/assets/item1222.LqH4hVcc.webp";
//#endregion
//#region src/lib/assets/items/figureheads/item1223.webp
var item1223_exports = /* @__PURE__ */ __exportAll({ default: () => item1223_default });
var item1223_default = "/_app/immutable/assets/item1223.Bvjau2R2.webp";
//#endregion
//#region src/lib/assets/items/figureheads/item1246.webp
var item1246_exports = /* @__PURE__ */ __exportAll({ default: () => item1246_default });
var item1246_default = "/_app/immutable/assets/item1246.BoLCQxYN.webp";
//#endregion
//#region src/lib/assets/items/figureheads/item1247.webp
var item1247_exports = /* @__PURE__ */ __exportAll({ default: () => item1247_default });
var item1247_default = "/_app/immutable/assets/item1247.D1dpXLzz.webp";
//#endregion
//#region src/lib/assets/items/figureheads/item1248.webp
var item1248_exports = /* @__PURE__ */ __exportAll({ default: () => item1248_default });
var item1248_default = "/_app/immutable/assets/item1248.CFJiYnxn.webp";
//#endregion
//#region src/lib/assets/items/figureheads/item1972.webp
var item1972_exports = /* @__PURE__ */ __exportAll({ default: () => item1972_default });
var item1972_default = "/_app/immutable/assets/item1972.CLzyipOr.webp";
//#endregion
//#region src/lib/assets/items/figureheads/item2108.webp
var item2108_exports = /* @__PURE__ */ __exportAll({ default: () => item2108_default });
var item2108_default = "/_app/immutable/assets/item2108.DLlNI8g9.webp";
//#endregion
//#region src/routes/reference/figureheads/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let figureheads = derived(() => data.figureheads);
		const assets = /* #__PURE__ */ Object.assign({
			"/src/lib/assets/items/figureheads/item1208.webp": item1208_exports,
			"/src/lib/assets/items/figureheads/item1209.webp": item1209_exports,
			"/src/lib/assets/items/figureheads/item1222.webp": item1222_exports,
			"/src/lib/assets/items/figureheads/item1223.webp": item1223_exports,
			"/src/lib/assets/items/figureheads/item1246.webp": item1246_exports,
			"/src/lib/assets/items/figureheads/item1247.webp": item1247_exports,
			"/src/lib/assets/items/figureheads/item1248.webp": item1248_exports,
			"/src/lib/assets/items/figureheads/item1972.webp": item1972_exports,
			"/src/lib/assets/items/figureheads/item2108.webp": item2108_exports
		});
		function getImage(filename) {
			return assets[`/src/lib/assets/items/figureheads/item${filename}.webp`]?.default;
		}
		$$renderer.push(`<h1>${escape_html(page.data.title)}</h1> <p>Figureheads sorted by ID. There are ${escape_html(figureheads().length)} figureheads.</p> `);
		ServerConfigVersionSelect($$renderer, {
			versions: data.serverConfig.versions,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!----> <table class="svelte-wlngly"><!--[-->`);
		const each_array = ensure_array_like(figureheads());
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let figurehead = each_array[$$index];
			$$renderer.push(`<tbody><tr><td><img${attr("src", getImage(figurehead.id.toString()))} alt="Figurehead." height="256" width="256" loading="lazy" class="svelte-wlngly"/></td><td><h3 class="mt-0">${escape_html(figurehead.name)} `);
			if (figurehead.changeType === "added") {
				$$renderer.push("<!--[0-->");
				Badge($$renderer, {
					class: "ml-2",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Added`);
					},
					$$slots: { default: true }
				});
			} else if (figurehead.changeType === "modified") {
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
			$$renderer.push(`<!--]--></h3> <p>${escape_html(figurehead.descriptionTextEn)}</p></td></tr></tbody>`);
		}
		$$renderer.push(`<!--]--></table>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-CSx0WU1X.js.map
