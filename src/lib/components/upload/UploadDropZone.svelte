<script lang="ts">
	import Icon from '@iconify/svelte';
	import uploadIcon from '@iconify-icons/ant-design/cloud-upload-outlined';

	import Button from '#lib/components/ui/Button.svelte';

	let { onChoose, onFiles }: { onChoose: () => void; onFiles: (files: File[]) => void } = $props();

	function acceptDrop(event: DragEvent) {
		event.preventDefault();
		if (event.dataTransfer) {
			onFiles(Array.from(event.dataTransfer.files));
		}
	}
</script>

<section aria-labelledby="upload-files-heading">
	<div class="heading">
		<h2 id="upload-files-heading">Add your files</h2>
		<p>Drag one or more songs here. You can then review their details.</p>
	</div>

	<div
		class="drop-zone"
		role="group"
		aria-label="Audio files"
		ondragover={(event) => event.preventDefault()}
		ondrop={acceptDrop}
	>
		<div class="instructions">
			<Icon class="upload-icon" icon={uploadIcon} aria-hidden="true" />
			<h3>Drag your songs here</h3>
			<p>MP3, WAV or FLAC - Multiple selection</p>
			<Button
				label="Choose files"
				variant="secondary"
				size="medium"
				surface="elevated"
				onclick={onChoose}
			/>
		</div>
	</div>
</section>

<style>
	* {
		box-sizing: border-box;
	}

	section {
		--musify-upload-drop-zone-min-height: 442px;
		--musify-upload-drop-area-min-height: 314px;
		--musify-upload-drop-area-radius: 10px;
		--musify-upload-instructions-width: 227px;
		--musify-upload-icon-size: 24px;

		display: flex;
		flex-direction: column;
		flex: 1;
		gap: var(--musify-spacing-large);
		min-height: var(--musify-upload-drop-zone-min-height);
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}
	.heading {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
	}
	h2,
	h3,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
	}
	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.drop-zone {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		min-height: var(--musify-upload-drop-area-min-height);
		padding: var(--musify-spacing-quintuple-extra-large) var(--musify-spacing-large);
		border-radius: var(--musify-upload-drop-area-radius);
		background: var(--musify-color-bg-raised);
	}
	:global(.upload-icon) {
		width: var(--musify-upload-icon-size);
		height: var(--musify-upload-icon-size);
	}
	.instructions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-compact);
		width: var(--musify-upload-instructions-width);
		color: var(--musify-color-icon-secondary);
	}
	h3 {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-small);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-metric);
		white-space: nowrap;
	}
	.instructions p {
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		white-space: nowrap;
	}
</style>
