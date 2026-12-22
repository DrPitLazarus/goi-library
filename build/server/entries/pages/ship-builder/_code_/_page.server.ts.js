import { t as error } from "../../../../chunks/exports.js";
import { n as getShipBuildLinkByCode, s as isValidShortCode } from "../../../../chunks/ship-build-links.js";
import { t as loadShipBuilderPageData } from "../../../../chunks/ship-builder-page.js";
// src/routes/ship-builder/[code]/+page.server.ts
var load = (async ({ params, url, setHeaders }) => {
	if (!isValidShortCode(params.code)) error(404, "Build link not found.");
	const link = await getShipBuildLinkByCode(params.code);
	if (!link) error(404, "Build link not found.");
	return loadShipBuilderPageData({
		url,
		setHeaders,
		encodedOverride: link.encoded,
		versionIdOverride: link.versionId,
		shortCode: link.code
	});
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map