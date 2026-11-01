<script lang="ts">
	import type { Snippet } from 'svelte';

	import '#lib/theme/tokens.css';
	import '#lib/theme/fonts.css';
	import '#lib/theme/scrollbars.css';

	type Props = {
		theme?: 'dark' | 'light';
		scrollMode?: 'page' | 'regions';
		hasPlayer?: boolean;
		sidebar: Snippet;
		topBar: Snippet;
		player: Snippet;
		bottomBar: Snippet;
		children: Snippet;
	};

	let {
		theme = 'dark',
		scrollMode = 'page',
		hasPlayer = true,
		sidebar,
		topBar,
		player,
		bottomBar,
		children
	}: Props = $props();
</script>

<div class="shell" class:has-player={hasPlayer} data-theme={theme}>
	<div class="body">
		<div class="sidebar">{@render sidebar()}</div>

		<div class="workspace">
			{@render topBar()}
			<main data-scroll-mode={scrollMode}>{@render children()}</main>
		</div>

		{#if hasPlayer}
			<div class="player">{@render player()}</div>
		{/if}
		<div class="bottom-bar">{@render bottomBar()}</div>
	</div>
</div>

<style>
	.shell {
		--player-height: 0px;
		position: fixed;
		inset: 0;
		display: flex;
		flex-direction: column;
		container: application / inline-size;
		background: var(--musify-color-bg-base);
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}
	.shell.has-player {
		--player-height: 96px;
	}

	.body {
		display: grid;
		grid-template-columns: 240px minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) var(--player-height);
		flex: 1;
		min-height: 0;
	}

	.sidebar {
		grid-column: 1;
		grid-row: 1 / span 2;
		min-height: 0;
	}

	.workspace {
		grid-column: 2;
		grid-row: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}

	.player {
		grid-column: 2;
		grid-row: 2;
		min-width: 0;
		min-height: 0;
	}

	.bottom-bar {
		display: none;
	}

	main {
		flex: 1;
		min-height: 0;
		overflow: auto;
	}

	main[data-scroll-mode='regions'] {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	@container application (max-width: 1024px) {
		.body {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: minmax(0, 1fr) var(--player-height) 80px;
		}

		.sidebar {
			display: none;
		}

		.workspace {
			grid-column: 1;
			grid-row: 1;
		}

		.player {
			grid-column: 1;
			grid-row: 2;
		}

		.bottom-bar {
			display: block;
			grid-column: 1;
			grid-row: 3;
			min-width: 0;
			min-height: 0;
		}
	}
</style>
