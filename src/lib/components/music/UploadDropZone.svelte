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
			<Icon icon={uploadIcon} width="24" height="24" stroke-width="1.8" aria-hidden="true" />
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
		display: flex;
		flex-direction: column;
		flex: 1;
		gap: var(--musify-spacing-large);
		min-height: 442px;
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
		font-weight: 600;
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
		min-height: 314px;
		padding: var(--musify-spacing-quintuple-extra-large) var(--musify-spacing-large);
		border-radius: 10px;
		background: var(--musify-color-bg-raised);
	}
	.instructions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-compact);
		width: 227px;
		color: var(--musify-color-icon-secondary);
	}
	h3 {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-small);
		font-weight: 600;
		line-height: var(--musify-line-height-metric);
		white-space: nowrap;
	}
	.instructions p {
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		white-space: nowrap;
	}
</style>
