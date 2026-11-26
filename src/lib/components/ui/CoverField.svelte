<script lang="ts">
	import CoverImage from '#lib/components/ui/CoverImage.svelte';

	type Props = {
		label: string;
		src: string | null | undefined;
		accept: string;
		isDisabled?: boolean;
		onSelect: (file: File) => void;
	};

	let { label, src, accept, isDisabled = false, onSelect }: Props = $props();
	let fileInput: HTMLInputElement;
	const labelId = $props.id();

	function handleChange(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		if (file) {
			onSelect(file);
		}
	}
</script>

<div class="field" role="group" aria-labelledby={labelId}>
	<span class="label" id={labelId}>{label}</span>
	<input bind:this={fileInput} type="file" {accept} hidden onchange={handleChange} />
	<button
		type="button"
		class="cover"
		aria-label={src ? 'Change cover' : 'Add cover'}
		disabled={isDisabled}
		onclick={() => fileInput.click()}
	>
		{#if src}<CoverImage {src} />{:else}<span>Add cover</span>{/if}
	</button>
</div>

<style>
	.field {
		--musify-cover-field-size: 120px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	.cover {
		display: grid;
		place-items: center;
		width: var(--musify-cover-field-size);
		height: var(--musify-cover-field-size);
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-secondary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		cursor: pointer;
	}

	.cover:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.cover:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
</style>
