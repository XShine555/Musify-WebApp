<script lang="ts">
	import type { Snippet } from 'svelte';

	import '#lib/theme/tokens.css';
	import '#lib/theme/fonts.css';
	import '#lib/theme/scrollbars.css';

	type Props = {
		theme?: 'dark' | 'light';
		scrollMode?: 'page' | 'regions';
		hasPlayer?: boolean;
		isHome?: boolean;
		nowPlaying?: boolean;
		sidebar: Snippet;
		topBar: Snippet;
		player: Snippet;
		bottomBar: Snippet;
		children: Snippet;
		queue?: Snippet;
		queueOpen?: boolean;
	};

	let {
		theme = 'dark',
		scrollMode = 'page',
		hasPlayer = true,
		isHome = false,
		nowPlaying = false,
		sidebar,
		topBar,
		player,
		bottomBar,
		children,
		queue,
		queueOpen = true
	}: Props = $props();
</script>

<div
	class="shell"
	class:has-player={hasPlayer}
	class:home={isHome}
	class:now-playing={nowPlaying}
	class:queue-fullscreen-open={Boolean(queue) && queueOpen}
	data-theme={theme}
	data-app-shell
>
	<div class="body">
		<div class="sidebar">{@render sidebar()}</div>

		<div class="workspace">
			<div class="top-bar">{@render topBar()}</div>
			<div class="content-area">
				<main class:has-player={hasPlayer} data-scroll-mode={scrollMode}>{@render children()}</main>
				<div class="queue" class:is-open={Boolean(queue) && queueOpen} inert={!queue || !queueOpen}>
					<div class="queue-content">
						{#if queue}{@render queue()}{/if}
					</div>
				</div>
			</div>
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
		font-optical-sizing: none;
		font-variation-settings: 'opsz' 14;
	}
	.shell.has-player {
		--player-height: 112px;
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

	.top-bar {
		flex: 0 0 auto;
		min-width: 0;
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
	.shell.now-playing .body {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) var(--player-height);
	}
	.shell.now-playing .sidebar,
	.shell.now-playing .top-bar,
	.shell.now-playing .bottom-bar,
	.shell.now-playing .queue {
		display: none;
	}
	.shell.now-playing .workspace {
		grid-column: 1;
	}
	.shell.now-playing .player {
		grid-column: 1;
	}
	.shell.now-playing main {
		scrollbar-gutter: stable both-edges;
	}
	.shell.now-playing main::-webkit-scrollbar {
		width: 6px;
	}
	.shell.now-playing main::-webkit-scrollbar-track,
	.shell.now-playing main::-webkit-scrollbar-thumb {
		border: 0;
	}

	main {
		flex: 1;
		min-height: 0;
		min-width: 0;
		overflow: auto;
	}
	.content-area {
		--musify-page-gutter: 38px;
		display: flex;
		flex: 1;
		min-height: 0;
		min-width: 0;
	}
	.queue {
		flex: 0 0 0px;
		min-width: 0;
		min-height: 0;
		margin-top: 17px;
		overflow: hidden;
		visibility: hidden;
		transition:
			flex-basis 240ms cubic-bezier(0.42, 0, 0.58, 1),
			visibility 0s linear 240ms;
	}
	.queue.is-open {
		flex-basis: calc(285px + var(--musify-page-gutter));
		visibility: visible;
		transition:
			flex-basis 240ms cubic-bezier(0.42, 0, 0.58, 1),
			visibility 0s;
	}
	.queue-content {
		position: relative;
		width: calc(285px + var(--musify-page-gutter));
		height: 100%;
	}
	.queue-content::before {
		position: absolute;
		z-index: 0;
		inset: 0 auto 0 0;
		width: 285px;
		border-radius: 19px;
		background: var(--musify-color-bg-surface);
		content: '';
		pointer-events: none;
	}

	main[data-scroll-mode='regions'] {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	:global(main[data-scroll-mode='regions']:not(.has-player):has(table)) {
		box-sizing: border-box;
		padding-bottom: var(--musify-spacing-large);
	}
	:global(main[data-scroll-mode='regions']:has(table) > *) {
		padding-bottom: 0;
	}

	@container application (max-width: 1024px) {
		.content-area {
			--musify-page-gutter: var(--musify-spacing-large);
		}
		.queue {
			display: none;
		}
		:global(.shell.queue-fullscreen-open .workspace > :not(.content-area)),
		.shell.queue-fullscreen-open main,
		.shell.queue-fullscreen-open .player,
		.shell.queue-fullscreen-open .bottom-bar {
			display: none;
		}

		.shell.queue-fullscreen-open .queue {
			position: fixed;
			z-index: 10;
			inset: 0;
			display: block;
			flex: none;
			width: 100%;
			height: 100dvh;
			margin: 0;
			visibility: visible;
			transition: none;
		}

		.shell.queue-fullscreen-open .queue-content {
			width: 100%;
			height: 100%;
		}

		.shell.queue-fullscreen-open .queue-content::before {
			display: none;
		}
		.shell.has-player {
			--player-height: 96px;
		}

		.body {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: minmax(0, 1fr) var(--player-height) 80px;
		}

		.sidebar {
			display: none;
		}
		.shell.now-playing .sidebar,
		.shell.now-playing .top-bar,
		.shell.now-playing .bottom-bar {
			display: none;
		}
		.shell.now-playing .body {
			--player-height: 96px;
			grid-template-rows: minmax(0, 1fr) var(--player-height) 0;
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

	@container application (max-width: 1024px) {
		.body {
			grid-template-rows: minmax(0, 1fr) var(--player-height) 80px;
		}
		.shell.has-player .body {
			--player-height: 72px;
			grid-template-rows: minmax(0, 1fr) var(--player-height) 80px;
		}
		.shell.now-playing {
			--player-height: 0px;
		}
		.shell.now-playing .body,
		.shell.now-playing.shell.has-player .body {
			grid-template-rows: minmax(0, 1fr) 0 0;
		}
		.shell.now-playing .player {
			display: none;
		}
		.shell.now-playing main {
			overflow: auto;
			scrollbar-width: none;
			scrollbar-gutter: auto;
		}
		.shell.now-playing main::-webkit-scrollbar {
			display: none;
			width: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.queue,
		.queue.is-open {
			transition: none;
		}
	}
</style>
