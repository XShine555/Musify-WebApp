import type { Action } from 'svelte/action';

const DISMISS_DISTANCE_RATIO = 0.3;
const DISMISS_VELOCITY_PX_PER_MS = 0.6;
const SETTLE_DURATION_MS = 180;

export type SwipeToDismissOptions = {
	/** Selector of the descendants that start the gesture, such as the grab handle and the header. */
	handleSelector: string;
	isEnabled: boolean;
	onDismiss: () => void;
};

/**
 * Lets a bottom sheet be dragged down to close it. Only a press that starts on a handle begins the
 * drag, so a scrolling option list keeps its own touch scrolling.
 */
export const swipeToDismiss: Action<HTMLElement, SwipeToDismissOptions> = (
	node,
	initialOptions
) => {
	let options = initialOptions;
	let startY = 0;
	let startTime = 0;
	let offsetPx = 0;
	let pointerId: number | null = null;

	function markHandles() {
		for (const handle of node.querySelectorAll<HTMLElement>(options.handleSelector)) {
			handle.style.touchAction = options.isEnabled ? 'none' : '';
		}
	}

	function startDrag(event: PointerEvent) {
		if (
			!options.isEnabled ||
			pointerId !== null ||
			!(event.target instanceof Element) ||
			!event.target.closest(options.handleSelector)
		) {
			return;
		}

		pointerId = event.pointerId;
		startY = event.clientY;
		startTime = event.timeStamp;
		offsetPx = 0;
		node.style.transition = 'none';
		node.setPointerCapture(event.pointerId);
	}

	function moveDrag(event: PointerEvent) {
		if (event.pointerId !== pointerId) {
			return;
		}

		offsetPx = Math.max(0, event.clientY - startY);
		node.style.transform = `translateY(${offsetPx}px)`;
	}

	function endDrag(event: PointerEvent) {
		if (event.pointerId !== pointerId) {
			return;
		}

		pointerId = null;
		const velocity = offsetPx / Math.max(1, event.timeStamp - startTime);
		const shouldDismiss =
			offsetPx > node.offsetHeight * DISMISS_DISTANCE_RATIO ||
			velocity > DISMISS_VELOCITY_PX_PER_MS;

		if (shouldDismiss && event.type === 'pointerup') {
			options.onDismiss();

			return;
		}

		node.style.transition = `transform ${SETTLE_DURATION_MS}ms ease-out`;
		node.style.transform = '';
	}

	node.addEventListener('pointerdown', startDrag);
	node.addEventListener('pointermove', moveDrag);
	node.addEventListener('pointerup', endDrag);
	node.addEventListener('pointercancel', endDrag);
	markHandles();

	return {
		update(nextOptions) {
			options = nextOptions;
			markHandles();
		},
		destroy() {
			node.removeEventListener('pointerdown', startDrag);
			node.removeEventListener('pointermove', moveDrag);
			node.removeEventListener('pointerup', endDrag);
			node.removeEventListener('pointercancel', endDrag);
		}
	};
};
