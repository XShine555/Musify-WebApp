<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import Icon from '@iconify/svelte';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import libraryMusicIcon from '@iconify-icons/material-symbols/library-music-rounded';

	import { PLACEHOLDER_PROFILE } from '#lib/data/placeholders';
	import { Streamed, waitForPageData } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import PlaylistGallery from '#lib/components/playlists/PlaylistGallery.svelte';
	import AlbumGallery from '#lib/components/albums/AlbumGallery.svelte';
	import SongResults from '#lib/components/catalog/SongResults.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/user/[id]';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const theme = $derived(resolveTheme(page.url));
	const loaded = new Streamed(() => data.profile);
	const profile = $derived(loaded.value ?? (loaded.isPending ? PLACEHOLDER_PROFILE : undefined));
	const isOwner = $derived(Boolean(profile) && data.user?.sub === profile?.user.id);
	const emptyVisitor = $derived(
		Boolean(profile) &&
			!loaded.isPending &&
			!isOwner &&
			!profile?.playlists.length &&
			!profile?.tracks.length &&
			!profile?.albums.length
	);
	const initials = $derived(
		(profile?.user.name ?? '')
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase()
	);
	let isSaving = $state(false);

	function selectTrack(trackId: string) {
		if (data.isIllustrative || !profile) {
			return;
		}

		const index = profile.tracks.findIndex((track) => track.id === trackId);
		if (index < 0) {
			return;
		}

		playback.library?.cancelPlaylist();
		void playback.controller?.playQueue(profile.tracks, index);
	}
</script>

