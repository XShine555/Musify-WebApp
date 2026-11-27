<script lang="ts">
	import { page } from '$app/state';

	import AdminActivityTable from '#lib/components/admin/AdminActivityTable.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import AdminPageHeading from '#lib/components/admin/AdminPageHeading.svelte';
	import AdminStorageUsage from '#lib/components/admin/AdminStorageUsage.svelte';
	import { summarizeStorage } from '#lib/data/admin';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href.ts';
	import type { PageProps } from '#route-types/(app)/admin';

	const RECENT_ACTIVITY_LIMIT = 3;

	let { data }: PageProps = $props();

	const theme = $derived(resolveTheme(page.url));
	const activityHref = $derived(resolveHref(themeHref('/admin/activity-log', theme)));
	const totals = $derived([
		{ id: 'songs', label: 'Songs', value: data.overview.totals.songs },
		{ id: 'playlists', label: 'Playlists', value: data.overview.totals.playlists },
		{ id: 'albums', label: 'Albums', value: data.overview.totals.albums }
	]);
	const recentActivity = $derived(data.overview.activity.slice(0, RECENT_ACTIVITY_LIMIT));
	const storageSummary = $derived(summarizeStorage(data.overview.storage));
</script>

<svelte:head><title>Overview - Administration - Musify</title></svelte:head>

<AdminPage>
	<AdminPageHeading
		title="Overview"
		description="Review the community catalog and recent admin changes."
		compactDescription="Review the community catalog."
	/>

	<ul class="totals" aria-label="Catalog totals">
		{#each totals as total (total.id)}
			<li>
				<span class="total-label">{total.label}</span>
				<span class="total-value">{total.value.toLocaleString('en-US')}</span>
			</li>
		{/each}
	</ul>

	<section aria-labelledby="recent-activity-heading">
		<div class="section-heading">
			<h2 id="recent-activity-heading">Recent activity</h2>
			<a href={activityHref}>
				<span class="full-label">View all</span>
				<span class="compact-label">View activity</span>
			</a>
		</div>
		<AdminActivityTable
			entries={recentActivity}
			showReason={false}
			emptyMessage="No catalog changes have been recorded yet."
		/>
	</section>

	<section aria-labelledby="storage-usage-heading">
		<div class="section-heading">
			<h2 id="storage-usage-heading">Storage usage</h2>
		</div>
		<AdminStorageUsage summary={storageSummary} />
	</section>
</AdminPage>

<style>
	.totals {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--musify-spacing-medium);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.totals li {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
		min-height: 140px;
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-raised);
	}

	.total-label {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-large);
	}

	.total-value {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-display-small);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size44);
		letter-spacing: var(--musify-letter-spacing-tight08);
	}

	section {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}

	.section-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
	}

	h2 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}

	a {
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
		text-decoration: none;
	}

	a:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}

	.compact-label {
		display: none;
	}

	@container application (max-width: 1024px) {
		.totals {
			gap: var(--musify-spacing-extra-small);
		}

		.totals li {
			justify-content: center;
			gap: var(--musify-spacing-extra-extra-small);
			min-height: 82px;
			padding: var(--musify-spacing-small);
			border-radius: var(--musify-radius-medium);
		}

		.total-label {
			font-size: var(--musify-font-size-label);
		}

		.total-value {
			font-size: var(--musify-font-size-heading-medium);
			line-height: var(--musify-line-height-size28);
			letter-spacing: var(--musify-letter-spacing-tight02);
		}

		h2 {
			font-size: var(--musify-font-size-large);
			line-height: var(--musify-line-height-heading-medium);
			letter-spacing: var(--musify-letter-spacing-normal);
		}

		.full-label {
			display: none;
		}

		.compact-label {
			display: inline;
		}
	}
</style>
