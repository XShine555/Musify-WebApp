<script lang="ts">
	import Icon from '@iconify/svelte';
	import chevronRightRoundedIcon from '@iconify-icons/material-symbols/chevron-right-rounded';
	import { getContext, untrack } from 'svelte';
	import { goto } from '$app/navigation';

	import NotificationList from '#lib/components/layout/NotificationList.svelte';
	import {
		NOTIFICATIONS_CONTEXT,
		type NotificationCenter
	} from '#lib/notifications/center.svelte.ts';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	const center = getContext<NotificationCenter>(NOTIFICATIONS_CONTEXT);

	function goBack() {
		if (window.history.length > 1) {
			window.history.back();
		} else {
			void goto(resolveHref('/'));
		}
	}

	// Reads the list on every visit, and once the layout has set up the signed-in user.
	$effect(() => {
		if (center.isActive) {
			untrack(() => void center.load());
		}
	});
</script>

<svelte:head>
	<title>Notifications - Musify</title>
</svelte:head>

<section class="notifications-screen" aria-labelledby="notifications-title">
	<header>
		<button class="back" type="button" aria-label="Go back" onclick={goBack}>
			<Icon icon={chevronRightRoundedIcon} aria-hidden="true" />
		</button>
		<div class="heading">
			<h1 id="notifications-title">Notifications</h1>
			{#if center.unreadCount > 0}
				<p>{center.unreadCount} unread</p>
			{/if}
		</div>
	</header>

	{#if center.unreadCount > 0}
		<button
			class="mark-all"
			type="button"
			disabled={center.isBusy || center.isPreview}
			onclick={() => center.markAllRead()}>Mark all as read</button
		>
	{/if}

	<NotificationList {center} />
</section>

<style>
	.notifications-screen {
		--musify-notifications-screen-max-width: 640px;
		--musify-notifications-back-size: 48px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: 100%;
		max-width: var(--musify-notifications-screen-max-width);
		margin-inline: auto;
		padding: var(--musify-spacing-large) var(--musify-spacing-medium);
	}

	header {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		padding-inline: var(--musify-spacing-extra-small);
	}

	.back {
		display: grid;
		flex: 0 0 var(--musify-notifications-back-size);
		place-items: center;
		height: var(--musify-notifications-back-size);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
	}

	.back :global(svg) {
		width: var(--musify-icon-size-navigation);
		height: var(--musify-icon-size-navigation);
		transform: rotate(180deg);
	}

	.heading {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	h1,
	p {
		margin: 0;
	}

	h1 {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-large);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-page-title);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}

	.mark-all {
		align-self: flex-end;
		padding: var(--musify-spacing-small) var(--musify-spacing-extra-small);
		border: 0;
		background: transparent;
		color: var(--musify-color-accent-primary);
		font: inherit;
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		cursor: pointer;
	}

	.mark-all:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.back:focus-visible,
	.mark-all:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
</style>
