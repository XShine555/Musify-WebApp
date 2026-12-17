<script lang="ts">
	import { page } from '$app/state';

	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href';

	const theme = $derived(resolveTheme(page.url));
</script>

<svelte:head><title>Mixes - Musify</title></svelte:head>

<div data-page-content class="mixes-fallback">
	<p>Open a mix from Made for you.</p>
	<a href={resolveHref(themeHref('/', theme))}>Back to Home</a>
</div>

<style>
	.mixes-fallback {
		--musify-mixes-fallback-padding-block: 17px;
		--musify-mixes-fallback-padding-inline: var(--musify-page-gutter-desktop);
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		padding: var(--musify-mixes-fallback-padding-block) var(--musify-mixes-fallback-padding-inline);
		color: var(--musify-color-text-secondary);
	}
	.mixes-fallback a {
		color: var(--musify-color-text-primary);
	}
</style>
