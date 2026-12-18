//#region src/routes/books/wilsons-notes-vol-1/+page.server.ts
var load = (async ({ url }) => {
	let title = "Wilson's Notes Vol. 1: Light Guns";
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

const index = 15;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-BRAxvEDL.js')).default;
const server_id = "src/routes/books/wilsons-notes-vol-1/+page.server.ts";
const imports = ["_app/immutable/nodes/15.DShs5sXL.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/BOhlZ9hV.js","_app/immutable/chunks/plRRiiQe.js","_app/immutable/chunks/CAx38iur.js","_app/immutable/chunks/oA3h7IWy.js"];
const stylesheets = ["_app/immutable/assets/15.DT9Bnxm3.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=15-CgfcsfHK.js.map
