<script lang="ts">
	import centeredSymbol from '#lib/assets/brand/symbol-centered.svg';
	import { themeHref } from '#lib/theme/navigation';

	let { theme }: { theme: 'dark' | 'light' } = $props();
</script>

<a href={themeHref('/', theme)} aria-label="Musify home">
	<img src={centeredSymbol} width="40" height="30" alt="" />
	<span>Musify</span>
</a>

<style>
	a {
		display: flex;
		align-items: center;
		/* Balance the visual weight of the symbol and wordmark. */
		translate: calc(-1 * var(--musify-spacing-extra-extra-small)) 0;
		gap: var(--musify-spacing-small);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: 34px;
		text-decoration: none;
	}

	img {
		display: block;
		flex-shrink: 0;
	}

	a:focus-visible {
		border-radius: var(--musify-radius-small);
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 3px;
	}
</style>
