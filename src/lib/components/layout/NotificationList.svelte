<script lang="ts">
	import Icon from '@iconify/svelte';
	import notificationsOutlineRoundedIcon from '@iconify-icons/material-symbols/notifications-outline-rounded';

	import Button from '#lib/components/ui/Button.svelte';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import { describeNotification, describeNotificationMeta } from '#lib/data/notifications';
	import type { NotificationCenter } from '#lib/notifications/center.svelte.ts';

	type Props = {
		center: NotificationCenter;
	};

	let { center }: Props = $props();

	// Ages are measured from the last time the list changed.
	const now = $derived(center.items.length > 0 ? Date.now() : 0);
	const isLoading = $derived(center.isBusy && !center.isLoaded);
	const isEmpty = $derived(center.isLoaded && center.items.length === 0 && !center.errorMessage);

	function initialsOf(name: string): string {
		return name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0] ?? '')
			.join('')
			.toUpperCase();
	}
</script>

{#if center.errorMessage}
	<p class="error" role="alert">{center.errorMessage}</p>
{/if}

{#if isLoading}
	<LoadingStatus label="Loading notifications" />
	<ul class="musify-skeleton" aria-hidden="true">
		{#each [0, 1, 2] as placeholder (placeholder)}
			<li>
				<span class="avatar" data-bone="shape"></span>
				<div class="content">
					<span class="text" data-bone="text">Someone invited you to a playlist</span>
					<span class="meta" data-bone="text">A few minutes ago</span>
				</div>
			</li>
		{/each}
	</ul>
{:else if isEmpty}
	<div class="state">
		<Icon icon={notificationsOutlineRoundedIcon} aria-hidden="true" />
		<p>No notifications yet.</p>
	</div>
{:else if center.items.length > 0}
	<ul aria-busy={center.isBusy}>
		{#each center.items as notification (notification.id)}
			{@const isUnread = notification.readAt === null}
			<li class:unread={isUnread}>
				<span class="avatar" aria-hidden="true">{initialsOf(notification.actorName)}</span>
				<div class="content">
					{#if isUnread}
						<button
							class="message"
							type="button"
							disabled={center.isBusy || center.isPreview}
							onclick={() => center.markRead(notification)}
						>
							<span class="text">{describeNotification(notification)}</span>
							<span class="meta">{describeNotificationMeta(notification, now)}</span>
							<span class="musify-visually-hidden">Unread. Mark as read</span>
						</button>
					{:else}
						<div class="message">
							<span class="text">{describeNotification(notification)}</span>
							<span class="meta">{describeNotificationMeta(notification, now)}</span>
						</div>
					{/if}
					{#if center.canDecide(notification)}
						<div class="actions">
							<Button
								label="Accept"
								size="medium"
								disabled={center.isBusy || center.isPreview}
								onclick={() => center.decide(notification, 'accept')}
							/>
							<Button
								label="Decline"
								variant="secondary"
								size="medium"
								surface="on-raised"
								disabled={center.isBusy || center.isPreview}
								onclick={() => center.decide(notification, 'reject')}
							/>
						</div>
					{/if}
				</div>
				{#if isUnread}
					<span class="dot" aria-hidden="true"></span>
				{/if}
			</li>
		{/each}
	</ul>
	{#if center.hasMore}
		<button
			class="load-more"
			type="button"
			disabled={center.isBusy}
			onclick={() => center.loadMore()}>Load more</button
		>
	{/if}
{/if}

<style>
	ul {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		--musify-notification-avatar-size: 32px;
		--musify-notification-dot-size: 8px;
		display: flex;
		align-items: flex-start;
		gap: var(--musify-spacing-small);
		padding: var(--musify-spacing-small);
		border-radius: var(--musify-radius-small);
	}

	li.unread {
		background: var(--musify-color-bg-raised);
	}

	.avatar {
		display: inline-flex;
		flex: 0 0 var(--musify-notification-avatar-size);
		align-items: center;
		justify-content: center;
		height: var(--musify-notification-avatar-size);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
	}

	.content {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}

	.message {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		overflow-wrap: anywhere;
	}

	button.message:not(:disabled) {
		cursor: pointer;
	}

	.text {
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}

	.meta {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--musify-spacing-extra-small);
	}

	.actions :global(button:disabled) {
		opacity: var(--musify-disabled-opacity-low);
		cursor: not-allowed;
	}

	.dot {
		flex: 0 0 var(--musify-notification-dot-size);
		height: var(--musify-notification-dot-size);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
	}

	.state {
		--musify-notification-state-icon-size: 24px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-small);
		padding-block: var(--musify-spacing-extra-large);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
	}

	.state :global(svg) {
		width: var(--musify-notification-state-icon-size);
		height: var(--musify-notification-state-icon-size);
	}

	p {
		margin: 0;
	}

	.error {
		padding: var(--musify-spacing-extra-small);
		color: var(--musify-color-status-error);
		font-size: var(--musify-font-size-small);
	}

	.load-more {
		align-self: center;
		padding: var(--musify-spacing-extra-small) var(--musify-spacing-medium);
		border: 0;
		background: transparent;
		color: var(--musify-color-accent-primary);
		font: inherit;
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		cursor: pointer;
	}
</style>
