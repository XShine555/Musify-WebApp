<script lang="ts">
	import { tick } from 'svelte';
	import type { Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import expandMoreIcon from '@iconify-icons/material-symbols/expand-more';
	import searchIcon from '@iconify-icons/material-symbols/search';
	import checkIcon from '@iconify-icons/material-symbols/check-rounded';

	import SearchField from '#lib/components/ui/SearchField.svelte';
	import { menuTransition } from '#lib/utils/menu-transition';
	import { swipeToDismiss } from '#lib/utils/swipe-to-dismiss';

	type DropdownOption = {
		value: string;
		label: string;
		disabled?: boolean;
	};
	type DropdownSearch = {
		label: string;
		placeholder: string;
	};
	type Props = {
		label: string;
		variant?: 'default' | 'music';
		options?: readonly DropdownOption[];
		value?: string;
		disabled?: boolean;
		trigger?: Snippet;
		/** Shows a search field at the top of the open menu; the caller filters `options`. */
		search?: DropdownSearch;
		searchText?: string;
		/** Turns the menu into a multi-select: choosing an option toggles it and keeps the menu open. */
		selectedValues?: readonly string[];
		/** Trigger text; defaults to the label of the selected option. */
		displayLabel?: string;
		/** Bind it to load the options only once the menu is open. */
		isOpen?: boolean;
		onSelect?: (value: string) => void;
	};

	let {
		label,
		variant = 'default',
		options = [],
		value = $bindable(''),
		disabled = false,
		trigger,
		search,
		searchText = $bindable(''),
		selectedValues,
		displayLabel,
		isOpen = $bindable(false),
		onSelect
	}: Props = $props();
	let rootElement = $state<HTMLDivElement>();
	let triggerElement = $state<HTMLButtonElement>();
	let menuElement = $state<HTMLDivElement>();
	let popoverElement = $state<HTMLDivElement>();
	let searchElement = $state<HTMLDivElement>();
	let activeOptionIndex = $state(-1);
	const menuId = $props.id();
	const isMultiple = $derived(selectedValues !== undefined);
	const selectedOptionIndex = $derived(options.findIndex((option) => isSelected(option)));
	const selectedOption = $derived(options[selectedOptionIndex]);
	const displayValue = $derived(displayLabel ?? selectedOption?.label ?? options[0]?.label ?? '');

	// On a phone the options open as a bottom sheet over part of the page, not as a small popover.
	let isSheet = $state(false);

	$effect(() => {
		const query = window.matchMedia('(max-width: 767px)');
		isSheet = query.matches;
		const update = (event: MediaQueryListEvent) => (isSheet = event.matches);
		query.addEventListener('change', update);

		return () => query.removeEventListener('change', update);
	});

	const VIEWPORT_MARGIN_PX = 8;
	const MENU_OFFSET_PX = 8;
	const ICON_MENU_WIDTH_PX = 220;

	function isSelected(option: DropdownOption) {
		return selectedValues ? selectedValues.includes(option.value) : option.value === value;
	}

	// Chosen when the menu opens, so filtering its options never flips it to the other side.
	let opensAbove: boolean | null = null;

	// The menu sits in the top layer so scrolling containers, such as dialogs, cannot clip it.
	function positionMenu() {
		const anchor = trigger ? triggerElement : rootElement;
		if (!popoverElement || !anchor || isSheet) {
			return;
		}

		const anchorBounds = anchor.getBoundingClientRect();
		const maximumWidth = window.innerWidth - VIEWPORT_MARGIN_PX * 2;
		const width = Math.min(trigger ? ICON_MENU_WIDTH_PX : anchorBounds.width, maximumWidth);
		const left = Math.max(
			VIEWPORT_MARGIN_PX,
			Math.min(anchorBounds.left, window.innerWidth - VIEWPORT_MARGIN_PX - width)
		);

		popoverElement.style.width = `${width}px`;
		popoverElement.style.left = `${left}px`;

		const menuHeight = popoverElement.offsetHeight;
		const belowTop = anchorBounds.bottom + MENU_OFFSET_PX;
		const aboveTop = anchorBounds.top - MENU_OFFSET_PX - menuHeight;
		const fitsBelow = belowTop + menuHeight <= window.innerHeight - VIEWPORT_MARGIN_PX;
		opensAbove ??= !fitsBelow && aboveTop >= VIEWPORT_MARGIN_PX;
		// A menu above the trigger keeps its bottom edge next to it while its height changes.
		popoverElement.style.top = `${opensAbove ? Math.max(VIEWPORT_MARGIN_PX, aboveTop) : belowTop}px`;
	}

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

	function openMenu({ focusSelectedOption }: { focusSelectedOption: boolean }) {
		if (disabled || options.length === 0) {
			return;
		}

		isOpen = true;
		activeOptionIndex = findEnabledOption(selectedOptionIndex >= 0 ? selectedOptionIndex : 0, 1);
		// A sheet leaves the keyboard closed until the person taps the search field.
		if (search && !isSheet) {
			void tick().then(() => searchElement?.querySelector('input')?.focus());

			return;
		}

		if (focusSelectedOption) {
			void focusOption(activeOptionIndex);
		}
	}

	function handleSearchKeydown(event: KeyboardEvent) {
		// Enter in the search field must not submit a surrounding form.
		if (event.key === 'Enter') {
			event.preventDefault();

			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			closeMenu({ restoreTriggerFocus: true });

			return;
		}

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			void focusOption(findEnabledOption(0, 1));
		}
	}

	function closeMenu({ restoreTriggerFocus }: { restoreTriggerFocus: boolean }) {
		isOpen = false;
		activeOptionIndex = -1;
		if (restoreTriggerFocus) {
			void tick().then(() => triggerElement?.focus());
		}
	}

	function toggleMenu(event: MouseEvent) {
		if (isOpen) {
			closeMenu({ restoreTriggerFocus: false });
		} else {
			openMenu({ focusSelectedOption: event.detail === 0 });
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
			closeMenu({ restoreTriggerFocus: true });

			return;
		}

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!isOpen) {
				openMenu({ focusSelectedOption: true });

				return;
			}

			moveActiveOption(event, event.key === 'ArrowDown' ? 1 : -1);
		}
	}

	function handleOptionKeydown(event: KeyboardEvent, index: number) {
		if (event.key === 'Escape') {
			event.preventDefault();
			closeMenu({ restoreTriggerFocus: true });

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

		if (!isMultiple) {
			closeMenu({ restoreTriggerFocus: true });
		}
	}

	$effect(() => {
		if (!isOpen) {
			return;
		}

		function closeWhenOutside(event: PointerEvent | FocusEvent) {
			if (event.target instanceof Node && !rootElement?.contains(event.target)) {
				closeMenu({ restoreTriggerFocus: false });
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
		const popover = popoverElement;
		if (!isOpen || !popover) {
			return;
		}

		if (typeof popover.showPopover === 'function' && !popover.matches(':popover-open')) {
			popover.showPopover();
		}

		opensAbove = null;
		positionMenu();
		// Searching changes the menu height, and a menu above its trigger must move with it.
		const resizeObserver = new ResizeObserver(positionMenu);
		resizeObserver.observe(popover);
		window.addEventListener('resize', positionMenu);
		window.addEventListener('scroll', positionMenu, true);

		return () => {
			resizeObserver.disconnect();
			window.removeEventListener('resize', positionMenu);
			window.removeEventListener('scroll', positionMenu, true);
		};
	});
</script>

<div
	class="dropdown"
	data-variant={variant}
	class:is-open={isOpen}
	class:inline-trigger={trigger}
	bind:this={rootElement}
>
	<button
		class="trigger"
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
			<span class="value musify-truncate">{displayValue}</span>
			<span class="chevron" aria-hidden="true">
				<Icon icon={expandMoreIcon} aria-hidden="true" />
			</span>
		{/if}
	</button>
	{#if isOpen}
		<div
			class="menu"
			role="presentation"
			class:has-search={search}
			class:sheet={isSheet}
			popover="manual"
			bind:this={popoverElement}
			in:menuTransition={{ sheet: isSheet }}
			out:menuTransition={{ sheet: isSheet }}
			onpointerdown={(event) => {
				// A press outside the sheet, on the dimmed page, closes it.
				if (isSheet && event.target === popoverElement) {
					closeMenu({ restoreTriggerFocus: false });
				}
			}}
		>
			<div
				class="panel"
				use:swipeToDismiss={{
					handleSelector: '.sheet-handle',
					isEnabled: isSheet,
					onDismiss: () => closeMenu({ restoreTriggerFocus: false })
				}}
			>
				{#if isSheet}
					<div class="sheet-handle">
						<div class="sheet-grab" aria-hidden="true"></div>
						<div class="sheet-header">
							<span class="sheet-title musify-truncate">{label}</span>
							{#if isMultiple}
								<button
									class="sheet-done"
									type="button"
									onclick={() => closeMenu({ restoreTriggerFocus: true })}
								>
									Done
								</button>
							{/if}
						</div>
					</div>
				{/if}
				{#if search}
					<div class="search" bind:this={searchElement}>
						<SearchField
							label={search.label}
							placeholder={search.placeholder}
							icon={searchIcon}
							variant="music"
							onkeydown={handleSearchKeydown}
							bind:value={searchText}
						/>
					</div>
				{/if}
				<div
					class="options dropdown-menu"
					id={menuId}
					role="listbox"
					aria-label={label}
					aria-multiselectable={isMultiple}
					bind:this={menuElement}
				>
					{#each options as option, index (option.value)}
						<button
							class="option"
							class:selected={isSelected(option)}
							type="button"
							role="option"
							aria-selected={isSelected(option)}
							disabled={option.disabled}
							tabindex="-1"
							data-option-index={index}
							onpointerenter={() => (activeOptionIndex = index)}
							onclick={() => selectOption(option)}
							onkeydown={(event) => handleOptionKeydown(event, index)}
						>
							<span class="option-label musify-truncate">{option.label}</span>
							{#if isSheet && isSelected(option)}
								<span class="option-check" aria-hidden="true"><Icon icon={checkIcon} /></span>
							{/if}
						</button>
					{/each}
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.dropdown {
		--musify-dropdown-inline-trigger-height: 20px;
		--musify-dropdown-options-max-height-default: 240px;
		--musify-dropdown-options-max-height-music: 400px;
		--musify-dropdown-search-icon-size: 16px;
		position: relative;
		z-index: 0;
		width: 100%;
		min-width: 0;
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
		box-shadow: none;
		cursor: pointer;
	}
	.trigger:disabled {
		cursor: not-allowed;
		opacity: var(--musify-disabled-opacity-low);
	}
	.value {
		min-width: 0;
	}
	.chevron {
		display: grid;
		flex: 0 0 var(--musify-icon-size-default);
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
		place-items: center;
		color: var(--musify-color-icon-secondary);
		transition: transform var(--musify-motion-duration-menu) var(--musify-motion-ease-out-cubic);
	}
	.trigger :global(svg) {
		display: block;
		flex-shrink: 0;
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	.dropdown.is-open .chevron {
		transform: rotate(180deg);
	}
	@media (prefers-reduced-motion: reduce) {
		.chevron {
			transition: none;
		}
	}
	.menu {
		box-sizing: border-box;
		position: fixed;
		inset: auto;
		display: flex;
		flex-direction: row;
		align-items: stretch;
		gap: var(--musify-spacing-extra-small);
		height: auto;
		margin: 0;
		padding: var(--musify-spacing-extra-small);
		overflow: visible;
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-dropdown-background, var(--musify-color-bg-dropdown));
		color: inherit;
		font: inherit;
		box-shadow: none;
	}
	.panel {
		display: contents;
	}
	.menu.has-search {
		flex-direction: column;
	}
	.menu.sheet {
		inset: 0;
		flex-direction: column;
		justify-content: flex-end;
		align-items: stretch;
		width: 100%;
		height: 100%;
		max-width: none;
		padding: 0;
		border-radius: 0;
		background: transparent;
	}
	.menu.sheet::backdrop {
		background: rgb(0 0 0 / 0.6);
		animation: sheet-scrim 200ms var(--musify-motion-ease-out-cubic);
	}
	@keyframes sheet-scrim {
		from {
			opacity: 0;
		}
	}
	.menu.sheet .panel {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: 100%;
		max-height: 72dvh;
		padding: var(--musify-spacing-medium) var(--musify-spacing-small)
			calc(var(--musify-spacing-medium) + env(safe-area-inset-bottom));
		border-radius: 20px 20px 0 0;
		background: var(--musify-dropdown-background, var(--musify-color-bg-dropdown));
	}
	/* The grab handle shows that the sheet is a layer over the page. */
	.sheet-handle {
		display: flex;
		flex-direction: column;
	}
	.sheet-grab {
		flex: 0 0 4px;
		width: 36px;
		margin: 0 auto var(--musify-spacing-small);
		border-radius: 2px;
		background: var(--musify-color-text-secondary);
		opacity: 0.5;
	}
	.sheet-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-small);
		min-height: 40px;
		padding: 0 var(--musify-spacing-small);
	}
	.sheet-title {
		min-width: 0;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-semibold, 600);
		line-height: var(--musify-line-height-large);
	}
	.sheet-done {
		flex: none;
		padding: var(--musify-spacing-extra-small) var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-accent-primary);
		font: inherit;
		font-weight: var(--musify-font-weight-medium);
		cursor: pointer;
	}
	.menu.sheet .search {
		--musify-search-field-height: 48px;
		padding-inline: var(--musify-spacing-small);
	}
	.menu.sheet .options,
	.dropdown[data-variant='music'] .menu.sheet .options {
		flex: 1 1 auto;
		min-height: 0;
		max-height: none;
		overscroll-behavior: contain;
	}
	.menu.sheet .option {
		flex-basis: 56px;
		padding-inline: var(--musify-spacing-medium);
		border-radius: var(--musify-radius-medium);
		background: transparent;
		font-size: var(--musify-font-size-medium);
	}
	.menu.sheet .option + .option {
		margin-top: 0;
	}
	.menu.sheet .option.selected,
	.dropdown[data-variant='music'] .menu.sheet .option.selected {
		background: transparent;
		color: var(--musify-color-accent-primary);
		font-weight: var(--musify-font-weight-medium);
	}
	.option-check {
		display: grid;
		flex: none;
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
		place-items: center;
	}
	.option-check :global(svg) {
		width: 100%;
		height: 100%;
	}
	/* The search field takes the size of the options below it. */
	.search {
		--musify-control-background: var(--musify-color-bg-raised);
		--musify-search-field-height: var(--musify-menu-item-height);
		--musify-search-field-padding-block: 0;
		--musify-search-field-padding-inline: var(--musify-spacing-small);
		--musify-search-field-icon-size: var(--musify-dropdown-search-icon-size);
		flex: 0 0 auto;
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
	/* The music variant's transparent option rule outranks the plain selected rule above. */
	.dropdown[data-variant='music'] .option.selected {
		background: var(--musify-color-bg-raised);
	}
	.option-label {
		min-width: 0;
	}
	.option:disabled {
		cursor: not-allowed;
		opacity: var(--musify-disabled-opacity-low);
	}

	.dropdown[data-variant='music'] .trigger {
		border-radius: var(--musify-radius-medium);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	.dropdown[data-variant='music'] .options {
		max-height: min(var(--musify-dropdown-options-max-height-music), 60vh);
	}
	.dropdown.inline-trigger {
		width: auto;
		flex: 0 0 auto;
	}
	.dropdown.inline-trigger .trigger {
		justify-content: center;
		width: auto;
		height: var(--musify-dropdown-inline-trigger-height);
		padding: 0;
		background: transparent;
		color: var(--musify-dropdown-inline-trigger-color, var(--musify-color-text-secondary));
		white-space: nowrap;
	}
</style>
