<script lang="ts">
	import { tick } from 'svelte';
	import type { Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import chevronRightRoundedIcon from '@iconify-icons/material-symbols/chevron-right-rounded';
	import expandMoreIcon from '@iconify-icons/material-symbols/expand-more';
	import type { IconifyIcon } from '@iconify/svelte';

	type DropdownOption = {
		value: string;
		label: string;
		disabled?: boolean;
	};
	type DropdownAction = {
		value: string;
		label: string;
		icon?: IconifyIcon;
		disabled?: boolean;
		submenu?: boolean;
		expanded?: boolean;
		selected?: boolean;
	};
	type MenuPosition = { left: number; top: number };

	type Props = {
		label: string;
		variant?: 'default' | 'music';
		options?: readonly DropdownOption[];
		value?: string;
		disabled?: boolean;
		mode?: 'select' | 'actions';
		actions?: readonly DropdownAction[];
		position?: MenuPosition;
		submenuSide?: 'left' | 'right';
		open?: boolean;
		onSelect?: (value: string) => void;
		onSubmenuOpen?: (value: string) => void;
		onClose?: () => void;
		onpointerenter?: (event: PointerEvent) => void;
		onpointerleave?: (event: PointerEvent) => void;
		children?: Snippet;
	};

	let {
		label,
		variant = 'default',
		options = [],
		value = $bindable(''),
		disabled = false,
		mode = 'select',
		actions = [],
		position,
		submenuSide = 'right',
		open = $bindable(false),
		onSelect,
		onSubmenuOpen,
		onClose,
		onpointerenter,
		onpointerleave,
		children
	}: Props = $props();
	let rootElement = $state<HTMLDivElement>();
	let triggerElement = $state<HTMLButtonElement>();
	let menuElement = $state<HTMLDivElement>();
	let optionsClientHeight = $state(0);
	let optionsScrollHeight = $state(0);
	let optionsScrollTop = $state(0);
	let activeOptionIndex = $state(-1);
	let selectMenuOpen = $state(false);
	let scrollbarDragStart: { pointerY: number; scrollTop: number } | null = null;
	const menuId = $derived(`dropdown-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
	const selectedOptionIndex = $derived(options.findIndex((option) => option.value === value));
	const selectedOption = $derived(options[selectedOptionIndex]);
	const displayValue = $derived(selectedOption?.label ?? options[0]?.label ?? '');
	const isOpen = $derived(mode === 'actions' ? open : selectMenuOpen);
	const scrollbarThumbHeight = $derived(
		optionsScrollHeight > 0
			? Math.min(
					optionsClientHeight,
					Math.max(20, (optionsClientHeight * optionsClientHeight) / optionsScrollHeight)
				)
			: 0
	);
	const scrollbarThumbTop = $derived(
		optionsScrollHeight > optionsClientHeight && optionsClientHeight > 0
			? (optionsScrollTop / (optionsScrollHeight - optionsClientHeight)) *
					(optionsClientHeight - scrollbarThumbHeight)
			: 0
	);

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
		if (mode === 'actions') {
			open = false;
			onClose?.();
		} else {
			selectMenuOpen = false;
		}
		activeOptionIndex = -1;
		if (restoreTriggerFocus) {
			void tick().then(() => triggerElement?.focus());
		}
	}

	function toggleMenu() {
		if (isOpen) {
			closeMenu();
		} else {
			openMenu(false);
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

		value = option.value;
		closeMenu(true);
	}

	function selectAction(action: DropdownAction) {
		if (action.disabled) {
			return;
		}

		if (action.submenu) {
			onSubmenuOpen?.(action.value);
			return;
		}

		onSelect?.(action.value);
		closeMenu();
	}

	function updateOptionsScrollMetrics() {
		if (!menuElement) {
			return;
		}

		optionsClientHeight = menuElement.clientHeight;
		optionsScrollHeight = menuElement.scrollHeight;
		optionsScrollTop = menuElement.scrollTop;
	}

	function startScrollbarDrag(event: PointerEvent) {
		if (!menuElement) {
			return;
		}

		event.preventDefault();
		scrollbarDragStart = { pointerY: event.clientY, scrollTop: menuElement.scrollTop };
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function dragScrollbarThumb(event: PointerEvent) {
		if (!scrollbarDragStart || !menuElement) {
			return;
		}

		const scrollRange = optionsScrollHeight - optionsClientHeight;
		const thumbTravel = optionsClientHeight - scrollbarThumbHeight;
		if (scrollRange > 0 && thumbTravel > 0) {
			menuElement.scrollTop =
				scrollbarDragStart.scrollTop +
				((event.clientY - scrollbarDragStart.pointerY) / thumbTravel) * scrollRange;
			updateOptionsScrollMetrics();
		}
	}

	function stopScrollbarDrag() {
		scrollbarDragStart = null;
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

	$effect(() => {
		options;
		const element = mode === 'select' && isOpen ? menuElement : undefined;
		if (!element) {
			optionsClientHeight = 0;
			optionsScrollHeight = 0;
			optionsScrollTop = 0;
			return;
		}

		const resizeObserver = new ResizeObserver(updateOptionsScrollMetrics);
		const mutationObserver = new MutationObserver(updateOptionsScrollMetrics);
		resizeObserver.observe(element);
		mutationObserver.observe(element, { childList: true, subtree: true, characterData: true });
		element.addEventListener('scroll', updateOptionsScrollMetrics);
		updateOptionsScrollMetrics();

		return () => {
			resizeObserver.disconnect();
			mutationObserver.disconnect();
			element.removeEventListener('scroll', updateOptionsScrollMetrics);
		};
	});
</script>

<div
	class="dropdown"
	data-variant={variant}
	class:is-open={isOpen}
	class:action-dropdown={mode === 'actions'}
	bind:this={rootElement}
>
	{#if mode === 'select'}
		<button
			class="trigger"
			class:is-open={isOpen}
			type="button"
			aria-label={`${label}: ${displayValue}`}
			aria-haspopup="listbox"
			aria-expanded={isOpen}
			aria-controls={isOpen ? menuId : undefined}
			disabled={disabled || options.length === 0}
			bind:this={triggerElement}
			onclick={toggleMenu}
			onkeydown={handleTriggerKeydown}
		>
			<span class="value">{displayValue}</span>
			<span class="chevron" aria-hidden="true">
				<Icon icon={expandMoreIcon} width="24" height="24" />
			</span>
		</button>
	{/if}
	{#if isOpen}
		{#if mode === 'actions'}
			<div
				class="action-menu"
				class:submenu-left={submenuSide === 'left'}
				style:left="{position?.left ?? 0}px"
				style:top="{position?.top ?? 0}px"
				role="menu"
				tabindex="-1"
				aria-label={label}
				bind:this={menuElement}
				{onpointerenter}
				{onpointerleave}
			>
				{#each actions as action (action.value)}
					<button
						class="action"
						class:selected={action.selected || action.expanded}
						type="button"
						role="menuitem"
						aria-haspopup={action.submenu ? 'menu' : undefined}
						aria-expanded={action.submenu ? action.expanded : undefined}
						disabled={action.disabled}
						onpointerenter={() => onSubmenuOpen?.(action.value)}
						onfocus={() => onSubmenuOpen?.(action.value)}
						onclick={() => selectAction(action)}
					>
						{#if action.icon}
							<Icon icon={action.icon} width="18" height="18" aria-hidden="true" />
						{/if}
						<span>{action.label}</span>
						{#if action.submenu}
							<Icon icon={chevronRightRoundedIcon} width="16" height="16" aria-hidden="true" />
						{/if}
					</button>
				{/each}
				{#if children}
					{@render children()}
				{/if}
			</div>
		{:else}
			<div class="menu">
				<div
					class="options dropdown-menu"
					data-scrollbar="hidden"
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
				{#if optionsScrollHeight > optionsClientHeight}
					<div class="scrollbar-track" aria-hidden="true">
						<div
							class="scrollbar-thumb"
							role="presentation"
							style:height="{scrollbarThumbHeight}px"
							style:top="{scrollbarThumbTop}px"
							onpointerdown={startScrollbarDrag}
							onpointermove={dragScrollbarThumb}
							onpointerup={stopScrollbarDrag}
							onpointercancel={stopScrollbarDrag}
						></div>
					</div>
				{/if}
			</div>
		{/if}
	{/if}
</div>

<style>
	.dropdown {
		position: relative;
		z-index: 0;
		width: 100%;
		min-width: 0;
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}
	.dropdown.is-open {
		z-index: 2;
	}
	.action-dropdown {
		position: static;
		width: 0;
		height: 0;
	}
	.action-menu {
		box-sizing: border-box;
		position: fixed;
		z-index: 10000;
		display: flex;
		flex-direction: column;
		width: 240px;
		padding: var(--musify-spacing-extra-small);
		border: 1px solid var(--musify-color-border-subtle);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-dropdown);
		box-shadow: 0 8px 17px rgb(0 0 0 / 18%);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}
	.action-menu.submenu-left :global(.picker) {
		left: auto;
		right: calc(100% + 8px);
	}
	.action {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 40px;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-medium);
		text-align: left;
		cursor: pointer;
	}
	.action + .action {
		margin-top: var(--musify-spacing-extra-small);
	}
	.action:not(:disabled):hover {
		background: var(--musify-color-bg-raised);
	}
	.action:focus-visible {
		background: var(--musify-color-bg-raised);
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
	.action.selected,
	.action.selected:hover,
	.action.selected:focus-visible {
		background: var(--musify-color-bg-raised);
	}
	.action[aria-haspopup='menu'] :global(svg:last-child) {
		flex-basis: 16px;
	}
	.action :global(svg) {
		flex: 0 0 18px;
		color: var(--musify-color-icon-secondary);
	}
	.action :global(svg:last-child) {
		margin-left: auto;
	}
	.action:disabled {
		cursor: not-allowed;
		opacity: 0.4;
	}
	.trigger {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-width: 0;
		height: 44px;
		padding: 0 var(--musify-spacing-medium);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-surface);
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
		flex: 0 0 24px;
		width: 24px;
		height: 24px;
		place-items: center;
		color: var(--musify-color-icon-secondary);
	}
	.trigger.is-open .chevron :global(svg) {
		transform: rotate(180deg);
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
		border: 1px solid var(--musify-color-border-subtle);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-dropdown);
		box-shadow: 0 8px 17px rgb(0 0 0 / 18%);
	}
	.options {
		flex: 1 1 auto;
		min-width: 0;
		display: flex;
		flex-direction: column;
		max-height: 240px;
		overflow-y: auto;
	}
	.scrollbar-track {
		position: relative;
		flex: 0 0 6px;
		border-radius: 3px;
		background:
			linear-gradient(var(--musify-scrollbar-track), var(--musify-scrollbar-track)),
			var(--musify-color-bg-surface);
	}
	.scrollbar-thumb {
		position: absolute;
		top: 0;
		left: 0;
		width: 6px;
		min-height: 20px;
		border-radius: 3px;
		background: var(--musify-color-icon-secondary);
		cursor: grab;
		touch-action: none;
	}
	.scrollbar-thumb:active {
		cursor: grabbing;
	}
	.option {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 40px;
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
	.option + .option {
		margin-top: var(--musify-spacing-extra-small);
	}
	.option:hover:not(:disabled),
	.option:focus-visible:not(:disabled) {
		background: var(--musify-color-bg-raised);
		outline: none;
	}
	.option.selected,
	.option.selected:hover,
	.option.selected:focus-visible {
		background: var(--musify-color-bg-hover);
		color: var(--musify-color-text-primary);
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
		max-height: min(320px, 50vh);
	}
</style>
