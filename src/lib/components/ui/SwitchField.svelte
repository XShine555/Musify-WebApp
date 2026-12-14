<script lang="ts">
	type Props = {
		label: string;
		description?: string;
		checked?: boolean;
		isDisabled?: boolean;
	};

	let { label, description = '', checked = $bindable(false), isDisabled = false }: Props = $props();
	const fieldId = $props.id();
	const switchId = `${fieldId}-switch`;
	const labelId = `${fieldId}-label`;
	const descriptionId = `${fieldId}-description`;
</script>

<div class="field">
	<button
		id={switchId}
		class="switch"
		class:on={checked}
		type="button"
		role="switch"
		aria-labelledby={labelId}
		aria-describedby={description ? descriptionId : undefined}
		aria-checked={checked}
		disabled={isDisabled}
		onclick={() => {
			checked = !checked;
		}}><span></span></button
	>
	<div class="text">
		<label class="label" id={labelId} for={switchId}>{label}</label>
		{#if description}
			<p class="description" id={descriptionId}>{description}</p>
		{/if}
	</div>
</div>

<style>
	.field {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}

	.switch {
		display: flex;
		flex-shrink: 0;
		width: var(--musify-switch-width);
		height: var(--musify-switch-height);
		padding: var(--musify-switch-padding);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-border-subtle);
		cursor: pointer;
	}

	.switch span {
		width: var(--musify-switch-thumb-size);
		height: var(--musify-switch-thumb-size);
		border-radius: 50%;
		background: var(--musify-color-text-primary);
	}

	.switch.on {
		background: var(--musify-color-accent-primary);
	}

	.switch.on span {
		background: var(--musify-color-bg-base);
		transform: translateX(
			calc(
				var(--musify-switch-width) - 2 * var(--musify-switch-padding) -
					var(--musify-switch-thumb-size)
			)
		);
	}

	@media (prefers-reduced-motion: no-preference) {
		.switch {
			transition: background-color var(--musify-motion-duration-base)
				var(--musify-motion-ease-standard);
		}

		.switch span {
			transition:
				transform var(--musify-motion-duration-base) var(--musify-motion-ease-out),
				background-color var(--musify-motion-duration-base) var(--musify-motion-ease-standard);
		}
	}

	.switch:disabled {
		opacity: var(--musify-disabled-opacity);
		cursor: not-allowed;
	}

	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	p,
	.label {
		margin: 0;
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
	}

	.description {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
</style>
