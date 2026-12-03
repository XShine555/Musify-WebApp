<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add-rounded';

	import GenrePill from '#lib/components/catalog/GenrePill.svelte';

	/** A tag with `onRemove` shows a remove button, such as a co-author the administrator can take off. */
	type Tag = {
		key: string;
		label: string;
		onRemove?: () => void;
	};

	type Props = {
		label: string;
		tags: readonly Tag[];
		isDisabled?: boolean;
	} & (
		| { control: Snippet; addLabel?: never; addUnavailableReason?: never }
		| { control?: never; addLabel: string; addUnavailableReason: string }
	);

	let {
		label,
		tags,
		control,
		addLabel,
		addUnavailableReason,
		isDisabled = false
	}: Props = $props();
	const groupId = $props.id();
</script>

<div class="field" role="group" aria-labelledby={groupId}>
	<span class="label" id={groupId}>{label}</span>
	<div class="tags">
		{#each tags as tag (tag.key)}
			<GenrePill
				label={tag.label}
				variant="neutral-rounded"
				disabled={isDisabled}
				onRemove={tag.onRemove}
				removeLabel={`Remove ${tag.label}`}
			/>
		{/each}
		{#if control}
			{@render control()}
		{:else}
			<button type="button" aria-label={addLabel} title={addUnavailableReason} disabled>
				<Icon icon={addIcon} aria-hidden="true" />
			</button>
		{/if}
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
		/* One row of 30px pills fits the 44px field height, so the field matches the text inputs. */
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

	button {
		display: inline-grid;
		place-items: center;
		width: 24px;
		height: 24px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: not-allowed;
	}

	button :global(svg) {
		width: 16px;
		height: 16px;
	}
</style>
