<script lang="ts">
	import { untrack } from 'svelte';

	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import { saveAdminChange } from '#lib/admin/changes';
	import AdminCollectionSongs from '#lib/components/admin/AdminCollectionSongs.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminTagField from '#lib/components/admin/AdminTagField.svelte';
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import {
		ADMIN_COVER_UNAVAILABLE_REASON,
		isAdminPlaylist,
		toAdminCoverSrc
	} from '#lib/data/admin';
	import type { AdminPlaylist, AdminUserOption } from '#lib/types/admin';

	type Props = {
		playlist: AdminPlaylist;
		onSaved: (playlist: AdminPlaylist) => void;
		onClose: () => void;
	};

	let { playlist, onSaved, onClose }: Props = $props();

	const action = new AdminAction();

	let name = $state(untrack(() => playlist.name));
	let description = $state(untrack(() => playlist.description));
	let isPublic = $state(untrack(() => playlist.visibility === 'public'));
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

		return async () => {
			onSaved(
				await saveAdminChange({
					resource: { kind: 'playlist', id: playlist.id },
					change,
					isItem: isAdminPlaylist
				})
			);
		};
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
	<CoverField
		label="Cover"
		src={toAdminCoverSrc('playlist', playlist.id, 'medium')}
		unavailableReason={ADMIN_COVER_UNAVAILABLE_REASON}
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
		bind:checked={isPublic}
	/>
	<AdminCollectionSongs collection={{ kind: 'playlist', id: playlist.id }} bind:trackIds />
</AdminEditDialog>
