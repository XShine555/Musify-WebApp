<script lang="ts">
	import type { Snippet } from 'svelte';

	import Brand from '#lib/components/layout/Brand.svelte';

	import '#lib/theme/tokens.css';
	import '#lib/theme/fonts.css';
	import '#lib/theme/scrollbars.css';
	import '#lib/theme/content-panels.css';
	import '#lib/theme/page-transitions.css';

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
			<div class="top-bar">
				<div class="brand-column"><Brand {theme} /></div>
				<div class="top-bar-content">{@render topBar()}</div>
			</div>
			<div class="content-area">
				<main
					class:content-panel={!nowPlaying}
					class:has-player={hasPlayer}
					data-scroll-mode={scrollMode}
				>
					{@render children()}
				</main>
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
		--desktop-top-bar-height: 94px;
		--desktop-content-start: var(--desktop-top-bar-height);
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
		grid-template-columns: 288px minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) 16px var(--player-height) 16px;
		flex: 1;
		min-height: 0;
	}
	.shell:not(.has-player) .body {
		grid-template-rows: minmax(0, 1fr) 0 0 0;
	}

	.sidebar {
		box-sizing: border-box;
		grid-column: 1;
		grid-row: 1 / -1;
		min-height: 0;
		padding: var(--musify-spacing-medium);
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
	.brand-column {
		display: none;
	}
	.top-bar-content {
		flex: 1 1 auto;
		min-width: 0;
	}

	.player {
		grid-column: 2;
		grid-row: 3;
		box-sizing: border-box;
		min-width: 0;
		min-height: 0;
		padding-right: var(--musify-spacing-medium);
	}

	.bottom-bar {
		display: none;
	}
	.shell.now-playing .body {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) 16px var(--player-height) 16px;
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
		grid-row: 3;
		padding-inline: var(--musify-spacing-medium);
	}
	.shell.home main {
		scrollbar-gutter: auto;
	}
	.shell.now-playing main {
		scrollbar-gutter: auto;
	}

	main {
		flex: 1;
		min-height: 0;
		min-width: 0;
		overflow: auto;
		view-transition-name: musify-page-content;
	}
	.content-area {
		--musify-page-gutter: 38px;
		--musify-page-top-inset: 17px;
		display: flex;
		flex: 1;
		min-height: 0;
		min-width: 0;
	}
	.queue {
		flex: 0 0 0px;
		min-width: 0;
		min-height: 0;
		margin-top: var(--musify-page-top-inset);
		overflow: hidden;
		visibility: hidden;
		transition:
			flex-basis 480ms cubic-bezier(0.42, 0, 0.58, 1),
			visibility 0s linear 480ms;
	}
	.queue.is-open {
		flex-basis: calc(285px + var(--musify-page-gutter));
		visibility: visible;
		transition:
			flex-basis 480ms cubic-bezier(0.42, 0, 0.58, 1),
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
			--musify-page-top-inset: 0px;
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
			grid-template-rows: minmax(0, 1fr) var(--player-height) 16px 80px;
		}
		.shell:not(.has-player) .body {
			grid-template-rows: minmax(0, 1fr) 0 16px 80px;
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
			grid-template-rows: minmax(0, 1fr) 16px var(--player-height) 16px;
		}

		.workspace {
			grid-column: 1;
			grid-row: 1;
		}

		.player {
			grid-column: 1;
			grid-row: 2;
			padding-inline: var(--musify-spacing-medium);
		}

		.bottom-bar {
			display: block;
			grid-column: 1;
			grid-row: 4;
			min-width: 0;
			min-height: 0;
		}
		.shell.now-playing .player {
			grid-row: 3;
		}
		.shell.now-playing .bottom-bar {
			display: none;
		}
	}

	@container application (max-width: 600px) {
		.body {
			grid-template-rows: minmax(0, 1fr) var(--player-height) 16px 72px;
		}
		.shell.has-player .body {
			--player-height: 72px;
			grid-template-rows: minmax(0, 1fr) var(--player-height) 16px 72px;
		}
		.shell:not(.has-player) .body {
			grid-template-rows: minmax(0, 1fr) 72px;
		}
		.shell:not(.has-player) .bottom-bar {
			grid-row: 2;
		}
		.shell.now-playing {
			--player-height: 0px;
		}
		.shell.now-playing .body,
		.shell.now-playing.shell.has-player .body {
			grid-template-rows: minmax(0, 1fr);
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

	@container application (min-width: 1025px) {
		.body {
			--musify-card-background: var(--musify-color-bg-raised);
		}
		.shell:not(.now-playing) .top-bar {
			position: absolute;
			inset: 0 0 auto;
			display: flex;
			height: var(--desktop-top-bar-height);
		}
		.brand-column {
			box-sizing: border-box;
			display: flex;
			flex: 0 0 auto;
			align-items: center;
			justify-content: flex-start;
			padding: var(--musify-spacing-large) var(--musify-spacing-medium) var(--musify-spacing-large)
				calc(var(--musify-spacing-medium) + var(--musify-spacing-large));
		}
		.shell:not(.now-playing) .workspace {
			box-sizing: border-box;
			padding-top: var(--desktop-content-start);
			padding-right: var(--musify-spacing-medium);
		}
		.shell:not(.has-player):not(.now-playing) .workspace {
			padding-bottom: var(--musify-spacing-medium);
		}
		.sidebar {
			padding-top: var(--desktop-content-start);
		}
		.content-area {
			--musify-page-top-inset: 0px;
			--musify-page-gutter: 16px;
		}
		main.content-panel {
			--musify-section-background: transparent;
			--musify-control-background: var(--musify-color-bg-raised);
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-surface);
			overflow: hidden;
			scrollbar-gutter: auto;
		}
		.shell.home main.content-panel {
			scrollbar-gutter: auto;
		}
		.queue-content {
			width: 285px;
			margin-left: var(--musify-spacing-medium);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.queue,
		.queue.is-open {
			transition: none;
		}
	}
</style>
