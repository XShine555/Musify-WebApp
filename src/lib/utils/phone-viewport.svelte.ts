const PHONE_MEDIA_QUERY = '(max-width: 767px)';

/** Tracks whether the viewport is phone sized. Call it while a component initializes. */
export function createPhoneViewport(): { readonly isPhone: boolean } {
	let isPhone = $state(false);

	$effect(() => {
		const query = window.matchMedia(PHONE_MEDIA_QUERY);
		isPhone = query.matches;
		const update = (event: MediaQueryListEvent) => (isPhone = event.matches);
		query.addEventListener('change', update);

		return () => query.removeEventListener('change', update);
	});

	return {
		get isPhone() {
			return isPhone;
		}
	};
}
