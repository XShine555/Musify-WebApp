<script lang="ts">
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add-rounded';

	import { searchAdminUserOptions } from '#lib/admin/users.ts';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import { loadTrackCoauthorIds } from '#lib/tracks/coauthors';
	import type { AdminSong, AdminUserOption } from '#lib/types/admin';

	type Props = {
		song: AdminSong;
		viewerId: string | null;
		removedIds: readonly string[];
		invitedIds: readonly string[];
		isIllustrative: boolean;
		isDisabled: boolean;
		onSelect: (user: AdminUserOption) => void;
	};

	const SEARCH_DELAY_MS = 250;
	const STATUS_OPTION_VALUE = 'contributor-search-status';

	let { song, viewerId, removedIds, invitedIds, isIllustrative, isDisabled, onSelect }: Props =
		$props();
	let search = $state('');
	let results = $state<AdminUserOption[]>([]);
	let existingIds = $state<string[] | 'loading' | 'failed'>('loading');
	let searchState = $state<'loading' | 'ready' | 'failed'>('loading');

	const songId = $derived(song.id);
	const canInvite = $derived(isIllustrative || viewerId === song.ownerUserId);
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
		hasMemberIds && searchState === 'ready' ? results.filter(({ id }) => !excludedIds.has(id)) : []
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
		if (!canInvite || isIllustrative) {
			return;
		}

		const request = new AbortController();
		existingIds = 'loading';
		void loadTrackCoauthorIds(songId, request.signal).then(
			(ids) => {
				if (!request.signal.aborted) {
					existingIds = ids;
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

	$effect(() => {
		if (!canInvite) {
			return;
		}

		const text = search.trim();
		const request = new AbortController();
		searchState = 'loading';
		const timer = setTimeout(() => {
			void searchAdminUserOptions(text, request.signal).then(
				(users) => {
					if (!request.signal.aborted) {
						results = users;
						searchState = 'ready';
					}
				},
				() => {
					if (!request.signal.aborted) {
						searchState = 'failed';
					}
				}
			);
		}, SEARCH_DELAY_MS);

		return () => {
			clearTimeout(timer);
			request.abort();
		};
	});

	function describeStatus() {
		if (!canInvite) {
			return 'Only the song owner can invite contributors.';
		}

		if (existingIds === 'failed' || searchState === 'failed') {
			return 'Users could not be loaded';
		}

		return hasMemberIds && searchState === 'ready'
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
	label="Add contributor"
	variant="music"
	options={dropdownOptions}
	disabled={isDisabled}
	search={{ label: 'Search users', placeholder: 'Search users' }}
	bind:searchText={search}
	onSelect={selectUser}
>
	{#snippet trigger()}
		<Icon class="add-contributor-icon" icon={addIcon} aria-hidden="true" />
	{/snippet}
</Dropdown>

<style>
	:global(.dropdown .icon-trigger > svg.add-contributor-icon) {
		width: 16px;
		height: 16px;
	}
</style>
