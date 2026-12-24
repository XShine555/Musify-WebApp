<script lang="ts">
	import { onDestroy, untrack } from 'svelte';

	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import { createResumableSave, saveAdminChange, saveAdminCover } from '#lib/admin/changes';
	import AdminContributorPicker from '#lib/components/admin/AdminContributorPicker.svelte';
	import AdminCoverField from '#lib/components/admin/AdminCoverField.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminTagField from '#lib/components/admin/AdminTagField.svelte';
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import GenreField from '#lib/components/catalog/GenreField.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { isAdminSong } from '#lib/data/admin';
	import { isGenreName, type GenreOption } from '#lib/data/upload';
	import { loadTrackCoauthors, syncTrackCoauthors } from '#lib/tracks/coauthors';
	import type { AdminSong, AdminUserOption } from '#lib/types/admin';

	type Props = {
		song: AdminSong;
		genreOptions: readonly GenreOption[];
		viewerId: string | null;
		onSaved: (song: AdminSong) => void;
		onClose: () => void;
	};

	let { song, genreOptions, viewerId, onSaved, onClose }: Props = $props();

	const lifetime = new AbortController();
	const action = new AdminAction();

	// The invitations are sent after the change. If they fail, the saved song is what the dialog shows.
	let current = $state.raw(untrack(() => song));
	let title = $state(untrack(() => song.title));
	let owner = $state<AdminUserOption>(untrack(() => ({ id: song.ownerUserId, name: song.owner })));
	let genres = $state(untrack(() => song.genres.filter(isGenreName)));
	let isExplicit = $state(untrack(() => song.isExplicit));
	let cover = $state.raw<File | null>(null);
	let removedCoAuthorIds = $state<string[]>([]);
	let invitedCoAuthors = $state<AdminUserOption[]>([]);

	const invitedCoAuthorIds = $derived(invitedCoAuthors.map(({ id }) => id));
	const contributorTags = $derived([
		...current.coAuthors
			.filter(({ userId }) => !removedCoAuthorIds.includes(userId))
			.map(({ userId, name }) => ({
				key: userId,
				label: name,
				onRemove: () => {
					removedCoAuthorIds = [...removedCoAuthorIds, userId];
				}
			})),
		...invitedCoAuthors.map(({ id, name }) => ({
			key: id,
			label: name,
			onRemove: () => {
				invitedCoAuthors = invitedCoAuthors.filter((user) => user.id !== id);
			}
		}))
	]);

	onDestroy(() => lifetime.abort());

	function selectContributor(user: AdminUserOption) {
		if (removedCoAuthorIds.includes(user.id)) {
			removedCoAuthorIds = removedCoAuthorIds.filter((removedId) => removedId !== user.id);
		} else {
			invitedCoAuthors = [...invitedCoAuthors, user];
		}
	}

	function prepareSave(reason: string) {
		const change = {
			ownerUserId: owner.id,
			title: title.trim(),
			genres,
			isExplicit,
			removedCoAuthorUserIds: removedCoAuthorIds,
			reason
		};
		const resource = { kind: 'song', id: song.id } as const;
		const invitedIds = invitedCoAuthorIds;
		const newCover = cover;

		return createResumableSave([
			async () => {
				current = await saveAdminChange({ resource, change, isItem: isAdminSong });
				removedCoAuthorIds = [];
				onSaved(current);
			},
			async () => {
				if (newCover) {
					await saveAdminCover({ resource, cover: newCover, reason, signal: lifetime.signal });
				}
			},
			async () => {
				if (invitedIds.length) {
					await inviteCoauthors(invitedIds);
				}
			}
		]);
	}

	async function inviteCoauthors(userIds: readonly string[]) {
		const { signal } = lifetime;
		const members = await loadTrackCoauthors(song.id, signal);

		await syncTrackCoauthors({
			request: fetch,
			trackId: song.id,
			changes: {
				invitedUserIds: userIds.filter((id) => !members.some(({ userId }) => userId === id)),
				removedUserIds: []
			},
			signal
		});
	}
</script>

<AdminEditDialog
	title="Edit song"
	reasonPlaceholder="Explain why this song needs to be updated…"
	isComplete={title.trim() !== '' && genres.length > 0}
	{action}
	{prepareSave}
	{onClose}
>
	<AdminCoverField resource={{ kind: 'song', id: song.id }} isDisabled={action.isBusy} bind:cover />
	<TextField label="Title" isDisabled={action.isBusy} bind:value={title} />
	<AdminUserPicker
		label="Author"
		layout="field"
		selection="single"
		selected={owner}
		onSelect={(user) => (owner = user)}
	/>
	<AdminTagField label="Coauthors" tags={contributorTags} isDisabled={action.isBusy}>
		{#snippet control()}
			<AdminContributorPicker
				song={current}
				{viewerId}
				removedIds={removedCoAuthorIds}
				invitedIds={invitedCoAuthorIds}
				isDisabled={action.isBusy}
				onSelect={selectContributor}
			/>
		{/snippet}
	</AdminTagField>
	<GenreField
		label="Genres"
		selected={genres}
		options={genreOptions}
		isDisabled={action.isBusy}
		onChange={(next) => (genres = next)}
	/>
	<SwitchField
		label="Explicit content"
		description="Marks a song with strong language or themes."
		isDisabled={action.isBusy}
		bind:checked={isExplicit}
	/>
</AdminEditDialog>
