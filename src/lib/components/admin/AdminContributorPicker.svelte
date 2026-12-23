<script lang="ts">
	import { searchAdminUserOptions } from '#lib/admin/users';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import { loadTrackCoauthors } from '#lib/tracks/coauthors';
	import type { AdminSong, AdminUserOption } from '#lib/types/admin';
	import { RemoteSearch } from '#lib/utils/remote-search.svelte.ts';

	type Props = {
		song: AdminSong;
		viewerId: string | null;
		removedIds: readonly string[];
		invitedIds: readonly string[];
		isIllustrative: boolean;
		isDisabled: boolean;
		onSelect: (user: AdminUserOption) => void;
	};

	const STATUS_OPTION_VALUE = 'contributor-search-status';

	let { song, viewerId, removedIds, invitedIds, isIllustrative, isDisabled, onSelect }: Props =
		$props();
	let search = $state('');
	let isOpen = $state(false);
	let existingIds = $state<string[] | 'loading' | 'failed'>('loading');

	const songId = $derived(song.id);
	const canInvite = $derived(isIllustrative || viewerId === song.ownerUserId);
	const users = new RemoteSearch({
		isActive: () => isOpen && canInvite,
		readText: () => search,
		search: searchAdminUserOptions
	});
	const hasMemberIds = $derived(isIllustrative || Array.isArray(existingIds));
	const restorableUsers = $derived(
		song.coAuthors.filter(
			({ userId, name }) =>
				userId !== viewerId &&
				removedIds.includes(userId) &&
				name.toLowerCase().includes(search.trim().toLowerCase())
		)
	);
	const excludedIds = $derived(
		new Set([
			viewerId,
			song.ownerUserId,
			...invitedIds,
			...song.coAuthors.map(({ userId }) => userId),
			...(Array.isArray(existingIds) ? existingIds : [])
		])
	);
	const eligibleUsers = $derived(
		hasMemberIds && users.status === 'ready'
			? users.items.filter(({ id }) => !excludedIds.has(id))
			: []
	);
	const options = $derived([
		...restorableUsers.map(({ userId, name }) => ({ value: userId, label: `Restore ${name}` })),
		...eligibleUsers.map(({ id, name }) => ({ value: id, label: name }))
	]);
	const dropdownOptions = $derived(
		options.length
			? options
			: [{ value: STATUS_OPTION_VALUE, label: describeStatus(), disabled: true }]
	);

	$effect(() => {
		if (!isOpen || !canInvite || isIllustrative) {
			return;
		}

		const request = new AbortController();
		existingIds = 'loading';
		void loadTrackCoauthors(songId, request.signal).then(
			(members) => {
				if (!request.signal.aborted) {
					existingIds = members.map(({ userId }) => userId);
				}
			},
			() => {
				if (!request.signal.aborted) {
					existingIds = 'failed';
				}
			}
		);

		return () => request.abort();
	});

	function describeStatus() {
		if (!canInvite) {
			return 'Only the song owner can invite contributors.';
		}

		if (existingIds === 'failed' || users.status === 'failed') {
			return 'Users could not be loaded';
		}

		return hasMemberIds && users.status === 'ready'
			? 'No users match this search'
			: 'Searching users…';
	}

	function selectUser(userId: string) {
		if (isDisabled) {
			return;
		}

		const restored = restorableUsers.find((user) => user.userId === userId);
		const selected = restored
			? { id: restored.userId, name: restored.name }
			: eligibleUsers.find(({ id }) => id === userId);
		if (selected) {
			onSelect(selected);
			search = '';
		}
	}
</script>

<Dropdown
	label="Add coauthors"
	variant="music"
	options={dropdownOptions}
	disabled={isDisabled}
	search={{ label: 'Search users', placeholder: 'Search users' }}
	bind:searchText={search}
	bind:isOpen
	onSelect={selectUser}
>
	{#snippet trigger()}
		Add coauthors
	{/snippet}
</Dropdown>
