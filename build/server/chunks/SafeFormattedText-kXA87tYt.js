import { k as ensure_array_like, f as escape_html, i as derived } from './index.js-kKVsl7iS.js';

//#region src/lib/components/SafeFormattedText.svelte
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
		if (token.kind === "br") {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<br/>`);
		} else if (token.bold && token.italic) {
			$$renderer.push("<!--[1-->");
			$$renderer.push(`<strong><em>${escape_html(token.text)}</em></strong>`);
		} else if (token.bold) {
			$$renderer.push("<!--[2-->");
			$$renderer.push(`<strong>${escape_html(token.text)}</strong>`);
		} else if (token.italic) {
			$$renderer.push("<!--[3-->");
			$$renderer.push(`<em>${escape_html(token.text)}</em>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`${escape_html(token.text)}`);
		}
		$$renderer.push(`<!--]-->`);
	}
	$$renderer.push(`<!--]-->`);
}

export { SafeFormattedText as S };
//# sourceMappingURL=SafeFormattedText-kXA87tYt.js.map
