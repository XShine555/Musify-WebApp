<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		title: string;
		description?: string;
		compactDescription?: string;
		actions?: Snippet;
	};

	let { title, description, compactDescription = description, actions }: Props = $props();
</script>

<header class="page-header">
	<div class="heading">
		<h1>{title}</h1>
		{#if description}
			<p class="description">{description}</p>
		{/if}
		{#if compactDescription}
			<p class="compact-description">{compactDescription}</p>
		{/if}
	</div>
	{#if actions}
		<div class="actions">{@render actions()}</div>
	{/if}
</header>

<style>
	.page-header {
		--musify-page-header-padding-block-start: var(--musify-spacing-small);
		--musify-page-header-title-line-height: 1.2;
		--musify-page-header-title-letter-spacing: -0.02em;
		--musify-page-header-description-gap: 6px;
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--musify-spacing-large);
		min-width: 0;
		padding-block: var(--musify-page-header-padding-block-start) var(--musify-spacing-extra-small);
	}

	.heading {
		display: flex;
		flex-direction: column;
		gap: var(--musify-page-header-description-gap);
		min-width: 0;
	}

	h1,
	p {
		margin: 0;
	}

	h1 {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-page-title);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-page-header-title-line-height);
		letter-spacing: var(--musify-page-header-title-letter-spacing);
		/* Measure the top spacing from the capital letters, not from the line box above them. */
		text-box: trim-start cap alphabetic;
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-navigation);
		line-height: 1.5;
	}

	.compact-description {
		display: none;
	}

	.actions {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: var(--musify-spacing-medium);
	}

	@container application (max-width: 1024px) {
		.page-header {
			padding-block: 0;
		}

		h1 {
			font-size: var(--musify-font-size-heading-large);
		}

		p {
			font-size: var(--musify-font-size-small);
		}

		.description {
			display: none;
		}

		.compact-description {
			display: block;
		}

		.actions {
			display: none;
		}
	}
</style>
