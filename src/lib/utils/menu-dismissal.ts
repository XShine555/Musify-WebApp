const SUBMENU_CLOSE_DELAY_MS = 120;

type DismissalOptions = {
	/** The menu with its trigger, so pressing the trigger again is not a press outside. */
	menu: () => HTMLElement | undefined;
	onDismiss: (options: { restoreFocus: boolean }) => void;
};

/**
 * Dismisses an open menu on a pointer press or focus outside it, and on Escape. Returns the
 * cleanup that removes the listeners. A native `popover="auto"` is not enough: it stays open when
 * the focus leaves it.
 */
export function watchMenuDismissal(options: DismissalOptions) {
	const { menu, onDismiss } = options;

	function dismissWhenOutside(event: Event) {
		const element = menu();

		// The path is read when the event starts: a clicked row can be redrawn before it bubbles up.
		if (element && !event.composedPath().includes(element)) {
			onDismiss({ restoreFocus: false });
		}
	}

	function dismissOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape' && !event.defaultPrevented) {
			event.preventDefault();
			onDismiss({ restoreFocus: true });
		}
	}

	document.addEventListener('pointerdown', dismissWhenOutside);
	document.addEventListener('keydown', dismissOnEscape);
	document.addEventListener('focusin', dismissWhenOutside);

	return () => {
		document.removeEventListener('pointerdown', dismissWhenOutside);
		document.removeEventListener('keydown', dismissOnEscape);
		document.removeEventListener('focusin', dismissWhenOutside);
	};
}

/** Delays closing a submenu so the pointer can cross the gap between it and its menu. */
export class SubmenuCloseTimer {
	#timer: ReturnType<typeof setTimeout> | null = null;

	schedule(close: () => void) {
		this.cancel();
		this.#timer = setTimeout(() => {
			this.#timer = null;
			close();
		}, SUBMENU_CLOSE_DELAY_MS);
	}

	cancel() {
		if (this.#timer !== null) {
			clearTimeout(this.#timer);
			this.#timer = null;
		}
	}
}
