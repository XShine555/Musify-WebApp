<script lang="ts">
	let {
		label,
		tone = 'ready',
		variant = 'default'
	}: {
		label: string;
		tone?: 'ready' | 'pending' | 'error' | 'processing';
		variant?: 'default' | 'plain';
	} = $props();
</script>

<span class="status" data-tone={tone} data-variant={variant}
	><span class="dot" aria-hidden="true"></span>{label}</span
>

<style>
	.status {
		--musify-status-badge-dot-size: 8px;
		--musify-status-badge-min-height-default: 32px;
		--musify-status-badge-padding-block-default: 6px;
		--musify-status-badge-padding-inline-default: 12px;
		--musify-status-badge-plain-min-height-default: 30px;

		--status-color: var(--musify-color-status-processed);
		--status-background: var(--musify-color-status-processed-background);
		display: inline-flex;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		width: max-content;
		max-width: 100%;
		min-height: var(--musify-status-badge-min-height-default);
		box-sizing: border-box;
		padding: var(--musify-status-badge-padding-block-default)
			var(--musify-status-badge-padding-inline-default);
		border-radius: var(--musify-radius-small);
		background: var(--status-background);
		color: var(--status-color);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		white-space: nowrap;
	}
	.status[data-tone='pending'] {
		--status-color: var(--musify-color-status-queued);
		--status-background: var(--musify-color-genre-amber-background);
	}
	.status[data-tone='error'] {
		--status-color: var(--musify-color-status-error);
		--status-background: var(--musify-color-genre-red-background);
	}
	.status[data-tone='processing'] {
		--status-color: var(--musify-color-genre-blue-text);
		--status-background: var(--musify-color-genre-blue-background);
	}
	.dot {
		width: var(--musify-status-badge-dot-size);
		height: var(--musify-status-badge-dot-size);
		flex: 0 0 var(--musify-status-badge-dot-size);
		border-radius: 50%;
		background: currentColor;
	}

	.status[data-variant='plain'] {
		min-height: var(
			--musify-status-badge-plain-min-height,
			var(--musify-status-badge-plain-min-height-default)
		);
		padding-block: var(
			--musify-status-badge-plain-padding-block,
			var(--musify-status-badge-padding-block-default)
		);
		padding-inline: var(
			--musify-status-badge-plain-padding-inline,
			var(--musify-status-badge-padding-inline-default)
		);
		background: transparent;
	}
</style>
