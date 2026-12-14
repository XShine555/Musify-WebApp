<script lang="ts">
	import Icon from '@iconify/svelte';
	import notificationsOutlineRoundedIcon from '@iconify-icons/material-symbols/notifications-outline-rounded';
	import { afterNavigate } from '$app/navigation';

	import NotificationList from '#lib/components/layout/NotificationList.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import { formatUnreadBadge } from '#lib/data/notifications';
	import type { NotificationCenter } from '#lib/notifications/center.svelte.ts';
	import { menuTransition } from '#lib/utils/menu-transition.ts';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type Props = {
		center: NotificationCenter;
		href: string;
	};

	let { center, href }: Props = $props();
	const panelId = $props.id();
	let isOpen = $state(false);
	let rootElement: HTMLDivElement;

	const label = $derived(
		center.unreadCount > 0 ? `Notifications, ${center.unreadCount} unread` : 'Notifications'
	);

	function toggle() {
		isOpen = !isOpen;
		if (isOpen) {
			void center.load();
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && isOpen) {
			event.preventDefault();
			isOpen = false;
			rootElement.querySelector<HTMLButtonElement>('button[aria-expanded]')?.focus();
		}
	}

	afterNavigate(() => {
		isOpen = false;
	});

	$effect(() => {
		if (!isOpen) {
			return;
		}

		// The path is read when the event starts: a clicked row can be redrawn before it bubbles up.
		function closeWhenOutside(event: PointerEvent | FocusEvent) {
			if (!event.composedPath().includes(rootElement)) {
				isOpen = false;
			}
		}

		document.addEventListener('pointerdown', closeWhenOutside);
		document.addEventListener('focusin', closeWhenOutside);

		return () => {
			document.removeEventListener('pointerdown', closeWhenOutside);
			document.removeEventListener('focusin', closeWhenOutside);
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

{#snippet badge()}
	{#if center.unreadCount > 0}
		<span class="badge" aria-hidden="true">{formatUnreadBadge(center.unreadCount)}</span>
	{/if}
{/snippet}

<div class="notifications" bind:this={rootElement}>
	<span class="wide">
		<IconButton
			{label}
			icon={notificationsOutlineRoundedIcon}
			variant="notification"
			aria-expanded={isOpen}
			aria-controls={panelId}
			onclick={toggle}
		/>
		{@render badge()}
	</span>
	<a class="compact" href={resolveHref(href)} aria-label={label}>
		<Icon icon={notificationsOutlineRoundedIcon} aria-hidden="true" />
		{@render badge()}
	</a>

	{#if isOpen}
		<section
			class="panel"
			id={panelId}
			aria-label="Notifications"
			in:menuTransition
			out:menuTransition
		>
			<header>
				<h2>Notifications</h2>
				{#if center.unreadCount > 0}
					<button
						class="mark-all"
						type="button"
						disabled={center.isBusy || center.isPreview}
						onclick={() => center.markAllRead()}>Mark all as read</button
					>
				{/if}
			</header>
			<NotificationList {center} />
		</section>
	{/if}
</div>

<style>
	.notifications {
		--musify-notifications-panel-width: 360px;
		--musify-notifications-panel-max-height: min(520px, 70dvh);
		--musify-notifications-badge-size: 16px;
		position: relative;
		z-index: 4;
		flex-shrink: 0;
	}

	.wide,
	.compact {
		position: relative;
		display: inline-flex;
	}

	.compact {
		display: none;
		align-items: center;
		justify-content: center;
		width: var(--musify-icon-button-size-notification);
		height: var(--musify-icon-button-size-notification);
		border-radius: var(--musify-radius-fully-rounded);
		color: var(--musify-color-icon-secondary);
	}

	.compact :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}

	.badge {
		position: absolute;
		top: var(--musify-spacing-extra-extra-small);
		right: var(--musify-spacing-extra-extra-small);
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: var(--musify-notifications-badge-size);
		height: var(--musify-notifications-badge-size);
		padding-inline: var(--musify-spacing-extra-extra-small);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-medium);
		pointer-events: none;
	}

	.panel {
		position: absolute;
		top: calc(100% + var(--musify-spacing-extra-small));
		right: 0;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: var(--musify-notifications-panel-width);
		max-height: var(--musify-notifications-panel-max-height);
		padding: var(--musify-spacing-extra-small);
		overflow-y: auto;
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-dropdown);
		box-shadow: none;
		color: var(--musify-color-text-primary);
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-small);
		padding: var(--musify-spacing-extra-extra-small) var(--musify-spacing-extra-small);
	}

	h2 {
		margin: 0;
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	.mark-all {
		padding: 0;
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

	.compact:focus-visible,
	.mark-all:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}

	/* Narrow headers open the full-screen page instead of the popover. */
	@container application (max-width: 1024px) {
		.wide,
		.panel {
			display: none;
		}

		.compact {
			display: inline-flex;
		}
	}
</style>
