<script lang="ts">
	import { onDestroy } from 'svelte';
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close-rounded';

	import type { CoauthorStatus, TrackCoauthor } from '#lib/types/music';

	type UserResult = { id: string; name: string };

	type Props = {
		label: string;
		coauthors: readonly TrackCoauthor[];
		ownerUserId: string | null;
		isDisabled?: boolean;
		searchUnavailableReason?: string;
		onChange: (coauthors: TrackCoauthor[]) => void;
	};

	const SEARCH_DELAY_MS = 250;
	const MAX_RESULTS = 5;
	const STATUS_LABELS: Record<CoauthorStatus, string> = {
		Accepted: '',
		Pending: 'Pending',
		Rejected: 'Declined'
	};

	let {
		label,
		coauthors,
		ownerUserId,
		isDisabled = false,
		searchUnavailableReason = '',
		onChange
	}: Props = $props();

	let query = $state('');
	let results = $state<UserResult[]>([]);
	let searchState = $state<'idle' | 'loading' | 'error'>('idle');
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	let searchRequest: AbortController | null = null;
	const inputId = $props.id();

	const isSearchDisabled = $derived(isDisabled || Boolean(searchUnavailableReason));
	const visibleResults = $derived(
		results
			.filter(
				(user) =>
					user.id !== ownerUserId && !coauthors.some((coauthor) => coauthor.userId === user.id)
			)
			.slice(0, MAX_RESULTS)
	);

	function readUsers(value: unknown): UserResult[] {
		const users = value && typeof value === 'object' ? (value as { users?: unknown }).users : null;
		if (!Array.isArray(users)) {
			throw new Error('Invalid user search response.');
		}

		return users.filter(
			(user): user is UserResult =>
				typeof user?.id === 'string' && typeof user.name === 'string' && user.name.trim() !== ''
		);
	}

	async function searchUsers(text: string) {
		searchRequest?.abort();
		const request = new AbortController();
		searchRequest = request;
		searchState = 'loading';

		try {
			const response = await fetch(`/api/search/users?query=${encodeURIComponent(text)}`, {
				signal: request.signal,
				cache: 'no-store'
			});
			if (!response.ok) {
				throw new Error(`User search failed (${response.status}).`);
			}

			results = readUsers(await response.json());
			searchState = 'idle';
		} catch (failure) {
			if (!request.signal.aborted) {
				results = [];
				searchState = 'error';
				console.warn('Coauthor search failed.', failure);
			}
		}
	}

	function handleInput() {
		clearTimeout(searchTimer);
		const text = query.trim();
		if (!text) {
			searchRequest?.abort();
			results = [];
			searchState = 'idle';

			return;
		}

		searchTimer = setTimeout(() => void searchUsers(text), SEARCH_DELAY_MS);
	}

	function addCoauthor(user: UserResult) {
		onChange([...coauthors, { userId: user.id, name: user.name, status: 'Pending' }]);
		query = '';
		results = [];
	}

	function removeCoauthor(userId: string) {
		onChange(coauthors.filter((coauthor) => coauthor.userId !== userId));
	}

	onDestroy(() => {
		clearTimeout(searchTimer);
		searchRequest?.abort();
	});
</script>

<div class="field">
	<label for={inputId}>{label}</label>
	<div class="box">
		{#if coauthors.length > 0}
			<ul class="chips" aria-label={label}>
				{#each coauthors as coauthor (coauthor.userId)}
					<li class="chip" data-status={coauthor.status}>
						<span class="name">{coauthor.name}</span>
						{#if STATUS_LABELS[coauthor.status]}
							<span class="status">{STATUS_LABELS[coauthor.status]}</span>
						{/if}
						<button
							type="button"
							aria-label={`Remove ${coauthor.name}`}
							disabled={isDisabled}
							onclick={() => removeCoauthor(coauthor.userId)}
						>
							<Icon icon={closeIcon} aria-hidden="true" />
						</button>
					</li>
				{/each}
			</ul>
		{/if}
		<input
			id={inputId}
			type="search"
			placeholder="Search users to invite…"
			autocomplete="off"
			disabled={isSearchDisabled}
			title={searchUnavailableReason || undefined}
			bind:value={query}
			oninput={handleInput}
		/>
	</div>

	{#if query.trim() && !isSearchDisabled}
		<div class="results" role="status">
			{#if searchState === 'loading'}
				<p class="hint">Searching…</p>
			{:else if searchState === 'error'}
				<p class="hint">Users could not be searched. Try again.</p>
			{:else if visibleResults.length === 0}
				<p class="hint">No users found.</p>
			{:else}
				<ul aria-label="Users to invite">
					{#each visibleResults as user (user.id)}
						<li>
							<button type="button" class="result" onclick={() => addCoauthor(user)}>
								{user.name}
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
	<p class="hint">Invited users become coauthors after they accept.</p>
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	.box {
		/* One row of 30px chips fits the 44px field height, matching the other fields. */
		--musify-coauthor-field-padding-block: 7px;
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		min-height: var(--musify-select-field-height-default);
		padding: var(--musify-coauthor-field-padding-block) var(--musify-spacing-medium);
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
	}

	ul {
		display: contents;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.chip {
		--musify-coauthor-chip-height: 30px;
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		gap: var(--musify-spacing-extra-extra-small);
		height: var(--musify-coauthor-chip-height);
		padding: 0 var(--musify-spacing-extra-extra-small) 0 var(--musify-spacing-small);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-on-raised);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	.chip[data-status='Rejected'] .name {
		color: var(--musify-color-text-secondary);
		text-decoration: line-through;
	}

	.status {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
	}

	.chip button {
		display: inline-grid;
		place-items: center;
		width: 22px;
		height: 22px;
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
	}

	.chip button :global(svg) {
		width: 14px;
		height: 14px;
	}

	input {
		flex: 1 1 140px;
		min-width: 0;
		height: 30px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		outline: none;
	}

	input::placeholder {
		color: var(--musify-color-text-secondary);
		opacity: 1;
	}

	input:disabled {
		cursor: not-allowed;
	}

	.box:focus-within {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}

	.results {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
		padding: var(--musify-spacing-extra-small);
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-dropdown);
	}

	.results ul {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}

	.result {
		box-sizing: border-box;
		width: 100%;
		min-height: var(--musify-menu-item-height);
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		text-align: left;
		cursor: pointer;
	}

	.result:hover,
	.result:focus-visible {
		background: var(--musify-color-bg-hover);
		outline: none;
	}

	button:disabled {
		cursor: not-allowed;
		opacity: 0.6;
	}

	.hint {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	.results .hint {
		padding: var(--musify-spacing-extra-small) var(--musify-spacing-small);
	}
</style>
