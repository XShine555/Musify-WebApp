<script lang="ts">
	import AlbumEditor from '#lib/components/albums/AlbumEditor.svelte';
	import type { PageProps } from '#route-types/(app)/albums/[id]/edit';

	let { data }: PageProps = $props();
</script>

{#key data.original.id}
	<AlbumEditor original={data.original} songs={data.songs} />
{/key}
