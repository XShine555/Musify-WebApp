<script lang="ts">
	import { beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '@iconify/svelte';
	import plusIcon from '@iconify-icons/ant-design/plus-outlined';

	import { PLACEHOLDER_PLAYLISTS } from '#lib/data/placeholders';
	import { refreshData, Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import PlaylistEditor from '#lib/components/playlists/PlaylistEditor.svelte';
	import PlaylistGallery from '#lib/components/playlists/PlaylistGallery.svelte';
	import type { PlaylistDraft } from '#lib/data/playlists';
	import { savePlaylistDraft } from '#lib/playlists/save';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/library';
	import { resolveHref } from '#lib/utils/resolve-href';

	let { data }: PageProps = $props();
	const library = new Streamed(
		() => data.playlists,
		() => data.user?.sub ?? ''
	);
	const playlists = $derived(library.value ?? (library.isPending ? PLACEHOLDER_PLAYLISTS : []));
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
		await refreshData('app:playlists');
	}
</script>

<svelte:head><title>Your library - Musify</title></svelte:head>

<div data-page-content class="library">
	<PageHeader title="Your library" description="All your playlists in one place.">
		{#snippet actions()}
			{#if playlists.length > 0}
				<Button
					label="Create playlist"
					size="medium"
					onclick={() => {
						editorOpen = true;
					}}
				/>
			{/if}
		{/snippet}
	</PageHeader>
	<nav class="mobile-shortcuts" aria-label="Library shortcuts">
		<a href={resolveHref(themeHref('/music', theme))}>My songs</a>
		<a href={resolveHref(themeHref('/albums', theme))}>Albums</a>
		<a href={resolveHref(themeHref('/liked', theme))}>Favorites</a>
		<a href={resolveHref(themeHref('/upload', theme))}>Upload music</a>
	</nav>
	{#if library.isPending}
		<LoadingStatus label="Loading your playlists" />
	{/if}
	{#if library.errorMessage}
		<LoadError message={library.errorMessage} />
	{:else if playlists.length === 0}
		<div class="empty-area">
			<EmptyState
				title="Your library is empty"
				description="Create your first playlist to start building your library."
				icon={plusIcon}
				actionLabel="Create playlist"
				onAction={() => {
					editorOpen = true;
				}}
				badgeTone="raised"
			/>
		</div>
	{:else}
		<PlaylistGallery {playlists} {theme} coverSize="small" />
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
		--musify-library-empty-area-min-height: 480px;
		--musify-library-empty-state-gap: 20px;
		--musify-library-mobile-empty-area-height: 372px;
		--musify-library-mobile-shortcut-height: 48px;
		--musify-library-empty-state-action-height: 48px;
		--musify-library-mobile-create-button-size: var(--musify-floating-action-size-compact);
		--musify-library-create-icon-size: 24px;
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
	.mobile-shortcuts,
	.mobile-create {
		display: none;
	}

	@container application (max-width: 1024px) {
		.library {
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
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
