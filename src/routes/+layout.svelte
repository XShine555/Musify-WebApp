<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	import type { LayoutProps } from '#route-types';
	import favicon from '#lib/assets/favicon.svg';
	import { createFaviconHref } from '#lib/theme/favicon';
	import '#lib/theme/global.css';

	let { children }: LayoutProps = $props();

	let faviconHref = $state(favicon);

	// The icon file cannot read page CSS, so it is redrawn with the accent token of the themed shell.
	$effect(() => {
		void page.url.href;

		const themedElement = document.querySelector('[data-theme]');
		const accentColor = themedElement
			? getComputedStyle(themedElement).getPropertyValue('--musify-color-icon-accent')
			: '';
		faviconHref = createFaviconHref(accentColor) ?? favicon;
	});

	onMount(() => {
		const usePointerInput = () => {
			document.documentElement.dataset.inputModality = 'pointer';
		};

		const useKeyboardInput = (event: KeyboardEvent) => {
			if (event.key === 'Tab') {
				delete document.documentElement.dataset.inputModality;
			}
		};

		window.addEventListener('pointerdown', usePointerInput, true);
		window.addEventListener('keydown', useKeyboardInput, true);

		return () => {
			window.removeEventListener('pointerdown', usePointerInput, true);
			window.removeEventListener('keydown', useKeyboardInput, true);
		};
	});
</script>

<svelte:head>
	<link rel="icon" href={faviconHref} />
</svelte:head>

{@render children()}
