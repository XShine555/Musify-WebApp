<script lang="ts">
	import { goto } from '$app/navigation';
	import Icon from '@iconify/svelte';
	import { page } from '$app/state';
	import addRoundedIcon from '@iconify-icons/material-symbols/add-rounded';
	import plusIcon from '@iconify-icons/material-symbols/add-rounded';

	import { PLACEHOLDER_ALBUMS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import AlbumCard from '#lib/components/albums/AlbumCard.svelte';
	import AlbumGallery from '#lib/components/albums/AlbumGallery.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/albums';
	import { resolveHref } from '#lib/utils/resolve-href';

	let { data }: PageProps = $props();
	const content = new Streamed(() => data.albums);
	const albums = $derived(content.value ?? (content.isPending ? PLACEHOLDER_ALBUMS : []));
	// The layout already loads the playlists for the sidebar.
	const library = new Streamed(
		() => data.playlists,
		() => data.user?.sub ?? ''
	);
	const playlists = $derived(library.value ?? []);
	const createHref = $derived(themeHref('/albums/create', resolveTheme(page.url)));
</script>

<svelte:head><title>Albums - Musify</title></svelte:head>
<div data-page-content class="albums-page">
	<PageHeader
		title="Albums"
		description="Create albums and organize your songs in one place."
		compactDescription="Create albums and organize your music."
	/>
	<div class="album-content">
		{#if content.isPending}
			<LoadingStatus label="Loading your albums" />
		{/if}
		{#if content.errorMessage}
			<LoadError message={content.errorMessage} />
		{:else if albums.length === 0}
			<div class="mobile-empty">
				<EmptyState
					title="No albums yet"
					description="Create an album for your music."
					icon={plusIcon}
					actionLabel="Create album"
					onAction={() => void goto(resolveHref(createHref))}
					centered
					badgeTone="raised"
				/>
			</div>
		{/if}
		{#if !content.errorMessage}
			<div class="desktop-gallery">
				<AlbumGallery
					{albums}
					{playlists}
					isIllustrative={data.isIllustrative}
					enableContextMenu
					{createHref}
				/>
			</div>
		{/if}
		{#if albums.length > 0}
			<section class="mobile-gallery" aria-label="Albums">
				{#each albums as album (album.id)}
					<AlbumCard
						{album}
						{playlists}
						isIllustrative={data.isIllustrative}
						enableContextMenu={false}
						mobile
					/>
				{/each}
			</section>
			<a class="mobile-create" href={resolveHref(createHref)} aria-label="Create album">
				<Icon icon={addRoundedIcon} aria-hidden="true" />
			</a>
		{/if}
	</div>
</div>

<style>
	.albums-page {
		--musify-albums-page-padding-top: 17px;
		--musify-albums-page-padding-inline: var(--musify-page-gutter-desktop);
		--musify-albums-page-padding-bottom: 24px;
		--musify-albums-page-create-button-size: var(--musify-floating-action-size-compact);
		--musify-albums-page-create-button-bottom-offset: 160px;
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		flex: 1;
		overflow: hidden;
		padding: var(--musify-albums-page-padding-top) var(--musify-albums-page-padding-inline)
			var(--musify-albums-page-padding-bottom);
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	.album-content {
		flex: 1;
		min-height: 0;
		overflow: auto;
	}
	.mobile-empty,
	.mobile-gallery,
	.mobile-create {
		display: none;
	}
	.mobile-create {
		position: fixed;
		right: var(--musify-spacing-extra-small);
		bottom: var(--musify-albums-page-create-button-bottom-offset);
		z-index: 20;
		place-items: center;
		width: var(--musify-albums-page-create-button-size);
		height: var(--musify-albums-page-create-button-size);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		text-decoration: none;
	}
	.mobile-create :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	@container application (min-width: 1025px) {
		.album-content {
			flex: 1 0 auto;
			min-height: auto;
			overflow: visible;
		}
	}

	@container application (max-width: 1024px) {
		.albums-page {
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
		}
	}

	@container application (max-width: 600px) {
		.albums-page {
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
		}
		.desktop-gallery {
			display: none;
		}
		.mobile-empty {
			--musify-empty-state-height: 100%;
			--musify-empty-state-min-height: 0;
			--musify-empty-state-padding: var(--musify-spacing-compact);
			--musify-empty-state-gap: var(--musify-spacing-medium);
			--musify-empty-state-radius: var(--musify-radius-large);
			--musify-empty-state-background: var(
				--musify-section-background,
				var(--musify-color-bg-surface)
			);
			--musify-button-width: 100%;
			display: block;
			height: 100%;
		}
		.mobile-gallery {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-small);
		}
		.mobile-create {
			display: grid;
		}
	}
</style>
