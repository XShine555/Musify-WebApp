<script lang="ts">
	type Props = {
		title: string;
		description: string;
		compactDescription?: string;
	};

	let { title, description, compactDescription = description }: Props = $props();
</script>

<header>
	<h1>{title}</h1>
	<p class="description">{description}</p>
	<p class="compact-description">{compactDescription}</p>
</header>

<style>
	header {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	h1,
	p {
		margin: 0;
	}

	h1 {
		font-size: var(--musify-font-size-page-title);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-page-title);
		letter-spacing: var(--musify-letter-spacing-normal);
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}

	.compact-description {
		display: none;
	}

	@container application (max-width: 1024px) {
		h1 {
			font-size: var(--musify-font-size-heading-large);
			letter-spacing: var(--musify-letter-spacing-tight04);
		}

		.description {
			display: none;
		}

		.compact-description {
			display: block;
		}
	}
</style>
