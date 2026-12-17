<script lang="ts">
	type Props = {
		stats: { newSongs: string; listeningTime: string; streak: string };
		showStatistics?: boolean;
		anonymousPreview?: boolean;
		isPending?: boolean;
	};

	let {
		stats,
		showStatistics = true,
		anonymousPreview = false,
		isPending = false
	}: Props = $props();
</script>

<section class="hero" aria-label="Your day, your rhythm">
	<div class="introduction" class:no-statistics={!showStatistics}>
		<h2>{anonymousPreview ? 'Discover your next song.' : 'Your day, your rhythm.'}</h2>
		<p class="description">
			{#if anonymousPreview}
				Explore new music and find something you love.
			{:else}
				Songs to keep you company from your first coffee <br />to the city's last light.
			{/if}
		</p>
	</div>

	<dl class="statistics" class:compact-hidden={!showStatistics} class:musify-skeleton={isPending}>
		<div>
			<dt>New songs this week</dt>
			<dd data-bone="text">{stats.newSongs}</dd>
		</div>
		<div>
			<dt>Listening time this week</dt>
			<dd data-bone="text">{stats.listeningTime}</dd>
		</div>
		<div>
			<dt>Listening streak</dt>
			<dd data-bone="text">{stats.streak}</dd>
		</div>
	</dl>
</section>

<style>
	.hero {
		--musify-home-hero-height: 242px;
		--musify-home-hero-description-max-width: 455px;
		--musify-home-hero-statistics-basis: 320px;
		--musify-home-hero-statistic-row-height: 48px;
		--musify-home-hero-compact-title-font-size: 30px;
		--musify-home-hero-compact-title-line-height: 36px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-large);
		min-height: var(--musify-home-hero-height);
		padding: var(--musify-spacing-extra-large);
		border-radius: var(--musify-radius-extra-large);
		overflow: hidden;
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
	}

	.introduction {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		min-width: 0;
	}

	.introduction.no-statistics {
		align-self: stretch;
	}

	h2,
	p,
	dl,
	dd {
		margin: 0;
	}

	h2 {
		font-size: var(--musify-font-size-hero);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size44);
		letter-spacing: var(--musify-letter-spacing-tight08);
	}

	.description {
		max-width: var(--musify-home-hero-description-max-width);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-medium);
		line-height: normal;
	}

	.statistics {
		display: flex;
		flex: 0 0 var(--musify-home-hero-statistics-basis);
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}

	.statistics div {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
		height: var(--musify-home-hero-statistic-row-height);
	}

	dt {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-medium);
	}

	dd {
		font-size: var(--musify-font-size-metric);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-page-title);
	}

	@container application (max-width: 600px) {
		.hero {
			flex-direction: column;
			align-items: stretch;
			gap: var(--musify-spacing-medium);
			min-height: auto;
			padding: var(--musify-spacing-large);
		}

		h2 {
			font-size: var(--musify-home-hero-compact-title-font-size);
			line-height: var(--musify-home-hero-compact-title-line-height);
		}

		.description br {
			display: none;
		}

		.statistics {
			flex-basis: auto;
			gap: 0;
			padding-top: var(--musify-spacing-medium);
		}

		.statistics.compact-hidden {
			display: none;
		}
	}
</style>
