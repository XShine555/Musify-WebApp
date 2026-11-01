<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import PlaylistGallery from '#lib/components/music/PlaylistGallery.svelte';
	import AlbumGallery from '#lib/components/music/AlbumGallery.svelte';
	import SongResults from '#lib/components/music/SongResults.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/user/[id]';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const theme = $derived(page.url.searchParams.get('theme') === 'light' ? 'light' : 'dark');
	const profile = $derived(data.profile);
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
<div class="profile-page">
	<header class="profile-header">
		<div class="avatar" aria-hidden="true">{initials}</div>
		<div class="identity">
			<span class="label">PROFILE</span>
			<h2>{profile.user.name}</h2>
			<p>
				{Number(profile.user.followersCount).toLocaleString('en-US')} followers
				<span>{Number(profile.user.followingCount).toLocaleString('en-US')} following</span>
			</p>
		</div>
		<form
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
				disabled={data.isIllustrative || data.user.sub === profile.user.id || isSaving}
			/>
		</form>
	</header>
	<section>
		<h3>Playlists</h3>
		<PlaylistGallery playlists={profile.playlists} {theme} />
	</section>
	<section class="created">
		<h3>Created songs</h3>
		<a
			class="see-all"
			href={'/user/' +
				encodeURIComponent(profile.user.id) +
				'/songs' +
				(theme === 'light' ? '?theme=light' : '')}>See all</a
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
</div>

<style>
	.profile-page {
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
		background: var(--musify-color-bg-surface);
		border-radius: var(--musify-radius-large);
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
</style>
