<script lang="ts">
	import Icon from '@iconify/svelte';
	import { page } from '$app/state';
	import addRoundedIcon from '@iconify-icons/material-symbols/add-rounded';
	import plusIcon from '@iconify-icons/ant-design/plus-outlined';
	import AlbumCard from '#lib/components/albums/AlbumCard.svelte';
	import AlbumGallery from '#lib/components/albums/AlbumGallery.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/albums';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	let { data }: PageProps = $props();
	const createHref = $derived(themeHref('/albums/create', resolveTheme(page.url)));
</script>

<svelte:head><title>Albums - Musify</title></svelte:head>
<div data-page-content class="albums-page">
	<header>
		<h1>Albums</h1>
		<p>
			<span class="desktop-description">Create albums and organize your songs in one place.</span
			><span class="mobile-description">Create albums and organize your music.</span>
		</p>
	</header>
	<div class="album-content">
		{#if data.albums.length === 0}
			<div class="mobile-empty">
				<EmptyState
					title="No albums yet"
					description="Create an album for your music."
					icon={plusIcon}
					actionLabel="Create album"
					actionHref={createHref}
					centered
					badgeTone="raised"
				/>
			</div>
		{/if}
		<div class="desktop-gallery">
			<AlbumGallery
				albums={data.albums}
				playlists={data.playlists}
				isIllustrative={data.isIllustrative}
				enableContextMenu
				{createHref}
			/>
		</div>
		{#if data.albums.length > 0}
			<section class="mobile-gallery" aria-label="Albums">
				{#each data.albums as album (album.id)}
					<AlbumCard
						{album}
						playlists={data.playlists}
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
		--musify-albums-page-padding-inline: 38px;
		--musify-albums-page-padding-bottom: 24px;
		--musify-albums-page-header-min-height: 72px;
		--musify-albums-page-create-button-size: 56px;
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
	header {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		flex-shrink: 0;
		min-height: var(--musify-albums-page-header-min-height);
		padding-bottom: var(--musify-spacing-small);
	}
	.album-content {
		flex: 1;
		min-height: 0;
		overflow: auto;
	}
	.mobile-empty,
	.mobile-description,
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
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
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
			padding: var(--musify-spacing-medium) var(--musify-spacing-extra-small)
				var(--musify-spacing-large);
		}
	}

	@container application (max-width: 600px) {
		.albums-page {
			padding: var(--musify-spacing-medium) var(--musify-spacing-extra-small)
				var(--musify-spacing-large);
		}
		.desktop-gallery {
			display: none;
		}
		.mobile-empty {
			--musify-empty-state-height: 100%;
			--musify-empty-state-min-height: 0;
			--musify-empty-state-padding: var(--musify-spacing-compact);
			--musify-empty-state-gap: var(--musify-spacing-medium);
			--musify-button-width: 100%;
			display: block;
			height: 100%;
		}
		.desktop-description {
			display: none;
		}
		.mobile-description {
			display: inline;
		}
		.mobile-gallery {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-small);
		}
		.mobile-create {
			display: grid;
		}
		.mobile-empty :global(.empty-state) {
			border-radius: var(--musify-radius-large);
			background: var(--musify-section-background, var(--musify-color-bg-surface));
		}
	}
</style>
