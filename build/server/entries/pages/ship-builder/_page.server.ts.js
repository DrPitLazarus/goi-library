import { t as loadShipBuilderPageData } from "../../../chunks/ship-builder-page.js";
// src/routes/ship-builder/+page.server.ts
var load = (async ({ url, setHeaders }) => {
	return loadShipBuilderPageData({
		url,
		setHeaders
	});
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map