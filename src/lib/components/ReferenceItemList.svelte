<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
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
		entityType?: string;
		selectedVersionId?: number | null;
		latestVersionId?: number | null;
	}

	let {
		items,
		getImage,
		imageAlt,
		imageClass = 'h-[175px] w-[175px]',
		formatDescription = false,
		entityType = 'Item',
		selectedVersionId = null,
		latestVersionId = null,
	}: Props = $props();

	function buildExplorerUrl(entityKey: string | number): string {
		const params = new URLSearchParams({
			type: entityType,
			key: String(entityKey),
		});
		if (selectedVersionId !== null && selectedVersionId !== latestVersionId) {
			params.set('v', String(selectedVersionId));
		}
		return `/server-config/explorer?${params.toString()}`;
	}
</script>

<table class="w-full">
	{#each items as item}
		<tbody>
			<tr>
				<td class="align-top">
					<img
						src={getImage(item.id.toString())}
						alt={imageAlt}
						height="256"
						width="256"
						loading="lazy"
						class={imageClass}
					/>
				</td>
				<td class="w-full align-top">
					<div class="flex flex-wrap items-center gap-2">
						<h3 class="my-0!">{item.displayName ?? item.name}</h3>
						{#if item.changeType === 'added'}
							<Badge>Added</Badge>
						{:else if item.changeType === 'modified'}
							<Badge variant="secondary">Modified</Badge>
						{/if}
						<Button variant="outline" size="sm" class="ml-auto" href={buildExplorerUrl(item.id)}>
							View Entity
						</Button>
					</div>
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
