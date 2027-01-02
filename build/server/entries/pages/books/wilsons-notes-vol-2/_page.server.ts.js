// src/routes/books/wilsons-notes-vol-2/+page.server.ts
var load = (async ({ url }) => {
	let title = "Wilson's Notes Vol. 2: Heavy Guns";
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