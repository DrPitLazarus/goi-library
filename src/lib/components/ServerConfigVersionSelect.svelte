<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { formatDate } from '#lib/shared.ts';

	interface VersionItem {
		id: number;
		label: string | null;
		dataSetId?: string | null;
		firstSeenAt: Date | string;
		lastSeenAt: Date | string;
	}

	let {
		versions,
		selectedVersionId,
		latestVersionId,
	}: {
		versions: VersionItem[];
		selectedVersionId: number | null;
		latestVersionId: number | null;
	} = $props();

	let selectedValue = $derived(selectedVersionId !== null ? String(selectedVersionId) : '');
	let isHistoric = $derived(
		selectedVersionId !== null && latestVersionId !== null && selectedVersionId !== latestVersionId,
	);
	let selectedVersion = $derived(versions.find((v) => v.id === selectedVersionId) ?? null);

	function formatVersionLabel(v: VersionItem): string {
		const parts = [`v${v.id}`];
		if (v.id === latestVersionId) parts.push('(Latest)');
		if (v.label) parts.push(`— ${v.label}`);
		parts.push(`(${formatDate(new Date(v.firstSeenAt), true)})`);
		return parts.join(' ');
	}

	let currentUrl = $derived(page.shallow?.url ?? page.url);

	function buildUrlForVersion(versionId: number | null): string {
		const params = new URLSearchParams(currentUrl.search);
		if (versionId === null || versionId === latestVersionId) {
			params.delete('v');
		} else {
			params.set('v', String(versionId));
		}
		return params.size > 0 ? `${currentUrl.pathname}?${params.toString()}` : currentUrl.pathname;
	}

	function handleVersionChange(value: string) {
		const parsed = Number(value);
		if (!Number.isInteger(parsed)) return;
		goto(buildUrlForVersion(parsed));
	}
</script>

{#if versions.length === 0}
	<p class="my-4 text-sm text-muted-foreground">No server config versions available.</p>
{:else}
	<div class="my-4 flex flex-wrap items-center gap-3">
		<span class="text-sm font-medium">Server Config:</span>
		<Select.Root type="single" value={selectedValue} onValueChange={handleVersionChange}>
			<Select.Trigger class="min-w-64">
				{selectedVersion ? formatVersionLabel(selectedVersion) : 'Select version'}
			</Select.Trigger>
			<Select.Content>
				<Select.Group>
					<Select.Label>Server Config Versions</Select.Label>
					{#each versions as version (version.id)}
						<Select.Item value={String(version.id)} label={formatVersionLabel(version)}>
							{formatVersionLabel(version)}
						</Select.Item>
					{/each}
				</Select.Group>
			</Select.Content>
		</Select.Root>

		{#if isHistoric}
			<Badge variant="secondary">Historic version</Badge>
			<Button variant="outline" size="sm" href={buildUrlForVersion(latestVersionId)}>
				Switch to latest
			</Button>
		{/if}
	</div>
{/if}