<svelte:head><title>{loaded.value?.user.name ?? 'Profile'} - Musify</title></svelte:head>
{#if profile}
	<div
		data-page-content
		class="profile-page"
		class:empty-visitor={emptyVisitor}
		class:musify-skeleton={loaded.isPending}
		inert={loaded.isPending}
	>
		{#if loaded.isPending}
			<LoadingStatus label="Loading profile" />
		{/if}
		<header class="profile-header" class:visitor-header={emptyVisitor}>
			<div class="identity-row">
				<div class="avatar" data-bone="shape" aria-hidden="true">{initials}</div>
				<div class="identity">
					<span class="label" data-bone="text">PROFILE</span>
					<h2 data-bone="text">{profile.user.name}</h2>
					<p data-bone="text">
						{Number(profile.user.followersCount).toLocaleString('en-US')} followers
						<span>{Number(profile.user.followingCount).toLocaleString('en-US')} following</span>
					</p>
				</div>
			</div>
			<form
				class:own-profile={isOwner}
				data-bone="shape"
				method="POST"
				action="?/follow"
				use:enhance={() => {
					isSaving = true;

					return async ({ update }) => {
						try {
							await update();
							await waitForPageData();
						} finally {
							isSaving = false;
						}
					};
				}}
			>
				<input type="hidden" name="following" value={String(!profile.user.isFollowing)} />
				<Button
					type="submit"
					size="medium"
					label={profile.user.isFollowing ? 'Unfollow' : 'Follow'}
					disabled={data.isIllustrative || isOwner || isSaving}
				/>
			</form>
		</header>
		{#if emptyVisitor}
			<section class="profile-empty" aria-label="Profile has no shared content">
				<div class="empty-profile-content">
					<span class="empty-profile-badge" aria-hidden="true">
						<span class="desktop-empty-icon"><Icon icon={searchIcon} /></span>
						<span class="mobile-empty-icon"><Icon icon={libraryMusicIcon} /></span>
					</span>
					<h2>Nothing shared yet</h2>
					<p>Follow them to know when they publish something, and check back later.</p>
					<form
						class="empty-follow"
						method="POST"
						action="?/follow"
						use:enhance={() => {
							isSaving = true;

							return async ({ update }) => {
								try {
									await update();
									await waitForPageData();
								} finally {
									isSaving = false;
								}
							};
						}}
					>
						<input type="hidden" name="following" value={String(!profile.user.isFollowing)} />
						<Button
							type="submit"
							size="medium"
							label={profile.user.isFollowing ? 'Unfollow' : 'Follow'}
							disabled={data.isIllustrative || isSaving}
						/>
					</form>
				</div>
			</section>
		{:else}
			<section>
				<h3>Playlists</h3>
				<PlaylistGallery playlists={profile.playlists} {theme} />
			</section>
			<section class="created">
				<h3>Created songs</h3>
				<a
					class="see-all"
					data-bone="text"
					href={resolveHref(themeHref(`/user/${encodeURIComponent(profile.user.id)}/songs`, theme))}
					>See all</a
				><SongResults
					tracks={profile.tracks}
					playbackUnavailable={data.isIllustrative}
					compactVisibleCount={1}
					onSelect={selectTrack}
				/>
			</section>
			<section>
				<h3>Created albums</h3>
				<AlbumGallery albums={profile.albums} isIllustrative={data.isIllustrative} />
			</section>
		{/if}
	</div>
{:else}
	<div data-page-content class="profile-page">
		<LoadError message={loaded.errorMessage} />
	</div>
{/if}

<style>
	.profile-page {
		--musify-section-background: var(--musify-color-bg-surface);
		--musify-profile-page-padding-block-start-desktop: 17px;
		--musify-profile-page-padding-inline-desktop: var(--musify-page-gutter-desktop);
		--musify-profile-page-padding-block-end-desktop: 24px;
		--musify-profile-header-min-height-desktop: 196px;
		--musify-profile-identity-row-min-height-compact: 80px;
		--musify-profile-empty-copy-max-width: 294px;
		--musify-profile-empty-copy-max-width-desktop: 448px;
		--musify-profile-follow-button-height-compact: 48px;
		--musify-profile-avatar-size-desktop: 148px;
		--musify-profile-avatar-size-compact: 96px;
		--musify-profile-heading-line-height-desktop: 52px;
		--musify-profile-empty-height-desktop: 637px;
		--musify-profile-empty-height-compact: 388px;
		--musify-profile-empty-content-height-desktop: 480px;
		--musify-profile-empty-content-height-compact: 388px;
		--musify-profile-empty-content-gap-desktop: 20px;
		--musify-profile-empty-badge-size: 56px;
		--musify-profile-see-all-offset-block: 5px;
		--musify-profile-gallery-card-desktop-width: 205px;
		--musify-profile-gallery-card-width: 100%;
		--musify-profile-gallery-card-height-tablet: 88px;
		--musify-profile-gallery-card-height-compact: 72px;
		--musify-profile-gallery-cover-size-tablet: 64px;
		--musify-profile-gallery-cover-size-compact: 48px;
		--musify-gallery-display: grid;
		--musify-gallery-grid-template-columns: repeat(
			auto-fill,
			var(--musify-profile-gallery-card-desktop-width)
		);
		--musify-gallery-align-items: start;
		--musify-gallery-gap: var(--musify-spacing-medium);
		--musify-gallery-overflow-x: visible;
		box-sizing: border-box;
		height: 100%;
		overflow: auto;
		padding: var(--musify-profile-page-padding-block-start-desktop)
			var(--musify-profile-page-padding-inline-desktop)
			var(--musify-profile-page-padding-block-end-desktop);
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-large);
	}
	.profile-header {
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: var(--musify-spacing-large);
		padding: var(--musify-spacing-large);
		min-height: var(--musify-profile-header-min-height-desktop);
		background: var(--musify-color-bg-raised);
		border-radius: var(--musify-radius-large);
	}
	.identity-row {
		display: contents;
	}
	.own-profile {
		display: none;
	}
	.avatar {
		display: flex;
		flex: 0 0 var(--musify-profile-avatar-size-desktop);
		height: var(--musify-profile-avatar-size-desktop);
		align-items: center;
		justify-content: center;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-size: var(--musify-font-size-display-large);
		font-weight: var(--musify-font-weight-semi-bold);
	}
	.identity {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
	}
	.label {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
		font-weight: var(--musify-font-weight-medium);
	}
	h2 {
		margin: 0;
		font-size: var(--musify-font-size-display);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-profile-heading-line-height-desktop);
	}
	p {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-size21);
	}
	p span {
		margin-left: var(--musify-spacing-large);
	}
	section {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	h3 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		line-height: var(--musify-line-height-size28);
		font-weight: var(--musify-font-weight-semi-bold);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}
	.created {
		position: relative;
	}
	.profile-empty {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		flex: 0 0 var(--musify-profile-empty-height-desktop);
		height: var(--musify-profile-empty-height-desktop);
		border-radius: var(--musify-radius-large);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
	}
	.empty-profile-content {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--musify-profile-empty-content-gap-desktop);
		width: 100%;
		height: var(--musify-profile-empty-content-height-desktop);
		padding: var(--musify-spacing-extra-extra-large);
		text-align: center;
	}
	.empty-profile-badge {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-profile-empty-badge-size);
		align-items: center;
		justify-content: center;
		width: var(--musify-profile-empty-badge-size);
		height: var(--musify-profile-empty-badge-size);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-icon-secondary);
	}
	.empty-profile-badge > span {
		display: flex;
	}
	.empty-profile-badge :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	.mobile-empty-icon {
		display: none;
	}
	.empty-profile-content h2 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}
	.empty-profile-content p {
		max-width: var(--musify-profile-empty-copy-max-width-desktop);
	}
	.empty-follow {
		display: block;
	}
	.see-all {
		position: absolute;
		top: var(--musify-profile-see-all-offset-block);
		right: var(--musify-spacing-small);
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
		text-decoration: none;
	}

	@container application (max-width: 1024px) {
		.profile-page {
			--musify-gallery-display: flex;
			--musify-gallery-flex-direction: column;
			--musify-gallery-align-items: stretch;
			--musify-gallery-card-flex-basis: var(--musify-profile-gallery-card-height-tablet);
			--musify-gallery-card-width: var(--musify-profile-gallery-card-width);
			--musify-gallery-card-height: var(--musify-profile-gallery-card-height-tablet);
			--musify-gallery-card-min-height: var(--musify-profile-gallery-card-height-tablet);
			--musify-gallery-card-padding: var(--musify-spacing-small);
			--musify-gallery-card-padding-bottom: var(--musify-spacing-small);
			--musify-gallery-card-radius: var(--musify-radius-medium);
			--musify-gallery-card-flex-direction: row;
			--musify-gallery-card-align-items: center;
			--musify-gallery-card-gap: var(--musify-spacing-extra-small);
			--musify-gallery-card-cover-width: var(--musify-profile-gallery-cover-size-tablet);
			--musify-gallery-card-cover-height: var(--musify-profile-gallery-cover-size-tablet);
			--musify-gallery-card-cover-aspect-ratio: auto;
			--musify-gallery-card-cover-radius: var(--musify-radius-small);
			--musify-gallery-card-details-flex: 1;
			--musify-gallery-card-details-min-width: 0;
			--musify-gallery-card-copy-overflow: hidden;
			--musify-gallery-card-copy-text-overflow: ellipsis;
			--musify-gallery-card-copy-white-space: nowrap;
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
		}
		.profile-header {
			min-height: 0;
			padding: 0;
			gap: var(--musify-spacing-medium);
			background: transparent;
			border-radius: 0;
		}
		.identity-row {
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-medium);
			min-width: 0;
			min-height: var(--musify-profile-identity-row-min-height-compact);
		}
		.avatar {
			flex-basis: var(--musify-profile-avatar-size-compact);
			height: var(--musify-profile-avatar-size-compact);
			font-size: var(--musify-font-size-page-title);
		}
		.identity h2 {
			font-size: var(--musify-font-size-page-title);
			line-height: var(--musify-line-height-page-title);
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.identity p {
			font-size: var(--musify-font-size-extra-small);
			line-height: var(--musify-line-height-medium);
		}
		.identity p span {
			margin-left: 0;
		}
		.identity p span::before {
			content: ' · ';
		}
		.profile-header.visitor-header {
			flex-direction: column;
			align-items: stretch;
			min-height: 0;
			height: auto;
			gap: var(--musify-spacing-medium);
		}
		.profile-header.visitor-header form {
			width: 100%;
			--musify-button-width: 100%;
			--musify-button-min-height: var(--musify-profile-follow-button-height-compact);
			--musify-button-height: var(--musify-profile-follow-button-height-compact);
		}
		.profile-empty {
			flex-basis: var(--musify-profile-empty-height-compact);
			height: var(--musify-profile-empty-height-compact);
		}
		.empty-profile-content {
			height: var(--musify-profile-empty-content-height-compact);
			gap: var(--musify-spacing-medium);
			padding: var(--musify-spacing-large);
		}
		.empty-profile-content h2 {
			max-width: var(--musify-profile-empty-copy-max-width);
		}
		.empty-profile-content p {
			max-width: var(--musify-profile-empty-copy-max-width);
			margin: 0;
		}
		.empty-follow {
			display: none;
		}
		.desktop-empty-icon {
			display: none;
		}
		.mobile-empty-icon {
			display: block;
		}
		.profile-page {
			--musify-gallery-card-flex-basis: var(--musify-profile-gallery-card-height-compact);
			--musify-gallery-card-height: var(--musify-profile-gallery-card-height-compact);
			--musify-gallery-card-min-height: var(--musify-profile-gallery-card-height-compact);
			--musify-gallery-card-cover-width: var(--musify-profile-gallery-cover-size-compact);
			--musify-gallery-card-cover-height: var(--musify-profile-gallery-cover-size-compact);
		}
	}

	@container application (min-width: 768px) and (max-width: 1024px) {
		.profile-page {
			--musify-gallery-display: grid;
			--musify-gallery-grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
			--musify-gallery-align-items: stretch;
			--musify-gallery-card-flex-basis: auto;
			--musify-gallery-card-height: var(--musify-profile-gallery-card-height-tablet);
			--musify-gallery-card-width: var(--musify-profile-gallery-card-width);
			--musify-gallery-card-cover-width: var(--musify-profile-gallery-cover-size-tablet);
			--musify-gallery-card-cover-height: var(--musify-profile-gallery-cover-size-tablet);
		}
	}
</style>
