import { cubicIn, cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

export function menuTransition(
	_node: Element,
	{ offsetY = -4 }: { offsetY?: number } = {},
	{ direction }: { direction: 'in' | 'out' | 'both' }
): TransitionConfig {
	const isClosing = direction === 'out';
	const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		? 0
		: isClosing
			? 100
			: 160;

	return {
		duration,
		easing: isClosing ? cubicIn : cubicOut,
		css: (progress) =>
			`opacity: ${progress}; transform: translateY(${(1 - progress) * offsetY}px) scale(${0.97 + 0.03 * progress});`
	};
}
