<script lang="ts">
	import AlbumEditor from '#lib/components/albums/AlbumEditor.svelte';
	import type { PageProps } from '#route-types/(app)/albums/create';

	let { data }: PageProps = $props();
</script>

<AlbumEditor songs={data.tracks} />
