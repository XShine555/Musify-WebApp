<script lang="ts">
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add-rounded';

	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { canAddGenre, type Genre, type GenreOption } from '#lib/data/upload';
	import { searchOptions } from '#lib/utils/search-options.ts';

	type Props = {
		label: string;
		selected: readonly Genre[];
		options: readonly GenreOption[];
		isDisabled?: boolean;
		onChange: (genres: Genre[]) => void;
	};

	let { label, selected, options, isDisabled = false, onChange }: Props = $props();
	const groupId = $props.id();

	let genreSearch = $state('');
	const genreOptions = $derived(
		options.map((option) => ({
			value: option.genre,
			label: genreDisplayName(option.genre),
			disabled: !canAddGenre(selected, option, options)
		}))
	);
	const canAddAny = $derived(genreOptions.some((option) => !option.disabled));
	const dropdownOptions = $derived(
		searchOptions(genreOptions, { text: genreSearch, emptyMessage: 'No genres match this search' })
	);

	function addGenre(value: string) {
		const option = options.find((candidate) => candidate.genre === value);
		if (option && canAddGenre(selected, option, options)) {
			onChange([...selected, option.genre]);
		}
	}
</script>

<div class="field" role="group" aria-labelledby={groupId}>
	<span class="label" id={groupId}>{label}</span>
	<div class="tags">
		{#each selected as genre (genre)}
			<GenrePill
				label={genre}
				variant="neutral-rounded"
				disabled={isDisabled}
				onRemove={() => onChange(selected.filter((item) => item !== genre))}
			/>
		{/each}
		<Dropdown
			label="Add genre"
			variant="music"
			options={dropdownOptions}
			disabled={isDisabled || !canAddAny}
			search={{ label: 'Search genres', placeholder: 'Search genres…' }}
			bind:searchText={genreSearch}
			onSelect={addGenre}
		>
			{#snippet trigger()}
				<Icon class="add-genre-icon" icon={addIcon} aria-hidden="true" />
			{/snippet}
		</Dropdown>
	</div>
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	.tags {
		--musify-genre-pill-neutral-background: var(--musify-color-bg-on-raised);
		--musify-genre-pill-neutral-hover-background: var(--musify-color-bg-on-raised);
		--musify-dropdown-icon-trigger-size: 24px;
		/* One row of 30px pills fits the 44px field height, so adding a tag never resizes the field. */
		--musify-tag-field-padding-block: 7px;
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		min-height: var(--musify-select-field-height-default);
		padding: var(--musify-tag-field-padding-block) var(--musify-spacing-medium);
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
	}

	.tags :global(svg.add-genre-icon) {
		width: 16px;
		height: 16px;
	}
</style>
