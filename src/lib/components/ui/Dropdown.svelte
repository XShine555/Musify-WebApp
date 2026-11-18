<script lang="ts">
	import { tick } from 'svelte';
	import type { Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import expandMoreIcon from '@iconify-icons/material-symbols/expand-more';

	import { menuTransition } from '#lib/utils/menu-transition.ts';

	type DropdownOption = {
		value: string;
		label: string;
		disabled?: boolean;
	};
	type Props = {
		label: string;
		variant?: 'default' | 'music';
		options?: readonly DropdownOption[];
		value?: string;
		disabled?: boolean;
		trigger?: Snippet;
		onSelect?: (value: string) => void;
	};

	let {
		label,
		variant = 'default',
		options = [],
		value = $bindable(''),
		disabled = false,
		trigger,
		onSelect
	}: Props = $props();
	let rootElement = $state<HTMLDivElement>();
	let triggerElement = $state<HTMLButtonElement>();
	let menuElement = $state<HTMLDivElement>();
	let activeOptionIndex = $state(-1);
	let selectMenuOpen = $state(false);
	const menuId = $props.id();
	const selectedOptionIndex = $derived(options.findIndex((option) => option.value === value));
	const selectedOption = $derived(options[selectedOptionIndex]);
	const displayValue = $derived(selectedOption?.label ?? options[0]?.label ?? '');
	const isOpen = $derived(selectMenuOpen);

	function findEnabledOption(startIndex: number, direction: 1 | -1) {
		for (let step = 0; step < options.length; step += 1) {
			const index = (startIndex + direction * step + options.length) % options.length;
			if (!options[index]?.disabled) {
				return index;
			}
		}

		return -1;
	}

	async function focusOption(index: number) {
		if (index < 0) {
			return;
		}

		activeOptionIndex = index;
		await tick();
		menuElement?.querySelector<HTMLButtonElement>(`[data-option-index="${index}"]`)?.focus();
	}

	function openMenu(focusSelectedOption: boolean) {
		if (disabled || options.length === 0) {
			return;
		}

		selectMenuOpen = true;
		activeOptionIndex = findEnabledOption(selectedOptionIndex >= 0 ? selectedOptionIndex : 0, 1);
		if (focusSelectedOption) {
			void focusOption(activeOptionIndex);
		}
	}

	function closeMenu(restoreTriggerFocus = false) {
		selectMenuOpen = false;
		activeOptionIndex = -1;
		if (restoreTriggerFocus) {
			void tick().then(() => triggerElement?.focus());
		}
	}

	function toggleMenu(event: MouseEvent) {
		if (isOpen) {
			closeMenu();
		} else {
			openMenu(event.detail === 0);
		}
	}

	function moveActiveOption(event: KeyboardEvent, direction: 1 | -1) {
		event.preventDefault();
		const startIndex = activeOptionIndex >= 0 ? activeOptionIndex : selectedOptionIndex;
		const nextIndex = findEnabledOption(startIndex < 0 ? 0 : startIndex + direction, direction);
		void focusOption(nextIndex);
	}

	function handleTriggerKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && isOpen) {
			event.preventDefault();
			closeMenu(true);

			return;
		}

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!isOpen) {
				openMenu(true);

				return;
			}

			moveActiveOption(event, event.key === 'ArrowDown' ? 1 : -1);
		}
	}

	function handleOptionKeydown(event: KeyboardEvent, index: number) {
		if (event.key === 'Escape') {
			event.preventDefault();
			closeMenu(true);

			return;
		}

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			moveActiveOption(event, event.key === 'ArrowDown' ? 1 : -1);

			return;
		}

		if (event.key === 'Home' || event.key === 'End') {
			event.preventDefault();
			const startIndex = event.key === 'Home' ? 0 : options.length - 1;
			const direction = event.key === 'Home' ? 1 : -1;
			void focusOption(findEnabledOption(startIndex, direction));

			return;
		}

		activeOptionIndex = index;
	}

	function selectOption(option: DropdownOption) {
		if (option.disabled) {
			return;
		}

		if (onSelect) {
			onSelect(option.value);
		} else {
			value = option.value;
		}

		closeMenu(true);
	}

	$effect(() => {
		if (!isOpen) {
			return;
		}

		function closeWhenOutside(event: PointerEvent | FocusEvent) {
			if (event.target instanceof Node && !rootElement?.contains(event.target)) {
				closeMenu();
			}
		}

		document.addEventListener('pointerdown', closeWhenOutside);
		document.addEventListener('focusin', closeWhenOutside);

		return () => {
			document.removeEventListener('pointerdown', closeWhenOutside);
			document.removeEventListener('focusin', closeWhenOutside);
		};
	});
</script>

<div
	class="dropdown"
	data-variant={variant}
	class:is-open={isOpen}
	class:icon-trigger={trigger}
	bind:this={rootElement}
