<script lang="ts">
	import type { Snippet } from 'svelte';

	import type { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import AdminFailureModal from '#lib/components/admin/AdminFailureModal.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import EditDialog from '#lib/components/ui/EditDialog.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';

	type Props = {
		title: string;
		reasonPlaceholder: string;
		/** Whether every field the change needs is filled in and loaded. */
		isComplete: boolean;
		/** Runs the save; the editor reads it to disable its fields meanwhile. */
		action: AdminAction;
		/** Reads the fields once and returns the save, which the failure modal can run again. */
		prepareSave: (reason: string) => () => Promise<void>;
		onClose: () => void;
		children: Snippet;
	};

	let { title, reasonPlaceholder, isComplete, action, prepareSave, onClose, children }: Props =
		$props();

	let reason = $state('');

	const canSave = $derived(isComplete && !action.isBusy && reason.trim() !== '');

	function save() {
		if (!canSave) {
			return;
		}

		const saveChange = prepareSave(reason.trim());

		void action.run(async () => {
			await saveChange();
			onClose();
		});
	}
</script>

<EditDialog {title} isBusy={action.isBusy} {onClose} onSubmit={save}>
	{@render children()}
	<TextField
		label="Reason for change"
		placeholder={reasonPlaceholder}
		isMultiline
		isRequired
		isDisabled={action.isBusy}
		bind:value={reason}
	/>
	<p class="hint">The reason is required and recorded in the activity log.</p>

	{#snippet actions()}
		<Button
			label={action.isBusy ? 'Saving…' : 'Save changes'}
			size="medium"
			type="submit"
			disabled={!canSave}
		/>
	{/snippet}
</EditDialog>

<AdminFailureModal {action} />

<style>
	.hint {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
