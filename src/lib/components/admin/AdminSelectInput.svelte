<script lang="ts">
	import Dropdown from '#lib/components/ui/Dropdown.svelte';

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
	<Dropdown {label} {options} bind:value />
</div>

<style>
	.field {
		--musify-control-background: var(--musify-color-bg-raised);
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	.field :global(.trigger) {
		color: var(--musify-color-text-primary);
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
