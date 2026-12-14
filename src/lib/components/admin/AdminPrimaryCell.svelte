<script lang="ts">
	import AdminResourceIcon from '#lib/components/admin/AdminResourceIcon.svelte';
	import { resolveHref } from '#lib/utils/resolve-href';
	import type { AdminResourceKind, AdminRowAction } from '#lib/types/admin';

	type Props = {
		kind: AdminResourceKind | 'user';
		name: string;
		coverSrc?: string;
		/** Makes the whole row open a page or run an action, such as playing a song. */
		action?: AdminRowAction | null;
	};

	let { kind, name, coverSrc, action = null }: Props = $props();
</script>

<span class="primary">
	<AdminResourceIcon {kind} {coverSrc} />
	{#if action?.kind === 'link'}
		<a class="name" data-bone="text" href={resolveHref(action.href)} aria-label={action.label}
			>{name}</a
		>
	{:else if action?.kind === 'button'}
		<button
			class="name"
			data-bone="text"
			type="button"
			aria-label={action.label}
			onclick={action.onActivate}>{name}</button
		>
	{:else}
		<span class="name" data-bone="text" title={name}>{name}</span>
	{/if}
</span>

<style>
	.primary {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}

	.name {
		overflow: hidden;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	a.name,
	button.name {
		min-width: 0;
		padding: 0;
		border: 0;
		background: none;
		font-family: inherit;
		text-align: start;
		text-decoration: none;
		cursor: pointer;
	}

	/* Stretches the name over its whole row, so the row background opens or plays it. */
	a.name::after,
	button.name::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--musify-radius-medium);
	}

	a.name:focus-visible,
	button.name:focus-visible {
		outline: none;
	}

	a.name:focus-visible::after,
	button.name:focus-visible::after {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: calc(var(--musify-focus-ring-offset) * -1);
	}
</style>
