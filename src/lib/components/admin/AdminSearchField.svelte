<script lang="ts">
	import searchIcon from '@iconify-icons/material-symbols/search';

	import SearchField from '#lib/components/ui/SearchField.svelte';

	type Props = {
		label: string;
		placeholder: string;
		value?: string;
	};

	let { label, placeholder, value = $bindable('') }: Props = $props();
</script>

<div class="search">
	<SearchField {label} {placeholder} icon={searchIcon} variant="music" bind:value />
</div>

<style>
	.search {
		--musify-admin-search-width: 350px;
		flex: 0 1 var(--musify-admin-search-width);
		min-width: 0;
	}

	@container application (max-width: 1024px) {
		.search {
			flex: 1 1 100%;
		}
	}
</style>
