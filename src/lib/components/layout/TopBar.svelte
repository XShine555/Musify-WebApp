<script lang="ts">
	import { onDestroy } from 'svelte';
	import Icon from '@iconify/svelte';
	import monitorIcon from '@iconify-icons/material-symbols/desktop-windows-rounded';
	import searchIcon from '@iconify-icons/material-symbols/search';

	import NotificationsMenu from '#lib/components/layout/NotificationsMenu.svelte';
	import ProfileMenu from '#lib/components/layout/ProfileMenu.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import type { NotificationCenter } from '#lib/notifications/center.svelte.ts';
	import { debounce } from '#lib/utils/debounce';
	import { resolveHref } from '#lib/utils/resolve-href';

	// Leaving the current page for the search page waits longer than filtering in place.
	const SEARCH_NAVIGATION_DEBOUNCE_MS = 400;
	const SEARCH_ACTION = '/search';

	type Props = {
		greeting: string;
		subtitle: string;
		displayName: string;
		initials: string;
		profileHref: string;
		isAuthenticated: boolean;
		searchQuery?: string;
		notifications: NotificationCenter;
		notificationsHref: string;
		searchLabel?: string;
		searchPlaceholder?: string;
		showNotifications?: boolean;
		showActions?: boolean;
		showSearchOnMobile?: boolean;
		showSearch?: boolean;
		variant?: 'default' | 'admin';
		onSearch?: (query: string) => void;
	};

	let {
		greeting,
		subtitle,
		displayName,
		initials,
		profileHref,
		isAuthenticated,
		searchQuery = $bindable(''),
		notifications,
		notificationsHref,
		searchLabel = 'Search the catalog',
		searchPlaceholder = 'What do you want to listen to',
		showNotifications = true,
		showActions = true,
		showSearchOnMobile = false,
		showSearch = true,
		variant = 'default',
		onSearch
	}: Props = $props();
	const searchLater = debounce((query: string) => onSearch?.(query), SEARCH_NAVIGATION_DEBOUNCE_MS);

	function scheduleSearch(inputValue: string) {
		if (!onSearch) {
			return;
		}

		searchLater.cancel();
		const query = inputValue.trim();
		if (!query) {
			return;
		}

		searchLater(query);
	}

	function handleSearchInput(event: Event) {
		scheduleSearch((event.currentTarget as HTMLInputElement).value);
	}

	function submitSearch(event: SubmitEvent) {
		if (!onSearch) {
			return;
		}

		event.preventDefault();
		searchLater.cancel();

		const query = searchQuery.trim();
		if (query) {
			onSearch(query);
		}
	}

	onDestroy(() => searchLater.cancel());
</script>

<header data-variant={variant}>
	<div class="greeting">
		{#if greeting}
			<h1>{greeting}</h1>
		{:else}
			<span class="heading-placeholder" aria-hidden="true"></span>
		{/if}
		<p>{subtitle}</p>
	</div>

	{#if variant === 'admin'}
		<div class="admin-compact">
			<span class="admin-title">
				<Icon icon={monitorIcon} aria-hidden="true" />
				<span>{greeting}</span>
			</span>
			<a class="admin-avatar" href={resolveHref(profileHref)} aria-label="Open your profile"
				>{initials}</a
			>
		</div>
	{/if}

	{#if showSearch && (showActions || showSearchOnMobile)}
		<form
			class:mobile-search-only={!showActions}
			method="GET"
			action={SEARCH_ACTION}
			onsubmit={submitSearch}
		>
			<SearchField
				label={searchLabel}
				icon={searchIcon}
				name="query"
				placeholder={searchPlaceholder}
				bind:value={searchQuery}
				oninput={handleSearchInput}
			/>
		</form>
	{/if}

	{#if showActions}
		{#if showNotifications}
			<NotificationsMenu center={notifications} href={notificationsHref} />
		{/if}
		<ProfileMenu {displayName} {initials} {profileHref} {isAuthenticated} />
	{/if}
</header>

<style>
	header {
		--musify-top-bar-search-width: 350px;
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		height: var(--musify-shell-top-bar-height);
		padding: var(--musify-spacing-compact) 0;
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

	.admin-compact {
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
			gap: var(--musify-spacing-medium);
			padding: var(--musify-spacing-compact) var(--musify-spacing-medium);
		}

		.greeting,
		header > :global(button),
		header[data-variant='admin'] > :global(.profile-menu) {
			display: none;
		}

		form {
			flex: 1;
			min-width: 0;
		}

		form :global(input) {
			text-overflow: ellipsis;
		}

		form.mobile-search-only {
			display: block;
		}

		header[data-variant='admin'] {
			padding-inline: var(--musify-spacing-medium);
		}

		.admin-compact {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: var(--musify-spacing-medium);
			width: 100%;
		}

		.admin-title {
			display: inline-flex;
			align-items: center;
			gap: var(--musify-spacing-extra-small);
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-large);
		}

		.admin-title :global(svg) {
			width: 20px;
			height: 20px;
		}

		.admin-avatar {
			--musify-admin-avatar-size: 32px;
			display: inline-grid;
			place-items: center;
			width: var(--musify-admin-avatar-size);
			height: var(--musify-admin-avatar-size);
			border-radius: var(--musify-radius-fully-rounded);
			background: var(--musify-color-bg-on-raised);
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-extra-small);
			font-weight: var(--musify-font-weight-medium);
			text-decoration: none;
		}
	}
</style>
