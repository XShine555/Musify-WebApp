<script lang="ts">
	import { themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	let { theme }: { theme: 'dark' | 'light' } = $props();
</script>

<a href={resolveHref(themeHref('/', theme))} aria-label="Musify home">
	<!-- Inline so the symbol follows the accent color token instead of a fixed color. -->
	<svg
		class="symbol"
		width="40"
		height="30"
		viewBox="0 0 36 27"
		fill="currentColor"
		aria-hidden="true"
		focusable="false"
	>
		<rect x="1.25" y="11" width="3.5" height="5" rx="1.75" />
		<rect x="7" y="9" width="3.5" height="9" rx="1.75" />
		<rect x="12.75" y="6" width="3.5" height="15" rx="1.75" />
		<rect x="18.5" y="3" width="3.5" height="21" rx="1.75" />
		<path
			d="M24.25 8.02C24.25 6.37 26.13 5.45 27.42 6.46L34.37 11.91C35.4 12.72 35.4 14.28 34.37 15.09L27.42 20.54C26.13 21.55 24.25 20.63 24.25 18.98V8.02Z"
		/>
	</svg>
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

	.symbol {
		display: block;
		flex-shrink: 0;
		color: var(--musify-color-icon-accent);
	}

	a:focus-visible {
		border-radius: var(--musify-radius-small);
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset-artwork);
	}
</style>
