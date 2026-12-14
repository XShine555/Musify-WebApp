import { cubicIn, cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

const OPEN_DURATION_MS = 160;
const CLOSE_DURATION_MS = 100;

function resolveDurationMs(isClosing: boolean): number {
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		return 0;
	}

	return isClosing ? CLOSE_DURATION_MS : OPEN_DURATION_MS;
}

export function menuTransition(
	_node: Element,
	{ offsetY = -4 }: { offsetY?: number } = {},
	{ direction }: { direction: 'in' | 'out' | 'both' }
): TransitionConfig {
	const isClosing = direction === 'out';

	return {
		duration: resolveDurationMs(isClosing),
		easing: isClosing ? cubicIn : cubicOut,
		css: (progress) =>
			`opacity: ${progress}; transform: translateY(${(1 - progress) * offsetY}px) scale(${0.97 + 0.03 * progress});`
	};
}
