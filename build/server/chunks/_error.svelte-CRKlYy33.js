import { h as head, f as escape_html } from './index.js-kKVsl7iS.js';
import { p as page } from './state-BhvdH_mg.js';
import { a as appName } from './shared2-BSN17v0I.js';
import './_commonjsHelpers-BFTU3MAI.js';

//#region src/routes/+error.svelte
function _error($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		head("1j96wlh", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>ERROR - ${escape_html(appName)}</title>`);
			});
		});
		$$renderer.push(`<h1>${escape_html(page.status)}</h1> <p>${escape_html(page.error?.message)}</p>`);
	});
}

export { _error as default };
//# sourceMappingURL=_error.svelte-CRKlYy33.js.map
