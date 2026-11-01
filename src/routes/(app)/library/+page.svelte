<script lang="ts">
	import plusIcon from '@iconify-icons/ant-design/plus-outlined';
	import { beforeNavigate, invalidate } from '$app/navigation';
	import { page } from '$app/state';

	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import PlaylistGallery from '#lib/components/music/PlaylistGallery.svelte';
	import PlaylistEditor from '#lib/components/music/PlaylistEditor.svelte';
	import { savePlaylistDraft } from '#lib/playlists/save.ts';
	import type { PlaylistDraft } from '#lib/data/playlists';
	import type { PageProps } from '#route-types/(app)/library';

	let { data }: PageProps = $props();
	let editorOpen = $state(false);
	let busy = $state(false);
	const theme = $derived(page.url.searchParams.get('theme') === 'light' ? 'light' : 'dark');

	beforeNavigate((navigation) => {
		if (busy) {
			navigation.cancel();
		}
	});

	async function createPlaylist(draft: PlaylistDraft, signal: AbortSignal) {
		await savePlaylistDraft({ request: fetch, draft, signal, isIllustrative: data.isIllustrative });
		editorOpen = false;
		await invalidate('app:playlists');
	}
</script>

<svelte:head><title>Your library - Musify</title></svelte:head>

<div class="library">
	<header>
		<h1>Your library</h1>
		<p>All your playlists in one place.</p>
		{#if data.library.length > 0}
			<div class="create-action">
				<Button
					label="Create playlist"
					size="medium"
					onclick={() => {
						editorOpen = true;
					}}
				/>
			</div>
		{/if}
	</header>
	{#if data.library.length === 0}
		<div class="empty-area">
			<EmptyState
				title="Your library is empty"
				description="Create your first playlist to start building your library."
				icon={plusIcon}
				actionLabel="Create playlist"
				onAction={() => {
					editorOpen = true;
				}}
				actionSize="small"
				badgeTone="raised"
			/>
		</div>
	{:else}
		<PlaylistGallery playlists={data.library} {theme} />
	{/if}

	{#if editorOpen}
		<PlaylistEditor
			isIllustrative={data.isIllustrative}
			onSave={createPlaylist}
			onClose={() => {
				editorOpen = false;
			}}
			onBusy={(value) => {
				busy = value;
			}}
		/>
	{/if}
</div>

<style>
	.library {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		height: 100%;
		overflow-y: auto;
		padding: 17px 38px 24px;
	}
	.library:has(.empty-area) {
		padding-bottom: 0;
	}
	.empty-area {
		display: flex;
		flex: 1 0 480px;
		align-items: center;
		justify-content: center;
	}
	header {
		position: relative;
		box-sizing: border-box;
		height: 72px;
		padding-bottom: var(--musify-spacing-small);
		flex-shrink: 0;
	}
	h1,
	p {
		margin: 0;
	}
	h1 {
		font-size: var(--musify-font-size-page-title);
		font-weight: 600;
		line-height: var(--musify-line-height-page-title);
	}
	p {
		margin-top: var(--musify-spacing-extra-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.create-action {
		position: absolute;
		right: 2px;
		top: 20px;
	}
</style>
