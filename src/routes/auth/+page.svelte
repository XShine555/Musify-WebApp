<script lang="ts">
	import type { PageProps } from '#route-types/auth';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Acceso y registro - Musify</title>
</svelte:head>

<main>
	<h1>Acceso a Musify</h1>

	{#if data.configured}
		<p>Continúa con tu cuenta de Zitadel.</p>
		<a
			href={resolveHref(`/auth/login?returnTo=${encodeURIComponent(data.returnTo)}`)}
			data-sveltekit-reload
		>
			Iniciar sesión
		</a>
		<p>
			<a
				href={resolveHref(
					`/auth/login?mode=register&returnTo=${encodeURIComponent(data.returnTo)}`
				)}
				data-sveltekit-reload
			>
				Crear una cuenta
			</a>
		</p>
	{:else}
		<p>El acceso y el registro todavía no están disponibles.</p>
	{/if}

	<p><a href={resolveHref('/')}>Volver al inicio</a></p>
</main>
