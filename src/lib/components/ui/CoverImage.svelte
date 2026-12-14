<script lang="ts">
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';

	type Props = {
		src?: string;
		loading?: 'lazy' | 'eager';
		type?: 'song' | 'album' | 'playlist' | 'favorite';
	};

	let { src, loading = 'lazy', type = 'song' }: Props = $props();
	// Remembering which source failed makes a new `src` start fresh without resetting state.
	let failedSrc = $state<string>();
	let imageElement = $state<HTMLImageElement>();
	const hasFailed = $derived(failedSrc === src);

	// Catches an image that already failed before `onerror` was attached, such as a cached error.
	$effect(() => {
		const currentSrc = src;
		if (imageElement?.complete && imageElement.naturalWidth === 0) {
			failedSrc = currentSrc;
		}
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
			failedSrc = src;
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
