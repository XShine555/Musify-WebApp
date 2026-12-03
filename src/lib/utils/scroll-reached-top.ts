type ReachedTopOptions = {
	contentSelector: string;
	onChange: (hasReachedTop: boolean) => void;
};

/**
 * Builds a scroll handler that reports whether the matching content has reached the top of the
 * scroll area. Layout is read at most once per animation frame, however many scroll events fire.
 */
export function createReachedTopScrollHandler({
	contentSelector,
	onChange
}: ReachedTopOptions): (event: Event) => void {
	let pendingFrame: number | null = null;

	return (event) => {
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
	};
}
