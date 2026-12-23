<script lang="ts">
	import { getContext, type Snippet } from 'svelte';

	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import {
		describeQueueContext,
		groupUpcomingEntries,
		type UpcomingEntry,
		type UpcomingQueue
	} from '#lib/data/queue';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';

	type Props = {
		upcoming: UpcomingQueue;
		/** Rows to draw, counted across every section. */
		visibleCount: number;
		row: Snippet<[UpcomingEntry]>;
	};

	let { upcoming, visibleCount, row }: Props = $props();

	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const context = $derived(playback.snapshot?.context ?? null);
	const isAutoplayEnabled = $derived(playback.snapshot?.isAutoplayEnabled ?? true);
	const groups = $derived(
		groupUpcomingEntries({ ...upcoming, tracks: upcoming.tracks.slice(0, visibleCount) })
	);
	const isAutoplayReached = $derived(
		visibleCount >= upcoming.tracks.length || groups.autoplay.length > 0
	);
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
			<button type="button" onclick={() => playback.controller?.clearUpcoming()}>Clear</button>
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
				bind:checked={
					() => isAutoplayEnabled, (isEnabled) => playback.controller?.setAutoplay(isEnabled)
				}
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
