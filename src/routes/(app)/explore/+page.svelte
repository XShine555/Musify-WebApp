<script lang="ts">
	import { page } from '$app/state';
	import GenrePill from '#lib/components/music/GenrePill.svelte';
	import { exploreLayoutGenres } from '#lib/data/explore';
	import type { PageProps } from '#route-types/(app)/explore';

	let { data }: PageProps = $props();
	const theme = $derived(page.url.searchParams.get('theme'));

	function genreHref(genre: string) {
		const parameters = new URLSearchParams({ genre, category: 'songs' });
		if (theme === 'light') {
			parameters.set('theme', theme);
		}
		return '/search?' + parameters;
	}
</script>

<svelte:head><title>Explore - Musify</title></svelte:head>

<div data-page-content class="explore-page">
	<header>
		<h2>Explore</h2>
		<p>Discover songs to match your mood.</p>
	</header>
	<div class="genres" aria-label="Genres">
		{#each exploreLayoutGenres as item (item.label)}
			<GenrePill
				label={item.label}
				variant="neutral"
				href={item.genre && data.genres.some((available) => available.genre === item.genre)
					? genreHref(item.genre)
					: undefined}
			/>
		{/each}
	</div>
</div>

<style>
	.explore-page {
		box-sizing: border-box;
		height: 100%;
		overflow: auto;
		padding: 17px 38px 24px;
	}
	header {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		height: 60px;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-page-title);
		font-weight: 600;
		line-height: var(--musify-line-height-page-title);
	}
	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.genres {
		display: flex;
		flex-wrap: wrap;
		gap: var(--musify-spacing-medium);
		width: min(620px, 100%);
		margin-top: var(--musify-spacing-medium);
	}
	@container application (min-width: 1025px) {
		.genres {
			--musify-genre-pill-neutral-background: var(--musify-color-bg-raised);
		}
		.genres :global(a.genre-pill:hover),
		.genres :global(a.genre-pill:focus-visible) {
			--musify-genre-pill-neutral-background: var(--musify-color-bg-on-raised);
		}
	}
	@container application (max-width: 1024px) {
		.explore-page {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}

		.genres :global(.genre-pill) {
			box-sizing: border-box;
			min-width: 48px;
		}
	}
</style>
