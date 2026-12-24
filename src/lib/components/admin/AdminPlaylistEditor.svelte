<script lang="ts">
	import { onDestroy, untrack } from 'svelte';

	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import {
		createResumableSave,
		featureAdminPlaylist,
		saveAdminChange,
		saveAdminCover
	} from '#lib/admin/changes';
	import AdminCollectionSongs from '#lib/components/admin/AdminCollectionSongs.svelte';
	import AdminCoverField from '#lib/components/admin/AdminCoverField.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminTagField from '#lib/components/admin/AdminTagField.svelte';
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { isAdminPlaylist } from '#lib/data/admin';
	import type { AdminPlaylist, AdminUserOption } from '#lib/types/admin';

	type Props = {
		playlist: AdminPlaylist;
		onSaved: (playlist: AdminPlaylist) => void;
		onClose: () => void;
	};

	let { playlist, onSaved, onClose }: Props = $props();

	const lifetime = new AbortController();
	const action = new AdminAction();

	onDestroy(() => lifetime.abort());

	let name = $state(untrack(() => playlist.name));
	let description = $state(untrack(() => playlist.description));
	let isPublic = $state(untrack(() => playlist.visibility === 'public'));
	let isFeatured = $state(untrack(() => playlist.isFeatured));
	let cover = $state.raw<File | null>(null);
	let owner = $state<AdminUserOption>(
		untrack(() => ({ id: playlist.ownerUserId, name: playlist.owner }))
	);
	let trackIds = $state<string[] | null>(null);
	let removedCoAuthorIds = $state<string[]>([]);

	const coAuthorTags = $derived(
		playlist.coAuthors
			.filter(({ userId }) => !removedCoAuthorIds.includes(userId))
			.map(({ userId, name: label }) => ({
				key: userId,
				label,
				onRemove: () => {
					removedCoAuthorIds = [...removedCoAuthorIds, userId];
				}
			}))
	);

	function prepareSave(reason: string) {
		const change = {
			ownerUserId: owner.id,
			name: name.trim(),
			description: description.trim() || null,
			visibility: isPublic ? 'public' : 'private',
			trackIds,
			removedCoAuthorUserIds: removedCoAuthorIds,
			reason
		};

		const resource = { kind: 'playlist', id: playlist.id } as const;
		const newCover = cover;
		// A private playlist is not shown to other listeners, so it cannot be the featured one.
		const willBeFeatured = isPublic && isFeatured;
		let saved = playlist;

		return createResumableSave([
			async () => {
				saved = await saveAdminChange({ resource, change, isItem: isAdminPlaylist });
				onSaved(saved);
			},
			async () => {
				if (newCover) {
					await saveAdminCover({ resource, cover: newCover, reason, signal: lifetime.signal });
				}
			},
			async () => {
				if (saved.isFeatured !== willBeFeatured) {
					await featureAdminPlaylist({
						playlistId: playlist.id,
						isFeatured: willBeFeatured,
						reason
					});
					onSaved({ ...saved, isFeatured: willBeFeatured });
				}
			}
		]);
	}
</script>

<AdminEditDialog
	title="Edit playlist"
	reasonPlaceholder="Explain why this playlist needs to be updated…"
	isComplete={name.trim() !== '' && trackIds !== null}
	{action}
	{prepareSave}
	{onClose}
>
	<AdminCoverField
		resource={{ kind: 'playlist', id: playlist.id }}
		isDisabled={action.isBusy}
		bind:cover
	/>
	<AdminUserPicker
		label="Owner"
		layout="field"
		selection="single"
		selected={owner}
		onSelect={(user) => (owner = user)}
	/>
	{#if playlist.coAuthors.length > 0}
		<!-- Co-authors taken off here are removed with the recorded reason when the change is saved. -->
		<AdminTagField
			label="Coauthors"
			tags={coAuthorTags}
			addLabel="Add coauthors"
			addUnavailableReason="Adding co-authors is not available to administrators."
			isDisabled={action.isBusy}
		/>
	{/if}
	<TextField label="Playlist name" isDisabled={action.isBusy} bind:value={name} />
	<TextField
		label="Description"
		placeholder="Enter a description…"
		isMultiline
		isDisabled={action.isBusy}
		bind:value={description}
	/>
	<SwitchField
		label="Public playlist"
		description="Public playlists are visible to everyone."
		isDisabled={action.isBusy}
		bind:checked={isPublic}
	/>
	<SwitchField
		label="Featured on Home"
		description={isPublic
			? 'Home features one playlist at a time, so choosing this one replaces the current one.'
			: 'Only a public playlist can be featured on Home.'}
		isDisabled={action.isBusy || !isPublic}
		bind:checked={() => isPublic && isFeatured, (value) => (isFeatured = value)}
	/>
	<AdminCollectionSongs collection={{ kind: 'playlist', id: playlist.id }} bind:trackIds />
</AdminEditDialog>
