<script lang="ts">
	import { page } from '$app/state';

	type Props = {
		name: string;
		userId?: string;
		illustrative?: boolean;
	};

	let { name, userId, illustrative = false }: Props = $props();
	const isIllustrative = $derived(
		illustrative || ('isIllustrative' in page.data && page.data.isIllustrative === true)
	);

	const href = $derived.by(() => {
		let profileId = userId;

		if (
			profileId &&
			(!/^[1-9]\d{0,18}$/.test(profileId) || BigInt(profileId) > 9223372036854775807n)
		) {
			profileId = undefined;
		}

		if (!profileId && isIllustrative) {
			profileId = `preview-${encodeURIComponent(name)}`;
		}

		if (!profileId) {
			return null;
		}

		const theme = page.url.searchParams.get('theme') === 'light' ? '?theme=light' : '';
		return `/user/${encodeURIComponent(profileId)}${theme}`;
	});
</script>

{#if href}
	<a {href}>{name}</a>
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
