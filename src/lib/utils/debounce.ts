type Debounced<Args extends unknown[]> = {
	(...args: Args): void;
	/** Drops the call that is waiting, if any. */
	cancel: () => void;
};

/** Runs `callback` with the arguments of the last call once no call has come for `delayMs`. */
export function debounce<Args extends unknown[]>(
	callback: (...args: Args) => void,
	delayMs: number
): Debounced<Args> {
	let timer: ReturnType<typeof setTimeout> | undefined;

	const debounced = (...args: Args) => {
		clearTimeout(timer);
		timer = setTimeout(() => {
			timer = undefined;
			callback(...args);
		}, delayMs);
	};

	debounced.cancel = () => {
		clearTimeout(timer);
		timer = undefined;
	};

	return debounced;
}
