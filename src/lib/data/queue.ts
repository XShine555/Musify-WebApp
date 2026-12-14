export type QueueDrop = {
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
