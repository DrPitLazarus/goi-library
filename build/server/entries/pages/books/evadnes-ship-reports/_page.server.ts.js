// src/routes/books/evadnes-ship-reports/+page.server.ts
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
export { load };

//# sourceMappingURL=_page.server.ts.js.map