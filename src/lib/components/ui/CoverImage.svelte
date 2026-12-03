<script lang="ts">
	import { untrack } from 'svelte';

	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';

	type Props = {
		src?: string;
		loading?: 'lazy' | 'eager';
		type?: 'song' | 'album' | 'playlist' | 'favorite';
	};

	let { src, loading = 'lazy', type = 'song' }: Props = $props();
	let hasFailed = $state(false);
	let imageElement = $state<HTMLImageElement>();

	$effect(() => {
		src;
		const currentImage = untrack(() => imageElement);
		hasFailed = Boolean(currentImage?.complete && currentImage.naturalWidth === 0);
	});
</script>

{#if !src || hasFailed}
	<EmptyCover {type} />
{:else}
	<img
		bind:this={imageElement}
		{src}
		{loading}
		decoding="async"
		alt=""
		onerror={() => {
			hasFailed = true;
		}}
	/>
{/if}

<style>
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
