// src/routes/books/wilsons-notes-vol-1/+page.server.ts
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
export { load };

//# sourceMappingURL=_page.server.ts.js.map