<script lang="ts">
	import plusIcon from '@iconify-icons/ant-design/plus-outlined';
	import Icon from '@iconify/svelte';
	import { beforeNavigate, invalidate } from '$app/navigation';
	import { page } from '$app/state';

	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import PlaylistGallery from '#lib/components/music/PlaylistGallery.svelte';
	import PlaylistEditor from '#lib/components/music/PlaylistEditor.svelte';
	import { savePlaylistDraft } from '#lib/playlists/save.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PlaylistDraft } from '#lib/data/playlists';
	import type { PageProps } from '#route-types/(app)/library';

	let { data }: PageProps = $props();
	let editorOpen = $state(false);
	let busy = $state(false);
	const theme = $derived(resolveTheme(page.url));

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

<div data-page-content class="library">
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
	<nav class="mobile-shortcuts" aria-label="Library shortcuts">
		<a href={themeHref('/music', theme)}>My songs</a>
		<a href={themeHref('/albums', theme)}>Albums</a>
		<a href={themeHref('/liked', theme)}>Favorites</a>
		<a href={themeHref('/upload', theme)}>Upload music</a>
	</nav>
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
		<PlaylistGallery playlists={data.library} {theme} coverSize="small" />
		<button
			class="mobile-create"
			type="button"
			aria-label="Create playlist"
			onclick={() => (editorOpen = true)}
		>
			<Icon icon={plusIcon} width="24" height="24" />
		</button>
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
		min-width: 0;
		border-radius: var(--musify-radius-extra-large);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
	}
	.empty-area :global(.empty-state) {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: var(--musify-spacing-extra-large);
		gap: 20px;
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
	.mobile-shortcuts,
	.mobile-create {
		display: none;
	}

	@container application (max-width: 1024px) {
		.library {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.create-action {
			display: none;
		}
		.mobile-shortcuts {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--musify-spacing-extra-small);
		}
		.mobile-shortcuts a {
			display: grid;
			place-items: center;
			height: 48px;
			border-radius: var(--musify-radius-fully-rounded);
			background: var(--musify-section-background, var(--musify-color-bg-surface));
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			font-weight: 500;
			line-height: var(--musify-line-height-heading-small);
			text-decoration: none;
		}
		.library :global(.gallery .card) {
			flex-basis: calc((100% - var(--musify-spacing-medium)) / 2);
			min-width: 0;
			min-height: 240px;
		}
		.library :global(.gallery .cover) {
			width: 100%;
			height: auto;
			aspect-ratio: 1;
		}
		.library .empty-area {
			flex: 0 0 372px;
			height: 372px;
			margin-top: var(--musify-spacing-extra-small);
		}
		.empty-area :global(.empty-state) {
			padding: var(--musify-spacing-extra-large);
		}
		.empty-area :global(.empty-state > button) {
			min-height: 48px;
			height: 48px;
		}
		.mobile-create {
			position: sticky;
			bottom: var(--musify-spacing-medium);
			align-self: flex-end;
			display: grid;
			place-items: center;
			flex: 0 0 56px;
			width: 56px;
			margin-top: auto;
			border: 0;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-accent-primary);
			color: var(--musify-color-text-on-accent);
		}
	}

	@container application (min-width: 768px) and (max-width: 1024px) {
		.mobile-shortcuts {
			grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		}
		.library :global(.gallery) {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
			align-content: start;
			gap: var(--musify-spacing-medium);
			overflow: visible;
		}
		.library :global(.gallery .card) {
			flex: none;
			min-height: 0;
		}
		.library .empty-area {
			align-self: center;
			width: 100%;
			max-width: 900px;
		}
	}
</style>
