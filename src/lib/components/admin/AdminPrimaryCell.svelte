<script lang="ts">
	import AdminResourceIcon from '#lib/components/admin/AdminResourceIcon.svelte';
	import type { AdminResourceKind } from '#lib/types/admin';

	type Props = {
		kind: AdminResourceKind | 'user';
		name: string;
	};

	let { kind, name }: Props = $props();
</script>

<span class="primary">
	<AdminResourceIcon {kind} />
	<span class="name" title={name}>{name}</span>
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
</style>
