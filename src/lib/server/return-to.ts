export function safeReturnTo(value: string | null | undefined): string {
	if (!value?.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(value)) {
		return '/';
	}

	const origin = 'https://musify.local';
	try {
		const target = new URL(value, origin);
		if (target.pathname === '/auth' || target.pathname.startsWith('/auth/')) {
			return '/';
		}

		return target.origin === origin ? `${target.pathname}${target.search}${target.hash}` : '/';
	} catch {
		return '/';
	}
}
