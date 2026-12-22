// src/routes/books/bloodshed-among-the-factions/+page.server.ts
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
export { load };

//# sourceMappingURL=_page.server.ts.js.map