>
	<button
		class="trigger"
		class:is-open={isOpen}
		class:icon-trigger={trigger}
		type="button"
		aria-label={trigger ? label : `${label}: ${displayValue}`}
		aria-haspopup="listbox"
		aria-expanded={isOpen}
		aria-controls={isOpen ? menuId : undefined}
		disabled={disabled || options.length === 0}
		bind:this={triggerElement}
		onclick={toggleMenu}
		onkeydown={handleTriggerKeydown}
	>
		{#if trigger}
			{@render trigger()}
		{:else}
			<span class="value">{displayValue}</span>
			<span class="chevron" aria-hidden="true">
				<Icon icon={expandMoreIcon} aria-hidden="true" />
			</span>
		{/if}
	</button>
	{#if isOpen}
		<div class="menu" in:menuTransition out:menuTransition>
			<div
				class="options dropdown-menu"
				id={menuId}
				role="listbox"
				aria-label={label}
				bind:this={menuElement}
			>
				{#each options as option, index (option.value)}
					<button
						class="option"
						class:selected={option.value === value}
						type="button"
						role="option"
						aria-selected={option.value === value}
						disabled={option.disabled}
						tabindex="-1"
						data-option-index={index}
						onpointerenter={() => (activeOptionIndex = index)}
						onclick={() => selectOption(option)}
						onkeydown={(event) => handleOptionKeydown(event, index)}
					>
						<span>{option.label}</span>
					</button>
				{/each}
			</div>
		</div>
	{/if}
</div>

<style>
	.dropdown {
		--musify-dropdown-icon-trigger-size: 20px;
		--musify-dropdown-options-max-height-default: 240px;
		--musify-dropdown-options-max-height-music: 320px;
		--musify-dropdown-icon-menu-width: 220px;
		--musify-dropdown-icon-menu-max-width: 280px;
		position: relative;
		z-index: 0;
		width: 100%;
		min-width: 0;
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}
	.dropdown.is-open {
		z-index: 2;
	}
	.trigger {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-width: 0;
		height: var(--musify-select-field-height-default);
		padding: 0 var(--musify-spacing-medium);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-control-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-secondary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		text-align: left;
		outline: none;
		box-shadow: none;
		cursor: pointer;
	}
	.trigger:disabled {
		cursor: not-allowed;
		opacity: 0.4;
	}
	.value {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.chevron {
		display: grid;
		flex: 0 0 var(--musify-icon-size-default);
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
		place-items: center;
		color: var(--musify-color-icon-secondary);
		transition: transform 160ms cubic-bezier(0.215, 0.61, 0.355, 1);
	}
	.trigger :global(svg) {
		display: block;
		flex-shrink: 0;
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	.trigger.is-open .chevron {
		transform: rotate(180deg);
	}
	@media (prefers-reduced-motion: reduce) {
		.chevron {
			transition: none;
		}
	}
	.menu {
		box-sizing: border-box;
		position: absolute;
		top: calc(100% + var(--musify-spacing-extra-small));
		left: 0;
		z-index: 1;
		display: flex;
		flex-direction: row;
		align-items: stretch;
		gap: var(--musify-spacing-extra-small);
		width: 100%;
		padding: var(--musify-spacing-extra-small);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-dropdown-background, var(--musify-color-bg-dropdown));
		box-shadow: none;
	}
	.options {
		flex: 1 1 auto;
		min-width: 0;
		display: flex;
		flex-direction: column;
		max-height: var(--musify-dropdown-options-max-height-default);
		overflow-y: auto;
	}
	.option {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-menu-item-height);
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-width: 0;
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-dropdown);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		text-align: left;
		cursor: pointer;
	}
	.dropdown[data-variant='music'] .option {
		background: transparent;
	}
	.option + .option {
		margin-top: var(--musify-spacing-extra-small);
	}
	.option:hover:not(:disabled),
	.option:focus-visible:not(:disabled) {
		background: var(--musify-color-bg-hover);
		outline: none;
	}
	.option.selected,
	.option.selected:hover,
	.option.selected:focus-visible {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
	}
	.dropdown[data-variant='music'] .option.selected {
		background: var(--musify-color-bg-raised);
	}
	.dropdown[data-variant='music'] .option.selected:hover,
	.dropdown[data-variant='music'] .option.selected:focus-visible {
		background: var(--musify-color-bg-raised);
	}
	.option:disabled {
		cursor: not-allowed;
		opacity: 0.4;
	}

	.dropdown[data-variant='music'] .trigger {
		border-radius: var(--musify-radius-medium);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	.dropdown[data-variant='music'] .options {
		max-height: min(var(--musify-dropdown-options-max-height-music), 50vh);
	}
	.dropdown.icon-trigger {
		width: var(--musify-dropdown-icon-trigger-size);
		flex: 0 0 var(--musify-dropdown-icon-trigger-size);
	}
	.trigger.icon-trigger {
		justify-content: center;
		width: var(--musify-dropdown-icon-trigger-size);
		min-width: var(--musify-dropdown-icon-trigger-size);
		height: var(--musify-dropdown-icon-trigger-size);
		padding: 0;
		background: transparent;
		color: var(--musify-color-text-secondary);
	}
	.trigger.icon-trigger:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
	.dropdown.icon-trigger .menu {
		left: auto;
		right: 0;
		width: var(--musify-dropdown-icon-menu-width);
		max-width: min(
			var(--musify-dropdown-icon-menu-max-width),
			calc(100vw - var(--musify-spacing-extra-large))
		);
	}
</style>
