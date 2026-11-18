<script lang="ts">
	import { themeHref, type Theme } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type Props = {
		name: string;
		userId?: string;
		theme: Theme;
		illustrative?: boolean;
	};

	let { name, userId, theme, illustrative = false }: Props = $props();

	const href = $derived.by(() => {
		let profileId = userId;

		if (
			profileId &&
			(!/^[1-9]\d{0,18}$/.test(profileId) || BigInt(profileId) > 9223372036854775807n)
		) {
			profileId = undefined;
		}

		if (!profileId && illustrative) {
			profileId = `preview-${encodeURIComponent(name)}`;
		}

		return profileId ? themeHref(`/user/${encodeURIComponent(profileId)}`, theme) : null;
	});
</script>

{#if href}
	<a href={resolveHref(href)}>{name}</a>
{:else}
	<span>{name}</span>
{/if}

<style>
	a {
		color: inherit;
		cursor: pointer;
		text-decoration: none;
	}

	a:hover,
	a:focus-visible {
		text-decoration: underline;
	}
</style>
