<script lang="ts">
	import { untrack } from 'svelte';

	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import { saveAdminChange } from '#lib/admin/changes';
	import AdminCollectionSongs from '#lib/components/admin/AdminCollectionSongs.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { ADMIN_COVER_UNAVAILABLE_REASON, isAdminAlbum, toAdminCoverSrc } from '#lib/data/admin';
	import type { AdminAlbum, AdminUserOption } from '#lib/types/admin';

	type Props = {
		album: AdminAlbum;
		onSaved: (album: AdminAlbum) => void;
		onClose: () => void;
	};

	let { album, onSaved, onClose }: Props = $props();

	const action = new AdminAction();

	let title = $state(untrack(() => album.title));
	let owner = $state<AdminUserOption>(
		untrack(() => ({ id: album.ownerUserId, name: album.owner }))
	);
	let description = $state(untrack(() => album.description));
	let trackIds = $state<string[] | null>(null);

	function prepareSave(reason: string) {
		// The release year has no field in the design, so the current one is kept.
		const change = {
			ownerUserId: owner.id,
			title: title.trim(),
			description: description.trim() || null,
			releaseYear: album.releaseYear,
			trackIds,
			reason
		};

		return async () => {
			onSaved(
				await saveAdminChange({
					resource: { kind: 'album', id: album.id },
					change,
					isItem: isAdminAlbum
				})
			);
		};
	}
</script>

<AdminEditDialog
	title="Edit album"
	reasonPlaceholder="Explain why this album needs to be updated…"
	isComplete={title.trim() !== '' && trackIds !== null}
	{action}
	{prepareSave}
	{onClose}
>
	<CoverField
		label="Cover"
		src={toAdminCoverSrc('album', album.id, 'medium')}
		unavailableReason={ADMIN_COVER_UNAVAILABLE_REASON}
	/>
	<TextField label="Title" isDisabled={action.isBusy} bind:value={title} />
	<AdminUserPicker
		label="Author"
		layout="field"
		selection="single"
		selected={owner}
		onSelect={(user) => (owner = user)}
	/>
	<TextField
		label="Description"
		placeholder="Enter a description…"
		isMultiline
		isDisabled={action.isBusy}
		bind:value={description}
	/>
	<AdminCollectionSongs collection={{ kind: 'album', id: album.id }} bind:trackIds />
</AdminEditDialog>
