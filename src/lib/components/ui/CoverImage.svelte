<script lang="ts">
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';

	type Props = {
		src: string;
		loading?: 'lazy' | 'eager';
		type?: 'song' | 'album' | 'playlist';
	};

	let { src, loading = 'lazy', type = 'song' }: Props = $props();
	let hasFailed = $state(false);

	$effect(() => {
		src;
		hasFailed = false;
	});
</script>

{#if hasFailed}
	<EmptyCover {type} />
{:else}
	<img
		{src}
		{loading}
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
