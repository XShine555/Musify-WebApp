import { isPlaybackDeviceId } from '#lib/data/playback';

export const DEVICE_ID_STORAGE_KEY = 'musify:playback-device-id:v1';

type DeviceIdStorage = Pick<Storage, 'getItem' | 'setItem'>;

function openSessionStorage(): DeviceIdStorage | null {
	try {
		return globalThis.sessionStorage ?? null;
	} catch {
		return null;
	}
}

// A per-tab identity: it survives reloads of the same tab but is not shared between tabs.
// Without usable storage the identity lasts for the lifetime of the page.
export function resolveDeviceId(
	storage: DeviceIdStorage | null = openSessionStorage(),
	createId: () => string = () => crypto.randomUUID()
): string {
	try {
		const storedId = storage?.getItem(DEVICE_ID_STORAGE_KEY);

		if (isPlaybackDeviceId(storedId)) {
			return storedId;
		}
	} catch {
		return createId();
	}

	const deviceId = createId();

	try {
		storage?.setItem(DEVICE_ID_STORAGE_KEY, deviceId);
	} catch {
		// The in-memory identity is still valid for this page.
	}

	return deviceId;
}
