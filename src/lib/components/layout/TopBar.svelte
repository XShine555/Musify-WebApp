<script lang="ts">
	import { onDestroy } from 'svelte';

	import notificationsOutlineRoundedIcon from '@iconify-icons/material-symbols/notifications-outline-rounded';
	import searchIcon from '@iconify-icons/material-symbols/search';

	import IconButton from '#lib/components/ui/IconButton.svelte';
	import ProfileMenu from '#lib/components/layout/ProfileMenu.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';

	const SEARCH_DEBOUNCE_MS = 400;

	type Props = {
		greeting: string;
		subtitle: string;
		displayName: string;
		initials: string;
		profileHref: string;
		isAuthenticated: boolean;
		searchAction: string;
		searchQuery?: string;
		onNotifications: () => void;
		searchLabel?: string;
		searchPlaceholder?: string;
		notificationsLabel?: string;
		pendingActions?: boolean;
		profilePending?: boolean;
		showNotifications?: boolean;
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
		isAuthenticated,
		searchAction,
		searchQuery = $bindable(''),
		onNotifications,
		searchLabel = 'Search the catalog',
		searchPlaceholder = 'What do you want to listen to?',
		notificationsLabel = 'Notifications',
		pendingActions = false,
		profilePending = pendingActions,
		showNotifications = true,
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
		{#if greeting}
			<h1>{greeting}</h1>
		{:else}
			<span class="heading-placeholder" aria-hidden="true"></span>
		{/if}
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
		{#if showNotifications}
			<IconButton
				label={notificationsLabel}
				icon={notificationsOutlineRoundedIcon}
				variant="notification"
				onclick={onNotifications}
				disabled={pendingActions}
			/>
		{/if}
		<ProfileMenu {displayName} {initials} {profileHref} {profilePending} {isAuthenticated} />
	{/if}
</header>

<style>
	header {
		--musify-top-bar-search-width: 350px;
		--musify-top-bar-responsive-block-padding: 13px;
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: var(--musify-spacing-medium);
		height: var(--musify-shell-top-bar-height);
		padding: var(--musify-spacing-large) var(--musify-spacing-extra-large-plus)
			var(--musify-spacing-large) 0;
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
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-page-title);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}

	.heading-placeholder {
		display: block;
		height: var(--musify-line-height-page-title);
	}

	p {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: normal;
	}

	form {
		width: var(--musify-top-bar-search-width);
		flex-shrink: 0;
		margin: 0;
	}

	form.mobile-search-only {
		display: none;
	}

	@container application (max-width: 1280px) and (min-width: 1025px) {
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
			flex: 0 1 var(--musify-top-bar-search-width);
			min-width: 0;
		}

		:global(.profile-menu) {
			flex-shrink: 0;
		}
	}

	@container application (max-width: 1024px) {
		header {
			justify-content: center;
			height: var(--musify-shell-top-bar-height-responsive);
			gap: 0;
			padding: var(--musify-top-bar-responsive-block-padding) var(--musify-spacing-large);
		}

		.greeting,
		header > :global(button),
		header > :global(.profile-menu) {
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
