type ReachedTopOptions = {
	contentSelector: string;
	onChange: (hasReachedTop: boolean) => void;
};

type ReachedTopScrollHandler = {
	handleScroll: (event: Event) => void;
	/** Drops the pending frame, so no report arrives after the owner is gone. */
	cancel: () => void;
};

/**
 * Builds a scroll handler that reports whether the matching content has reached the top of the
 * scroll area. Layout is read at most once per animation frame, however many scroll events fire.
 */
export function createReachedTopScrollHandler({
	contentSelector,
	onChange
}: ReachedTopOptions): ReachedTopScrollHandler {
	let pendingFrame: number | null = null;

	return {
		handleScroll(event) {
			const scrollArea = event.currentTarget;
			if (!(scrollArea instanceof HTMLElement) || pendingFrame !== null) {
				return;
			}

			pendingFrame = requestAnimationFrame(() => {
				pendingFrame = null;
				const content = scrollArea.querySelector(contentSelector);
				onChange(
					content !== null &&
						content.getBoundingClientRect().top <= scrollArea.getBoundingClientRect().top
				);
			});
		},
		cancel() {
			if (pendingFrame !== null) {
				cancelAnimationFrame(pendingFrame);
				pendingFrame = null;
			}
		}
	};
}
