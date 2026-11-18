<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import { goto } from '$app/navigation';

	import Button from '#lib/components/ui/Button.svelte';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type Props = {
		title: string;
		description: string;
		icon: IconifyIcon;
		actionLabel: string;
		actionHref?: string;
		onAction?: () => void;
		actionSize?: 'default' | 'small' | 'medium' | 'large' | 'compact';
		centered?: boolean;
		contentSized?: boolean;
		badgeTone?: 'surface' | 'raised' | 'on-raised' | 'elevated';
	};

	let {
		title,
		description,
		icon,
		actionLabel,
		actionHref,
		onAction,
		actionSize = 'default',
		centered = false,
		contentSized = false,
		badgeTone = 'surface'
	}: Props = $props();
</script>

<section class="empty-state" class:centered class:content-sized={contentSized} aria-label={title}>
	<span
		class="icon-badge"
		class:raised={badgeTone === 'raised'}
		class:on-raised={badgeTone === 'on-raised'}
		class:elevated={badgeTone === 'elevated'}
		aria-hidden="true"
	>
		<Icon {icon} aria-hidden="true" />
	</span>
	<h2>{title}</h2>
	<p>{description}</p>
	<Button
		label={actionLabel}
		size={actionSize}
		style="--musify-button-min-height: var(--musify-empty-state-action-min-height); --musify-button-height: var(--musify-empty-state-action-height)"
		onclick={() => {
			if (onAction) {
				onAction();
			} else if (actionHref) {
				void goto(resolveHref(actionHref));
			}
		}}
	/>
</section>

<style>
	.empty-state {
		--musify-empty-state-height-default: 480px;
		--musify-empty-state-gap-default: 20px;
		--musify-empty-state-icon-badge-size: 56px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		gap: var(--musify-empty-state-gap, var(--musify-empty-state-gap-default));
		width: 100%;
		height: var(--musify-empty-state-height, var(--musify-empty-state-height-default));
		min-height: var(--musify-empty-state-min-height, auto);
		padding-block: var(
			--musify-empty-state-padding-block,
			var(--musify-empty-state-padding, var(--musify-spacing-extra-extra-large))
		);
		padding-inline: var(
			--musify-empty-state-padding-inline,
			var(--musify-empty-state-padding, var(--musify-spacing-extra-extra-large))
		);
		border-radius: var(--musify-radius-extra-large);
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		text-align: center;
	}
	.empty-state.centered {
		justify-content: var(--musify-empty-state-justify-content, center);
	}

	.empty-state:not(.centered) {
		justify-content: var(--musify-empty-state-justify-content, flex-start);
	}
	.empty-state.content-sized {
		height: var(--musify-empty-state-height, auto);
		padding-block: var(
			--musify-empty-state-padding-block,
			var(--musify-empty-state-padding, var(--musify-spacing-large))
		);
		padding-inline: var(
			--musify-empty-state-padding-inline,
			var(--musify-empty-state-padding, var(--musify-spacing-large))
		);
	}

	.icon-badge {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-empty-state-icon-badge-size);
		align-items: center;
		justify-content: center;
		width: var(--musify-empty-state-icon-badge-size);
		height: var(--musify-empty-state-icon-badge-size);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-icon-secondary);
	}
	.icon-badge.raised {
		background: var(--musify-color-bg-raised);
	}
	.icon-badge.on-raised {
		background: var(--musify-color-bg-on-raised);
	}
	.icon-badge.elevated {
		background: var(--musify-color-bg-elevated);
	}
	.icon-badge :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	:global([data-theme='light']) .icon-badge.raised {
		background: var(--musify-color-bg-elevated);
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		font-size: var(--musify-empty-state-title-font-size, var(--musify-font-size-heading-medium));
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-metric);
		text-wrap: var(--musify-empty-state-description-text-wrap, initial);
	}
</style>
