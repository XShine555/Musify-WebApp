<script lang="ts">
	import type { Snippet } from 'svelte';

	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import {
		describeQueueContext,
		groupUpcomingEntries,
		type QueueContextSummary,
		type QueueSection,
		type UpcomingEntry
	} from '#lib/data/queue';
	import type { PlaybackTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly PlaybackTrack[];
		entryIds: readonly string[];
		sections: readonly QueueSection[];
		/** Rows to draw, counted across every section. */
		visibleCount: number;
		context: QueueContextSummary | null;
		isAutoplayEnabled: boolean;
		isIllustrative: boolean;
		onClear: () => void;
		onAutoplayChange: (isEnabled: boolean) => void;
		row: Snippet<[UpcomingEntry]>;
	};

	let {
		tracks,
		entryIds,
		sections,
		visibleCount,
		context,
		isAutoplayEnabled,
		isIllustrative,
		onClear,
		onAutoplayChange,
		row
	}: Props = $props();

	const groups = $derived(
		groupUpcomingEntries({ tracks: tracks.slice(0, visibleCount), entryIds, sections })
	);
	const isAutoplayReached = $derived(visibleCount >= tracks.length || groups.autoplay.length > 0);
	const autoplayDescription = $derived(
		isAutoplayEnabled
			? 'Similar songs keep playing when your music ends.'
			: 'Playback stops when your music ends.'
	);
</script>

{#snippet rows(entries: readonly UpcomingEntry[])}
	<div class="rows" role="list">
		{#each entries as entry (entry.key)}
			{@render row(entry)}
		{/each}
	</div>
{/snippet}

{#if groups.manual.length > 0}
	<section aria-label="Next in queue">
		<div class="heading">
			<h4>Next in queue</h4>
			<button type="button" disabled={isIllustrative} onclick={onClear}>Clear</button>
		</div>
		{@render rows(groups.manual)}
	</section>
{/if}
{#if groups.context.length > 0}
	<section aria-label={describeQueueContext(context)}>
		<div class="heading"><h4>{describeQueueContext(context)}</h4></div>
		{@render rows(groups.context)}
	</section>
{/if}
{#if isAutoplayReached}
	<section aria-label="Autoplay">
		<div class="autoplay">
			<SwitchField
				label="Autoplay"
				description={autoplayDescription}
				bind:checked={() => isAutoplayEnabled, onAutoplayChange}
			/>
		</div>
		{@render rows(groups.autoplay)}
	</section>
{/if}

<style>
	section {
		display: flex;
		flex-direction: column;
	}

	section + section {
		margin-block-start: var(--musify-spacing-medium);
	}

	.rows {
		display: flex;
		flex-direction: column;
	}

	.heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-small);
		padding-block: var(--musify-spacing-extra-small);
	}

	.autoplay {
		padding-block: var(--musify-spacing-extra-small);
	}

	h4 {
		min-width: 0;
		margin: 0;
		overflow: hidden;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.heading button {
		flex-shrink: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-accent-primary);
		font: inherit;
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
	}

	@container application (max-width: 1024px) {
		h4 {
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-heading-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-line-height-heading-medium);
			letter-spacing: normal;
		}

		.heading button {
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-regular);
		}
	}
</style>
