<script lang="ts">
	import { page } from '$app/state';
	import AlbumGallery from '#lib/components/music/AlbumGallery.svelte';
	import type { PageProps } from '#route-types/(app)/albums';

	let { data }: PageProps = $props();
	const createHref = $derived(
		'/albums/create' + (page.url.searchParams.get('theme') === 'light' ? '?theme=light' : '')
	);
</script>

<svelte:head><title>Albums - Musify</title></svelte:head>
<div class="albums-page">
	<header>
		<h1>Albums</h1>
		<p>Create albums and organize your songs in one place.</p>
	</header>
	<div class="album-content">
		<AlbumGallery
			albums={data.albums}
			playlists={data.playlists}
			isIllustrative={data.isIllustrative}
			enableContextMenu
			{createHref}
		/>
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
</style>
