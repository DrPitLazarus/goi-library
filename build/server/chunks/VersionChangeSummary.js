import { a as derived, zt as escape_html } from "./server2.js";
// src/lib/components/VersionChangeSummary.svelte
function VersionChangeSummary($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { totalCount, addedCount = 0, modifiedCount = 0, removedCount = 0, isInitialVersion = false, itemLabel = "items", show = true } = $$props;
		let changeSummaryParts = derived(() => [
			addedCount > 0 ? `${addedCount} added` : null,
			modifiedCount > 0 ? `${modifiedCount} modified` : null,
			removedCount > 0 ? `${removedCount} removed` : null
		].filter((part) => part !== null));
		if (show) {
			$$renderer.push(`<!--[0--><p class="mb-3 text-sm text-muted-foreground">${escape_html(totalCount.toLocaleString())}
		${escape_html(itemLabel)} `);
			if (!isInitialVersion && changeSummaryParts().length > 0) $$renderer.push(`<!--[0-->— ${escape_html(changeSummaryParts().join(", "))} in this version`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { VersionChangeSummary as t };

//# sourceMappingURL=VersionChangeSummary.js.map