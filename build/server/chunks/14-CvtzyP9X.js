//#region src/routes/books/lusses-travels/+page.server.ts
var load = (async ({ url }) => {
	let title = "Lusse's Travels";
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

const index = 14;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-BGXtQk9G.js')).default;
const server_id = "src/routes/books/lusses-travels/+page.server.ts";
const imports = ["_app/immutable/nodes/14.CKGUqCRo.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/BOhlZ9hV.js","_app/immutable/chunks/plRRiiQe.js","_app/immutable/chunks/CAx38iur.js"];
const stylesheets = ["_app/immutable/assets/14.JBs1gGVT.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=14-CvtzyP9X.js.map
