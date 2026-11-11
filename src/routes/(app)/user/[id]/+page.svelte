<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import Icon from '@iconify/svelte';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import libraryMusicIcon from '@iconify-icons/material-symbols/library-music-rounded';
	import PlaylistGallery from '#lib/components/music/PlaylistGallery.svelte';
	import AlbumGallery from '#lib/components/music/AlbumGallery.svelte';
	import SongResults from '#lib/components/music/SongResults.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/user/[id]';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const theme = $derived(resolveTheme(page.url));
	const profile = $derived(data.profile);
	const isOwner = $derived(data.user?.sub === profile.user.id);
	const emptyVisitor = $derived(
		!isOwner && !profile.playlists.length && !profile.tracks.length && !profile.albums.length
	);
	const initials = $derived(
		profile.user.name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase()
	);
	let isSaving = $state(false);

	function selectTrack(trackId: string) {
		if (data.isIllustrative) {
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

<svelte:head><title>{profile.user.name} - Musify</title></svelte:head>
<div data-page-content class="profile-page" class:empty-visitor={emptyVisitor}>
	<header class="profile-header" class:visitor-header={emptyVisitor}>
		<div class="identity-row">
			<div class="avatar" aria-hidden="true">{initials}</div>
			<div class="identity">
				<span class="label">PROFILE</span>
				<h2>{profile.user.name}</h2>
				<p>
					{Number(profile.user.followersCount).toLocaleString('en-US')} followers
					<span>{Number(profile.user.followingCount).toLocaleString('en-US')} following</span>
				</p>
			</div>
		</div>
		<form
			class:own-profile={isOwner}
			method="POST"
			action="?/follow"
			use:enhance={() => {
				isSaving = true;
				return async ({ update }) => {
					try {
						await update();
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
					<span class="desktop-empty-icon"><Icon icon={searchIcon} width="24" height="24" /></span>
					<span class="mobile-empty-icon"
						><Icon icon={libraryMusicIcon} width="24" height="24" /></span
					>
				</span>
				<h2>Aún no ha compartido nada</h2>
				<p>Síguele para saber cuándo publique algo y vuelve más tarde.</p>
				<form
					class="empty-follow"
					method="POST"
					action="?/follow"
					use:enhance={() => {
						isSaving = true;
						return async ({ update }) => {
							try {
								await update();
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
						label={profile.user.isFollowing ? 'Dejar de seguir' : 'Seguir'}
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
				href={themeHref(`/user/${encodeURIComponent(profile.user.id)}/songs`, theme)}>See all</a
			><SongResults
				tracks={profile.tracks}
				playbackUnavailable={data.isIllustrative}
				onSelect={selectTrack}
			/>
		</section>
		<section>
			<h3>Created albums</h3>
			<AlbumGallery albums={profile.albums} />
		</section>
	{/if}
</div>

<style>
	.profile-page {
		--musify-section-background: var(--musify-color-bg-surface);
		box-sizing: border-box;
		height: 100%;
		overflow: auto;
		padding: 17px 38px 24px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-large);
	}
	.profile-header {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-large);
		padding: var(--musify-spacing-large);
		min-height: 196px;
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
		flex: 0 0 148px;
		height: 148px;
		align-items: center;
		justify-content: center;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-size: var(--musify-font-size-display-large);
		font-weight: 600;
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
		font-weight: 500;
	}
	h2 {
		margin: 0;
		font-size: var(--musify-font-size-display);
		font-weight: 600;
		line-height: 52px;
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
	.profile-page :global(.gallery) {
		display: grid;
		grid-template-columns: repeat(auto-fill, 205px);
		align-items: start;
		gap: var(--musify-spacing-medium);
		overflow: visible;
	}
	.profile-page :global(.gallery .card) {
		width: 205px;
	}
	h3 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		line-height: var(--musify-line-height-size28);
		font-weight: 600;
		letter-spacing: var(--musify-letter-spacing-tight02);
	}
	.created {
		position: relative;
	}
	.profile-empty {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		flex: 0 0 637px;
		height: 637px;
		border-radius: var(--musify-radius-large);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
	}
	.empty-profile-content {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 20px;
		width: 100%;
		height: 480px;
		padding: var(--musify-spacing-extra-extra-large);
		text-align: center;
	}
	.empty-profile-badge {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 56px;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 56px;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-icon-secondary);
	}
	.empty-profile-badge > span {
		display: flex;
	}
	.mobile-empty-icon {
		display: none;
	}
	.empty-profile-content h2 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}
	.empty-profile-content p {
		max-width: 448px;
	}
	.empty-follow {
		display: block;
	}
	.see-all {
		position: absolute;
		top: 5px;
		right: 12px;
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-label);
		font-weight: 500;
		line-height: var(--musify-line-height-heading-small);
		text-decoration: none;
	}

	@container application (max-width: 1024px) {
		.profile-page {
			padding-left: var(--musify-spacing-large);
		}
		.profile-page :global(.gallery) {
			display: flex;
			align-items: stretch;
			flex-direction: column;
		}
		.profile-page :global(.gallery .card) {
			box-sizing: border-box;
			display: flex;
			flex: 0 0 88px;
			flex-direction: row;
			align-items: center;
			width: 100%;
			height: 88px;
			min-height: 88px;
			padding: var(--musify-spacing-small);
			border-radius: var(--musify-radius-medium);
		}
		.profile-page :global(.gallery .cover) {
			box-sizing: border-box;
			flex: 0 0 64px;
			width: 64px;
			height: 64px;
			aspect-ratio: auto;
			border-radius: var(--musify-radius-small);
		}
		.profile-page :global(.gallery .details) {
			flex: 1;
			min-width: 0;
		}
		.profile-page :global(.gallery .title),
		.profile-page :global(.gallery .count),
		.profile-page :global(.gallery .artist) {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
	}

	@container application (max-width: 1024px) {
		.profile-page {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.profile-header {
			min-height: 112px;
			padding: var(--musify-spacing-medium);
			gap: var(--musify-spacing-medium);
		}
		.identity-row {
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-medium);
			min-width: 0;
			min-height: 80px;
		}
		.avatar {
			flex-basis: 64px;
			height: 64px;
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
			min-height: 176px;
			height: 176px;
			gap: var(--musify-spacing-medium);
		}
		.profile-header.visitor-header form {
			width: 100%;
		}
		.profile-header.visitor-header form :global(button) {
			width: 100%;
			min-height: 48px;
			height: 48px;
		}
		.profile-empty {
			flex-basis: 388px;
			height: 388px;
		}
		.empty-profile-content {
			height: 388px;
			gap: var(--musify-spacing-medium);
			padding: var(--musify-spacing-large);
		}
		.empty-profile-content h2 {
			max-width: 294px;
		}
		.empty-profile-content p {
			max-width: 294px;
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
		.profile-page :global(.gallery .card) {
			flex-basis: 72px;
			height: 72px;
			min-height: 72px;
		}
		.profile-page :global(.gallery .cover) {
			flex-basis: 48px;
			width: 48px;
			height: 48px;
		}
		.profile-page :global(.created .songs button:not(:first-child)) {
			display: none;
		}
	}

	@container application (min-width: 768px) and (max-width: 1024px) {
		.profile-page :global(.gallery) {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
			align-items: stretch;
			gap: var(--musify-spacing-medium);
		}
		.profile-page :global(.gallery .card) {
			box-sizing: border-box;
			width: 100%;
			height: 88px;
			min-height: 88px;
			flex: none;
		}
		.profile-page :global(.gallery .cover) {
			flex-basis: 64px;
			width: 64px;
			height: 64px;
		}
	}
</style>
