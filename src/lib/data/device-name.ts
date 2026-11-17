const FALLBACK_DEVICE_NAME = 'Web browser';
const MAXIMUM_DEVICE_NAME_LENGTH = 100;

// Order matters: Edge, Opera and Chrome on iOS also contain the Chrome or Safari tokens.
const BROWSER_PATTERNS: readonly (readonly [string, RegExp])[] = [
	['Edge', /\bEdg(?:e|A|iOS)?\//],
	['Opera', /\b(?:OPR|OPiOS)\//],
	['Firefox', /\b(?:Firefox|FxiOS)\//],
	['Chrome', /\b(?:Chrome|CriOS)\//],
	['Safari', /\bSafari\//]
];

const SYSTEM_PATTERNS: readonly (readonly [string, RegExp])[] = [
	['Android', /\bAndroid\b/],
	['iOS', /\b(?:iPhone|iPad|iPod)\b/],
	['Windows', /\bWindows\b/],
	['macOS', /\bMacintosh\b/],
	['ChromeOS', /\bCrOS\b/],
	['Linux', /\b(?:Linux|X11)\b/]
];

function findLabel(patterns: readonly (readonly [string, RegExp])[], userAgent: string) {
	return patterns.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? null;
}

// Android also reports Linux, so the system list is ordered from most to least specific.
export function describeDevice(userAgent: string | null | undefined): string {
	if (!userAgent) {
		return FALLBACK_DEVICE_NAME;
	}

	const browser = findLabel(BROWSER_PATTERNS, userAgent) ?? FALLBACK_DEVICE_NAME;
	const system = findLabel(SYSTEM_PATTERNS, userAgent);
	const name = system ? `${browser} - ${system}` : browser;

	return name.slice(0, MAXIMUM_DEVICE_NAME_LENGTH);
}
