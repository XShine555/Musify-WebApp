<script lang="ts">
	import Icon from '@iconify/svelte';
	import personIcon from '@iconify-icons/material-symbols/person-outline-rounded';

	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import type { AdminResourceKind } from '#lib/types/admin';

	type Props = {
		kind: AdminResourceKind | 'user';
	};

	let { kind }: Props = $props();
</script>

<span class="tile" class:round={kind === 'user'} aria-hidden="true">
	{#if kind === 'user'}
		<span class="user-icon"><Icon icon={personIcon} /></span>
	{:else}
		<EmptyCover type={kind} />
	{/if}
</span>

<style>
	.tile {
		display: grid;
		flex: 0 0 var(--musify-admin-resource-tile-size, 48px);
		place-items: center;
		width: var(--musify-admin-resource-tile-size, 48px);
		height: var(--musify-admin-resource-tile-size, 48px);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
		color: var(--musify-color-text-primary);
	}

	.tile.round {
		border-radius: var(--musify-radius-fully-rounded);
	}

	/* Same icon proportion as EmptyCover so every resource tile reads alike. */
	.user-icon {
		display: block;
		width: 35%;
		aspect-ratio: 1;
	}

	.user-icon :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
