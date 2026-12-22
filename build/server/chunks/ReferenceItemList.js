import { At as clsx, a as derived, kt as attr, s as ensure_array_like, t as attr_class, zt as escape_html } from "./server2.js";
import { t as Badge } from "./badge.js";
import { t as Button } from "./button.js";
// src/lib/components/SafeFormattedText.svelte
function SafeFormattedText($$renderer, $$props) {
	let { text } = $$props;
	const TAG_RE = /<(\/?)(i|em|b|strong|br)\s*\/?>/gi;
	function parseSafeTokens(input) {
		if (!input) return [];
		const tokens = [];
		let lastIndex = 0;
		let italicDepth = 0;
		let boldDepth = 0;
		for (const match of input.matchAll(TAG_RE)) {
			const idx = match.index ?? 0;
			if (idx > lastIndex) tokens.push({
				kind: "text",
				text: input.slice(lastIndex, idx),
				italic: italicDepth > 0,
				bold: boldDepth > 0
			});
			const isClosing = match[1] === "/";
			const tagName = match[2].toLowerCase();
			if (tagName === "br") {
				if (!isClosing) tokens.push({ kind: "br" });
			} else if (tagName === "i" || tagName === "em") italicDepth = isClosing ? Math.max(0, italicDepth - 1) : italicDepth + 1;
			else if (tagName === "b" || tagName === "strong") boldDepth = isClosing ? Math.max(0, boldDepth - 1) : boldDepth + 1;
			lastIndex = idx + match[0].length;
		}
		if (lastIndex < input.length) tokens.push({
			kind: "text",
			text: input.slice(lastIndex),
			italic: italicDepth > 0,
			bold: boldDepth > 0
		});
		return tokens;
	}
	let tokens = derived(() => parseSafeTokens(text));
	$$renderer.push(`<!--[-->`);
	const each_array = ensure_array_like(tokens());
	for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
		let token = each_array[$$index];
		if (token.kind === "br") $$renderer.push(`<!--[0--><br/>`);
		else if (token.bold && token.italic) $$renderer.push(`<!--[1--><strong><em>${escape_html(token.text)}</em></strong>`);
		else if (token.bold) $$renderer.push(`<!--[2--><strong>${escape_html(token.text)}</strong>`);
		else if (token.italic) $$renderer.push(`<!--[3--><em>${escape_html(token.text)}</em>`);
		else $$renderer.push(`<!--[-1-->${escape_html(token.text)}`);
		$$renderer.push(`<!--]-->`);
	}
	$$renderer.push(`<!--]-->`);
}
// src/lib/components/ReferenceItemList.svelte
function ReferenceItemList($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { items, getImage, imageAlt, imageClass = "h-[175px] w-[175px]", formatDescription = false, entityType = "Item", selectedVersionId = null, latestVersionId = null } = $$props;
		function buildExplorerUrl(entityKey) {
			const params = new URLSearchParams({
				type: entityType,
				key: String(entityKey)
			});
			if (selectedVersionId !== null && selectedVersionId !== latestVersionId) params.set("v", String(selectedVersionId));
			return `/server-config/explorer?${params.toString()}`;
		}
		$$renderer.push(`<table class="w-full"><!--[-->`);
		const each_array = ensure_array_like(items);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let item = each_array[$$index];
			$$renderer.push(`<tbody><tr><td class="align-top"><img${attr("src", getImage(item.id.toString()))}${attr("alt", imageAlt)} height="256" width="256" loading="lazy"${attr_class(clsx(imageClass))}/></td><td class="w-full align-top"><div class="flex flex-wrap items-center gap-2"><h3 class="my-0!">${escape_html(item.displayName ?? item.name)}</h3> `);
			if (item.changeType === "added") {
				$$renderer.push("<!--[0-->");
				Badge($$renderer, {
					children: ($$renderer) => {
						$$renderer.push(`<!---->Added`);
					},
					$$slots: { default: true }
				});
			} else if (item.changeType === "modified") {
				$$renderer.push("<!--[1-->");
				Badge($$renderer, {
					variant: "secondary",
					children: ($$renderer) => {
						$$renderer.push(`<!---->Modified`);
					},
					$$slots: { default: true }
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			Button($$renderer, {
				variant: "outline",
				size: "sm",
				class: "ml-auto",
				href: buildExplorerUrl(item.id),
				children: ($$renderer) => {
					$$renderer.push(`<!---->View Entity`);
				},
				$$slots: { default: true }
			});
			$$renderer.push(`<!----></div> <p>`);
			if (formatDescription) {
				$$renderer.push("<!--[0-->");
				SafeFormattedText($$renderer, { text: item.descriptionTextEn });
			} else $$renderer.push(`<!--[-1-->${escape_html(item.descriptionTextEn)}`);
			$$renderer.push(`<!--]--> `);
			if (item.secondaryName) $$renderer.push(`<!--[0-->(${escape_html(item.secondaryName)})`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p></td></tr></tbody>`);
		}
		$$renderer.push(`<!--]--></table>`);
	});
}
export { ReferenceItemList as t };

//# sourceMappingURL=ReferenceItemList.js.map