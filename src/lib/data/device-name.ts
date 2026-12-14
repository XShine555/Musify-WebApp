const FALLBACK_DEVICE_NAME = 'Web browser';
const MAXIMUM_DEVICE_NAME_LENGTH = 100;

// Order matters: Edge, Opera and Chrome on iOS also contain the Chrome or Safari tokens.
type LabelPattern = { label: string; pattern: RegExp };

const BROWSER_PATTERNS: readonly LabelPattern[] = [
	{ label: 'Edge', pattern: /\bEdg(?:e|A|iOS)?\// },
	{ label: 'Opera', pattern: /\b(?:OPR|OPiOS)\// },
	{ label: 'Firefox', pattern: /\b(?:Firefox|FxiOS)\// },
	{ label: 'Chrome', pattern: /\b(?:Chrome|CriOS)\// },
	{ label: 'Safari', pattern: /\bSafari\// }
];

const SYSTEM_PATTERNS: readonly LabelPattern[] = [
	{ label: 'Android', pattern: /\bAndroid\b/ },
	{ label: 'iOS', pattern: /\b(?:iPhone|iPad|iPod)\b/ },
	{ label: 'Windows', pattern: /\bWindows\b/ },
	{ label: 'macOS', pattern: /\bMacintosh\b/ },
	{ label: 'ChromeOS', pattern: /\bCrOS\b/ },
	{ label: 'Linux', pattern: /\b(?:Linux|X11)\b/ }
];

function findLabel(patterns: readonly LabelPattern[], userAgent: string): string | null {
	return patterns.find(({ pattern }) => pattern.test(userAgent))?.label ?? null;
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
