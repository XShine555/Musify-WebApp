<script lang="ts">
	import type { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import AlertModal from '#lib/components/ui/AlertModal.svelte';

	let { action }: { action: AdminAction } = $props();
</script>

{#if action.hasFailed}
	<AlertModal
		title="Something went wrong"
		description="We couldn't complete that action. Please try again."
		dismissLabel="Dismiss"
		confirmLabel="Try again"
		isBusy={action.isBusy}
		onDismiss={() => action.dismissFailure()}
		onConfirm={() => void action.retry()}
	/>
{/if}
