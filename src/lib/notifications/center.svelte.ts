import {
	canDecideInvitation,
	parseNotificationPage,
	parseUnreadCount
} from '#lib/data/notifications';
import type { AppNotification, InvitationDecision } from '#lib/data/notifications';

export const NOTIFICATIONS_CONTEXT = Symbol('notifications');

type CenterOptions = {
	request: typeof fetch;
	onPlaylistJoined: () => Promise<void>;
};

const LOAD_ERROR = 'Notifications could not be loaded.';
const UPDATE_ERROR = 'The notification could not be updated. Try again.';
const INVITATION_UNAVAILABLE = 'This invitation is no longer available.';
const GONE_STATUSES = [404, 409];

// Holds one signed-in user's notifications. `mount` drops everything when the identity changes, so
// a late response of the previous user can never be shown to the next one.
export class NotificationCenter {
	items = $state.raw<AppNotification[]>([]);
	unreadCount = $state(0);
	hasMore = $state(false);
	isBusy = $state(false);
	isLoaded = $state(false);
	errorMessage = $state('');
	resolvedIds = $state.raw<readonly string[]>([]);
	isPreview = $state(false);
	isActive = $state(false);

	readonly #options: CenterOptions;
	#pageNumber = 0;
	#session = new AbortController();

	constructor(options: CenterOptions) {
		this.#options = options;
	}

	mount(isActive: boolean): () => void {
		this.#reset();
		this.isActive = isActive;

		return () => this.#reset();
	}

	// The demo preview shows fixtures; its actions stay inactive and never reach the API.
	showPreview(items: AppNotification[]) {
		this.#reset();
		this.isPreview = true;
		this.items = items;
		this.unreadCount = items.filter((item) => item.readAt === null).length;
		this.isLoaded = true;
	}

	canDecide(notification: AppNotification): boolean {
		return canDecideInvitation(notification) && !this.resolvedIds.includes(notification.id);
	}

	async refreshCount() {
		if (!this.isActive || this.isBusy) {
			return;
		}

		const { signal } = this.#session;
		try {
			const count = await this.#readCount(signal);
			if (!signal.aborted && !this.isBusy) {
				this.unreadCount = count;
			}
		} catch {
			// The badge keeps its last value; opening the list reports the failure.
		}
	}

	load() {
		return this.#run(LOAD_ERROR, (signal) => this.#readPage(1, signal));
	}

	loadMore() {
		return this.#run(LOAD_ERROR, (signal) => this.#readPage(this.#pageNumber + 1, signal));
	}

	markRead(notification: AppNotification) {
		if (notification.readAt !== null) {
			return Promise.resolve();
		}

		return this.#run(UPDATE_ERROR, async (signal) => {
			await this.#send(`/api/notifications/${encodeURIComponent(notification.id)}/read`, signal);
			await this.#readPage(1, signal);
		});
	}

	markAllRead() {
		return this.#run(UPDATE_ERROR, async (signal) => {
			await this.#send('/api/notifications/read-all', signal);
			await this.#readPage(1, signal);
		});
	}

	decide(notification: AppNotification, decision: InvitationDecision) {
		if (!this.canDecide(notification)) {
			return Promise.resolve();
		}

		return this.#run(UPDATE_ERROR, async (signal) => {
			const response = await this.#options.request('/api/notifications/invitations', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					resourceKind: notification.resourceKind,
					resourceId: notification.resourceId,
					decision
				}),
				signal
			});
			const isGone = GONE_STATUSES.includes(response.status);
			if (!response.ok && !isGone) {
				throw new Error(UPDATE_ERROR);
			}

			signal.throwIfAborted();
			this.resolvedIds = [...this.resolvedIds, notification.id];
			if (!isGone && decision === 'accept' && notification.resourceKind === 'PlayList') {
				await this.#options.onPlaylistJoined();
			}

			await this.#send(`/api/notifications/${encodeURIComponent(notification.id)}/read`, signal);
			await this.#readPage(1, signal);
			if (isGone) {
				this.errorMessage = INVITATION_UNAVAILABLE;
			}
		});
	}

	#reset() {
		this.#session.abort();
		this.#session = new AbortController();
		this.isActive = false;
		this.#pageNumber = 0;
		this.items = [];
		this.unreadCount = 0;
		this.hasMore = false;
		this.isBusy = false;
		this.isLoaded = false;
		this.isPreview = false;
		this.errorMessage = '';
		this.resolvedIds = [];
	}

	async #run(failureMessage: string, operation: (signal: AbortSignal) => Promise<void>) {
		if (!this.isActive || this.isBusy) {
			return;
		}

		const { signal } = this.#session;
		this.isBusy = true;
		this.errorMessage = '';
		try {
			await operation(signal);
		} catch {
			if (!signal.aborted) {
				this.errorMessage = failureMessage;
			}
		} finally {
			if (!signal.aborted) {
				this.isBusy = false;
			}
		}
	}

	async #send(url: string, signal: AbortSignal) {
		const response = await this.#options.request(url, { method: 'POST', signal });
		if (!response.ok) {
			throw new Error(UPDATE_ERROR);
		}
	}

	async #readJson(url: string, signal: AbortSignal): Promise<unknown> {
		const response = await this.#options.request(url, { cache: 'no-store', signal });
		if (!response.ok) {
			throw new Error(LOAD_ERROR);
		}

		return response.json();
	}

	async #readCount(signal: AbortSignal) {
		return parseUnreadCount(await this.#readJson('/api/notifications/unread-count', signal));
	}

	async #readPage(pageNumber: number, signal: AbortSignal) {
		const [page, count] = await Promise.all([
			this.#readJson(`/api/notifications?page=${pageNumber}`, signal).then(parseNotificationPage),
			this.#readCount(signal)
		]);
		signal.throwIfAborted();

		// New notifications shift the pages, so a later page can repeat an item already shown.
		const known = pageNumber === 1 ? [] : this.items;
		const added = page.items.filter((item) => !known.some((current) => current.id === item.id));
		this.items = [...known, ...added];
		this.#pageNumber = page.pageNumber;
		this.hasMore = page.hasNextPage;
		this.unreadCount = count;
		this.isLoaded = true;
	}
}
