import type { components } from '#lib/api/schema';
import type { CatalogTrack } from '#lib/types/music';

export type QueueSection = Exclude<components['schemas']['PlayBackQueueSection'], 'Unknown'>;

type QueueContextType = components['schemas']['PlayBackContextDto']['type'];

export type QueueContextSummary = {
	type: QueueContextType;
	/** Null when the source has no name of its own or can no longer be seen. */
	title: string | null;
};

export type UpcomingEntry = {
	key: string;
	entryId: string | undefined;
	section: QueueSection;
	track: CatalogTrack;
};

type UpcomingGroups = {
	manual: UpcomingEntry[];
	context: UpcomingEntry[];
	autoplay: UpcomingEntry[];
};

export function parseQueueSection(
	section: components['schemas']['PlayBackQueueSection']
): QueueSection {
	return section === 'Unknown' ? 'Context' : section;
}

/** Parallel lists with the songs of a queue, their entry ids and the section of each one. */
export type UpcomingQueue = {
	tracks: readonly CatalogTrack[];
	entryIds: readonly string[];
	sections: readonly QueueSection[];
};

/** The part of the queue that follows the current song. */
export function selectUpcoming(
	playback: {
		queue: readonly CatalogTrack[];
		entryIds: readonly string[];
		sections: readonly QueueSection[];
		currentIndex: number;
	} | null
): UpcomingQueue {
	if (playback === null) {
		return { tracks: [], entryIds: [], sections: [] };
	}

	const { queue, entryIds, sections, currentIndex } = playback;
	const firstIndex = currentIndex + 1;

	return {
		tracks: queue.slice(firstIndex),
		entryIds: entryIds.slice(firstIndex),
		sections: sections.slice(firstIndex)
	};
}

/** Splits the upcoming songs into the sections the queue shows. */
export function groupUpcomingEntries(upcoming: UpcomingQueue): UpcomingGroups {
	const entries = upcoming.tracks.map((track, index): UpcomingEntry => {
		const entryId = upcoming.entryIds[index];

		return {
			key: entryId ?? String(index),
			entryId,
			section: upcoming.sections[index] ?? 'Context',
			track
		};
	});

	return {
		manual: entries.filter((entry) => entry.section === 'Manual'),
		context: entries.filter((entry) => entry.section === 'Context'),
		autoplay: entries.filter((entry) => entry.section === 'Autoplay')
	};
}

export function describeQueueContext(context: QueueContextSummary | null): string {
	// The API names a mix with its own texts, which this app does not show.
	if (context?.type === 'Mix') {
		return 'Next from: Your mix';
	}

	if (context?.title) {
		return `Next from: ${context.title}`;
	}

	if (context?.type === 'Favorites') {
		return 'Next from: Favorites';
	}

	if (context?.type === 'Library') {
		return 'Next from: Your library';
	}

	return 'Next up';
}

type QueueDrop = {
	entryId: string;
	overEntryId: string;
	isAfter: boolean;
};

export type QueueMove = {
	entryId: string;
	// Null moves the entry to the end of the queue.
	beforeEntryId: string | null;
};

export function resolveQueueMove(entryIds: readonly string[], drop: QueueDrop): QueueMove | null {
	const fromIndex = entryIds.indexOf(drop.entryId);
	const overIndex = entryIds.indexOf(drop.overEntryId);
	if (fromIndex < 0 || overIndex < 0) {
		return null;
	}

	const destinationIndex = drop.isAfter ? overIndex + 1 : overIndex;
	if (destinationIndex === fromIndex || destinationIndex === fromIndex + 1) {
		return null;
	}

	return { entryId: drop.entryId, beforeEntryId: entryIds[destinationIndex] ?? null };
}
