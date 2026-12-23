<script lang="ts">
	import Icon from '@iconify/svelte';
	import logoutIcon from '@iconify-icons/material-symbols/logout-rounded';
	import personIcon from '@iconify-icons/material-symbols/person-rounded';

	import { menuTransition } from '#lib/utils/menu-transition';
	import { createPhoneViewport } from '#lib/utils/phone-viewport.svelte.ts';
	import { swipeToDismiss } from '#lib/utils/swipe-to-dismiss';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		displayName: string;
		initials: string;
		profileHref: string;
		isAuthenticated: boolean;
	};

	let { displayName, initials, profileHref, isAuthenticated }: Props = $props();
	const menuId = $props.id();
	const viewport = createPhoneViewport();
	let isOpen = $state(false);
	let rootElement: HTMLDivElement;
	let triggerElement = $state<HTMLButtonElement | null>(null);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && isOpen) {
			event.preventDefault();
			isOpen = false;
			triggerElement?.focus();
		}
	}

	$effect(() => {
		if (!isOpen) {
			return;
		}

		function closeWhenOutside(event: PointerEvent | FocusEvent) {
			if (event.target instanceof Node && !rootElement.contains(event.target)) {
				isOpen = false;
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

<svelte:window onkeydown={handleKeydown} />

<div class="profile-menu" bind:this={rootElement}>
	{#if isAuthenticated}
		<button
			class="trigger"
			type="button"
			aria-expanded={isOpen}
			aria-controls={menuId}
			bind:this={triggerElement}
			onclick={() => (isOpen = !isOpen)}
		>
			<Avatar {initials} />
			<span class="name">{displayName}</span>
		</button>
		{#if isOpen}
			{#if viewport.isPhone}
				<button
					class="scrim"
					type="button"
					aria-label="Close menu"
					tabindex="-1"
					onclick={() => (isOpen = false)}
				></button>
			{/if}
			<nav
				class="menu"
				class:sheet={viewport.isPhone}
				in:menuTransition={{ sheet: viewport.isPhone }}
				out:menuTransition={{ sheet: viewport.isPhone }}
				id={menuId}
				aria-label="Account"
				use:swipeToDismiss={{
					handleSelector: '.sheet-handle',
					isEnabled: viewport.isPhone,
					onDismiss: () => (isOpen = false)
				}}
			>
				{#if viewport.isPhone}
					<div class="sheet-handle">
						<div class="sheet-grab" aria-hidden="true"></div>
						<span class="sheet-title musify-truncate">{displayName}</span>
					</div>
				{/if}
				<a href={resolveHref(profileHref)} onclick={() => (isOpen = false)}>
					<Icon icon={personIcon} aria-hidden="true" />
					<span>View profile</span>
				</a>
				<form method="POST" action="/auth/logout">
					<button type="submit">
						<Icon icon={logoutIcon} aria-hidden="true" />
						<span>Log out</span>
					</button>
				</form>
			</nav>
		{/if}
	{:else}
		<a class="trigger guest-trigger" href={resolveHref(profileHref)} data-sveltekit-reload
			>{displayName}</a
		>
	{/if}
</div>

<style>
	.profile-menu {
		--musify-profile-menu-width: 200px;
		position: relative;
		flex-shrink: 0;
		z-index: 3;
	}
	.trigger {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-medium);
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
		cursor: pointer;
	}
	.guest-trigger {
		text-decoration: none;
	}
	.menu {
		position: absolute;
		top: calc(100% + var(--musify-spacing-small));
		right: 0;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		box-sizing: border-box;
		width: var(--musify-profile-menu-width);
		padding: var(--musify-spacing-extra-small);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-dropdown);
		box-shadow: none;
	}
	.menu a,
	.menu button {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-height: var(--musify-menu-item-height);
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}
	.menu a :global(svg),
	.menu button :global(svg) {
		flex: 0 0 var(--musify-icon-size-profile-menu);
		width: var(--musify-icon-size-profile-menu);
		height: var(--musify-icon-size-profile-menu);
		color: var(--musify-color-icon-secondary);
	}
	.menu a:hover,
	.menu button:not(:disabled):hover {
		background: var(--musify-color-bg-raised);
	}
	.menu button:disabled {
		opacity: var(--musify-disabled-opacity-low);
		cursor: not-allowed;
	}
	form {
		margin: 0;
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 4;
		padding: 0;
		border: 0;
		background: rgb(0 0 0 / 0.6);
	}
	.menu.sheet {
		position: fixed;
		inset: auto 0 0;
		z-index: 5;
		width: 100%;
		padding: var(--musify-spacing-medium) var(--musify-spacing-small)
			calc(var(--musify-spacing-medium) + env(safe-area-inset-bottom));
		border-radius: 20px 20px 0 0;
	}
	.menu.sheet a,
	.menu.sheet button {
		min-height: 56px;
		padding-inline: var(--musify-spacing-medium);
		border-radius: var(--musify-radius-medium);
		font-size: var(--musify-font-size-medium);
	}
	.sheet-handle {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
	}
	.sheet-grab {
		flex: 0 0 4px;
		width: 36px;
		margin: 0 auto;
		border-radius: 2px;
		background: var(--musify-color-text-secondary);
		opacity: 0.5;
	}
	.sheet-title {
		padding: 0 var(--musify-spacing-medium);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-semibold, 600);
		line-height: var(--musify-line-height-large);
	}
	/* Narrow headers keep only the avatar; the name stays available to screen readers. */
	@container application (max-width: 1024px) {
		.name {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
</style>
