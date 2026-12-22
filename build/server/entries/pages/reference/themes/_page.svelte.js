import { n as __exportAll } from "../../../../chunks/rolldown-runtime.js";
import { a as derived, zt as escape_html } from "../../../../chunks/server2.js";
import { t as page } from "../../../../chunks/state.js";
import { t as ReferenceItemList } from "../../../../chunks/ReferenceItemList.js";
import { t as ServerConfigVersionSelect } from "../../../../chunks/ServerConfigVersionSelect.js";
// src/lib/assets/items/themes/item1199.webp
var item1199_exports = /* @__PURE__ */ __exportAll({ default: () => item1199_default });
var item1199_default = "/_app/immutable/assets/item1199.9MOIWbgF.webp";
// src/lib/assets/items/themes/item1205.webp
var item1205_exports = /* @__PURE__ */ __exportAll({ default: () => item1205_default });
var item1205_default = "/_app/immutable/assets/item1205.j08cDekT.webp";
// src/lib/assets/items/themes/item1224.webp
var item1224_exports = /* @__PURE__ */ __exportAll({ default: () => item1224_default });
var item1224_default = "/_app/immutable/assets/item1224.BXF_uwxo.webp";
// src/lib/assets/items/themes/item1225.webp
var item1225_exports = /* @__PURE__ */ __exportAll({ default: () => item1225_default });
var item1225_default = "/_app/immutable/assets/item1225.TnhOfso9.webp";
// src/lib/assets/items/themes/item1232.webp
var item1232_exports = /* @__PURE__ */ __exportAll({ default: () => item1232_default });
var item1232_default = "/_app/immutable/assets/item1232.l8soBYJ8.webp";
// src/lib/assets/items/themes/item1235.webp
var item1235_exports = /* @__PURE__ */ __exportAll({ default: () => item1235_default });
var item1235_default = "/_app/immutable/assets/item1235.CwyFVizh.webp";
// src/lib/assets/items/themes/item1271.webp
var item1271_exports = /* @__PURE__ */ __exportAll({ default: () => item1271_default });
var item1271_default = "/_app/immutable/assets/item1271.YxOuCsvl.webp";
// src/lib/assets/items/themes/item2117.webp
var item2117_exports = /* @__PURE__ */ __exportAll({ default: () => item2117_default });
var item2117_default = "/_app/immutable/assets/item2117.CmgmIH_W.webp";
// src/routes/reference/themes/+page.svelte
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
		$$renderer.push(`<!----> `);
		ReferenceItemList($$renderer, {
			items: themes(),
			getImage,
			imageAlt: "Theme.",
			imageClass: "min-w-[175px]",
			formatDescription: true,
			selectedVersionId: data.serverConfig.selectedVersion?.id ?? null,
			latestVersionId: data.serverConfig.latestVersion?.id ?? null
		});
		$$renderer.push(`<!---->`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map