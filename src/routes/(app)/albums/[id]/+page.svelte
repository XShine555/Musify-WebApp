<script lang="ts">
	import { getContext, onDestroy } from 'svelte';
	import deleteIcon from '@iconify-icons/material-symbols/delete-rounded';
	import editIcon from '@iconify-icons/material-symbols/edit-rounded';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import { PLACEHOLDER_TRACKS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import { deleteOwnItem } from '#lib/collections/delete';
	import { DeletionFlow } from '#lib/collections/deletion-flow.svelte.ts';
	import { MUTATION_CONTEXT, type MutationCoordinator } from '#lib/collections/mutations.svelte.ts';
	import CollectionActionButton from '#lib/components/collections/CollectionActionButton.svelte';
	import CollectionDetail from '#lib/components/collections/CollectionDetail.svelte';
	import DeletionConfirmation from '#lib/components/collections/DeletionConfirmation.svelte';
	import { resolveHref } from '#lib/utils/resolve-href';
	import type { PageProps } from '#route-types/(app)/albums/[id]';

	let { data }: PageProps = $props();

	const lifetime = new AbortController();
	const details = new Streamed(() => data.details);
	const isOwner = $derived(
		details.value !== null && details.value?.album.ownerUserId === data.user?.sub
	);
	const deletion = new DeletionFlow({
		deleteItem: (id) =>
			deleteOwnItem({ request: fetch, kind: 'album', id, signal: lifetime.signal }),
		coordinator: getContext<MutationCoordinator>(MUTATION_CONTEXT),
		signal: lifetime.signal,
		onDeleted: () => goto(resolveHref('/albums'), { invalidateAll: true })
	});

	onDestroy(() => lifetime.abort());
</script>

{#snippet ownerActions()}
	{#if details.value}
		{@const { id, title } = details.value.album}
		<CollectionActionButton
			label="Edit album"
			icon={editIcon}
			onclick={() => void goto(resolveHref(`/albums/${encodeURIComponent(id)}/edit`))}
		/>
		<CollectionActionButton
			label="Delete album"
			icon={deleteIcon}
			tone="danger"
			onclick={() => deletion.open({ id, name: title })}
		/>
	{/if}
{/snippet}

<svelte:head
	><title>{details.value ? `${details.value.album.title} - Musify` : 'Musify'}</title></svelte:head
>

{#if details.errorMessage}
	<div data-page-content>
		<LoadError message={details.errorMessage} />
	</div>
{:else}
	{@const loaded = details.value}
	{#if details.isPending}
		<LoadingStatus label="Loading songs" />
	{/if}
	<!-- Another collection starts with its own search. -->
	{#key page.params.id}
		<CollectionDetail
			title={loaded?.album.title ?? 'Album title'}
			subtitle={loaded ? loaded.description : 'A short description'}
			coverSrc={loaded?.album.coverSrc}
			categoryLabel="ALBUM"
			visibility={loaded?.album.artist ?? 'Artist name'}
			tracks={loaded?.tracks ?? PLACEHOLDER_TRACKS}
			isPending={details.isPending}
			searchPlaceholder="Search this album"
			emptyState={{
				title: 'No songs in this album',
				description: 'Songs in this album will appear here.'
			}}
			playbackContext={loaded ? { type: 'Album', id: loaded.album.id } : null}
			actions={loaded && isOwner ? ownerActions : undefined}
		/>
	{/key}
{/if}

<DeletionConfirmation flow={deletion} kind="album" />
