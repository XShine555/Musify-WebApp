<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import desktopWindowsOutlineRoundedIcon from '@iconify-icons/material-symbols/desktop-windows-outline-rounded';
	import computerOutlineRoundedIcon from '@iconify-icons/material-symbols/computer-outline-rounded';
	import graphicEqRoundedIcon from '@iconify-icons/material-symbols/graphic-eq-rounded';
	import languageIcon from '@iconify-icons/material-symbols/language';
	import phoneAndroidOutlineRoundedIcon from '@iconify-icons/material-symbols/phone-android-outline-rounded';

	import IconButton from '#lib/components/ui/IconButton.svelte';
	import { menuTransition } from '#lib/utils/menu-transition';
	import type { PlaybackDevice, PlaybackDeviceType } from '#lib/types/music';

	type Props = {
		devices: readonly PlaybackDevice[];
		activeDeviceId: string | null;
		thisDeviceId: string | null;
		disabled?: boolean;
		onTransfer: (deviceId: string) => void;
	};

	const TRIGGER_LABEL = 'Connect to a device';
	const VIEWPORT_MARGIN_PX = 8;
	const POPOVER_WIDTH_PX = 320;

	const DEVICE_ICONS: Record<PlaybackDeviceType, IconifyIcon> = {
		Web: languageIcon,
		Desktop: computerOutlineRoundedIcon,
		Mobile: phoneAndroidOutlineRoundedIcon
	};
	const DEVICE_TYPE_LABELS: Record<PlaybackDeviceType, string> = {
		Web: 'Web player',
		Desktop: 'Desktop app',
		Mobile: 'Mobile app'
	};

	let { devices, activeDeviceId, thisDeviceId, disabled = false, onTransfer }: Props = $props();

	let isOpen = $state(false);
	let rootElement = $state<HTMLDivElement>();
	let popoverElement = $state<HTMLDivElement>();
	const popoverId = $props.id();

	const activeDevice = $derived(devices.find((device) => device.id === activeDeviceId) ?? null);
	const isActiveHere = $derived(activeDeviceId !== null && activeDeviceId === thisDeviceId);
	const isPlayingElsewhere = $derived(activeDevice !== null && !isActiveHere);
	const otherDevices = $derived(devices.filter((device) => device.id !== activeDeviceId));

	function findTrigger(): HTMLButtonElement | null {
		return rootElement?.querySelector<HTMLButtonElement>('button[aria-haspopup]') ?? null;
	}

	function describeDeviceName(device: PlaybackDevice): string {
		return device.id === thisDeviceId ? 'This device' : device.name;
	}

	function describeDeviceDetail(device: PlaybackDevice): string {
		return device.id === thisDeviceId ? device.name : DEVICE_TYPE_LABELS[device.type];
	}

	function closePopover({ restoreTriggerFocus }: { restoreTriggerFocus: boolean }) {
		isOpen = false;

		if (restoreTriggerFocus) {
			void tick().then(() => findTrigger()?.focus());
		}
	}

	function togglePopover() {
		if (isOpen) {
			closePopover({ restoreTriggerFocus: false });
		} else {
			isOpen = true;
		}
	}

	function transferTo(device: PlaybackDevice) {
		onTransfer(device.id);
		closePopover({ restoreTriggerFocus: true });
	}

	function positionPopover() {
		const trigger = findTrigger();

		if (!popoverElement || !trigger) {
			return;
		}

		const triggerBounds = trigger.getBoundingClientRect();
		const width = Math.min(POPOVER_WIDTH_PX, window.innerWidth - VIEWPORT_MARGIN_PX * 2);
		const alignedRight = window.innerWidth - triggerBounds.right;
		const maximumRight = window.innerWidth - VIEWPORT_MARGIN_PX - width;
		const right = Math.max(VIEWPORT_MARGIN_PX, Math.min(alignedRight, maximumRight));

		popoverElement.style.width = `${width}px`;
		popoverElement.style.right = `${right}px`;
		popoverElement.style.bottom = `${window.innerHeight - triggerBounds.top + VIEWPORT_MARGIN_PX}px`;
	}

	async function focusFirstAction() {
		await tick();

		const target =
			popoverElement?.querySelector<HTMLButtonElement>('button.device') ?? popoverElement;
		target?.focus();
	}

	$effect(() => {
		if (isOpen && disabled) {
			closePopover({ restoreTriggerFocus: false });
		}
	});

	// The popover is promoted to the top layer so the player bar's clipping cannot hide it.
	$effect(() => {
		const popover = popoverElement;

		if (!isOpen || !popover) {
			return;
		}

		if (typeof popover.showPopover === 'function' && !popover.matches(':popover-open')) {
			popover.showPopover();
		}

		positionPopover();
		void focusFirstAction();

		function handleKeydown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				event.preventDefault();
				closePopover({ restoreTriggerFocus: true });
			}
		}

		function closeWhenOutside(event: PointerEvent | FocusEvent) {
			if (event.target instanceof Node && !rootElement?.contains(event.target)) {
				closePopover({ restoreTriggerFocus: false });
			}
		}

		document.addEventListener('keydown', handleKeydown);
		document.addEventListener('pointerdown', closeWhenOutside);
		document.addEventListener('focusin', closeWhenOutside);
		window.addEventListener('resize', positionPopover);
		window.addEventListener('scroll', positionPopover, true);

		return () => {
			document.removeEventListener('keydown', handleKeydown);
			document.removeEventListener('pointerdown', closeWhenOutside);
			document.removeEventListener('focusin', closeWhenOutside);
			window.removeEventListener('resize', positionPopover);
			window.removeEventListener('scroll', positionPopover, true);
		};
	});
