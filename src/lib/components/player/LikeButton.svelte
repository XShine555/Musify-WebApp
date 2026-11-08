<script lang="ts">
	import favoriteIcon from '@iconify-icons/material-symbols/favorite';
	import favoriteOutlineIcon from '@iconify-icons/material-symbols/favorite-outline-rounded';
	import IconButton from '#lib/components/ui/IconButton.svelte';

	type Props = {
		trackId: string | undefined;
		isLiked: boolean;
		label: string;
		onLike: () => void;
		disabled?: boolean;
	};

	let { trackId, isLiked, label, onLike, disabled = false }: Props = $props();
	let heartAnimation = $state<'like' | 'unlike' | null>(null);
	let previousTrackId = $state<string | undefined>();
	let previousLikedState = $state<boolean>();
	let hasObservedState = $state(false);

	$effect(() => {
		const currentTrackId = trackId;
		const currentLikedState = isLiked;

		if (!hasObservedState) {
			previousTrackId = currentTrackId;
			previousLikedState = currentLikedState;
			hasObservedState = true;
			return;
		}

		const isNewTrack = currentTrackId !== previousTrackId;
		const hasChangedLikeState = currentLikedState !== previousLikedState;

		previousTrackId = currentTrackId;
		previousLikedState = currentLikedState;

		if (isNewTrack) {
			heartAnimation = null;
		} else if (hasChangedLikeState) {
			heartAnimation = currentLikedState ? 'like' : 'unlike';
		}
	});

	function clearHeartAnimation() {
		heartAnimation = null;
	}
</script>

<IconButton
	class={heartAnimation ? `like-button animate-${heartAnimation}` : 'like-button'}
	{label}
	icon={isLiked ? favoriteIcon : favoriteOutlineIcon}
	tone={isLiked ? 'accent' : 'secondary'}
	aria-pressed={isLiked}
	onclick={onLike}
	onanimationend={clearHeartAnimation}
	{disabled}
/>

<style>
	:global(button.like-button) {
		width: 24px;
		height: 24px;
	}

	:global(button.like-button svg) {
		width: 24px;
		height: 24px;
	}

	:global(button.like-button.animate-like svg) {
		animation: heart-fill 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global(button.like-button.animate-unlike svg) {
		animation: heart-outline 240ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes heart-fill {
		0% {
			transform: scale(0.92);
		}
		45% {
			transform: scale(1.06);
		}
		75% {
			transform: scale(0.99);
		}
		100% {
			transform: scale(1);
		}
	}

	@keyframes heart-outline {
		0% {
			transform: scale(1.04);
		}
		50% {
			transform: scale(0.98);
		}
		100% {
			transform: scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(button.like-button.animate-like svg),
		:global(button.like-button.animate-unlike svg) {
			animation: none;
		}
	}
</style>
