<script lang="ts">
	import { menuTransition } from '#lib/utils/menu-transition.ts';
	import Icon from '@iconify/svelte';
	import logoutIcon from '@iconify-icons/material-symbols/logout-rounded';
	import personOutlineIcon from '@iconify-icons/material-symbols/person-outline-rounded';

	import Avatar from '#lib/components/ui/Avatar.svelte';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type Props = {
		displayName: string;
		initials: string;
		profileHref: string;
		isAuthenticated: boolean;
		profilePending?: boolean;
	};

	let {
		displayName,
		initials,
		profileHref,
		isAuthenticated,
		profilePending = false
	}: Props = $props();
	const menuId = $props.id();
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
			<nav class="menu" in:menuTransition out:menuTransition id={menuId} aria-label="Cuenta">
				<a
					href={profilePending ? undefined : resolveHref(profileHref)}
					aria-disabled={profilePending || undefined}
					tabindex={profilePending ? -1 : undefined}
					onclick={() => (isOpen = false)}
				>
					<Icon icon={personOutlineIcon} aria-hidden="true" />
					<span>Ver perfil</span>
				</a>
				<form method="POST" action="/auth/logout">
					<button type="submit">
						<Icon icon={logoutIcon} aria-hidden="true" />
						<span>Cerrar sesión</span>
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
	.menu a:not([aria-disabled]):hover,
	.menu button:not(:disabled):hover {
		background: var(--musify-color-bg-raised);
	}
	.menu button:disabled,
	.menu a[aria-disabled] {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.trigger:focus-visible,
	.menu a:focus-visible,
	.menu button:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
	form {
		margin: 0;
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
