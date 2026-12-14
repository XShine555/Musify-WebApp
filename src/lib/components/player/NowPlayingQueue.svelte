<script lang="ts">
	import Icon from '@iconify/svelte';
	import chevronRightRoundedIcon from '@iconify-icons/material-symbols/chevron-right-rounded';
	import LikeButton from '#lib/components/player/LikeButton.svelte';
	import closeRoundedIcon from '@iconify-icons/material-symbols/close-rounded';

	import IconButton from '#lib/components/ui/IconButton.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import { resolveQueueMove, type QueueMove } from '#lib/data/queue';
	import type { PlaybackTrack } from '#lib/types/music';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type Props = {
		currentTrack: PlaybackTrack;
		tracks: readonly PlaybackTrack[];
		entryIds: readonly string[];
		onClear: () => void;
		onMove: (move: QueueMove) => void;
		isIllustrative: boolean;
		isLiked: boolean;
		onClose: () => void;
		onLike: () => void;
		nowPlayingHref: string;
		likePending?: boolean;
	};

	let {
		currentTrack,
		tracks,
		entryIds,
		onClear,
		onMove,
		isIllustrative,
		isLiked,
		onClose,
		onLike,
		nowPlayingHref,
		likePending = false
	}: Props = $props();

	// Playing a long playlist queues every song: rows are drawn in batches as the panel scrolls.
	const VISIBLE_BATCH_SIZE = 30;

	let visibleCount = $state(VISIBLE_BATCH_SIZE);
	let draggedEntryId = $state<string | null>(null);
	let dropTarget = $state<{ move: QueueMove; lineTopPixels: number } | null>(null);

	const visibleTracks = $derived(tracks.slice(0, visibleCount));
	const queueSummary = $derived(`${tracks.length} song${tracks.length === 1 ? '' : 's'} up next`);

	function startDrag(event: DragEvent, entryId: string) {
		if (!event.dataTransfer) {
			return;
		}

		// Firefox only starts a drag that carries data.
		event.dataTransfer.setData('text/plain', entryId);
		event.dataTransfer.effectAllowed = 'move';
		draggedEntryId = entryId;
	}

	function dragOver(event: DragEvent) {
		if (!draggedEntryId) {
			return;
		}

		// Accepting the gaps between rows too keeps the last indicated position droppable.
		event.preventDefault();

		const row =
			event.target instanceof Element
				? event.target.closest<HTMLElement>('[data-queue-entry-id]')
				: null;
		const overEntryId = row?.dataset.queueEntryId;
		if (!row || !overEntryId) {
			return;
		}

		const bounds = row.getBoundingClientRect();
		const isAfter = event.clientY > bounds.top + bounds.height / 2;
		const move = resolveQueueMove(entryIds, { entryId: draggedEntryId, overEntryId, isAfter });
		// No line where dropping would leave the order as it is.
		dropTarget = move
			? { move, lineTopPixels: row.offsetTop + (isAfter ? row.offsetHeight : 0) }
			: null;
	}

	function dragLeave(event: DragEvent & { currentTarget: HTMLElement }) {
		const next = event.relatedTarget;
		if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
			dropTarget = null;
		}
	}

	function drop(event: DragEvent) {
		if (!draggedEntryId) {
			return;
		}

		event.preventDefault();

		const move = dropTarget?.move;
		endDrag();

		if (move) {
			onMove(move);
		}
	}

	function endDrag() {
		draggedEntryId = null;
		dropTarget = null;
	}
</script>

