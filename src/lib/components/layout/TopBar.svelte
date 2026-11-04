<script lang="ts">
	import { onDestroy } from 'svelte';

	import BellIcon from '@iconify-svelte/material-symbols/notifications-outline-rounded';
	import { searchIcon } from '#lib/icons/google-material';

	import Avatar from '#lib/components/ui/Avatar.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';

	const SEARCH_DEBOUNCE_MS = 400;

	type Props = {
		greeting: string;
		subtitle: string;
		displayName: string;
		initials: string;
		profileHref: string;
		searchAction: string;
		searchQuery?: string;
		onNotifications: () => void;
		searchLabel?: string;
		searchPlaceholder?: string;
		notificationsLabel?: string;
		pendingActions?: boolean;
		profilePending?: boolean;
		searchPending?: boolean;
		showActions?: boolean;
		showSearchOnMobile?: boolean;
		onSearch?: (query: string) => void;
	};

	let {
		greeting,
		subtitle,
		displayName,
		initials,
		profileHref,
		searchAction,
		searchQuery = $bindable(''),
		onNotifications,
		searchLabel = 'Search the catalog',
		searchPlaceholder = 'What do you want to listen to?',
		notificationsLabel = 'Notifications',
		pendingActions = false,
		profilePending = pendingActions,
		searchPending = pendingActions,
		showActions = true,
		showSearchOnMobile = false,
		onSearch
	}: Props = $props();
	let searchTimeout: ReturnType<typeof setTimeout> | undefined;

	function scheduleSearch(inputValue = searchQuery) {
		if (!onSearch || searchPending) {
			return;
		}

		clearTimeout(searchTimeout);
		const query = inputValue.trim();
		if (!query) {
			searchTimeout = undefined;
			return;
		}

		searchTimeout = setTimeout(() => {
			searchTimeout = undefined;
			onSearch(query);
		}, SEARCH_DEBOUNCE_MS);
	}

	function handleSearchInput(event: Event) {
		scheduleSearch((event.currentTarget as HTMLInputElement).value);
	}

	function submitSearch(event: SubmitEvent) {
		if (onSearch && !searchPending) {
			event.preventDefault();
			scheduleSearch();
		}
	}

	onDestroy(() => clearTimeout(searchTimeout));
</script>

<header>
	<div class="greeting">
		<h1>{greeting}</h1>
		<p>{subtitle}</p>
	</div>

	{#if showActions || showSearchOnMobile}
		<form
			class:mobile-search-only={!showActions}
			method="GET"
			action={searchAction}
			onsubmit={submitSearch}
		>
			<SearchField
				label={searchLabel}
				icon={searchIcon}
				name="query"
				placeholder={searchPlaceholder}
				bind:value={searchQuery}
				oninput={handleSearchInput}
				disabled={searchPending}
			/>
		</form>
	{/if}

	{#if showActions}
		<IconButton
			label={notificationsLabel}
			icon={BellIcon}
			variant="notification"
			onclick={onNotifications}
			disabled={pendingActions}
		/>
		<a
			class="profile"
			href={profilePending ? undefined : profileHref}
			aria-disabled={profilePending || undefined}
			tabindex={profilePending ? -1 : undefined}
		>
			<Avatar {initials} />
			<span>{displayName}</span>
		</a>
	{/if}
</header>

<style>
	header {
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: var(--musify-spacing-medium);
		height: 94px;
		padding: var(--musify-spacing-large) var(--musify-spacing-extra-large-plus)
			var(--musify-spacing-medium);
		background: var(--musify-color-bg-base);
	}

	.greeting {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	h1 {
		margin: 0;
		font-size: var(--musify-font-size-heading-large);
		font-weight: 600;
		line-height: var(--musify-line-height-page-title);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}

	p {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: normal;
	}

	form {
		width: 350px;
		flex-shrink: 0;
		margin: 0;
	}

	.profile {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-medium);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: 18px;
		text-decoration: none;
	}

	form.mobile-search-only {
		display: none;
	}

	@container application (max-width: 1280px) and (min-width: 769px) {
		header {
			gap: var(--musify-spacing-small);
		}

		.greeting {
			flex: 1 1 max-content;
			min-width: max-content;
		}

		h1 {
			white-space: nowrap;
		}

		form {
			flex: 0 1 350px;
			min-width: 0;
		}

		.profile {
			flex-shrink: 0;
		}
	}

	@container application (max-width: 768px) {
		header {
			justify-content: center;
			height: 72px;
			gap: 0;
			padding: 13px 24px;
		}

		.greeting,
		header > :global(button),
		header > .profile {
			display: none;
		}

		form {
			width: 100%;
		}

		form.mobile-search-only {
			display: block;
		}
	}
</style>
