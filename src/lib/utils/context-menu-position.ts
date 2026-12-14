export const CONTEXT_MENU_GAP_PX = 8;
export const MENU_VIEWPORT_GUTTER_PX = 8;

export type SubmenuSide = 'left' | 'right';

type Size = { width: number; height: number };
type MenuBounds = Size & { left: number; top: number };
type SubmenuBounds = Size & { top: number };

type MenuPositionOptions = {
	viewport: Size;
	/** The menu as currently rendered. */
	menu: MenuBounds;
	/** The submenu as currently rendered, or `null` while it is closed. */
	submenu: SubmenuBounds | null;
	/** Where the menu wants to sit before it is moved into view. */
	desired: {
		left: number;
		/** Used instead of `left` when the submenu opens on the left of the menu. */
		leftWhenSubmenuOnLeft: number;
		top: number;
	};
};

type SubmenuPositionOptions = {
	viewport: Size;
	/** Top left corner of the menu that owns the submenu. */
	anchor: { left: number; top: number };
	menuWidth: number;
	submenu: Size;
	side: SubmenuSide;
	/** Distance from the top of the menu to the row that opens the submenu. */
	offsetTop: number;
};

function clamp(value: number, minimum: number, maximum: number) {
	return Math.max(minimum, Math.min(value, maximum));
}

/**
 * Moves a context menu into the viewport. While a submenu is open the menu also leaves room for
 * it, on the side with more space, and keeps the submenu inside the viewport vertically.
 */
export function computeContextMenuPosition(options: MenuPositionOptions) {
	const { viewport, menu, submenu, desired } = options;
	const maximumLeftWithoutSubmenu = viewport.width - menu.width - MENU_VIEWPORT_GUTTER_PX;
	let left = clamp(desired.left, MENU_VIEWPORT_GUTTER_PX, maximumLeftWithoutSubmenu);
	let top = clamp(
		desired.top,
		MENU_VIEWPORT_GUTTER_PX,
		viewport.height - menu.height - MENU_VIEWPORT_GUTTER_PX
	);

	if (!submenu) {
		return { left, top, submenuSide: null };
	}

	const leftSpace = menu.left - MENU_VIEWPORT_GUTTER_PX;
	const rightSpace = viewport.width - MENU_VIEWPORT_GUTTER_PX - (menu.left + menu.width);
	const requiredSubmenuSpace = CONTEXT_MENU_GAP_PX + submenu.width;
	const hasSpaceRight = rightSpace >= requiredSubmenuSpace;
	const hasSpaceLeft = leftSpace >= requiredSubmenuSpace;
	const submenuSide: SubmenuSide =
		hasSpaceRight || (!hasSpaceLeft && rightSpace >= leftSpace) ? 'right' : 'left';

	if (submenuSide === 'right') {
		const maximumLeft =
			viewport.width - MENU_VIEWPORT_GUTTER_PX - menu.width - requiredSubmenuSpace;
		left =
			maximumLeft >= MENU_VIEWPORT_GUTTER_PX
				? clamp(desired.left, MENU_VIEWPORT_GUTTER_PX, maximumLeft)
				: clamp(desired.left, MENU_VIEWPORT_GUTTER_PX, maximumLeftWithoutSubmenu);
	} else {
		const minimumLeft = MENU_VIEWPORT_GUTTER_PX + requiredSubmenuSpace;
		const maximumLeft = viewport.width - MENU_VIEWPORT_GUTTER_PX - menu.width;
		left =
			minimumLeft <= maximumLeft
				? clamp(desired.leftWhenSubmenuOnLeft, minimumLeft, maximumLeft)
				: clamp(desired.left, MENU_VIEWPORT_GUTTER_PX, maximumLeft);
	}

	const submenuTopOffset = submenu.top - menu.top;
	const contentTopOffset = Math.min(0, submenuTopOffset);
	const contentBottomOffset = Math.max(menu.height, submenuTopOffset + submenu.height);
	top = clamp(
		desired.top,
		MENU_VIEWPORT_GUTTER_PX - contentTopOffset,
		viewport.height - MENU_VIEWPORT_GUTTER_PX - contentBottomOffset
	);

	return { left, top, submenuSide };
}

/** Places a submenu next to its menu, clamped to the viewport gutters. */
export function computeSubmenuPosition(options: SubmenuPositionOptions) {
	const { viewport, anchor, menuWidth, submenu, side, offsetTop } = options;
	const desiredLeft =
		side === 'right'
			? anchor.left + menuWidth + CONTEXT_MENU_GAP_PX
			: anchor.left - CONTEXT_MENU_GAP_PX - submenu.width;

	return {
		left: clamp(
			desiredLeft,
			MENU_VIEWPORT_GUTTER_PX,
			viewport.width - MENU_VIEWPORT_GUTTER_PX - submenu.width
		),
		top: clamp(
			anchor.top + offsetTop,
			MENU_VIEWPORT_GUTTER_PX,
			viewport.height - MENU_VIEWPORT_GUTTER_PX - submenu.height
		)
	};
}
