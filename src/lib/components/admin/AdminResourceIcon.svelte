<script lang="ts">
	import Icon from '@iconify/svelte';
	import personIcon from '@iconify-icons/material-symbols/person-outline-rounded';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import type { AdminResourceKind } from '#lib/types/admin';

	type Props = {
		kind: AdminResourceKind | 'user';
		/** The resource's artwork; the placeholder shows while it is missing or fails. */
		coverSrc?: string;
	};

	let { kind, coverSrc }: Props = $props();
</script>

<span class="tile" class:round={kind === 'user'} aria-hidden="true">
	{#if kind === 'user'}
		<span class="user-icon"><Icon icon={personIcon} /></span>
	{:else if coverSrc}
		<CoverImage src={coverSrc} type={kind} />
	{:else}
		<EmptyCover type={kind} />
	{/if}
</span>

<style>
	.tile {
		--musify-admin-resource-tile-size-default: var(--musify-data-table-cover-size);
		display: grid;
		flex: 0 0 var(--musify-admin-resource-tile-size, var(--musify-admin-resource-tile-size-default));
		place-items: center;
		width: var(--musify-admin-resource-tile-size, var(--musify-admin-resource-tile-size-default));
		height: var(--musify-admin-resource-tile-size, var(--musify-admin-resource-tile-size-default));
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
