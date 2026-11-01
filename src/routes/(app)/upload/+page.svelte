<script lang="ts">
	import { getContext, onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import uploadIcon from '@iconify-icons/ant-design/cloud-upload-outlined';

	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import UploadReview from '#lib/components/music/UploadReview.svelte';
	import { isDraftReady, UploadController, type UploadDraft } from '#lib/upload/controller.ts';
	import { ROUTE_HEADING_CONTEXT, type RouteHeading } from '#lib/types/layout';
	import type { PageProps } from '#route-types/(app)/upload';

	let { data }: PageProps = $props();
	const heading = getContext<RouteHeading>(ROUTE_HEADING_CONTEXT);
	let drafts = $state.raw<readonly UploadDraft[]>([]);
	let isUploading = $state(false);
	let controller: UploadController | null = null;
	let fileInput: HTMLInputElement;
	const pendingDrafts = $derived(drafts.filter((draft) => draft.stage !== 'uploaded'));
	const canUpload = $derived(
		!data.isIllustrative &&
			!isUploading &&
			Boolean(pendingDrafts.length) &&
			pendingDrafts.every(isDraftReady)
	);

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
</script>

<svelte:head><title>Upload songs - Musify</title></svelte:head>

<div class="upload">
	<div class="content" class:empty-state-page={!drafts.length}>
		<header>
			<div>
				<h1>Upload songs</h1>
				<p>
					{drafts.length
						? 'Add files and complete the required details before uploading.'
						: 'Check each file and complete any missing details.'}
				</p>
			</div>
			<div class="header-action">
				<Button
					label={drafts.length ? 'Add more files' : 'Add files'}
					size="medium"
					disabled={isUploading}
					onclick={() => fileInput.click()}
				/>
			</div>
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
			</section>
		{:else}
			<div class="review">
				<UploadReview
					{drafts}
					genres={data.upload.genres}
					author={data.user.name}
					busy={isUploading}
					{canUpload}
					onDelete={deleteDraft}
					onChange={(id, changes) => controller?.saveDraft(id, changes)}
					onUpload={() => {
						void controller?.uploadAll();
					}}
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
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow: auto;
		padding: 17px 38px 24px;
	}
	:global([data-theme='dark']) .upload :global(img) {
		filter: brightness(0.9);
	}
	.content {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		gap: var(--musify-spacing-medium);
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
		position: absolute;
		top: 0;
		right: 0;
	}
	.header-action :global(button) {
		border-radius: var(--musify-radius-small);
	}
	.review {
		display: flex;
		flex: 1;
		min-height: 0;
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
		background: var(--musify-color-bg-surface);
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
</style>
