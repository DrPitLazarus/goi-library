//#region src/routes/books/evadnes-ship-reports/+page.server.ts
var load = (async ({ url }) => {
	let title = "Evadne's Ship Reports";
	return {
		title,
		breadcrumbs: [{
			name: title,
			href: url.pathname
		}]
	};
});

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 13;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-CWkHgmiz.js')).default;
const server_id = "src/routes/books/evadnes-ship-reports/+page.server.ts";
const imports = ["_app/immutable/nodes/13.rOmKdNIe.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/BOhlZ9hV.js","_app/immutable/chunks/plRRiiQe.js","_app/immutable/chunks/CAx38iur.js"];
const stylesheets = ["_app/immutable/assets/13.FY0jY_lw.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=13-BHQrX8qH.js.map
