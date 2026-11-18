<script lang="ts">
	import centeredSymbol from '#lib/assets/brand/symbol-centered.svg';
	import { themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	let { theme }: { theme: 'dark' | 'light' } = $props();
</script>

<a href={resolveHref(themeHref('/', theme))} aria-label="Musify home">
	<img src={centeredSymbol} width="40" height="30" alt="" />
	<span>Musify</span>
</a>

<style>
	a {
		--musify-brand-line-height: 34px;
		display: flex;
		align-items: center;
		/* Balance the visual weight of the symbol and wordmark. */
		translate: calc(-1 * var(--musify-spacing-extra-extra-small)) 0;
		gap: var(--musify-spacing-small);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-brand-line-height);
		text-decoration: none;
	}

	img {
		display: block;
		flex-shrink: 0;
	}

	a:focus-visible {
		border-radius: var(--musify-radius-small);
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset-artwork);
	}
</style>
