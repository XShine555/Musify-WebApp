<script lang="ts">
	import type { Snippet } from 'svelte';

	import Brand from '#lib/components/layout/Brand.svelte';
	import LoadingIndicator from '#lib/components/ui/LoadingIndicator.svelte';
	import latinFontHref from '#lib/assets/fonts/dm-sans-variable-latin.woff2';

	import '#lib/theme/tokens.css';
	import '#lib/theme/component-tokens.css';
	import '#lib/theme/fonts.css';
	import '#lib/theme/content-panels.css';
	import '#lib/theme/data-tables.css';
	import '#lib/theme/motion.css';

	type Props = {
		theme?: 'dark' | 'light';
		scrollMode?: 'page' | 'regions';
		hasPlayer?: boolean;
		isHome?: boolean;
		nowPlaying?: boolean;
		sidebarCollapsed?: boolean;
		sidebar: Snippet;
		topBar: Snippet;
		player: Snippet;
		bottomBar: Snippet;
		children: Snippet;
		queue?: Snippet;
		queueOpen?: boolean;
		isLoading?: boolean;
		/** Narrow screens give the page the whole viewport, without bars or player. */
		compactFullScreen?: boolean;
	};

	let {
		theme = 'dark',
		scrollMode = 'page',
		hasPlayer = true,
		isHome = false,
		nowPlaying = false,
		sidebarCollapsed = false,
		sidebar,
		topBar,
		player,
		bottomBar,
		children,
		queue,
		queueOpen = true,
		isLoading = false,
		compactFullScreen = false
	}: Props = $props();
</script>

