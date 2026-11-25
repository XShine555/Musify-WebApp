<script lang="ts">
	type Props = {
		label: string;
		description?: string;
		checked?: boolean;
	};

	let { label, description = '', checked = $bindable(false) }: Props = $props();
</script>

<div class="field">
	<button
		class="switch"
		class:on={checked}
		type="button"
		role="switch"
		aria-label={label}
		aria-checked={checked}
		onclick={() => {
			checked = !checked;
		}}><span></span></button
	>
	<div class="text">
		<p class="label">{label}</p>
		{#if description}
			<p class="description">{description}</p>
		{/if}
	</div>
</div>

<style>
	.field {
		--musify-admin-switch-width: 44px;
		--musify-admin-switch-height: 24px;
		--musify-admin-switch-padding: 3px;
		--musify-admin-switch-thumb-size: 18px;
		display: flex;
		align-items: flex-start;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}

	.switch {
		display: flex;
		flex-shrink: 0;
		width: var(--musify-admin-switch-width);
		height: var(--musify-admin-switch-height);
		padding: var(--musify-admin-switch-padding);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-border-subtle);
		cursor: pointer;
	}

	.switch span {
		width: var(--musify-admin-switch-thumb-size);
		height: var(--musify-admin-switch-thumb-size);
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
				var(--musify-admin-switch-width) - 2 * var(--musify-admin-switch-padding) -
					var(--musify-admin-switch-thumb-size)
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

	.switch:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}

	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	p {
		margin: 0;
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
	}

	.description {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
</style>
