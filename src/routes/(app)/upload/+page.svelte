<script lang="ts">
	import { getContext, onMount } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import uploadIcon from '@iconify-icons/ant-design/cloud-upload-outlined';

	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import UploadReview from '#lib/components/music/UploadReview.svelte';
	import { isDraftReady, UploadController, type UploadDraft } from '#lib/upload/controller.ts';
	import { ROUTE_HEADING_CONTEXT, type RouteHeading } from '#lib/types/layout';
	import type { PageProps } from '#route-types/(app)/upload';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';

	let { data }: PageProps = $props();
	const heading = getContext<RouteHeading>(ROUTE_HEADING_CONTEXT);
	let drafts = $state.raw<readonly UploadDraft[]>([]);
	let isUploading = $state(false);
	let controller: UploadController | null = null;
	let fileInput: HTMLInputElement;
	const canUpload = $derived(!data.isIllustrative && !isUploading && drafts.some(isDraftReady));

	$effect(() => {
		heading.subtitle = 'Review your files before continuing.';
		return () => {
			heading.subtitle = null;
		};
	});

	onMount(() => {
		const upload = new UploadController(fetch, data.upload.genres, data.isIllustrative);
		controller = upload;
		const unsubscribe = upload.subscribe((state) => {
			drafts = state.drafts;
			isUploading = state.isUploading;
		});

		return () => {
			unsubscribe();
			upload.dispose();
			controller = null;
		};
	});

	beforeNavigate((navigation) => {
		if (isUploading) {
			navigation.cancel();
		}
	});

	function addFiles(files: File[]) {
		try {
			controller?.addFiles(files);
		} catch (failure) {
			window.alert(failure instanceof Error ? failure.message : 'Invalid audio file.');
		}
		fileInput.value = '';
	}

	function deleteDraft(id: string) {
		controller?.removeDraft(id);
	}

	function uploadReadyFiles() {
		void controller?.uploadAll();
	}

	function returnToMusic() {
		void goto(themeHref('/music', resolveTheme(page.url)));
	}
</script>

<svelte:head><title>Upload songs - Musify</title></svelte:head>

<div data-page-content class="upload" class:reviewing={drafts.length > 0}>
	<div class="content" class:empty-state-page={!drafts.length} class:has-files={drafts.length > 0}>
		<header>
			<div>
				<h1>Upload songs</h1>
				<p class="desktop-subtitle">
					{drafts.length
						? 'Add multiple songs, fill in any missing details, and publish them all at once.'
						: 'Check each file and complete any missing details.'}
				</p>
				{#if !drafts.length}<p class="mobile-subtitle">Add audio files to get started.</p>{/if}
			</div>
			{#if drafts.length}
				<div class="header-action">
					<Button
						label="Add more files"
						variant="secondary"
						size="medium"
						surface="surface"
						disabled={isUploading}
						onclick={() => fileInput.click()}
					/>
					<Button
						label="Upload all"
						size="medium"
						disabled={!canUpload}
						onclick={uploadReadyFiles}
					/>
				</div>
			{/if}
		</header>

		<input
			bind:this={fileInput}
			type="file"
			accept=".mp3,.m4a,.aac,.wav,.flac,.ogg,.oga,.opus,.wma,.aiff,.aif"
			multiple
			hidden
			aria-label="Choose songs"
			onchange={(event) => addFiles(Array.from(event.currentTarget.files ?? []))}
		/>
		{#if !drafts.length}
			<section class="review-empty" aria-labelledby="added-files-heading">
				<h2 id="added-files-heading">Files to upload</h2>
				<p class="review-description">Check each song for missing details before uploading.</p>
				<div class="empty-area">
					<div class="desktop-empty">
						<EmptyState
							title="No files added yet"
							description="Upload audio files to review and prepare them here."
							icon={uploadIcon}
							actionLabel="Upload songs"
							onAction={() => fileInput.click()}
							centered
							badgeTone="raised"
						/>
					</div>
					<div class="mobile-empty">
						<EmptyState
							title="No files added yet"
							description="Add files to start your upload."
							icon={uploadIcon}
							actionLabel="Upload songs"
							onAction={() => fileInput.click()}
							centered
							badgeTone="raised"
						/>
					</div>
				</div>
			</section>
		{:else}
			<div class="review">
				<UploadReview
					{drafts}
					genres={data.upload.genres}
					author={data.user?.name ?? ''}
					busy={isUploading}
					{canUpload}
					onDelete={deleteDraft}
					onChange={(id, changes) => controller?.saveDraft(id, changes)}
					onUpload={uploadReadyFiles}
					onAddFiles={() => fileInput.click()}
					onBack={returnToMusic}
				/>
			</div>
		{/if}
	</div>
</div>

<style>
	* {
		box-sizing: border-box;
	}

	.upload {
		--musify-scrollbar-top-inset: 0px;
		margin-top: var(--musify-page-top-inset);
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow: auto;
		padding: 0 38px 0;
	}
	:global([data-theme='dark']) .upload :global(img) {
		filter: brightness(0.9);
	}
	.content {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: auto;
		gap: var(--musify-spacing-medium);
	}
	.content.has-files {
		gap: 24px;
	}
	header {
		position: relative;
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		flex-shrink: 0;
		height: 72px;
		padding-bottom: var(--musify-spacing-small);
	}
	.content.has-files > header {
		height: 60px;
		align-items: center;
		padding-bottom: 0;
	}
	h1,
	p {
		margin: 0;
	}
	h1 {
		font-size: var(--musify-font-size-page-title);
		font-weight: 600;
		line-height: var(--musify-line-height-page-title);
	}
	p {
		margin-top: var(--musify-spacing-extra-small);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		color: var(--musify-color-text-secondary);
	}
	.header-action {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-medium);
		flex-shrink: 0;
	}
	.review {
		display: flex;
		flex: 1;
		min-height: auto;
		align-items: stretch;
		gap: var(--musify-spacing-large);
	}
	.review-empty {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
	}
	.review-empty h2 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
	}
	.review-description {
		margin-top: var(--musify-spacing-extra-small);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	.empty-area {
		display: flex;
		flex: 1;
		align-items: center;
		min-height: 0;
		justify-content: center;
	}
	.empty-area :global(.empty-state) {
		height: 100%;
		min-height: 0;
	}
	.desktop-empty {
		width: 100%;
		height: 100%;
	}
	.mobile-subtitle,
	.mobile-empty {
		display: none;
	}

	@container application (max-width: 1024px) {
		.upload {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.empty-state-page .desktop-subtitle,
		.empty-state-page .header-action,
		.review-empty h2,
		.review-empty .review-description,
		.desktop-empty {
			display: none;
		}
		.has-files > header {
			display: none;
		}
		.upload.reviewing {
			padding: 0;
			overflow: visible;
		}
		.mobile-subtitle {
			display: block;
		}
		.mobile-empty {
			display: block;
			width: 100%;
			height: 100%;
		}
		.review-empty {
			flex: 1 1 auto;
			min-height: 0;
		}
		.mobile-empty :global(.empty-state) {
			padding: 0;
			gap: var(--musify-spacing-medium);
		}
		.mobile-empty :global(button) {
			width: 100%;
		}
	}
</style>
