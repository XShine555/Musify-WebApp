<script lang="ts">
	import { onDestroy } from 'svelte';
	import { page } from '$app/state';

	import AlbumContextMenu from '#lib/components/albums/AlbumContextMenu.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import type { AlbumSummary } from '#lib/data/albums';
	import { isPlaceholder } from '#lib/data/placeholders';
	import type { Playlist } from '#lib/data/playlists';
	import { addPlaylistAlbum } from '#lib/playlists/membership';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		album: AlbumSummary;
		playlists: readonly Playlist[];
		isIllustrative: boolean;
		enableContextMenu: boolean;
		mobile?: boolean;
	};

	let { album, playlists, isIllustrative, enableContextMenu, mobile = false }: Props = $props();

	const menuId = $props.id();
	const requestController = new AbortController();
	const albumHref = $derived(
		isIllustrative
			? undefined
			: resolveHref(themeHref(`/albums/${encodeURIComponent(album.id)}`, resolveTheme(page.url)))
	);

	let menuAnchor = $state<{ x: number; y: number } | null>(null);
	let pendingPlaylistId = $state<string | null>(null);
	let liveMessage = $state('');
	let cardElement: HTMLElement | undefined = $state();

	onDestroy(() => requestController.abort());

	function openMenu(clientX: number, clientY: number) {
		menuAnchor = { x: clientX, y: clientY };
	}

	function closeMenu(options: { restoreFocus: boolean }) {
		menuAnchor = null;
		if (options.restoreFocus) {
			cardElement?.focus();
		}
	}

	function handleContextMenu(event: MouseEvent) {
		event.preventDefault();
		openMenu(event.clientX, event.clientY);
	}

	function handleCardKeydown(event: KeyboardEvent) {
		if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) {
			return;
		}

		event.preventDefault();
		openMenuAtCard();
	}

	function openMenuAtCard() {
		const cardBounds = cardElement?.getBoundingClientRect();
		if (cardBounds) {
			openMenu(cardBounds.left + cardBounds.width / 2, cardBounds.top + 32);
		}
	}

	function handleCardClick(event: MouseEvent) {
		if (!enableContextMenu) {
			return;
		}

		if (event.detail === 0) {
			openMenuAtCard();

			return;
		}

		openMenu(event.clientX, event.clientY);
	}

	async function addAlbumToPlaylist(playlistId: string) {
		if (isIllustrative || pendingPlaylistId !== null) {
			return;
		}

		pendingPlaylistId = playlistId;
		liveMessage = '';

		try {
			await addPlaylistAlbum({
				request: fetch,
				playlistId,
				albumId: album.id,
				signal: requestController.signal
			});

			liveMessage = `Added "${album.title}" to "${playlists.find((playlist) => playlist.id === playlistId)?.name ?? 'the playlist'}".`;
			closeMenu({ restoreFocus: true });
		} catch {
			liveMessage = 'Could not add the album to the playlist. Try again.';
		} finally {
			pendingPlaylistId = null;
		}
	}
</script>

