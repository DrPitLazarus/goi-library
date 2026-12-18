<script lang="ts">
	let { text }: { text: string } = $props();

	type TextToken =
		| { kind: 'br' }
		| { kind: 'text'; text: string; italic: boolean; bold: boolean };

	const TAG_RE = /<(\/?)(i|em|b|strong|br)\s*\/?>/gi;

	function parseSafeTokens(input: string): TextToken[] {
		if (!input) return [];

		const tokens: TextToken[] = [];
		let lastIndex = 0;
		let italicDepth = 0;
		let boldDepth = 0;

		for (const match of input.matchAll(TAG_RE)) {
			const idx = match.index ?? 0;
			if (idx > lastIndex) {
				tokens.push({
					kind: 'text',
					text: input.slice(lastIndex, idx),
					italic: italicDepth > 0,
					bold: boldDepth > 0,
				});
			}

			const isClosing = match[1] === '/';
			const tagName = match[2].toLowerCase();

			if (tagName === 'br') {
				if (!isClosing) {
					tokens.push({ kind: 'br' });
				}
			} else if (tagName === 'i' || tagName === 'em') {
				italicDepth = isClosing ? Math.max(0, italicDepth - 1) : italicDepth + 1;
			} else if (tagName === 'b' || tagName === 'strong') {
				boldDepth = isClosing ? Math.max(0, boldDepth - 1) : boldDepth + 1;
			}

			lastIndex = idx + match[0].length;
		}

		if (lastIndex < input.length) {
			tokens.push({
				kind: 'text',
				text: input.slice(lastIndex),
				italic: italicDepth > 0,
				bold: boldDepth > 0,
			});
		}

		return tokens;
	}

	let tokens = $derived(parseSafeTokens(text));
</script>

{#each tokens as token}
	{#if token.kind === 'br'}
		<br />
	{:else if token.bold && token.italic}
		<strong><em>{token.text}</em></strong>
	{:else if token.bold}
		<strong>{token.text}</strong>
	{:else if token.italic}
		<em>{token.text}</em>
	{:else}
		{token.text}
	{/if}
{/each}
