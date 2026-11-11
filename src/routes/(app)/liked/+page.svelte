<script lang="ts">
	import { getContext } from 'svelte';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import heartIcon from '@iconify-icons/ant-design/heart-filled';
	import Icon from '@iconify/svelte';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';
	import favoriteIcon from '@iconify-icons/material-symbols/favorite';
	import favoriteOutlineIcon from '@iconify-icons/material-symbols/favorite-outline-rounded';

	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import CollectionHeader from '#lib/components/music/CollectionHeader.svelte';
	import SongTable from '#lib/components/music/SongTable.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/liked';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const theme = $derived(resolveTheme(page.url));
	let query = $state('');
	let previousMembership: string | null = null;

	const tracks = $derived(
		data.favorites.tracks.filter(
			(track) =>
				data.isIllustrative ||
				!playback.librarySnapshot?.likedTrackIds ||
				playback.librarySnapshot.likedTrackIds.includes(track.id)
		)
	);
	const activeTrackId = $derived(
		playback.snapshot?.queue[playback.snapshot.currentIndex]?.id ??
			data.illustrativePlayback?.tracks[0]?.id ??
			null
	);
	const filteredTracks = $derived(
		tracks.filter((track) =>
			`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
	const durationSeconds = $derived(
		tracks.reduce((total, track) => total + track.durationSeconds, 0)
	);
	const removalPending = $derived(
		data.isIllustrative ||
			!playback.librarySnapshot?.likedTrackIds ||
			Boolean(playback.librarySnapshot.pendingLikeId)
	);

	$effect(() => {
		const likedTrackIds = playback.librarySnapshot?.likedTrackIds;
		if (!likedTrackIds || data.isIllustrative) {
			return;
		}

		const membership = JSON.stringify([...likedTrackIds].sort());
		if (previousMembership !== null && previousMembership !== membership) {
			void invalidate('app:favorites');
		}
		previousMembership = membership;
	});

	function selectTrack(index: number) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			playback.controller?.prepareQueue(filteredTracks, index);
			return;
		}

		void playback.controller?.playQueue(filteredTracks, index);
	}

	function removeTrack(trackId: string) {
		if (removalPending || !playback.librarySnapshot?.likedTrackIds?.includes(trackId)) {
			return;
		}

		void playback.library?.toggleLike(trackId);
	}
</script>

<svelte:head><title>Favorites - Musify</title></svelte:head>

<div data-page-content class="favorites">
	<div class="mobile-favorites">
		<header class="mobile-header">
			<div class="mobile-art"><Icon icon={favoriteIcon} width="40" height="40" /></div>
			<div class="mobile-info">
				<span class="mobile-label">PLAYLIST</span>
				<h1>Favorites</h1>
				<p>Your saved songs.</p>
				<span class="mobile-meta"
					>{tracks.length}
					{tracks.length === 1 ? 'song' : 'songs'}{#if tracks.length}
						· {Math.floor(durationSeconds / 60)} min {durationSeconds % 60} s · Public{/if}</span
				>
			</div>
		</header>
		{#if tracks.length}
			<div class="mobile-controls">
				<button
					class="mobile-play"
					type="button"
					aria-label="Play favorites"
					disabled={data.isIllustrative}
					onclick={() => selectTrack(0)}
					><Icon icon={playArrowIcon} width="24" height="24" /></button
				>
				<div class="mobile-search">
					<SearchField
						label="Search liked songs"
						placeholder="Search liked songs..."
						icon={searchIcon}
						variant="table"
						bind:value={query}
					/>
				</div>
			</div>
			<div class="mobile-tracks">
				{#each filteredTracks as track, index (track.id)}
					<div class="mobile-track" class:active={track.id === activeTrackId}>
						<button
							class="mobile-track-main"
							type="button"
							data-context-menu-kind="track"
							data-track-id={track.id}
							data-track-title={track.title}
							data-track-artist={track.artist}
							data-track-duration={track.durationSeconds}
							data-track-cover={track.coverSrc ?? ''}
							data-playback-available={!data.isIllustrative}
							onclick={() => selectTrack(index)}
							aria-label={`Play ${track.title} by ${track.artist}`}
						>
							<span class="mobile-cover"
								><CoverImage src={coverSrcAtSize(track.coverSrc, 'small')} /></span
							>
							<span class="mobile-track-info"
								><span>{track.title}</span><small>{track.artist}</small></span
							>
						</button>
						<button
							class="mobile-like"
							type="button"
							aria-label={`Remove ${track.title} from favorites`}
							disabled={removalPending}
							onclick={() => removeTrack(track.id)}
							><Icon icon={heartIcon} width="24" height="24" /></button
						>
					</div>
				{/each}
			</div>
		{:else}
			<section class="mobile-empty-panel" aria-label="No favorite songs">
				<EmptyState
					title="No favorites yet"
					description="Save songs to find them here."
					icon={favoriteOutlineIcon}
					actionLabel="Explore music"
					actionHref={themeHref('/explore', theme)}
					actionSize="medium"
					contentSized
					centered
					badgeTone="raised"
				/>
			</section>
		{/if}
	</div>
	<div class="desktop-favorites">
		<CollectionHeader
			title="Favorites"
			description="Your favorite songs in one playlist"
			coverType="favorite"
			count={tracks.length}
			{durationSeconds}
			visibility="Public"
		/>
		{#if tracks.length}
			<div class="desktop-controls">
				<button
					class="desktop-play"
					type="button"
					aria-label="Play favorites"
					disabled={data.isIllustrative}
					onclick={() => selectTrack(0)}
					><Icon icon={playArrowIcon} width="24" height="24" /></button
				>
				<div class="desktop-search">
					<SearchField
						label="Search favorite songs"
						placeholder="Search your liked songs"
						icon={searchIcon}
						variant="table"
						bind:value={query}
					/>
				</div>
			</div>
		{/if}

		<section class="songs" class:empty={!tracks.length} aria-label="Favorite songs">
			{#if tracks.length}
				<div class="song-list">
					<SongTable
						tracks={filteredTracks}
						coverSize="small"
						collectionKind="favorites"
						showToolbar={false}
						{activeTrackId}
						playbackUnavailable={data.isIllustrative}
						{removalPending}
						onSelect={selectTrack}
						onRemove={removeTrack}
					/>
				</div>
			{:else}
				<div class="empty-area">
					<EmptyState
						title="No favorites yet"
						description="Save the songs you love and they’ll show up here."
						icon={searchIcon}
						actionLabel="Explore music"
						actionHref={themeHref('/explore', theme)}
						actionSize="medium"
						contentSized
						centered
						badgeTone="raised"
					/>
				</div>
			{/if}
		</section>
	</div>
</div>

<style>
	.favorites {
		--musify-scrollbar-top-inset: 0px;
		margin-top: var(--musify-page-top-inset);
		box-sizing: border-box;
		height: calc(100% - var(--musify-page-top-inset));
		min-height: 0;
		overflow-y: auto;
		padding: 0 38px;
	}
	.desktop-favorites {
		display: contents;
	}
	:global(main.has-player) .favorites {
		padding-bottom: 0;
	}
	.mobile-favorites {
		display: none;
	}
	.desktop-controls {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: 0 0 56px;
		min-height: 56px;
		padding: var(--musify-spacing-minimal) 0 6px;
		gap: var(--musify-spacing-medium);
	}
	.desktop-search {
		flex: 0 0 420px;
		min-width: 0;
	}
	.desktop-search :global(label[data-variant='table']) {
		height: 44px;
		gap: var(--musify-spacing-small);
		padding: 0 var(--musify-spacing-medium);
		background: var(--musify-control-background, var(--musify-color-bg-surface));
	}
	.desktop-search :global(label[data-variant='table'] input) {
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.desktop-play {
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.desktop-play:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.songs {
		flex-shrink: 0;
		min-width: 0;
	}
	.songs.empty {
		display: grid;
		height: 569px;
		min-height: 569px;
		background: var(--musify-section-background, var(--musify-color-bg-surface));
		border-radius: var(--musify-radius-large);
	}
	.empty-area {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		padding: 0;
	}
	.empty-area :global(.empty-state.content-sized) {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: var(--musify-spacing-extra-large-plus);
		gap: 20px;
	}
	@container application (min-width: 1025px) {
		:global([data-app-shell] .content-panel) > .favorites[data-page-content] {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-small);
			padding-bottom: var(--musify-spacing-large);
		}
		.songs:not(.empty) {
			display: flex;
			flex: 1 0 auto;
			min-height: 0;
		}
		.song-list {
			display: flex;
			flex: 1;
			flex-direction: column;
			min-width: 0;
		}
	}

	@container application (max-width: 1024px) {
		.favorites {
			display: flex;
			flex-direction: column;
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.desktop-favorites {
			display: none;
		}
		.mobile-favorites {
			display: flex;
			flex-direction: column;
			flex: 1;
			min-height: 0;
			gap: var(--musify-spacing-large);
			min-width: 0;
		}
		.mobile-empty-panel {
			box-sizing: border-box;
			display: grid;
			place-items: center;
			flex: 0 0 452px;
			height: 452px;
			border-radius: var(--musify-radius-large);
			background: var(--musify-section-background, var(--musify-color-bg-surface));
		}
		.mobile-empty-panel :global(.empty-state.content-sized) {
			box-sizing: border-box;
			width: 100%;
			height: 100%;
			padding: var(--musify-spacing-large);
			gap: var(--musify-spacing-medium);
			justify-content: center;
		}
		.mobile-header,
		.mobile-controls,
		.mobile-track,
		.mobile-track-main {
			display: flex;
			align-items: center;
		}
		.mobile-header,
		.mobile-controls {
			gap: var(--musify-spacing-medium);
		}
		.mobile-art {
			display: grid;
			place-items: center;
			flex: 0 0 112px;
			height: 112px;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-image-placeholder);
			color: var(--musify-color-text-primary);
		}
		.mobile-info {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			min-width: 0;
		}
		.mobile-info h1,
		.mobile-info p {
			margin: 0;
		}
		.mobile-info h1 {
			font-size: var(--musify-font-size-page-title);
			line-height: var(--musify-line-height-page-title);
			letter-spacing: var(--musify-letter-spacing-tight08);
		}
		.mobile-info p {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-large);
		}
		.mobile-label,
		.mobile-meta {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-extra-small);
			line-height: var(--musify-line-height-medium);
		}
		.mobile-label {
			font-size: var(--musify-font-size-caption);
			letter-spacing: var(--musify-letter-spacing-wide04);
			font-weight: 500;
		}
		.mobile-play {
			display: grid;
			place-items: center;
			flex: 0 0 48px;
			height: 48px;
			border: 0;
			border-radius: 50%;
			background: var(--musify-color-accent-primary);
			color: var(--musify-color-text-on-accent);
		}
		.mobile-search {
			flex: 1;
			min-width: 0;
			height: 48px;
		}
		.mobile-search :global(label[data-variant='table']) {
			height: 48px;
			background: var(--musify-control-background, var(--musify-color-bg-surface));
		}
		.mobile-tracks {
			flex: 1;
			min-height: 0;
			overflow: hidden;
			border-radius: var(--musify-radius-large);
			background: var(--musify-section-background, var(--musify-color-bg-surface));
		}
		.mobile-track {
			height: 72px;
			padding: 0 var(--musify-spacing-small);
			gap: var(--musify-spacing-small);
		}
		.mobile-track.active {
			border-radius: var(--musify-radius-medium);
			background: var(--musify-color-bg-raised);
		}
		.mobile-track-main {
			flex: 1;
			min-width: 0;
			gap: var(--musify-spacing-small);
			padding: 0;
			border: 0;
			background: transparent;
			color: inherit;
			text-align: left;
			font: inherit;
		}
		.mobile-cover {
			flex: 0 0 48px;
			height: 48px;
			overflow: hidden;
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-image-placeholder);
		}
		.mobile-track-info {
			display: flex;
			flex-direction: column;
			gap: 2px;
			min-width: 0;
			font-size: var(--musify-font-size-navigation);
			line-height: var(--musify-line-height-size21);
		}
		.mobile-track-info span,
		.mobile-track-info small {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.mobile-track-info small {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-extra-small);
			line-height: var(--musify-line-height-heading-small);
		}
		.mobile-track-info span {
			color: var(--musify-color-text-primary);
			font-weight: 500;
		}
		.mobile-like {
			padding: 0;
			border: 0;
			background: transparent;
			color: var(--musify-color-accent-primary);
		}
	}
</style>
