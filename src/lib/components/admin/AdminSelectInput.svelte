<script lang="ts">
	import SelectField from '#lib/components/ui/SelectField.svelte';

	type Option = {
		value: string;
		label: string;
	};

	type Props = {
		label: string;
		options: readonly Option[];
		value?: string;
	};

	let { label, options, value = $bindable('') }: Props = $props();
</script>

<div class="field">
	<span class="label" aria-hidden="true">{label}</span>
	<SelectField {label} bind:value>
		{#each options as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</SelectField>
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
