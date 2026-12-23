<script lang="ts">
	import type { Attachment } from 'svelte/attachments';

	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';

	type Props = {
		src?: string;
		loading?: 'lazy' | 'eager';
		type?: 'song' | 'album' | 'playlist' | 'favorite';
	};

	let { src, loading = 'lazy', type = 'song' }: Props = $props();
	// Remembering which source failed makes a new `src` start fresh without resetting state.
	let failedSrc = $state<string>();
	const hasFailed = $derived(failedSrc === src);

	// Not an `onerror` attribute: Svelte writes those as inline handlers in the server HTML, which the
	// Content Security Policy blocks. An image can also have failed before this runs.
	function watchFailure(currentSrc: string): Attachment<HTMLImageElement> {
		return (image) => {
			const markFailed = () => {
				failedSrc = currentSrc;
			};

			if (image.complete && image.naturalWidth === 0) {
				markFailed();
			}

			image.addEventListener('error', markFailed);

			return () => image.removeEventListener('error', markFailed);
		};
	}
</script>

{#if !src || hasFailed}
	<EmptyCover {type} />
{:else}
	<img {src} {loading} decoding="async" alt="" {@attach watchFailure(src)} />
{/if}

<style>
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
