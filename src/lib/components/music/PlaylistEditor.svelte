<script lang="ts">
	import Icon from '@iconify/svelte';
	import { onMount, tick, untrack } from 'svelte';

	import Button from '#lib/components/ui/Button.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';
	import {
		describePlaylistCover,
		validateDescriptionChange,
		validatePlaylistMetadata
	} from '#lib/data/playlists';
	import type { Playlist, PlaylistDraft } from '#lib/data/playlists';
	import { PlaylistSaveError } from '#lib/playlists/save.ts';

	type Props = {
		original?: Playlist;
		isIllustrative: boolean;
		onSave: (draft: PlaylistDraft, signal: AbortSignal) => Promise<void>;
		onClose: () => void;
		onBusy: (busy: boolean) => void;
	};
	let { original, isIllustrative, onSave, onClose, onBusy }: Props = $props();

	let name = $state(untrack(() => original?.name ?? ''));
	let description = $state(untrack(() => original?.description ?? ''));
	let isPublic = $state(untrack(() => original?.visibility === 'Public'));
	let cover = $state<File | null>(null);
	let coverPreview = $state<string | undefined>();
	let busy = $state(false);
	let isUncertain = $state(false);
	let saveErrorMessage = $state('');
	let dialog: HTMLDialogElement;
	let coverInput: HTMLInputElement;

	const abortController = new AbortController();
	const heading = $derived(original ? 'Edit playlist' : 'Create playlist');
	const coverSrc = $derived(coverPreview ?? original?.coverSrc);

	onMount(() => {
		const trigger = document.activeElement;
		dialog.showModal();

		return () => {
			abortController.abort();
			dialog.close();
			onBusy(false);

			void tick().then(() => {
				if (trigger instanceof HTMLElement && trigger.isConnected) {
					trigger.focus();
				}
			});
		};
	});

	$effect(() => {
		if (!cover) {
			coverPreview = undefined;
			return;
		}
		const objectUrl = URL.createObjectURL(cover);
		coverPreview = objectUrl;

		return () => URL.revokeObjectURL(objectUrl);
	});

	function chooseCover(event: Event) {
		const selected = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!selected) {
			return;
		}
		try {
			describePlaylistCover(selected);
			cover = selected;
		} catch (failure) {
			window.alert(failure instanceof Error ? failure.message : 'Invalid playlist cover.');
		}
		coverInput.value = '';
	}

	async function saveChanges(event: SubmitEvent) {
		event.preventDefault();
		if (busy || isUncertain || isIllustrative) {
			return;
		}

		saveErrorMessage = '';

		try {
			validatePlaylistMetadata(name, description);
			if (original) {
				validateDescriptionChange(description, original);
			}
			busy = true;
			onBusy(true);
			await onSave(
				{ name, description, visibility: isPublic ? 'Public' : 'Private', cover },
				abortController.signal
			);
		} catch (failure) {
			if (abortController.signal.aborted) {
				return;
			}
			isUncertain = failure instanceof PlaylistSaveError && failure.isUncertain;
			saveErrorMessage =
				failure instanceof Error ? failure.message : 'The playlist could not be saved.';
		} finally {
			busy = false;
			onBusy(false);
		}
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="playlist-editor-heading"
	oncancel={(event) => {
		if (busy) {
			event.preventDefault();
		} else {
			onClose();
		}
	}}
>
	<form
		onsubmit={saveChanges}
		oninput={() => {
			saveErrorMessage = '';
		}}
	>
		<header>
			<h2 id="playlist-editor-heading">{heading}</h2>
			<p>Add a cover and your playlist details.</p>
			<button
				class="close"
				type="button"
				aria-label="Close playlist editor"
				disabled={busy}
				onclick={onClose}><Icon icon={closeIcon} width="24" height="24" /></button
			>
		</header>

		<div class="content">
			<input
				bind:this={coverInput}
				type="file"
				accept=".jpg,.jpeg,.png"
				aria-label="Choose playlist cover"
				hidden
				onchange={chooseCover}
			/>
			<button
				class="cover-picker"
				type="button"
				aria-label="Add playlist cover"
				disabled={busy}
				onclick={() => coverInput.click()}
			>
				{#if coverSrc}<CoverImage src={coverSrc} type="playlist" />{:else}
					<span>Add cover</span>
					<span class="cover-hint"
						><span class="desktop-cover-hint">JPG or PNG - Up to 10 MB</span><span
							class="mobile-cover-hint">JPG/PNG · 10 MB max</span
						></span
					>
				{/if}
			</button>
			<div class="fields">
				<label
					><span>PLAYLIST NAME</span><input
						bind:value={name}
						required
						maxlength="50"
						placeholder="Enter the playlist name"
						disabled={busy}
					/></label
				>
				<label
					><span>DESCRIPTION</span><textarea
						bind:value={description}
						maxlength="256"
						placeholder="Tell us about this playlist..."
						disabled={busy}></textarea></label
				>
			</div>
		</div>

		<div class="visibility">
			<button
				class="switch"
				class:public={isPublic}
				type="button"
				role="switch"
				aria-label="Public playlist"
				aria-checked={isPublic}
				disabled={busy}
				onclick={() => {
					isPublic = !isPublic;
				}}><span></span></button
			>
			<div>
				<p class="visibility-label">Public playlist</p>
				<p>Public playlists are visible to everyone.</p>
			</div>
		</div>

		<footer>
			{#if saveErrorMessage}
				<p class="save-message error" role="alert">{saveErrorMessage}</p>
			{/if}
			<Button label="Cancel" size="medium" variant="secondary" disabled={busy} onclick={onClose} />
			<Button
				label={original ? 'Save changes' : 'Create playlist'}
				size="medium"
				type="submit"
				disabled={busy || isUncertain || isIllustrative}
			/>
		</footer>
	</form>
</dialog>

<style>
	* {
		box-sizing: border-box;
	}
	dialog {
		width: min(840px, calc(100vw - 48px));
		height: min(520px, calc(100dvh - 48px));
		max-width: calc(100vw - 48px);
		max-height: calc(100dvh - 48px);
		padding: var(--musify-spacing-large) var(--musify-spacing-extra-large);
		border: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-primary);
		font: inherit;
	}
	:global(dialog::backdrop) {
		background: var(--musify-modal-backdrop);
		backdrop-filter: blur(3px);
	}
	header {
		position: relative;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}
	p {
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		color: var(--musify-color-text-secondary);
	}
	header p {
		margin-top: var(--musify-spacing-extra-small);
	}
	button {
		border: 0;
		padding: 0;
		font: inherit;
		color: inherit;
		background: transparent;
	}
	.close {
		position: absolute;
		right: 0;
		top: -2px;
		display: grid;
		place-items: center;
		color: var(--musify-color-text-secondary);
	}
	.content {
		display: grid;
		grid-template-columns: 240px minmax(0, 1fr);
		gap: var(--musify-spacing-large);
		margin-top: 28px;
	}
	.cover-picker {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
		width: 240px;
		height: 240px;
		overflow: hidden;
		border-radius: 14px;
		background: var(--musify-color-bg-raised);
		font-size: var(--musify-font-size-medium);
		font-weight: 500;
		line-height: var(--musify-line-height-metric);
	}
	.cover-hint {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		font-weight: 400;
		line-height: var(--musify-line-height-large);
	}
	.mobile-cover-hint {
		display: none;
	}
	.fields {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-large);
	}
	label {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
	}
	label > span {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: 500;
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}
	input,
	textarea {
		width: 100%;
		border: 0;
		border-radius: 10px;
		padding: var(--musify-spacing-small) var(--musify-spacing-medium);
		font: inherit;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		color: var(--musify-color-text-primary);
		background: var(--musify-color-bg-raised);
	}
	input {
		height: 44px;
	}
	textarea {
		height: 124px;
		resize: none;
	}
	input::placeholder,
	textarea::placeholder {
		color: var(--musify-color-text-secondary);
		opacity: 1;
	}
	.visibility {
		display: flex;
		align-items: flex-start;
		gap: var(--musify-spacing-small);
		margin-top: 28px;
	}
	.visibility-label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
	}
	.visibility-label + p {
		margin-top: 3px;
	}
	.switch {
		display: flex;
		width: 44px;
		height: 24px;
		padding: 3px;
		margin-top: 7px;
		border-radius: 12px;
		flex-shrink: 0;
		background: var(--musify-color-border-subtle);
	}
	.switch span {
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--musify-color-text-primary);
	}
	.switch.public {
		justify-content: flex-end;
		background: var(--musify-color-accent-primary);
	}
	.switch.public span {
		background: var(--musify-color-bg-base);
	}
	:global([data-theme='light']) .switch:not(.public) span {
		background: var(--musify-white);
	}
	footer {
		display: flex;
		justify-content: flex-end;
		gap: var(--musify-spacing-medium);
		margin-top: 37px;
		padding-right: 2px;
	}
	.save-message {
		flex: 1;
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-large);
	}
	.save-message.error {
		color: var(--musify-color-status-error);
	}

	@media (max-width: 1024px), (max-height: 568px) {
		dialog {
			box-sizing: border-box;
			display: flex;
			flex-direction: column;
			width: min(480px, calc(100vw - 32px));
			height: min(720px, calc(100dvh - 32px));
			max-width: calc(100vw - 32px);
			max-height: calc(100dvh - 32px);
			padding: var(--musify-spacing-large);
		}
		form {
			display: flex;
			flex: 1 1 auto;
			flex-direction: column;
			min-height: 0;
		}
		header {
			flex: 0 0 auto;
		}
		header p {
			margin-top: var(--musify-spacing-small);
		}
		.content {
			display: flex;
			flex: 0 1 auto;
			flex-direction: column;
			min-height: 0;
			overflow-y: auto;
			gap: var(--musify-spacing-medium);
			margin-top: var(--musify-spacing-small);
		}
		.cover-picker {
			align-self: center;
			width: 120px;
			height: 120px;
			border-radius: var(--musify-radius-medium);
		}
		.cover-hint {
			font-size: var(--musify-font-size-caption);
			line-height: var(--musify-line-height-medium);
		}
		.desktop-cover-hint {
			display: none;
		}
		.mobile-cover-hint {
			display: inline;
		}
		.fields {
			gap: var(--musify-spacing-medium);
		}
		label {
			gap: var(--musify-spacing-extra-small);
		}
		input {
			height: 48px;
			padding: var(--musify-spacing-small) var(--musify-spacing-medium);
		}
		textarea {
			height: 84px;
			padding: var(--musify-spacing-medium);
		}
		.visibility {
			display: grid;
			flex: 0 0 auto;
			grid-template-columns: 44px minmax(0, 1fr);
			grid-template-rows: 24px 20px;
			align-items: center;
			column-gap: var(--musify-spacing-small);
			row-gap: var(--musify-spacing-large);
			margin-top: var(--musify-spacing-large);
		}
		.visibility > div {
			display: contents;
		}
		.visibility-label {
			grid-column: 2;
			grid-row: 1;
		}
		.visibility-label + p {
			grid-column: 1 / -1;
			grid-row: 2;
			margin-top: 0;
		}
		.switch {
			grid-column: 1;
			grid-row: 1;
			margin-top: 0;
		}
		footer {
			gap: var(--musify-spacing-extra-small);
			flex: 0 0 auto;
			margin-top: auto;
			padding-top: var(--musify-spacing-small);
			padding-right: 0;
		}
		footer :global(button) {
			min-height: 48px;
			height: 48px;
			min-width: 0;
			padding-right: var(--musify-spacing-small);
			padding-left: var(--musify-spacing-small);
		}
		footer :global(button[data-variant='secondary']) {
			flex: 1 1 0;
		}
		footer :global(button[type='submit']) {
			flex: 1;
		}
	}
</style>
