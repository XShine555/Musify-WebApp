<script lang="ts">
	import { invalidateAll } from '$app/navigation';

	import Button from '#lib/components/ui/Button.svelte';

	/** Trying again reloads the data of the current page. */
	let { message }: { message: string } = $props();
</script>

<div class="load-error" role="alert">
	<p>{message}</p>
	<Button label="Try again" onclick={() => void invalidateAll()} />
</div>

<style>
	.load-error {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-medium);
		padding: var(--musify-spacing-extra-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-secondary);
		text-align: center;
	}

	p {
		margin: 0;
	}
</style>
