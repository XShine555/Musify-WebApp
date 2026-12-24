<script lang="ts">
	import type { SearchUser } from '#lib/data/search';
	import { isPlaceholder } from '#lib/data/placeholders';
	import { resolveHref } from '#lib/utils/resolve-href';

	let { users }: { users: readonly SearchUser[] } = $props();
</script>

<div class="users">
	{#each users as user (user.id)}<a
			class:musify-skeleton={isPlaceholder(user.id)}
			inert={isPlaceholder(user.id)}
			href={resolveHref(`/user/${encodeURIComponent(user.id)}`)}
			><span class="avatar" data-bone="shape" aria-hidden="true"></span><span class="details"
				><span class="name musify-truncate" data-bone="text">{user.name}</span><span
					class="followers"
					data-bone="text"
					>{user.followersCount.toLocaleString('en-US')}
					{user.followersCount === 1 ? 'follower' : 'followers'}</span
				></span
			></a
		>{/each}
</div>

<style>
	.users {
		--musify-search-user-card-height: 88px;
		--musify-search-user-avatar-size: 64px;

		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--musify-spacing-medium);
	}
	a {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		height: var(--musify-search-user-card-height);
		min-width: 0;
		padding: var(--musify-spacing-small);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		text-decoration: none;
	}
	a:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		a:hover {
			background: var(--musify-color-bg-hover);
		}
	}
	.avatar {
		display: block;
		flex: 0 0 var(--musify-search-user-avatar-size);
		width: var(--musify-search-user-avatar-size);
		height: var(--musify-search-user-avatar-size);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-image-placeholder);
	}
	.details {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}
	.name {
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
	}
	.followers {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	@container application (max-width: 1024px) {
		.users {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@container application (max-width: 600px) {
		.users {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--musify-spacing-small);
		}
	}
</style>
