import { _ as lifecycle_function_unavailable, m as getContext } from "./server2.js";
// node_modules/.pnpm/svelte@5.61.1_@typescript-eslint+types@8.76.0/node_modules/svelte/src/index-server.js
function mount() {
	lifecycle_function_unavailable("mount");
}
function unmount() {
	lifecycle_function_unavailable("unmount");
}
async function tick() {}
// node_modules/.pnpm/@sveltejs+kit@3.5.3_@svelte_b07e199555e16786e5beef132ce9fa5f/node_modules/@sveltejs/kit/src/runtime/app/state/server.js
function context() {
	return getContext("__request__");
}
var page = {
	get data() {
		return context().page.data;
	},
	get error() {
		return context().page.error;
	},
	get form() {
		return context().page.form;
	},
	get params() {
		return context().page.params;
	},
	get route() {
		return context().page.route;
	},
	get shallow() {
		return context().page.shallow;
	},
	get state() {
		return context().page.state;
	},
	get status() {
		return context().page.status;
	},
	get url() {
		return context().page.url;
	}
};
export { unmount as i, mount as n, tick as r, page as t };

//# sourceMappingURL=state.js.map