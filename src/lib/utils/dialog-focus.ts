import { restoreFocus } from '#lib/utils/restore-focus';

const FOCUSABLE_SELECTOR =
	'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])';

/**
 * Moves focus to the first match of `initialSelector` and returns the function that hands focus
 * back to the element that had it before. Call it when a dialog mounts and run the result when
 * the dialog is destroyed.
 */
export function focusDialog(container: HTMLElement | undefined, initialSelector: string) {
	const previouslyFocused = document.activeElement;
	container?.querySelector<HTMLElement>(initialSelector)?.focus();

	return () => {
		restoreFocus(previouslyFocused);
	};
}

/**
 * Wraps Tab and Shift+Tab around the focusable controls of a dialog.
 * With `isStrict`, focus that is outside the dialog is pulled back in, and a dialog without
 * controls keeps focus where it is.
 */
export function trapTabFocus(
	event: KeyboardEvent,
	container: HTMLElement,
	options: { isStrict: boolean }
) {
	const focusable = [...container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)];
	const first = focusable[0];
	const last = focusable[focusable.length - 1];
	if (!first || !last) {
		if (options.isStrict) {
			event.preventDefault();
		}

		return;
	}

	const isOutside = options.isStrict && !container.contains(document.activeElement);
	if (event.shiftKey && (isOutside || document.activeElement === first)) {
		event.preventDefault();
		last.focus();
	} else if (!event.shiftKey && (isOutside || document.activeElement === last)) {
		event.preventDefault();
		first.focus();
	}
}
