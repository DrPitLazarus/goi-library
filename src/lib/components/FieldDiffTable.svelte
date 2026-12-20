<script lang="ts">
	interface FieldDiff {
		path: string;
		oldValue: unknown;
		newValue: unknown;
	}

	let {
		diffs,
		oldLabel = 'Previous',
		newLabel = 'New',
	}: {
		diffs: FieldDiff[];
		oldLabel?: string;
		newLabel?: string;
	} = $props();

	function isComplexValue(val: unknown): boolean {
		if (val !== null && typeof val === 'object') return true;
		if (typeof val === 'string' && val.length > 140) return true;
		return false;
	}

	function summarizeComplex(val: unknown): string {
		if (Array.isArray(val)) {
			return `Array (${val.length} ${val.length === 1 ? 'item' : 'items'})`;
		}
		if (val !== null && typeof val === 'object') {
			const record = val as Record<string, unknown>;
			const keys = Object.keys(record);
			const name = typeof record.Name === 'string' && record.Name.length > 0 ? record.Name : null;
			return name
				? `Object "${name}" (${keys.length} keys)`
				: `Object (${keys.length} ${keys.length === 1 ? 'key' : 'keys'})`;
		}
		if (typeof val === 'string') {
			return `String (${val.length} chars)`;
		}
		return 'Value';
	}

	function formatComplex(val: unknown): string {
		if (typeof val === 'string') return val;
		return JSON.stringify(val, null, 2);
	}
</script>

{#snippet valueCell(val: unknown, colorClass: string)}
	{#if val === undefined}
		<span class="font-mono text-muted-foreground">—</span>
	{:else if isComplexValue(val)}
		<details>
			<summary class={`cursor-pointer font-mono ${colorClass}`}>
				{summarizeComplex(val)}
			</summary>
			<pre
				class="mt-1 max-h-80 overflow-auto rounded bg-muted p-2 text-xs break-all whitespace-pre-wrap {colorClass}">{formatComplex(
					val,
				)}</pre>
		</details>
	{:else}
		<span class={`font-mono break-all ${colorClass}`}>{JSON.stringify(val)}</span>
	{/if}
{/snippet}

<div class="mt-2 overflow-x-auto">
	<table class="w-full text-xs">
		<thead>
			<tr>
				<th>Field</th>
				<th>{oldLabel}</th>
				<th>{newLabel}</th>
			</tr>
		</thead>
		<tbody>
			{#each diffs as fd (fd.path)}
				<tr>
					<td class="align-top font-mono break-all">{fd.path}</td>
					<td class="align-top">
						{@render valueCell(fd.oldValue, 'text-red-600 dark:text-red-400')}
					</td>
					<td class="align-top">
						{@render valueCell(fd.newValue, 'text-green-600 dark:text-green-400')}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	@reference 'tailwindcss';

	table {
		& thead th {
			text-align: left;
			border-bottom: 1px solid var(--color-goiyellow-header);
			padding: 0.3rem 0.5rem;
		}
		& tbody td {
			padding: 0.3rem 0.5rem;
		}
	}
</style>
