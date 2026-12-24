<script lang="ts">
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import { toAdminCoverSrc } from '#lib/data/admin';
	import { describeCollectionCover } from '#lib/data/playlists';
	import type { AdminResourceKind } from '#lib/types/admin';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';

	type Props = {
		resource: { kind: AdminResourceKind; id: string };
		/** The new cover, or null to keep the current one. */
		cover: File | null;
		isDisabled: boolean;
	};

	let { resource, cover = $bindable(), isDisabled }: Props = $props();

	const preview = new ObjectUrlPreview();
	let errorMessage = $state('');

	function chooseCover(file: File) {
		try {
			describeCollectionCover(file);
			cover = file;
			preview.show(file);
			errorMessage = '';
		} catch (failure) {
			errorMessage = failure instanceof Error ? failure.message : 'Invalid cover.';
		}
	}
</script>

<CoverField
	label="Cover"
	src={preview.url ?? toAdminCoverSrc(resource.kind, resource.id, 'medium')}
	accept="image/jpeg,image/png"
	{isDisabled}
	onSelect={chooseCover}
/>
{#if errorMessage}<p class="error" role="alert">{errorMessage}</p>{/if}

<style>
	.error {
		margin: 0;
		color: var(--musify-color-status-error);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
</style>
