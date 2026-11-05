<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>Mixes - Musify</title></svelte:head>

<div class="mixes-fallback">
	<p>Open a mix from Made for you.</p>
	<a href={page.url.searchParams.get('theme') === 'light' ? '/?theme=light' : '/'}>Back to Home</a>
</div>

<style>
	.mixes-fallback {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		padding: 17px 38px;
		color: var(--musify-color-text-secondary);
	}
	.mixes-fallback a {
		color: var(--musify-color-text-primary);
	}
</style>
