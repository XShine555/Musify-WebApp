<script lang="ts">
	import AlertModal from '#lib/components/ui/AlertModal.svelte';

	type Props = {
		isRetrying: boolean;
		onDismiss: () => void;
		onRetry: () => void;
	};

	let { isRetrying, onDismiss, onRetry }: Props = $props();
</script>

<AlertModal
	title="Something went wrong"
	description="We couldn't complete that action. Please try again."
	dismissLabel="Dismiss"
	confirmLabel="Try again"
	isBusy={isRetrying}
	{onDismiss}
	onConfirm={onRetry}
/>
