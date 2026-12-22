import { n as __exportAll } from "../../../../chunks/rolldown-runtime.js";
import { a as derived, zt as escape_html } from "../../../../chunks/server2.js";
import { t as page } from "../../../../chunks/state.js";
import { t as ReferenceItemList } from "../../../../chunks/ReferenceItemList.js";
import { t as ServerConfigVersionSelect } from "../../../../chunks/ServerConfigVersionSelect.js";
// src/lib/assets/items/figureheads/item1208.webp
var item1208_exports = /* @__PURE__ */ __exportAll({ default: () => item1208_default });
var item1208_default = "/_app/immutable/assets/item1208.0YWYpGns.webp";
// src/lib/assets/items/figureheads/item1209.webp
var item1209_exports = /* @__PURE__ */ __exportAll({ default: () => item1209_default });
var item1209_default = "/_app/immutable/assets/item1209.CY0Cqkl7.webp";
// src/lib/assets/items/figureheads/item1222.webp
var item1222_exports = /* @__PURE__ */ __exportAll({ default: () => item1222_default });
var item1222_default = "/_app/immutable/assets/item1222.LqH4hVcc.webp";
// src/lib/assets/items/figureheads/item1223.webp
var item1223_exports = /* @__PURE__ */ __exportAll({ default: () => item1223_default });
var item1223_default = "/_app/immutable/assets/item1223.Bvjau2R2.webp";
// src/lib/assets/items/figureheads/item1246.webp
var item1246_exports = /* @__PURE__ */ __exportAll({ default: () => item1246_default });
var item1246_default = "/_app/immutable/assets/item1246.BoLCQxYN.webp";
// src/lib/assets/items/figureheads/item1247.webp
var item1247_exports = /* @__PURE__ */ __exportAll({ default: () => item1247_default });
var item1247_default = "/_app/immutable/assets/item1247.D1dpXLzz.webp";
// src/lib/assets/items/figureheads/item1248.webp
var item1248_exports = /* @__PURE__ */ __exportAll({ default: () => item1248_default });
var item1248_default = "/_app/immutable/assets/item1248.CFJiYnxn.webp";
// src/lib/assets/items/figureheads/item1972.webp
var item1972_exports = /* @__PURE__ */ __exportAll({ default: () => item1972_default });
var item1972_default = "/_app/immutable/assets/item1972.CLzyipOr.webp";
// src/lib/assets/items/figureheads/item2108.webp
var item2108_exports = /* @__PURE__ */ __exportAll({ default: () => item2108_default });
var item2108_default = "/_app/immutable/assets/item2108.DLlNI8g9.webp";
// src/routes/reference/figureheads/+page.svelte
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
		$$renderer.push(`<!----> `);
		ReferenceItemList($$renderer, {
			items: figureheads(),
			getImage,
			imageAlt: "Figurehead.",
			imageClass: "min-w-[175px]",
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!---->`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map