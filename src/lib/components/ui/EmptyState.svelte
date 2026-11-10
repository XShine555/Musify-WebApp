<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import { goto } from '$app/navigation';

	import Button from '#lib/components/ui/Button.svelte';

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
		<Icon {icon} width={24} height={24} />
	</span>
	<h2>{title}</h2>
	<p>{description}</p>
	<Button
		label={actionLabel}
		size={actionSize}
		onclick={() => {
			if (onAction) onAction();
			else if (actionHref) void goto(actionHref);
		}}
	/>
</section>

<style>
	.empty-state {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		gap: 20px;
		width: 100%;
		height: 480px;
		padding: var(--musify-spacing-extra-extra-large);
		border-radius: var(--musify-radius-extra-large);
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		text-align: center;
	}
	.empty-state.centered {
		justify-content: center;
	}
	.empty-state.content-sized {
		height: auto;
		padding: var(--musify-spacing-large);
	}

	.icon-badge {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 56px;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 56px;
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
	:global([data-theme='light']) .icon-badge.raised {
		background: var(--musify-color-bg-elevated);
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		font-weight: 400;
		line-height: var(--musify-line-height-metric);
	}
</style>
