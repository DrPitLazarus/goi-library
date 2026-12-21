<script lang="ts">
	import { Dialog } from 'bits-ui';
	import XIcon from '@lucide/svelte/icons/x';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		parseBuildsImportText,
		serializeSavedBuildsExport,
		type SavedShipBuild,
	} from '#lib/ship-builder.ts';

	interface Props {
		open: boolean;
		savedBuilds: SavedShipBuild[];
		shipNameById: Map<number, string>;
		canSave: boolean;
		onSave: () => void;
		onLoad: (entry: SavedShipBuild) => void;
		onDelete: (id: string) => void;
		onCopyLink: (entry: SavedShipBuild) => Promise<boolean>;
		onImport: (builds: SavedShipBuild[]) => { added: number; updated: number };
		externalStatus?: string | null;
	}

	let {
		open = $bindable(false),
		savedBuilds,
		shipNameById,
		canSave,
		onSave,
		onLoad,
		onDelete,
		onCopyLink,
		onImport,
		externalStatus = null,
	}: Props = $props();

	let fileInputRef = $state<HTMLInputElement | null>(null);
	let showImportText = $state(false);
	let importText = $state('');
	let statusMessage = $state<string | null>(null);
	let statusTone = $state<'info' | 'error'>('info');
	let copiedId = $state<string | null>(null);
	let copiedExport = $state(false);

	function showStatus(msg: string, tone: 'info' | 'error' = 'info') {
		statusMessage = msg;
		statusTone = tone;
	}

	function formatSavedAt(iso: string): string {
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return iso;
		return date.toLocaleString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});
	}

	async function handleRowCopyLink(entry: SavedShipBuild) {
		const ok = await onCopyLink(entry);
		if (!ok) return;
		copiedId = entry.id;
		setTimeout(() => {
			if (copiedId === entry.id) copiedId = null;
		}, 1500);
	}

	function handleExportFile() {
		if (savedBuilds.length === 0) return;
		const json = serializeSavedBuildsExport(savedBuilds);
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const dateStamp = new Date().toISOString().slice(0, 10);
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = `goi-ship-builds-${dateStamp}.json`;
		anchor.click();
		URL.revokeObjectURL(url);
		showStatus(`Exported ${savedBuilds.length} build${savedBuilds.length === 1 ? '' : 's'} to JSON file.`);
	}

	async function handleCopyJson() {
		if (savedBuilds.length === 0) return;
		const json = serializeSavedBuildsExport(savedBuilds);
		try {
			await navigator.clipboard.writeText(json);
			copiedExport = true;
			showStatus(`Copied JSON for ${savedBuilds.length} build${savedBuilds.length === 1 ? '' : 's'}.`);
			setTimeout(() => {
				copiedExport = false;
			}, 1500);
		} catch {
			showStatus('Could not access clipboard. Try Export File instead.', 'error');
		}
	}

	function applyImport(raw: string, sourceLabel: string) {
		const { builds, error } = parseBuildsImportText(raw, shipNameById);
		if (error || builds.length === 0) {
			showStatus(error ?? 'No valid builds found.', 'error');
			return;
		}
		const { added, updated } = onImport(builds);
		const parts: string[] = [];
		if (added > 0) parts.push(`added ${added}`);
		if (updated > 0) parts.push(`updated ${updated}`);
		showStatus(`Imported from ${sourceLabel}: ${parts.join(', ')}.`);
		importText = '';
		showImportText = false;
	}

	async function handleFileSelected(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		try {
			const text = await file.text();
			applyImport(text, file.name);
		} catch {
			showStatus(`Failed to read ${file.name}.`, 'error');
		} finally {
			input.value = '';
		}
	}

	function handleSaveClick() {
		statusMessage = null;
		onSave();
	}

	function handleDeleteClick(id: string) {
		statusMessage = null;
		onDelete(id);
	}

	function handleImportTextSubmit() {
		applyImport(importText, 'text');
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs" />
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[min(94vw,56rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl outline-none"
		>
			<div class="flex items-start justify-between gap-4">
				<div>
					<Dialog.Title class="m-0 text-xl font-semibold">
						Saved Builds ({savedBuilds.length})
					</Dialog.Title>
					<Dialog.Description class="mt-0.5 mb-0 text-xs text-muted-foreground">
						Saved locally in your browser. Export to back up or share across devices.
					</Dialog.Description>
				</div>
				<Dialog.Close
					class="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
					aria-label="Close saved builds"
				>
					<XIcon class="size-4" />
				</Dialog.Close>
			</div>

			<div class="mt-4 flex flex-wrap items-center gap-2">
				<Button variant="default" size="sm" disabled={!canSave} onclick={handleSaveClick}>
					Save Current Build
				</Button>
				<Button
					variant="outline"
					size="sm"
					disabled={savedBuilds.length === 0}
					onclick={handleExportFile}
				>
					Export JSON
				</Button>
				<Button
					variant="outline"
					size="sm"
					disabled={savedBuilds.length === 0}
					onclick={handleCopyJson}
				>
					{copiedExport ? 'Copied JSON!' : 'Copy JSON'}
				</Button>
				<Button variant="outline" size="sm" onclick={() => fileInputRef?.click()}>
					Import File
				</Button>
				<Button
					variant="outline"
					size="sm"
					onclick={() => {
						showImportText = !showImportText;
					}}
				>
					{showImportText ? 'Hide Import' : 'Import Text'}
				</Button>
				<input
					bind:this={fileInputRef}
					type="file"
					accept=".json,application/json,text/plain"
					class="hidden"
					onchange={handleFileSelected}
				/>
			</div>

			{#if statusMessage || externalStatus}
				<p
					class="mt-2.5 mb-0 text-xs {statusMessage && statusTone === 'error'
						? 'text-red-400'
						: 'text-muted-foreground'}"
					role="status"
				>
					{statusMessage ?? externalStatus}
				</p>
			{/if}

			{#if showImportText}
				<div class="mt-3 rounded-lg border border-border/70 bg-muted/10 p-3">
					<label for="saved-builds-import" class="block text-xs font-medium">
						Paste exported JSON, a Ship Builder share link, or a build code
					</label>
					<textarea
						id="saved-builds-import"
						rows="4"
						bind:value={importText}
						placeholder="Paste JSON export, https://.../ship-builder?b=..., or raw build code"
						class="mt-1.5 w-full resize-y rounded-md border border-input bg-background px-3 py-2 font-mono text-xs shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
					></textarea>
					<div class="mt-2 flex items-center gap-2">
						<Button size="sm" onclick={handleImportTextSubmit}>Import</Button>
						<Button
							variant="outline"
							size="sm"
							onclick={() => {
								showImportText = false;
								importText = '';
							}}
						>
							Cancel
						</Button>
					</div>
				</div>
			{/if}

			{#if savedBuilds.length === 0}
				<p class="mt-4 mb-0 text-sm text-muted-foreground">
					No saved builds yet. Click <strong>Save Current Build</strong> or import a build file or link.
				</p>
			{:else}
				<div class="mt-4 overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr>
								<th class="border-b border-goiyellow-header text-left">Name</th>
								<th class="border-b border-goiyellow-header text-left">Ship</th>
								<th class="border-b border-goiyellow-header text-left">Mode</th>
								<th class="border-b border-goiyellow-header text-left">Saved</th>
								<th class="border-b border-goiyellow-header text-right">Actions</th>
							</tr>
						</thead>
						<tbody>
							{#each savedBuilds as entry (entry.id)}
								<tr>
									<td class="font-medium">
										{entry.name}
										{#if entry.versionId !== null}
											<span class="ml-1.5 text-xs font-normal text-muted-foreground">
												v{entry.versionId}
											</span>
										{/if}
									</td>
									<td class="text-xs text-muted-foreground whitespace-nowrap">
										{shipNameById.get(entry.shipId) ?? `Ship #${entry.shipId}`}
									</td>
									<td class="whitespace-nowrap">
										<span
											class="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold text-white {entry.mode ===
											'pve'
												? 'bg-[#2F617F]'
												: 'bg-[#743535]'}"
										>
											{entry.mode === 'pve' ? 'PvE' : 'PvP'}
										</span>
									</td>
									<td
										class="text-xs text-muted-foreground whitespace-nowrap"
										title={entry.savedAt}
									>
										{formatSavedAt(entry.savedAt)}
									</td>
									<td class="text-right whitespace-nowrap">
										<div class="inline-flex items-center gap-1.5">
											<Button variant="outline" size="sm" onclick={() => onLoad(entry)}>
												Load
											</Button>
											<Button variant="outline" size="sm" onclick={() => handleRowCopyLink(entry)}>
												{copiedId === entry.id ? 'Copied!' : 'Copy Link'}
											</Button>
											<Button
												variant="outline"
												size="sm"
												onclick={() => handleDeleteClick(entry.id)}
											>
												Delete
											</Button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
