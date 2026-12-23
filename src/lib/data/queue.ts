import type { components } from '#lib/api/playback-schema';
import type { PlaybackTrack } from '#lib/types/music';

export type QueueSection = Exclude<components['schemas']['PlayBackQueueSection'], 'Unknown'>;

export type QueueContextType = components['schemas']['PlayBackContextDto']['type'];

export type QueueContextSummary = {
	type: QueueContextType;
	/** Null when the source has no name of its own or can no longer be seen. */
	title: string | null;
};

export type UpcomingEntry = {
	key: string;
	/** Absent for illustrative rows that no queue backs. */
	entryId: string | undefined;
	section: QueueSection;
	track: PlaybackTrack;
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

/** Splits parallel lists of upcoming songs into the sections the queue shows. */
export function groupUpcomingEntries(upcoming: {
	tracks: readonly PlaybackTrack[];
	entryIds: readonly string[];
	sections: readonly QueueSection[];
}): UpcomingGroups {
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
