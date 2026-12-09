<script lang="ts">
	import { beforeNavigate, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '@iconify/svelte';
	import plusIcon from '@iconify-icons/ant-design/plus-outlined';

	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import PlaylistEditor from '#lib/components/playlists/PlaylistEditor.svelte';
	import PlaylistGallery from '#lib/components/playlists/PlaylistGallery.svelte';
	import type { PlaylistDraft } from '#lib/data/playlists';
	import { savePlaylistDraft } from '#lib/playlists/save.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';

	import type { PageProps } from '#route-types/(app)/library';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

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
		<a href={resolveHref(themeHref('/music', theme))}>My songs</a>
		<a href={resolveHref(themeHref('/albums', theme))}>Albums</a>
		<a href={resolveHref(themeHref('/liked', theme))}>Favorites</a>
		<a href={resolveHref(themeHref('/upload', theme))}>Upload music</a>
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
			<Icon class="create-icon" icon={plusIcon} />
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
		--musify-library-header-height: 72px;
		--musify-library-empty-area-min-height: 480px;
		--musify-library-empty-state-gap: 20px;
		--musify-library-mobile-empty-area-height: 372px;
		--musify-library-mobile-shortcut-height: 48px;
		--musify-library-empty-state-action-height: 48px;
		--musify-library-mobile-create-button-size: 56px;
		--musify-library-create-icon-size: 24px;
		--musify-library-create-action-inset-block-start: 20px;
		--musify-library-tablet-shortcut-min-width: 150px;
		--musify-library-tablet-empty-area-max-width: 900px;

		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		height: 100%;
		overflow-y: auto;
		padding: var(--musify-page-top-inset) var(--musify-page-gutter) var(--musify-spacing-large);
	}
	.library:has(.empty-area) {
		padding-bottom: 0;
	}
	.empty-area {
		--musify-empty-state-height: 100%;
		--musify-empty-state-padding: var(--musify-spacing-extra-large);
		--musify-empty-state-gap: var(--musify-library-empty-state-gap);
		--musify-empty-state-justify-content: center;

		display: flex;
		flex: 1 0 var(--musify-library-empty-area-min-height);
		align-items: center;
		justify-content: center;
		min-width: 0;
		border-radius: var(--musify-radius-extra-large);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
	}
	header {
		position: relative;
		box-sizing: border-box;
		height: var(--musify-library-header-height);
		padding-bottom: var(--musify-spacing-small);
		flex-shrink: 0;
	}
	h1,
	p {
		margin: 0;
	}
	h1 {
		font-size: var(--musify-font-size-page-title);
		font-weight: var(--musify-font-weight-semi-bold);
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
		right: var(--musify-spacing-minimal);
		top: var(--musify-library-create-action-inset-block-start);
	}
	.mobile-shortcuts,
	.mobile-create {
		display: none;
	}

	@container application (max-width: 1024px) {
		.library {
			padding: var(--musify-spacing-medium) var(--musify-spacing-extra-small)
				var(--musify-spacing-large);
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
			height: var(--musify-library-mobile-shortcut-height);
			border-radius: var(--musify-radius-fully-rounded);
			background: var(--musify-section-background, var(--musify-color-bg-surface));
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-heading-small);
			text-decoration: none;
		}
		.library {
			--musify-gallery-card-flex-basis: calc((100% - var(--musify-spacing-medium)) / 2);
			--musify-gallery-card-min-height: 240px;
			--musify-gallery-card-width: auto;
			--musify-gallery-card-min-width: 0px;
			--musify-gallery-card-cover-width: 100%;
			--musify-gallery-card-cover-height: auto;
			--musify-gallery-card-cover-aspect-ratio: 1;
		}
		.library .empty-area {
			flex: 0 0 var(--musify-library-mobile-empty-area-height);
			height: var(--musify-library-mobile-empty-area-height);
			margin-top: var(--musify-spacing-extra-small);
		}
		.empty-area {
			--musify-empty-state-action-min-height: var(--musify-library-empty-state-action-height);
			--musify-empty-state-action-height: var(--musify-library-empty-state-action-height);
		}
		.mobile-create {
			position: sticky;
			bottom: var(--musify-spacing-medium);
			align-self: flex-end;
			display: grid;
			place-items: center;
			flex: 0 0 var(--musify-library-mobile-create-button-size);
			width: var(--musify-library-mobile-create-button-size);
			margin-top: auto;
			border: 0;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-accent-primary);
			color: var(--musify-color-text-on-accent);
		}
		.mobile-create :global(.create-icon) {
			width: var(--musify-library-create-icon-size);
			height: var(--musify-library-create-icon-size);
		}
	}

	@container application (min-width: 768px) and (max-width: 1024px) {
		.mobile-shortcuts {
			grid-template-columns: repeat(
				auto-fit,
				minmax(var(--musify-library-tablet-shortcut-min-width), 1fr)
			);
		}
		.library {
			--musify-gallery-display: grid;
			--musify-gallery-grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
			--musify-gallery-align-content: start;
			--musify-gallery-gap: var(--musify-spacing-medium);
			--musify-gallery-overflow-x: visible;
			--musify-gallery-card-flex-basis: auto;
			--musify-gallery-card-min-height: 0px;
		}
		.library .empty-area {
			align-self: center;
			width: 100%;
			max-width: var(--musify-library-tablet-empty-area-max-width);
		}
	}
</style>
