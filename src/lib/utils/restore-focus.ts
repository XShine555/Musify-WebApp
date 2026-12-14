/**
 * Returns focus to the element that opened an overlay, only when that helps.
 * Refocusing it for a pointer user would leave it highlighted as if it were still hovered.
 */
export function restoreFocus(target: Element | null) {
	if (!(target instanceof HTMLElement) || !target.isConnected) {
		return;
	}

	const isPointerInput = document.documentElement.dataset.inputModality === 'pointer';
	// An overlay opened from another dialog must hand focus back to it.
	if (isPointerInput && !target.closest('dialog, [role="dialog"]')) {
		// A native dialog already refocused it on close.
		target.blur();

		return;
	}

	target.focus();
}
