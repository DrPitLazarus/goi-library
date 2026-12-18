//#region src/routes/books/bloodshed-among-the-factions/+page.server.ts
var load = (async ({ url }) => {
	let title = "Bloodshed Among the Factions!";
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

const index = 12;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-D5o1Xpg9.js')).default;
const server_id = "src/routes/books/bloodshed-among-the-factions/+page.server.ts";
const imports = ["_app/immutable/nodes/12.BDEmxSIm.js","_app/immutable/chunks/mHZerpkT.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/Ds_MOfiB.js","_app/immutable/chunks/v0vJTIaS.js","_app/immutable/chunks/BOhlZ9hV.js"];
const stylesheets = ["_app/immutable/assets/12.Bl3Mj2n9.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=12-BtpLT5wy.js.map
