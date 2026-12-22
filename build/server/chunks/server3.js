import { a as server_asset_headers, bt as assets, ht as base64_decode, i as read_implementation, r as manifest, vt as text_encoder } from "./internal.js";
import { T as read_implementation_missing, w as read_asset_missing } from "./server-errors.js";
import { C as getRequestEvent } from "./exports.js";
import { a as command, i as form, n as query, r as prerender, t as requested } from "./remote.js";
// node_modules/.pnpm/@sveltejs+kit@3.5.3_@svelte_b07e199555e16786e5beef132ce9fa5f/node_modules/@sveltejs/kit/src/runtime/app/server/index.js
/**
* Read the contents of an imported asset from the filesystem
* @example
* ```js
* import { read } from '$app/server';
* import somefile from './somefile.txt';
*
* const asset = read(somefile);
* const text = await asset.text();
* ```
* @param {string} asset
* @returns {Response}
* @since 2.4.0
*/
function read(asset) {
	if (!read_implementation) read_implementation_missing();
	const match = /^data:([^;,]+)?(;base64)?,/.exec(asset);
	if (match) {
		const type = match[1] ?? "application/octet-stream";
		const data = asset.slice(match[0].length);
		if (match[2] !== void 0) {
			const decoded = base64_decode(data);
			return new Response(decoded, { headers: {
				"Content-Length": decoded.byteLength.toString(),
				"Content-Type": type
			} });
		}
		const decoded = text_encoder.encode(decodeURIComponent(data));
		return new Response(decoded, { headers: {
			"Content-Length": decoded.byteLength.toString(),
			"Content-Type": type
		} });
	}
	const pathname = asset.replace(/[?#].*$/, "");
	const file = decodeURIComponent(pathname.slice(assets.length + 1));
	if (file in manifest.server_assets) return new Response(read_implementation(file), { headers: server_asset_headers(file) });
	read_asset_missing({ file });
}
export { command, form, getRequestEvent, prerender, query, read, requested };

//# sourceMappingURL=server3.js.map