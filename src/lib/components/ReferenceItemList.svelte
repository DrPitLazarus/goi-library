<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import SafeFormattedText from '#lib/components/SafeFormattedText.svelte';

	interface ReferenceItem {
		id: string | number;
		name: string;
		displayName?: string;
		secondaryName?: string;
		descriptionTextEn: string;
		changeType?: 'added' | 'modified' | null;
	}

	interface Props {
		items: ReferenceItem[];
		getImage: (id: string) => string | undefined;
		imageAlt: string;
		imageClass?: string;
		formatDescription?: boolean;
	}

	let {
		items,
		getImage,
		imageAlt,
		imageClass = 'h-[175px] w-[175px]',
		formatDescription = false,
	}: Props = $props();
</script>

<table>
	{#each items as item}
		<tbody>
			<tr>
				<td>
					<img
						src={getImage(item.id.toString())}
						alt={imageAlt}
						height="256"
						width="256"
						loading="lazy"
						class={imageClass}
					/>
				</td>
				<td>
					<h3 class="mt-0">
						{item.displayName ?? item.name}
						{#if item.changeType === 'added'}
							<Badge class="ml-2">Added</Badge>
						{:else if item.changeType === 'modified'}
							<Badge variant="secondary" class="ml-2">Modified</Badge>
						{/if}
					</h3>
					<p>
						{#if formatDescription}
							<SafeFormattedText text={item.descriptionTextEn} />
						{:else}
							{item.descriptionTextEn}
						{/if}
						{#if item.secondaryName}
							({item.secondaryName})
						{/if}
					</p>
				</td>
			</tr>
		</tbody>
	{/each}
</table>
