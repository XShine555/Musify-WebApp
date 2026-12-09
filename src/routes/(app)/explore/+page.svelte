<script lang="ts">
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import type { PageProps } from '#route-types/(app)/explore';

	let { data }: PageProps = $props();
	const theme = $derived(page.url.searchParams.get('theme'));

	function genreHref(genre: string) {
		const parameters = new SvelteURLSearchParams({ genre, category: 'songs' });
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
		{#each data.genres as item (item.genre)}
			<GenrePill label={item.label} variant="neutral" href={genreHref(item.genre)} />
		{/each}
	</div>
</div>

<style>
	.explore-page {
		--musify-explore-page-padding-block-start-desktop: 17px;
		--musify-explore-page-padding-inline-desktop: 38px;
		--musify-explore-page-padding-block-end-desktop: 24px;
		--musify-explore-header-height: 60px;
		--musify-explore-genre-list-width: 620px;
		box-sizing: border-box;
		height: 100%;
		overflow: auto;
		padding: var(--musify-explore-page-padding-block-start-desktop)
			var(--musify-explore-page-padding-inline-desktop)
			var(--musify-explore-page-padding-block-end-desktop);
	}
	header {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		height: var(--musify-explore-header-height);
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-page-title);
		font-weight: var(--musify-font-weight-semi-bold);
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
		width: min(var(--musify-explore-genre-list-width), 100%);
		margin-top: var(--musify-spacing-medium);
	}
	@container application (min-width: 1025px) {
		.genres {
			--musify-genre-pill-neutral-background: var(--musify-color-bg-raised);
		}
	}
	@container application (max-width: 1024px) {
		.genres {
			--musify-genre-pill-neutral-background: var(--musify-color-bg-surface);
		}
		.explore-page {
			padding: var(--musify-spacing-medium) var(--musify-spacing-extra-small)
				var(--musify-spacing-large);
		}

		.genres {
			--musify-genre-pill-min-width: 48px;
		}
	}
</style>