{#snippet clearButton()}
	{#if tracks.length > 0}
		<button type="button" disabled={isIllustrative} onclick={onClear}>Clear</button>
	{/if}
{/snippet}

<aside aria-label="Now playing queue">
	<div class="header">
		<h2>NOW PLAYING</h2>
		<IconButton label="Close queue" icon={closeRoundedIcon} onclick={onClose} />
	</div>
	<div class="mobile-header">
		<button class="mobile-back" type="button" aria-label="Back to Home" onclick={onClose}>
			<Icon icon={chevronRightRoundedIcon} aria-hidden="true" />
		</button>
		<div class="mobile-heading">
			<h1>Queue</h1>
			<p>{queueSummary}</p>
		</div>
	</div>

	<a class="current-cover" href={resolveHref(nowPlayingHref)} aria-label="Open now playing">
		<CoverImage src={currentTrack.coverSrc} loading="eager" />
	</a>
	<div class="current-details">
		<div class="current-text">
			<h3>{currentTrack.title}</h3>
			<p>{currentTrack.artist}</p>
		</div>
		<LikeButton
			trackId={currentTrack.id}
			{isLiked}
			label={isLiked ? 'Unlike current track' : 'Like current track'}
			{onLike}
			disabled={likePending}
		/>
	</div>
	<div class="mobile-now-playing-label">Now playing</div>
	<div class="mobile-current-track">
		<a
			class="mobile-current-cover"
			href={resolveHref(nowPlayingHref)}
			aria-label="Open now playing"
		>
			<CoverImage src={currentTrack.coverSrc} loading="eager" />
		</a>
		<div class="mobile-current-details">
			<h3>{currentTrack.title}</h3>
			<p>{currentTrack.artist}</p>
		</div>
	</div>

	<hr />
	<div class="up-next">
		<h4>UP NEXT</h4>
		{@render clearButton()}
	</div>
	{#if tracks.length === 0}
		<div class="empty-queue" aria-live="polite">
			<p class="empty-title">Your queue is empty</p>
			<p class="empty-description">Add songs to keep the music going.</p>
		</div>
	{/if}
	<div class="mobile-up-next">
		<h4>Up next</h4>
		{@render clearButton()}
	</div>
	<div class="queue-list" role="list" ondragover={dragOver} ondragleave={dragLeave} ondrop={drop}>
		{#each visibleTracks as track, index (entryIds[index] ?? index)}
			{@const entryId = entryIds[index]}
			<div
				class="queue-item"
				class:is-dragged={draggedEntryId !== null && draggedEntryId === entryId}
				role="listitem"
				draggable={Boolean(entryId)}
				ondragstart={(event) => startDrag(event, entryId)}
				ondragend={endDrag}
				data-context-menu-kind="track"
				data-queue-entry-id={entryId}
				data-track-id={track.id}
				data-track-title={track.title}
				data-track-artist={track.artist}
				data-track-duration="0"
				data-track-cover={track.coverSrc ?? ''}
			>
				<div class="cover">
					<CoverImage src={track.coverSrc} />
				</div>
				<div class="track-details">
					<span class="title">{track.title}</span>
					<span class="artist">{track.artist}</span>
				</div>
			</div>
		{/each}
		{#if dropTarget}
			<div class="drop-line" style:top="{dropTarget.lineTopPixels}px" aria-hidden="true"></div>
		{/if}
	</div>
	<InfiniteScrollTrigger
		hasMore={visibleCount < tracks.length}
		isLoading={false}
		hasError={false}
		onLoadMore={() => (visibleCount += VISIBLE_BATCH_SIZE)}
		onRetry={() => (visibleCount += VISIBLE_BATCH_SIZE)}
	/>
</aside>

<style>
	aside {
		--musify-queue-current-cover-size: 247px;
		--musify-queue-current-cover-radius: 15px;
		--musify-queue-item-cover-radius: 9px;
		--musify-queue-secondary-line-height: 17px;
		--musify-queue-mobile-header-height: 60px;
		--musify-queue-mobile-current-card-height: 120px;
		--musify-queue-mobile-now-playing-label-margin-top: 20px;
		--musify-queue-mobile-label-margin-bottom: 13px;
		--musify-queue-mobile-label-line-height: 15px;
		--musify-queue-mobile-current-cover-size: 96px;
		--musify-queue-mobile-back-size: 48px;
		--musify-queue-desktop-item-cover-size: 46px;
		--musify-queue-compact-item-cover-size: 48px;
		--musify-queue-compact-item-height: 72px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-compact);
		position: relative;
		z-index: 1;
		width: var(--musify-shell-queue-width);
		height: 100%;
		max-height: 100%;
		padding: var(--musify-spacing-compact);
		border-radius: var(--musify-shell-queue-border-radius);
		background: transparent;
		overflow-y: auto;
		overscroll-behavior-y: contain;
	}

	aside > * {
		flex-shrink: 0;
	}
	.mobile-header,
	.mobile-now-playing-label,
	.mobile-current-track,
	.mobile-up-next {
		display: none;
	}

	.header,
	.current-details {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
	}

	h2,
	h3,
	h4,
	p {
		margin: 0;
	}

	h2 {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}

	.current-cover {
		display: block;
		height: var(--musify-queue-current-cover-size);
		overflow: hidden;
		border-radius: var(--musify-queue-current-cover-radius);
		background: var(--musify-color-bg-image-placeholder);
	}
	.current-cover,
	.mobile-current-cover {
		color: inherit;
		cursor: pointer;
		text-decoration: none;
	}
	.current-cover:focus-visible,
	.mobile-current-cover:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset-artwork);
	}

	.current-text,
	.track-details {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}

	h3 {
		font-size: var(--musify-font-size-heading-small);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-metric);
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-queue-secondary-line-height);
	}

	hr {
		width: 100%;
		height: 1px;
		margin: 0;
		border: 0;
		background: var(--musify-color-border-subtle);
	}

	h4 {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}
	.up-next {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.up-next button {
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-accent-primary);
		font: inherit;
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}
	.empty-queue {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		padding-top: var(--musify-spacing-medium);
	}
	.empty-title,
	.empty-description {
		margin: 0;
		text-align: center;
	}
	.empty-title {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-extra-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
	}
	.empty-description {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-medium);
	}

	/* Rows pad half the space between songs each, so a row edge is the middle of that space. */
	.queue-list {
		display: flex;
		position: relative;
		flex-direction: column;
		margin-block: calc(var(--musify-spacing-extra-small) * -1);
	}

	/* Off-screen rows skip layout and paint; the size keeps the scroll length stable. */
	.queue-item {
		display: flex;
		align-items: center;
		content-visibility: auto;
		contain-intrinsic-size: auto var(--musify-queue-desktop-item-cover-size);
		gap: var(--musify-spacing-compact);
		padding-block: var(--musify-spacing-extra-small);
	}

	.queue-item[draggable='true'] {
		cursor: grab;
		user-select: none;
	}

	/* The artwork would otherwise start its own image drag. */
	.queue-item :global(img) {
		pointer-events: none;
	}

	.queue-item.is-dragged {
		opacity: 0.4;
	}

	/* Outside the rows: content-visibility would clip a line centered on a row edge. */
	.drop-line {
		position: absolute;
		right: 0;
		left: 0;
		height: 1px;
		background: var(--musify-color-accent-primary);
		pointer-events: none;
		transform: translateY(-50%);
	}

	.cover {
		width: var(--musify-queue-desktop-item-cover-size);
		height: var(--musify-queue-desktop-item-cover-size);
		flex-shrink: 0;
		overflow: hidden;
		border-radius: var(--musify-queue-item-cover-radius);
		background: var(--musify-color-bg-image-placeholder);
	}

	.title {
		font-size: var(--musify-font-size-extra-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
	}

	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
	}

	@container application (max-width: 1024px) {
		aside {
			width: 100%;
			height: 100%;
			max-height: none;
			gap: 0;
			padding: var(--musify-spacing-large);
			border-radius: 0;
			background: var(--musify-color-bg-base);
		}

		.header,
		.current-cover,
		.current-details,
		hr,
		.up-next {
			display: none;
		}

		.mobile-header {
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			height: var(--musify-queue-mobile-header-height);
		}

		.mobile-back {
			box-sizing: border-box;
			display: grid;
			flex: 0 0 var(--musify-queue-mobile-back-size);
			place-items: center;
			width: var(--musify-queue-mobile-back-size);
			height: var(--musify-queue-mobile-back-size);
			padding: 0;
			border: 0;
			border-radius: var(--musify-radius-fully-rounded);
			background: transparent;
			color: var(--musify-color-icon-secondary);
		}

		.mobile-back:hover {
			background: var(--musify-color-bg-surface);
		}

		.mobile-back :global(svg) {
			width: var(--musify-icon-size-navigation);
			height: var(--musify-icon-size-navigation);
			transform: rotate(180deg);
		}

		.mobile-heading {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			min-width: 0;
		}

		.mobile-heading h1,
		.mobile-heading p {
			margin: 0;
		}

		.mobile-heading h1 {
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-heading-large);
			font-weight: var(--musify-font-weight-semi-bold);
			line-height: var(--musify-line-height-page-title);
			letter-spacing: var(--musify-letter-spacing-tight04);
		}

		.mobile-heading p {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-line-height-large);
		}

		.mobile-now-playing-label {
			display: block;
			margin-top: var(--musify-queue-mobile-now-playing-label-margin-top);
			margin-bottom: var(--musify-queue-mobile-label-margin-bottom);
			color: var(--musify-color-text-secondary);
			font-family: var(--musify-font-family-dm-sans), sans-serif;
			font-size: var(--musify-font-size-extra-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-queue-mobile-label-line-height);
		}

		.mobile-current-track {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-medium);
			width: 100%;
			height: var(--musify-queue-mobile-current-card-height);
			padding: var(--musify-spacing-small);
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-surface);
		}

		.mobile-current-cover {
			display: block;
			flex: 0 0 var(--musify-queue-mobile-current-cover-size);
			width: var(--musify-queue-mobile-current-cover-size);
			height: var(--musify-queue-mobile-current-cover-size);
			border-radius: var(--musify-radius-medium);
			overflow: hidden;
			background: var(--musify-color-bg-image-placeholder);
		}

		.mobile-current-details {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-extra-small);
			min-width: 0;
			font-family: var(--musify-font-family-dm-sans), sans-serif;
		}

		.mobile-current-details h3,
		.mobile-current-details p {
			margin: 0;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.mobile-current-details h3 {
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-heading-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-line-height-heading-medium);
		}

		.mobile-current-details p {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-queue-secondary-line-height);
		}

		.mobile-up-next {
			display: flex;
			align-items: center;
			justify-content: space-between;
			height: var(--musify-line-height-heading-medium);
			margin-top: var(--musify-spacing-extra-large);
			margin-bottom: var(--musify-spacing-compact);
		}

		.mobile-up-next h4 {
			color: var(--musify-color-text-primary);
			font-family: var(--musify-font-family-dm-sans), sans-serif;
			font-size: var(--musify-font-size-heading-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-line-height-heading-medium);
		}

		.mobile-up-next button {
			padding: 0;
			border: 0;
			background: transparent;
			color: var(--musify-color-accent-primary);
			font-family: var(--musify-font-family-dm-sans), sans-serif;
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-queue-secondary-line-height);
		}
		.empty-queue {
			display: none;
		}

		.queue-list {
			margin-block: 0;
		}

		.queue-item {
			box-sizing: border-box;
			flex: 0 0 var(--musify-queue-compact-item-height);
			contain-intrinsic-size: auto var(--musify-queue-compact-item-height);
			gap: var(--musify-spacing-small);
			height: var(--musify-queue-compact-item-height);
			padding: var(--musify-spacing-small);
			border-radius: var(--musify-radius-medium);
		}

		.cover {
			width: var(--musify-queue-compact-item-cover-size);
			height: var(--musify-queue-compact-item-cover-size);
			border-radius: var(--musify-radius-small);
		}

		.title {
			font-size: var(--musify-font-size-medium);
			line-height: var(--musify-line-height-size21);
		}

		.artist {
			font-size: var(--musify-font-size-label);
			line-height: var(--musify-queue-secondary-line-height);
		}
	}
</style>
