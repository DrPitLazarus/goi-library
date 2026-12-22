// src/routes/books/lusses-travels/+page.server.ts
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
export { load };

//# sourceMappingURL=_page.server.ts.js.map