<script lang="ts">
	import type { StorageSummary } from '#lib/data/admin';

	type Props = {
		summary: StorageSummary;
		isPending?: boolean;
	};

	let { summary, isPending = false }: Props = $props();
</script>

<section aria-label="Storage usage" class:musify-skeleton={isPending} inert={isPending}>
	<div class="capacity">
		<p class="capacity-label" data-bone="text">
			{summary.usedLabel} used of {summary.capacityLabel}<span class="free"
				>, {summary.freeLabel} free</span
			>
		</p>
		<div
			class="bar"
			data-bone="shape"
			role="img"
			aria-label={`${summary.usedLabel} used of ${summary.capacityLabel}`}
		>
			{#each summary.segments as segment (segment.id)}
				<span
					class="segment"
					data-category={segment.id}
					style:width={`${segment.percentOfCapacity}%`}
				></span>
			{/each}
		</div>
		<ul class="compact-legend">
			{#each summary.segments as segment (segment.id)}
				<li data-category={segment.id}>
					<span class="name" data-bone="text"
						><span class="dot" aria-hidden="true"></span>{segment.compactLabel}</span
					>
					<span class="size" data-bone="text">{segment.sizeLabel}</span>
				</li>
			{/each}
		</ul>
	</div>

	<ul class="cards">
		{#each summary.segments as segment (segment.id)}
			<li data-category={segment.id}>
				<span class="name" data-bone="text">
					<span class="dot" aria-hidden="true"></span>
					{segment.label}{#if segment.detail}, {segment.detail}{/if}
				</span>
				<span class="size" data-bone="text">{segment.sizeLabel}</span>
			</li>
		{/each}
	</ul>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		min-width: 0;
	}

	ul,
	p {
		margin: 0;
		padding: 0;
	}

	ul {
		list-style: none;
	}

	[data-category='audio'] {
		--musify-admin-storage-color: var(--musify-color-accent-primary);
	}

	[data-category='images'] {
		--musify-admin-storage-color: var(--musify-color-genre-blue-text);
	}

	[data-category='metadata'] {
		--musify-admin-storage-color: var(--musify-color-genre-amber-text);
	}

	.capacity {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-raised);
	}

	.capacity-label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
	}

	.free {
		color: var(--musify-color-text-primary);
	}

	.bar {
		display: flex;
		height: 12px;
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-base);
	}

	.segment {
		flex: 0 0 auto;
		height: 100%;
		background: var(--musify-admin-storage-color);
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--musify-spacing-medium);
	}

	.cards li {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
		min-height: 140px;
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-raised);
	}

	.name {
		display: inline-flex;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-large);
	}

	.dot {
		flex: 0 0 8px;
		width: 8px;
		height: 8px;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-admin-storage-color);
	}

	.size {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-display-small);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size44);
		letter-spacing: var(--musify-letter-spacing-tight08);
	}

	.compact-legend {
		display: none;
	}

	@container application (max-width: 1024px) {
		.cards {
			display: none;
		}

		.capacity {
			gap: var(--musify-spacing-small);
			padding: var(--musify-spacing-medium);
		}

		.capacity-label {
			font-size: var(--musify-font-size-small);
		}

		.free {
			display: none;
		}

		.bar {
			height: 8px;
			border-radius: var(--musify-radius-fully-rounded);
		}

		.compact-legend {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: var(--musify-spacing-small);
		}

		.compact-legend li {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-minimal);
		}

		.compact-legend .name {
			font-size: var(--musify-font-size-extra-small);
		}

		.compact-legend .size {
			font-size: var(--musify-font-size-medium);
			line-height: var(--musify-line-height-large);
			letter-spacing: var(--musify-letter-spacing-normal);
		}
	}
</style>
