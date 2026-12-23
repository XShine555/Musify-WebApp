<script lang="ts">
	import { page } from '$app/state';

	import { PLACEHOLDER_TRACKS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import CollectionDetail from '#lib/components/collections/CollectionDetail.svelte';
	import type { PageProps } from '#route-types/(app)/mixes/[id]';

	let { data }: PageProps = $props();

	const mix = new Streamed(() => data.mix);
</script>

<svelte:head><title>{mix.value ? `${mix.value.title} - Musify` : 'Musify'}</title></svelte:head>

{#if mix.errorMessage}
	<div data-page-content>
		<LoadError message={mix.errorMessage} />
	</div>
{:else}
	{@const loaded = mix.value}
	{#if mix.isPending}
		<LoadingStatus label="Loading songs" />
	{/if}
	<!-- Another collection starts with its own search. -->
	{#key page.params.id}
		<CollectionDetail
			title={loaded?.title ?? 'Mix title'}
			subtitle={loaded ? loaded.subtitle : 'A short description'}
			coverSrc={loaded?.coverSrc}
			categoryLabel="MIX"
			visibility="For you"
			tracks={loaded?.tracks ?? PLACEHOLDER_TRACKS}
			isPending={mix.isPending}
			searchPlaceholder="Search this mix"
			emptyState={{
				title: 'No songs in this mix',
				description: 'Songs for this mix will appear here.'
			}}
			playbackContext={mix.value ? { type: 'Mix', id: mix.value.id } : null}
		/>
	{/key}
{/if}
