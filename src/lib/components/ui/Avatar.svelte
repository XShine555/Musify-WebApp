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
		width: 42px;
		height: 42px;
		padding: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-label);
		font-weight: 500;
		line-height: var(--musify-line-height-heading-small);
		letter-spacing: var(--musify-letter-spacing-normal);
	}
</style>
