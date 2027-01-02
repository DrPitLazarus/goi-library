import { c as head, zt as escape_html } from "../../chunks/server2.js";
import { t as page } from "../../chunks/state.js";
import { t as appName } from "../../chunks/shared2.js";
// src/routes/+error.svelte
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

//# sourceMappingURL=_error.svelte.js.map