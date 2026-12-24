<script lang="ts">
	import { onDestroy, untrack } from 'svelte';

	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import { createResumableSave, saveAdminChange, saveAdminCover } from '#lib/admin/changes';
	import AdminCollectionSongs from '#lib/components/admin/AdminCollectionSongs.svelte';
	import AdminCoverField from '#lib/components/admin/AdminCoverField.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { isAdminAlbum } from '#lib/data/admin';
	import type { AdminAlbum, AdminUserOption } from '#lib/types/admin';

	type Props = {
		album: AdminAlbum;
		onSaved: (album: AdminAlbum) => void;
		onClose: () => void;
	};

	let { album, onSaved, onClose }: Props = $props();

	const lifetime = new AbortController();
	const action = new AdminAction();

	onDestroy(() => lifetime.abort());

	let title = $state(untrack(() => album.title));
	let owner = $state<AdminUserOption>(
		untrack(() => ({ id: album.ownerUserId, name: album.owner }))
	);
	let description = $state(untrack(() => album.description));
	let cover = $state.raw<File | null>(null);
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

		const resource = { kind: 'album', id: album.id } as const;
		const newCover = cover;

		return createResumableSave([
			async () => {
				onSaved(await saveAdminChange({ resource, change, isItem: isAdminAlbum }));
			},
			async () => {
				if (newCover) {
					await saveAdminCover({ resource, cover: newCover, reason, signal: lifetime.signal });
				}
			}
		]);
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
	<AdminCoverField
		resource={{ kind: 'album', id: album.id }}
		isDisabled={action.isBusy}
		bind:cover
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
