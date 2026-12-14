<script lang="ts">
	import { invalidateAll } from '$app/navigation';

	import Button from '#lib/components/ui/Button.svelte';

	type Props = {
		message: string;
		/** Defaults to reloading the data of the current page. */
		onRetry?: () => void;
	};

	let { message, onRetry = reloadPageData }: Props = $props();

	function reloadPageData() {
		void invalidateAll();
	}
</script>

<div class="load-error" role="alert">
	<p>{message}</p>
	<Button label="Try again" onclick={onRetry} />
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
