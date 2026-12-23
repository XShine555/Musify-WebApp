import type { Attachment } from 'svelte/attachments';

import type { MusicMenuItem } from '#lib/types/music-interaction';

export const MUSIC_MENU_CONTEXT = Symbol('music-menu');

// A touch opens the menu with a long press; the browser's own long-press menu is not used.
const LONG_PRESS_MS = 450;
const LONG_PRESS_MOVE_TOLERANCE_PX = 10;
const SUPPRESS_CLICK_AFTER_LONG_PRESS_MS = 800;
const FOCUSABLE_SELECTOR =
	'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

type OpenMenu = {
	item: MusicMenuItem;
	anchor: { x: number; y: number };
	/** The control that gets the focus back when the menu closes. */
	trigger: HTMLElement | null;
};

/**
 * The context menu of songs, playlists, mixes and albums. The layout owns one and shares it
 * through context; any element opens it with `{@attach menu.opens(() => item)}`.
 */
export class MusicMenu {
	current = $state.raw<OpenMenu | null>(null);

	/** Opens the menu of the item on a right click, the menu key or a long press. */
	opens(readItem: () => MusicMenuItem): Attachment<HTMLElement> {
		return (element) => {
			let longPress: { timer: number; x: number; y: number } | null = null;

			const open = (event: MouseEvent) => {
				this.current = {
					item: readItem(),
					anchor: resolveAnchor(element, event),
					trigger: findTrigger(element, event.target)
				};
			};

			const cancelLongPress = () => {
				if (longPress) {
					window.clearTimeout(longPress.timer);
					longPress = null;
				}
			};

			const startLongPress = (event: PointerEvent) => {
				cancelLongPress();

				if (event.pointerType !== 'touch') {
					return;
				}

				longPress = {
					x: event.clientX,
					y: event.clientY,
					timer: window.setTimeout(() => {
						longPress = null;
						open(event);
						suppressNextClick();
					}, LONG_PRESS_MS)
				};
			};

			const followLongPress = (event: PointerEvent) => {
				if (
					longPress &&
					Math.hypot(event.clientX - longPress.x, event.clientY - longPress.y) >
						LONG_PRESS_MOVE_TOLERANCE_PX
				) {
					cancelLongPress();
				}
			};

			const openFromMouse = (event: MouseEvent) => {
				event.preventDefault();

				if (!('pointerType' in event) || event.pointerType !== 'touch') {
					open(event);
				}
			};

			const listeners = new AbortController();
			const { signal } = listeners;

			// `global.css` keeps the browser's press menu and text selection off these elements.
			element.dataset.musicMenu = '';
			element.addEventListener('contextmenu', openFromMouse, { signal });
			element.addEventListener('pointerdown', startLongPress, { signal });
			element.addEventListener('pointermove', followLongPress, { signal });
			element.addEventListener('pointerup', cancelLongPress, { signal });
			element.addEventListener('pointercancel', cancelLongPress, { signal });

			return () => {
				cancelLongPress();
				listeners.abort();
			};
		};
	}

	close({ restoreFocus }: { restoreFocus: boolean }): void {
		const trigger = this.current?.trigger;
		this.current = null;

		if (restoreFocus && trigger?.isConnected) {
			trigger.focus();
		}
	}
}

/** The pointer position, or the element when the menu key opened the menu. */
function resolveAnchor(element: HTMLElement, event: MouseEvent) {
	const bounds = element.getBoundingClientRect();

	return { x: event.clientX || bounds.left, y: event.clientY || bounds.bottom };
}

function findTrigger(element: HTMLElement, target: EventTarget | null): HTMLElement | null {
	const pressed =
		target instanceof Element ? target.closest<HTMLElement>(FOCUSABLE_SELECTOR) : null;

	return (
		pressed ??
		element.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
		(element.tabIndex >= 0 ? element : null)
	);
}

/** Lifting the finger after a long press also clicks, which would open what the menu is about. */
function suppressNextClick(): void {
	const listener = new AbortController();

	window.addEventListener(
		'click',
		(event) => {
			listener.abort();
			event.preventDefault();
			event.stopPropagation();
		},
		{ capture: true, signal: listener.signal }
	);
	// A new press before that click is a deliberate one.
	window.addEventListener('pointerdown', () => listener.abort(), {
		capture: true,
		signal: listener.signal
	});
	window.setTimeout(() => listener.abort(), SUPPRESS_CLICK_AFTER_LONG_PRESS_MS);
}