{#snippet albumCardContent()}
	<span class="cover" data-bone="shape" aria-hidden="true">
		<CoverImage src={album.coverSrc} type="album" />
	</span>
	<span class="details">
		<span class="title" data-bone="text">{album.title}</span>
		{#if album.artist}<span class="artist" data-bone="text">{album.artist}</span>{/if}
	</span>
{/snippet}

{#if mobile}
	<svelte:element
		this={albumHref ? 'a' : 'article'}
		class="mobile-card"
		class:musify-skeleton={isPlaceholder(album.id)}
		inert={isPlaceholder(album.id)}
		href={albumHref}
		aria-label={`${album.title}, ${album.trackCount} ${album.trackCount === 1 ? 'song' : 'songs'}`}
	>
		<span class="mobile-cover" data-bone="shape" aria-hidden="true">
			<CoverImage src={album.coverSrc} type="album" />
		</span>
		<span class="mobile-details">
			<span class="mobile-title" data-bone="text">{album.title}</span>
			<span class="mobile-count" data-bone="text"
				>{album.trackCount} {album.trackCount === 1 ? 'song' : 'songs'}</span
			>
		</span>
	</svelte:element>
{:else if enableContextMenu}
	<svelte:element
		this={albumHref ? 'a' : 'button'}
		class="card context-enabled"
		class:musify-skeleton={isPlaceholder(album.id)}
		inert={isPlaceholder(album.id)}
		class:title-only={!album.artist}
		href={albumHref}
		type={albumHref ? undefined : 'button'}
		role={albumHref ? 'link' : 'button'}
		aria-label={albumHref ? undefined : `Actions for the album ${album.title}`}
		aria-haspopup="menu"
		aria-expanded={menuAnchor !== null}
		aria-controls={menuAnchor ? menuId : undefined}
		oncontextmenu={handleContextMenu}
		onkeydown={handleCardKeydown}
		onclick={albumHref ? undefined : handleCardClick}
		bind:this={cardElement}
	>
		{@render albumCardContent()}
	</svelte:element>
{:else}
	<svelte:element
		this={albumHref ? 'a' : 'article'}
		class="card"
		class:musify-skeleton={isPlaceholder(album.id)}
		inert={isPlaceholder(album.id)}
		class:title-only={!album.artist}
		href={albumHref}
	>
		{@render albumCardContent()}
	</svelte:element>
{/if}

{#if menuAnchor}
	<AlbumContextMenu
		albumTitle={album.title}
		{playlists}
		{isIllustrative}
		{menuId}
		anchor={menuAnchor}
		{pendingPlaylistId}
		onAddToPlaylist={addAlbumToPlaylist}
		onClose={closeMenu}
	/>
{/if}

<span class="musify-visually-hidden" aria-live="polite">{liveMessage}</span>

<style>
	.card {
		--musify-album-card-flex-basis-default: 205px;
		--musify-album-card-width-default: auto;
		--musify-album-card-height-default: auto;
		--musify-album-card-min-width-default: auto;
		--musify-album-card-min-height-default: 282px;
		--musify-album-card-padding-default: var(--musify-spacing-compact);
		--musify-album-card-padding-bottom-default: var(--musify-spacing-extra-large-plus);
		--musify-album-card-radius-default: 15px;
		--musify-album-card-cover-width-default: 185px;
		--musify-album-card-cover-height-default: 185px;
		--musify-album-card-cover-aspect-ratio-default: auto;
		--musify-album-card-cover-radius-default: 13px;
		--musify-album-card-gap-default: var(--musify-spacing-extra-small);
		--musify-album-card-focus-ring-offset: 3px;
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-gallery-card-flex-basis, var(--musify-album-card-flex-basis-default));
		flex-direction: var(--musify-gallery-card-flex-direction, column);
		align-items: var(--musify-gallery-card-align-items, stretch);
		gap: var(--musify-gallery-card-gap, var(--musify-album-card-gap-default));
		width: var(--musify-gallery-card-width, var(--musify-album-card-width-default));
		height: var(--musify-gallery-card-height, var(--musify-album-card-height-default));
		min-width: var(--musify-gallery-card-min-width, var(--musify-album-card-min-width-default));
		min-height: var(--musify-gallery-card-min-height, var(--musify-album-card-min-height-default));
		padding: var(--musify-gallery-card-padding, var(--musify-album-card-padding-default));
		padding-bottom: var(
			--musify-gallery-card-padding-bottom,
			var(--musify-album-card-padding-bottom-default)
		);
		overflow: hidden;
		border: 0;
		border-radius: var(--musify-gallery-card-radius, var(--musify-album-card-radius-default));
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		text-decoration: none;
	}
	/* Without a subtitle the card ends right after the title. */
	.card.title-only {
		--musify-album-card-min-height-default: auto;
		--musify-album-card-padding-bottom-default: var(--musify-spacing-compact);
	}
	.mobile-card {
		--musify-album-mobile-card-min-height: 88px;
		--musify-album-mobile-cover-size: 64px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-height: var(--musify-album-mobile-card-min-height);
		padding: var(--musify-spacing-small);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		text-decoration: none;
	}
	.mobile-cover {
		display: flex;
		flex: 0 0 var(--musify-album-mobile-cover-size);
		align-items: center;
		justify-content: center;
		width: var(--musify-album-mobile-cover-size);
		height: var(--musify-album-mobile-cover-size);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
	}
	.mobile-details {
		display: flex;
		min-width: 0;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}
	.mobile-title {
		overflow: hidden;
		font-size: var(--musify-font-size-heading-small);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-metric);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.mobile-count {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.card.context-enabled {
		cursor: pointer;
	}
	.card[href]:focus-visible,
	.card.context-enabled:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		.card[href]:hover,
		.card.context-enabled:hover {
			background: var(--musify-color-bg-hover);
		}
	}
	.card:focus-visible,
	.mobile-card:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-album-card-focus-ring-offset);
	}
	.cover {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: var(--musify-gallery-card-cover-width, var(--musify-album-card-cover-width-default));
		height: var(--musify-gallery-card-cover-height, var(--musify-album-card-cover-height-default));
		aspect-ratio: var(
			--musify-gallery-card-cover-aspect-ratio,
			var(--musify-album-card-cover-aspect-ratio-default)
		);
		overflow: hidden;
		border-radius: var(
			--musify-gallery-card-cover-radius,
			var(--musify-album-card-cover-radius-default)
		);
		background: var(--musify-color-bg-image-placeholder);
	}
	.details {
		display: flex;
		flex: var(--musify-gallery-card-details-flex, 0 1 auto);
		flex-direction: column;
		min-width: var(--musify-gallery-card-details-min-width, auto);
		gap: var(--musify-spacing-minimal);
	}
	.title {
		overflow: var(--musify-gallery-card-copy-overflow, hidden);
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, ellipsis);
		white-space: var(--musify-gallery-card-copy-white-space, nowrap);
	}
	.artist {
		overflow: var(--musify-gallery-card-copy-overflow, visible);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, clip);
		white-space: var(--musify-gallery-card-copy-white-space, normal);
	}
</style>
