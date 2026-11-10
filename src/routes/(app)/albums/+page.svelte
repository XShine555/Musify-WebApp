<script lang="ts">
	import Icon from '@iconify/svelte';
	import { page } from '$app/state';
	import addRoundedIcon from '@iconify-icons/material-symbols/add-rounded';
	import plusIcon from '@iconify-icons/ant-design/plus-outlined';
	import AlbumCard from '#lib/components/music/AlbumCard.svelte';
	import AlbumGallery from '#lib/components/music/AlbumGallery.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/albums';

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
			<a class="mobile-create" href={createHref} aria-label="Create album">
				<Icon icon={addRoundedIcon} width="24" height="24" />
			</a>
		{/if}
	</div>
</div>

<style>
	.albums-page {
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		flex: 1;
		overflow: hidden;
		padding: 17px 38px 24px;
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
		min-height: 72px;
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
		right: 24px;
		bottom: 160px;
		z-index: 20;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		text-decoration: none;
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
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.desktop-gallery {
			display: none;
		}
		.mobile-empty {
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
			height: 100%;
			min-height: 0;
			padding: var(--musify-spacing-large);
			gap: var(--musify-spacing-medium);
			border-radius: var(--musify-radius-large);
			background: var(--musify-section-background, var(--musify-color-bg-surface));
		}
		.mobile-empty :global(button) {
			width: 100%;
		}
	}
</style>
