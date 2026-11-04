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
		--status-color: var(--musify-color-status-processed);
		--status-background: var(--musify-color-status-processed-background);
		display: inline-flex;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		width: max-content;
		max-width: 100%;
		min-height: 32px;
		box-sizing: border-box;
		padding: 6px 12px;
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
		width: 8px;
		height: 8px;
		flex: 0 0 8px;
		border-radius: 50%;
		background: currentColor;
	}

	.status[data-variant='plain'] {
		min-height: 30px;
		background: transparent;
	}
</style>
