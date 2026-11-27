<script lang="ts">
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import { isAdminUser } from '#lib/data/admin';
	import type { AdminUserOption } from '#lib/types/admin';
	import { parseItemPage } from '#lib/utils/infinite-pages.svelte.ts';

	type SingleSelection = {
		selection: 'single';
		selected: AdminUserOption | null;
		onSelect: (user: AdminUserOption) => void;
	};
	type MultipleSelection = {
		selection: 'multiple';
		selected: readonly AdminUserOption[];
		/** Trigger text while no user is chosen. */
		placeholder: string;
		onChange: (users: AdminUserOption[]) => void;
	};
	type Props = {
		label: string;
		/** `field` shows the label above the controls, as in edit dialogs. */
		layout: 'filter' | 'field';
	} & (SingleSelection | MultipleSelection);

	type LoadState = 'loading' | 'ready' | 'failed';

	const SEARCH_DELAY_MS = 300;
	const STATUS_OPTION_VALUE = 'search-status';

	// Kept whole so the selection mode narrows the rest of the props.
	const props: Props = $props();

	let search = $state('');
	let results = $state<AdminUserOption[]>([]);
	let loadState = $state<LoadState>('loading');

	const selectedUsers = $derived(readSelectedUsers());
	const statusLabel = $derived(describeStatus());
	// Chosen users stay listed even when the current search does not return them.
	const options = $derived([
		...selectedUsers
			.filter((selected) => !results.some((user) => user.id === selected.id))
			.map((user) => ({ value: user.id, label: user.name })),
		...results.map((user) => ({ value: user.id, label: user.name })),
		...(statusLabel ? [{ value: STATUS_OPTION_VALUE, label: statusLabel, disabled: true }] : [])
	]);
	const multipleSelection = $derived(
		props.selection === 'multiple'
			? {
					values: props.selected.map((user) => user.id),
					label: describeMultipleSelection(props.selected, props.placeholder)
				}
			: null
	);

	// Accounts are searched on the server one page at a time instead of listing every user.
	$effect(() => {
		const text = search.trim();
		const request = new AbortController();
		const timer = setTimeout(() => {
			loadState = 'loading';
			void fetchUsers(text, request.signal).then(
				(users) => {
					results = users;
					loadState = 'ready';
				},
				() => {
					if (!request.signal.aborted) {
						loadState = 'failed';
					}
				}
			);
		}, SEARCH_DELAY_MS);

		return () => {
			clearTimeout(timer);
			request.abort();
		};
	});

	async function fetchUsers(text: string, signal: AbortSignal) {
		const response = await fetch(`/api/admin/users?${new URLSearchParams({ q: text })}`, {
			cache: 'no-store',
			signal
		});

		if (!response.ok) {
			throw new Error(`The users could not be loaded (${response.status}).`);
		}

		return parseItemPage(await response.json(), isAdminUser).items.map((user) => ({
			id: user.id,
			name: user.name
		}));
	}

	function readSelectedUsers(): readonly AdminUserOption[] {
		if (props.selection === 'multiple') {
			return props.selected;
		}

		return props.selected ? [props.selected] : [];
	}

	function describeMultipleSelection(users: readonly AdminUserOption[], placeholder: string) {
		// The trigger ends a list that does not fit with an ellipsis.
		return users.length ? users.map((user) => user.name).join(', ') : placeholder;
	}

	function describeStatus() {
		switch (loadState) {
			case 'loading':
				return 'Searching users…';
			case 'failed':
				return 'Users could not be loaded';
			case 'ready':
				return results.length ? '' : 'No users match this search';
		}
	}

	function selectUser(userId: string) {
		const user = [...selectedUsers, ...results].find((candidate) => candidate.id === userId);

		if (!user) {
			return;
		}

		if (props.selection === 'single') {
			props.onSelect(user);

			return;
		}

		const isChosen = props.selected.some((candidate) => candidate.id === userId);

		props.onChange(
			isChosen
				? props.selected.filter((candidate) => candidate.id !== userId)
				: [...props.selected, user]
		);
	}
</script>

<div class="picker" data-layout={props.layout}>
	{#if props.layout === 'field'}
		<span class="label" aria-hidden="true">{props.label}</span>
	{/if}
	<Dropdown
		label={props.label}
		variant="music"
		{options}
		value={selectedUsers[0]?.id ?? ''}
		selectedValues={multipleSelection?.values}
		displayLabel={multipleSelection?.label}
		search={{ label: 'Search users', placeholder: 'Search users…' }}
		bind:searchText={search}
		onSelect={selectUser}
	/>
</div>

<style>
	.picker {
		--musify-admin-user-picker-control-width: 200px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	.picker[data-layout='field'] {
		--musify-control-background: var(--musify-color-bg-raised);
	}

	.picker[data-layout='field'] :global(.trigger) {
		color: var(--musify-color-text-primary);
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	.picker[data-layout='filter'] {
		flex: 0 1 var(--musify-admin-user-picker-control-width);
	}

	@container application (max-width: 1024px) {
		.picker[data-layout='filter'] {
			flex: 1 1 0;
		}
	}
</style>
