<script lang="ts">
	interface Props {
		totalCount: number;
		addedCount?: number;
		modifiedCount?: number;
		removedCount?: number;
		isInitialVersion?: boolean;
		itemLabel?: string;
		show?: boolean;
	}

	let {
		totalCount,
		addedCount = 0,
		modifiedCount = 0,
		removedCount = 0,
		isInitialVersion = false,
		itemLabel = 'items',
		show = true,
	}: Props = $props();

	let changeSummaryParts = $derived(
		[
			addedCount > 0 ? `${addedCount} added` : null,
			modifiedCount > 0 ? `${modifiedCount} modified` : null,
			removedCount > 0 ? `${removedCount} removed` : null,
		].filter((part): part is string => part !== null),
	);
</script>

{#if show}
	<p class="mb-3 text-sm text-muted-foreground">
		{totalCount.toLocaleString()}
		{itemLabel}
		{#if !isInitialVersion && changeSummaryParts.length > 0}
			— {changeSummaryParts.join(', ')} in this version
		{/if}
	</p>
{/if}
