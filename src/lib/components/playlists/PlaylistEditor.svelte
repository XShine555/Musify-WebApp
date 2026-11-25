<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';

	import Button from '#lib/components/ui/Button.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { describePlaylistCover, validatePlaylistMetadata } from '#lib/data/playlists';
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
						placeholder="Enter the playlist name…"
						disabled={busy}
					/></label
				>
				<label
					><span>DESCRIPTION</span><textarea
						bind:value={description}
						maxlength="256"
						placeholder="Tell us about this playlist…"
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
			<Button
				label="Cancel"
				size="medium"
				variant="secondary"
				disabled={busy}
				style="--musify-button-flex: var(--musify-playlist-editor-cancel-flex, 0 1 auto)"
				onclick={onClose}
			/>
			<Button
				label={original ? 'Save changes' : 'Create playlist'}
				size="medium"
				type="submit"
				disabled={busy || isUncertain || isIllustrative}
				style="--musify-button-flex: var(--musify-playlist-editor-submit-flex, 0 1 auto)"
			/>
		</footer>
	</form>
</dialog>

<style>
	* {
		box-sizing: border-box;
	}
	dialog {
		--musify-playlist-editor-dialog-width: 840px;
		--musify-playlist-editor-dialog-height: 520px;
		--musify-playlist-editor-cover-size: 240px;
		--musify-playlist-editor-cover-radius: 14px;
		--musify-playlist-editor-section-offset: 28px;
		--musify-playlist-editor-input-radius: 10px;
		--musify-playlist-editor-input-height: 44px;
		--musify-playlist-editor-description-height: 124px;
		--musify-playlist-editor-switch-width: 44px;
		--musify-playlist-editor-switch-height: 24px;
		--musify-playlist-editor-switch-padding: 3px;
		--musify-playlist-editor-switch-thumb-size: 18px;
		--musify-playlist-editor-switch-top-offset: 7px;
		--musify-playlist-editor-visibility-description-offset: 3px;

		width: min(
			var(--musify-playlist-editor-dialog-width),
			calc(100vw - var(--musify-spacing-extra-extra-large))
		);
		height: min(
			var(--musify-playlist-editor-dialog-height),
			calc(100dvh - var(--musify-spacing-extra-extra-large))
		);
		max-width: calc(100vw - var(--musify-spacing-extra-extra-large));
		max-height: calc(100dvh - var(--musify-spacing-extra-extra-large));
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
		animation: var(--musify-motion-fade-in);
	}
	:global(dialog[open]) {
		animation: var(--musify-motion-modal-in);
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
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
	.content {
		display: grid;
		grid-template-columns: var(--musify-playlist-editor-cover-size) minmax(0, 1fr);
		gap: var(--musify-spacing-large);
		margin-top: var(--musify-playlist-editor-section-offset);
	}
	.cover-picker {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
		width: var(--musify-playlist-editor-cover-size);
		height: var(--musify-playlist-editor-cover-size);
		overflow: hidden;
		border-radius: var(--musify-playlist-editor-cover-radius);
		background: var(--musify-color-bg-raised);
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-medium);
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
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}
	input,
	textarea {
		width: 100%;
		border: 0;
		border-radius: var(--musify-playlist-editor-input-radius);
		padding: var(--musify-spacing-small) var(--musify-spacing-medium);
		font: inherit;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		color: var(--musify-color-text-primary);
		background: var(--musify-color-bg-raised);
	}
	input {
		height: var(--musify-playlist-editor-input-height);
	}
	textarea {
		height: var(--musify-playlist-editor-description-height);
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
		margin-top: var(--musify-playlist-editor-section-offset);
	}
	.visibility-label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
	}
	.visibility-label + p {
		margin-top: var(--musify-playlist-editor-visibility-description-offset);
	}
	.switch {
		display: flex;
		width: var(--musify-playlist-editor-switch-width);
		height: var(--musify-playlist-editor-switch-height);
		padding: var(--musify-playlist-editor-switch-padding);
		margin-top: var(--musify-playlist-editor-switch-top-offset);
		border-radius: var(--musify-radius-medium);
		flex-shrink: 0;
		background: var(--musify-color-border-subtle);
	}
	.switch span {
		width: var(--musify-playlist-editor-switch-thumb-size);
		height: var(--musify-playlist-editor-switch-thumb-size);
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
		padding-right: var(--musify-spacing-minimal);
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
			--musify-playlist-editor-mobile-dialog-width: 480px;
			--musify-playlist-editor-mobile-dialog-height: 720px;
			--musify-playlist-editor-cover-size: 120px;
			--musify-playlist-editor-cover-radius: var(--musify-radius-medium);
			--musify-playlist-editor-input-height: 48px;
			--musify-playlist-editor-description-height: 84px;

			box-sizing: border-box;
			display: flex;
			flex-direction: column;
			width: min(
				var(--musify-playlist-editor-mobile-dialog-width),
				calc(100vw - var(--musify-spacing-extra-large))
			);
			height: min(
				var(--musify-playlist-editor-mobile-dialog-height),
				calc(100dvh - var(--musify-spacing-extra-large))
			);
			max-width: calc(100vw - var(--musify-spacing-extra-large));
			max-height: calc(100dvh - var(--musify-spacing-extra-large));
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
			width: var(--musify-playlist-editor-cover-size);
			height: var(--musify-playlist-editor-cover-size);
			border-radius: var(--musify-playlist-editor-cover-radius);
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
			height: var(--musify-playlist-editor-input-height);
			padding: var(--musify-spacing-small) var(--musify-spacing-medium);
		}
		textarea {
			height: var(--musify-playlist-editor-description-height);
			padding: var(--musify-spacing-medium);
		}
		.visibility {
			display: grid;
			flex: 0 0 auto;
			grid-template-columns: var(--musify-playlist-editor-switch-width) minmax(0, 1fr);
			grid-template-rows:
				var(--musify-playlist-editor-switch-height)
				var(--musify-line-height-large);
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
			--musify-playlist-editor-footer-button-height: 48px;
			--musify-button-min-height: var(--musify-playlist-editor-footer-button-height);
			--musify-button-height: var(--musify-playlist-editor-footer-button-height);
			--musify-button-min-width: 0px;
			--musify-button-padding-inline: var(--musify-spacing-small);
			--musify-playlist-editor-cancel-flex: 1 1 0;
			--musify-playlist-editor-submit-flex: 1;

			gap: var(--musify-spacing-extra-small);
			flex: 0 0 auto;
			margin-top: auto;
			padding-top: var(--musify-spacing-small);
			padding-right: 0;
		}
	}
</style>
