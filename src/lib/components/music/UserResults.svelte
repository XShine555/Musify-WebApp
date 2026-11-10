<script lang="ts">
	import { themeHref } from '#lib/theme/navigation';

	let {
		users,
		theme
	}: { users: readonly { id: string; name: string; subtitle: string }[]; theme: 'dark' | 'light' } =
		$props();
</script>

<div class="users">
	{#each users as user (user.id)}<a href={themeHref(`/user/${encodeURIComponent(user.id)}`, theme)}
			><span class="avatar" aria-hidden="true"></span><span class="details"
				><span class="name">{user.name}</span><span class="subtitle">{user.subtitle}</span></span
			></a
		>{/each}
</div>

<style>
	.users {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--musify-spacing-medium);
	}
	a {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		height: 88px;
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
		flex: 0 0 64px;
		height: 64px;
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
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
	}
	.subtitle {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: 17px;
	}
</style>
