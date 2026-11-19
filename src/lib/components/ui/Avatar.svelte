<script lang="ts">
	type Props = {
		initials: string;
	};

	let { initials }: Props = $props();
</script>

<span>{initials}</span>

<style>
	span {
		box-sizing: border-box;
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		width: var(--musify-avatar-size-default);
		height: var(--musify-avatar-size-default);
		padding: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
		letter-spacing: var(--musify-letter-spacing-normal);
	}
</style>
