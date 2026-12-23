<script lang="ts">
	import { page } from '$app/state';

	import { PLACEHOLDER_PLAYLISTS, PLACEHOLDER_TRACKS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import PlaylistView from '#lib/components/playlists/PlaylistView.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import type { PageProps } from '#route-types/(app)/playlists/[id]';

	let { data }: PageProps = $props();

	const details = new Streamed(() => data.details);
</script>

{#if details.errorMessage}
	<div data-page-content>
		<LoadError message={details.errorMessage} />
	</div>
{:else}
	{#if details.isPending}
		<LoadingStatus label="Loading playlist" />
	{/if}
	<!-- Another playlist starts with its own search, edits and save state. -->
	{#key page.params.id}
		<PlaylistView
			data={{
				details: details.value ?? {
					playlist: PLACEHOLDER_PLAYLISTS[0],
					tracks: PLACEHOLDER_TRACKS
				},
				isIllustrative: data.isIllustrative
			}}
			isPending={details.isPending}
		/>
	{/key}
{/if}
