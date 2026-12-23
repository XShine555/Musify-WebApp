const MAX_INITIALS = 2;

/** The first letters of the first words of a name, for an avatar without a picture. */
export function toInitials(name: string): string {
	return name
		.trim()
		.split(/\s+/)
		.slice(0, MAX_INITIALS)
		.map((word) => word.charAt(0))
		.join('')
		.toUpperCase();
}
