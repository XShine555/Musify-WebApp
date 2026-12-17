const SUBMENU_CLOSE_DELAY_MS = 120;

/** Fired on the window when the track, playlist or mix context menu closes. */
export const CONTEXT_MENU_CLOSED_EVENT = 'musify:context-menu-closed';

type DismissalOptions = {
	menu: () => HTMLElement | undefined;
	onDismiss: (options: { restoreFocus: boolean }) => void;
};

/**
 * Dismisses an open menu on a pointer press or focus outside it, on Escape and on resize.
 * Returns the cleanup that removes the listeners.
 */
export function watchMenuDismissal(options: DismissalOptions) {
	const { menu, onDismiss } = options;

	function dismissWhenOutside(event: Event) {
		if (event.target instanceof Node && !menu()?.contains(event.target)) {
			onDismiss({ restoreFocus: false });
		}
	}

	function dismissOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape' && !event.defaultPrevented) {
			onDismiss({ restoreFocus: true });
		}
	}

	function dismissOnResize() {
		onDismiss({ restoreFocus: false });
	}

	document.addEventListener('pointerdown', dismissWhenOutside);
	document.addEventListener('keydown', dismissOnEscape);
	document.addEventListener('focusin', dismissWhenOutside);
	window.addEventListener('resize', dismissOnResize);

	return () => {
		document.removeEventListener('pointerdown', dismissWhenOutside);
		document.removeEventListener('keydown', dismissOnEscape);
		document.removeEventListener('focusin', dismissWhenOutside);
		window.removeEventListener('resize', dismissOnResize);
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