<svelte:head>
	<!-- Fetched with the page instead of after the CSS, so text does not switch fonts on load. -->
	<link rel="preload" href={latinFontHref} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<div
	class="shell"
	class:has-player={hasPlayer}
	class:home={isHome}
	class:now-playing={nowPlaying}
	class:compact-full-screen={compactFullScreen}
	class:sidebar-collapsed={sidebarCollapsed}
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
				{#if isLoading}
					<div class="page-loading"><LoadingIndicator /></div>
				{/if}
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
		--musify-shell-player-height: 0px;
		--musify-shell-content-start: var(--musify-shell-top-bar-height);
		--musify-shell-gap: var(--musify-spacing-extra-small);
		--musify-shell-bottom-bar-height: 0px;
		--musify-shell-queue-transition-duration: var(--musify-motion-duration-slow);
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
		--musify-shell-player-height: var(--musify-shell-player-height-desktop);
	}

	.shell.sidebar-collapsed {
		--musify-shell-sidebar-width: var(--musify-shell-sidebar-width-collapsed);
	}

	.body {
		display: grid;
		grid-template-columns: var(--musify-shell-sidebar-width) minmax(0, 1fr);
		grid-template-rows:
			minmax(0, 1fr) var(--musify-shell-gap) var(--musify-shell-player-height)
			var(--musify-shell-gap);
		flex: 1;
		min-height: 0;
		/* Pushes the page smoothly while the sidebar collapses or expands. */
		transition: grid-template-columns var(--musify-motion-duration-slow)
			var(--musify-motion-ease-in-out);
	}
	.shell:not(.has-player) .body {
		grid-template-rows: minmax(0, 1fr) 0 0 0;
	}

	.sidebar {
		box-sizing: border-box;
		grid-column: 1;
		grid-row: 1 / -1;
		min-height: 0;
		padding: var(--musify-shell-gap);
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
		padding-right: var(--musify-shell-gap);
	}

	.bottom-bar {
		display: none;
	}
	.shell.now-playing .body {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows:
			minmax(0, 1fr) var(--musify-shell-gap) var(--musify-shell-player-height)
			var(--musify-shell-gap);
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
		padding-inline: var(--musify-shell-gap);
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
	}
	.content-area {
		--musify-page-gutter: 38px;
		--musify-page-top-inset: 17px;
		position: relative;
		display: flex;
		flex: 1;
		min-height: 0;
		min-width: 0;
	}
	/* Centered over the page without blocking it, so navigation stays possible while loading. */
	.page-loading {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: transparent;
		pointer-events: none;
	}
	/* The column width animates, so the page resizes along with the panel instead of jumping. */
	.queue {
		flex: 0 0 0px;
		min-width: 0;
		min-height: 0;
		margin-top: var(--musify-page-top-inset);
		overflow: hidden;
		visibility: hidden;
		transition:
			flex-basis var(--musify-shell-queue-transition-duration) var(--musify-motion-ease-in-out),
			visibility 0s linear var(--musify-shell-queue-transition-duration);
	}
	.queue.is-open {
		flex-basis: calc(var(--musify-shell-queue-width) + var(--musify-shell-gap));
		visibility: visible;
		transition:
			flex-basis var(--musify-shell-queue-transition-duration) var(--musify-motion-ease-in-out),
			visibility 0s;
	}
	.queue-content {
		position: relative;
		width: calc(var(--musify-shell-queue-width) + var(--musify-shell-gap));
		height: 100%;
		opacity: 0;
		transition: opacity var(--musify-shell-queue-transition-duration)
			var(--musify-motion-ease-in-out);
	}
	.queue.is-open .queue-content {
		opacity: 1;
	}
	.queue-content::before {
		position: absolute;
		z-index: 0;
		inset: 0 auto 0 0;
		width: var(--musify-shell-queue-width);
		border-radius: var(--musify-shell-queue-border-radius);
		background: var(--musify-color-bg-surface);
		content: '';
		pointer-events: none;
	}

	main[data-scroll-mode='regions'] {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	@container application (max-width: 1024px) {
		.content-area {
			--musify-page-gutter: var(--musify-spacing-medium);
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
			opacity: 1;
			transition: none;
		}

		.shell.queue-fullscreen-open .queue-content::before {
			display: none;
		}
		.shell.has-player {
			--musify-shell-player-height: var(--musify-shell-player-height-tablet);
		}

		.body {
			--musify-shell-bottom-bar-height: var(--musify-shell-bottom-bar-height-tablet);
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows:
				minmax(0, 1fr) var(--musify-shell-player-height) var(--musify-shell-gap)
				var(--musify-shell-bottom-bar-height);
		}
		.shell:not(.has-player) .body {
			grid-template-rows: minmax(0, 1fr) 0 var(--musify-shell-gap) var(
					--musify-shell-bottom-bar-height
				);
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
			--musify-shell-player-height: var(--musify-shell-player-height-tablet);
			grid-template-rows:
				minmax(0, 1fr) var(--musify-shell-gap) var(--musify-shell-player-height)
				var(--musify-shell-gap);
		}

		.workspace {
			grid-column: 1;
			grid-row: 1;
		}

		.player {
			grid-column: 1;
			grid-row: 2;
			padding-inline: var(--musify-shell-gap);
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
			--musify-shell-bottom-bar-height: var(--musify-shell-bottom-bar-height-compact);
			grid-template-rows:
				minmax(0, 1fr) var(--musify-shell-player-height) var(--musify-shell-gap)
				var(--musify-shell-bottom-bar-height);
		}
		.shell.has-player .body {
			--musify-shell-player-height: var(--musify-shell-player-height-compact);
			grid-template-rows:
				minmax(0, 1fr) var(--musify-shell-player-height) var(--musify-shell-gap)
				var(--musify-shell-bottom-bar-height);
		}
		.shell:not(.has-player) .body {
			grid-template-rows: minmax(0, 1fr) var(--musify-shell-bottom-bar-height);
		}
		.shell:not(.has-player) .bottom-bar {
			grid-row: 2;
		}
		.shell.now-playing {
			--musify-shell-player-height: 0px;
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
		}
	}

	@container application (max-width: 1024px) {
		.shell.compact-full-screen .top-bar,
		.shell.compact-full-screen .player,
		.shell.compact-full-screen .bottom-bar {
			display: none;
		}

		.shell.compact-full-screen .body,
		.shell.compact-full-screen.has-player .body {
			grid-template-rows: minmax(0, 1fr);
		}
	}

	@container application (min-width: 1025px) {
		.body {
			--musify-card-background: var(--musify-color-bg-raised);
		}
		.shell:not(.now-playing) .top-bar {
			box-sizing: border-box;
			position: absolute;
			inset: 0 0 auto;
			display: flex;
			height: var(--musify-shell-top-bar-height);
			padding-inline: var(--musify-spacing-large);
		}
		.brand-column {
			box-sizing: border-box;
			display: flex;
			flex: 0 0 auto;
			align-items: center;
			justify-content: flex-start;
			padding: var(--musify-spacing-compact);
			padding-inline-start: 0;
		}
		.shell:not(.now-playing) .workspace {
			box-sizing: border-box;
			padding-top: var(--musify-shell-content-start);
			padding-right: var(--musify-shell-gap);
		}
		.shell:not(.has-player):not(.now-playing) .workspace {
			padding-bottom: var(--musify-shell-gap);
		}
		.sidebar {
			padding-top: var(--musify-shell-content-start);
		}
		.content-area {
			--musify-page-top-inset: 0px;
			--musify-page-gutter: var(--musify-spacing-compact);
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
			width: var(--musify-shell-queue-width);
			margin-left: var(--musify-shell-gap);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.body,
		.queue,
		.queue.is-open,
		.queue-content,
		.queue.is-open .queue-content {
			transition: none;
		}
	}
</style>
