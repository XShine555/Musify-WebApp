<script lang="ts">
	import { onMount } from 'svelte';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from '#route-types';
	import '#lib/theme/global.css';

	let { children }: LayoutProps = $props();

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
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