</script>

<div class="device-picker" bind:this={rootElement}>
	<IconButton
		label={TRIGGER_LABEL}
		icon={desktopWindowsOutlineRoundedIcon}
		tone={isOpen || isActiveHere || isPlayingElsewhere ? 'accent' : 'secondary'}
		aria-haspopup="dialog"
		aria-expanded={isOpen}
		aria-controls={isOpen ? popoverId : undefined}
		{disabled}
		onclick={togglePopover}
	/>

	{#if isOpen}
		<div
			class="popover"
			id={popoverId}
			popover="manual"
			role="dialog"
			aria-label={TRIGGER_LABEL}
			tabindex="-1"
			bind:this={popoverElement}
			in:menuTransition
			out:menuTransition
		>
			<h2 class="title">{TRIGGER_LABEL}</h2>

			<div class="current">
				<span class="device-icon accent" aria-hidden="true">
					<Icon icon={activeDevice ? graphicEqRoundedIcon : desktopWindowsOutlineRoundedIcon} />
				</span>
				<span class="text">
					<span class="caption">Current device</span>
					<span class="name">
						{#if activeDevice}
							{describeDeviceName(activeDevice)}
						{:else}
							No active device
						{/if}
					</span>
					{#if activeDevice}
						<span class="detail">{describeDeviceDetail(activeDevice)}</span>
					{/if}
				</span>
			</div>

			{#if otherDevices.length > 0}
				<ul class="devices" aria-label="Other devices">
					{#each otherDevices as device (device.id)}
						<li>
							<button class="device" type="button" onclick={() => transferTo(device)}>
								<span class="device-icon" aria-hidden="true">
									<Icon icon={DEVICE_ICONS[device.type]} />
								</span>
								<span class="text">
									<span class="name">{describeDeviceName(device)}</span>
									<span class="detail">{describeDeviceDetail(device)}</span>
								</span>
							</button>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="empty">No other devices available</p>
			{/if}
		</div>
	{/if}
</div>

<style>
	.device-picker {
		position: relative;
		display: inline-flex;
		flex-shrink: 0;
	}

	.popover {
		box-sizing: border-box;
		position: fixed;
		inset: auto;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		max-height: min(70vh, 420px);
		margin: 0;
		padding: var(--musify-spacing-medium);
		overflow-y: auto;
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-dropdown);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		outline: none;
	}

	.title {
		margin: 0;
		padding: 0 var(--musify-spacing-extra-small);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	.current,
	.device {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-medium);
		width: 100%;
		min-height: calc(var(--musify-menu-item-height) + var(--musify-spacing-small));
		padding: var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		color: inherit;
		font: inherit;
		text-align: left;
	}

	.current {
		background: var(--musify-color-bg-raised);
	}

	.devices {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.device {
		background: transparent;
		cursor: pointer;
	}
	.device:hover,
	.device:focus-visible {
		background: var(--musify-color-bg-hover);
		outline: none;
	}
	.device:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: calc(var(--musify-focus-ring-width) * -1);
	}

	.device-icon {
		display: inline-flex;
		flex: 0 0 var(--musify-icon-size-default);
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
		color: var(--musify-color-icon-secondary);
	}
	.device-icon.accent {
		color: var(--musify-color-icon-accent);
	}
	.device-icon :global(svg) {
		width: 100%;
		height: 100%;
	}

	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.caption,
	.detail {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.current .name {
		color: var(--musify-color-icon-accent);
		font-weight: var(--musify-font-weight-medium);
	}

	.detail {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.empty {
		margin: 0;
		padding: var(--musify-spacing-small);
		color: var(--musify-color-text-secondary);
	}
</style>
