<script lang="ts">
	type Props = {
		label: string;
		value?: string;
		placeholder?: string;
		isMultiline?: boolean;
		isRequired?: boolean;
	};

	let {
		label,
		value = $bindable(''),
		placeholder = '',
		isMultiline = false,
		isRequired = false
	}: Props = $props();
	const inputId = $props.id();
</script>

<div class="field">
	<label for={inputId}>{label}</label>
	{#if isMultiline}
		<textarea id={inputId} {placeholder} required={isRequired} rows="3" bind:value></textarea>
	{:else}
		<input id={inputId} type="text" {placeholder} required={isRequired} bind:value />
	{/if}
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	input,
	textarea {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: 0 var(--musify-spacing-medium);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}

	input {
		height: var(--musify-select-field-height-default);
	}

	textarea {
		padding-block: var(--musify-spacing-small);
		resize: none;
	}

	input::placeholder,
	textarea::placeholder {
		color: var(--musify-color-text-secondary);
		opacity: 1;
	}

	input:focus-visible,
	textarea:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
</style>
