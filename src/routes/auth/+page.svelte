<script lang="ts">
	import type { PageProps } from '#route-types/auth';
	import { resolveHref } from '#lib/utils/resolve-href';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign in - Musify</title>
</svelte:head>

<main>
	<h1>Sign in to Musify</h1>

	{#if data.configured}
		<p>Continue with your Zitadel account.</p>
		<a
			href={resolveHref(`/auth/login?returnTo=${encodeURIComponent(data.returnTo)}`)}
			data-sveltekit-reload
		>
			Sign in
		</a>
	{:else}
		<p>Sign-in is not available yet.</p>
	{/if}

	<p><a href={resolveHref('/')}>Back to home</a></p>
</main>
