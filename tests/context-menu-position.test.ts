import { describe, expect, it } from 'vitest';

import {
	CONTEXT_MENU_GAP_PX,
	MENU_VIEWPORT_GUTTER_PX,
	computeContextMenuPosition,
	computeSubmenuPosition
} from '#lib/utils/context-menu-position';

const VIEWPORT = { width: 1000, height: 800 };
const MENU_SIZE = { width: 240, height: 200 };

function placeMenu(options: {
	left: number;
	top: number;
	submenu?: { top: number; width: number; height: number };
}) {
	const { left, top, submenu } = options;

	return computeContextMenuPosition({
		viewport: VIEWPORT,
		menu: { left, top, ...MENU_SIZE },
		submenu: submenu ?? null,
		desired: { left, leftWhenSubmenuOnLeft: left, top }
	});
}

describe('context menu position', () => {
	it('keeps a menu that fits where it was requested', () => {
		expect(placeMenu({ left: 100, top: 100 })).toEqual({ left: 100, top: 100, submenuSide: null });
	});

	it('clamps a menu to the viewport gutters', () => {
		expect(placeMenu({ left: 950, top: 780 })).toMatchObject({
			left: VIEWPORT.width - MENU_SIZE.width - MENU_VIEWPORT_GUTTER_PX,
			top: VIEWPORT.height - MENU_SIZE.height - MENU_VIEWPORT_GUTTER_PX
		});
		expect(placeMenu({ left: -20, top: 2 })).toMatchObject({
			left: MENU_VIEWPORT_GUTTER_PX,
			top: MENU_VIEWPORT_GUTTER_PX
		});
	});

	it('opens the submenu on the right when it fits there', () => {
		const result = placeMenu({
			left: 100,
			top: 100,
			submenu: { top: 140, width: 240, height: 120 }
		});

		expect(result).toEqual({ left: 100, top: 100, submenuSide: 'right' });
	});

	it('moves the menu left to leave room for a submenu on the right', () => {
		const result = computeContextMenuPosition({
			viewport: VIEWPORT,
			menu: { left: 500, top: 100, ...MENU_SIZE },
			submenu: { top: 140, width: 240, height: 120 },
			desired: { left: 700, leftWhenSubmenuOnLeft: 700, top: 100 }
		});

		expect(result.submenuSide).toBe('right');
		expect(result.left).toBe(
			VIEWPORT.width - MENU_VIEWPORT_GUTTER_PX - MENU_SIZE.width - CONTEXT_MENU_GAP_PX - 240
		);
	});

	it('flips the submenu to the left when the right side has less room', () => {
		const result = computeContextMenuPosition({
			viewport: VIEWPORT,
			menu: { left: 752, top: 100, ...MENU_SIZE },
			submenu: { top: 140, width: 240, height: 120 },
			desired: { left: 760, leftWhenSubmenuOnLeft: 760 - CONTEXT_MENU_GAP_PX - 240, top: 100 }
		});

		expect(result.submenuSide).toBe('left');
		expect(result.left).toBe(760 - CONTEXT_MENU_GAP_PX - 240);
	});

	it('keeps the submenu inside the viewport vertically', () => {
		const result = placeMenu({
			left: 100,
			top: 700,
			submenu: { top: 840, width: 240, height: 120 }
		});

		// The submenu bottom is 260 px below the menu top, which sets the maximum top.
		expect(result.top).toBe(VIEWPORT.height - MENU_VIEWPORT_GUTTER_PX - 260);
	});

	it('moves the menu down when the submenu starts above it', () => {
		const result = placeMenu({
			left: 100,
			top: 10,
			submenu: { top: -50, width: 240, height: 120 }
		});

		expect(result.top).toBe(MENU_VIEWPORT_GUTTER_PX + 60);
	});
});

describe('submenu position', () => {
	const submenu = { width: 240, height: 120 };

	it('places the submenu beside its menu', () => {
		const anchor = { left: 100, top: 100 };

		expect(
			computeSubmenuPosition({
				viewport: VIEWPORT,
				anchor,
				menuWidth: 240,
				submenu,
				side: 'right',
				offsetTop: 80
			})
		).toEqual({ left: 100 + 240 + CONTEXT_MENU_GAP_PX, top: 180 });
		expect(
			computeSubmenuPosition({
				viewport: VIEWPORT,
				anchor,
				menuWidth: 240,
				submenu,
				side: 'left',
				offsetTop: 80
			})
		).toEqual({ left: MENU_VIEWPORT_GUTTER_PX, top: 180 });
	});

	it('clamps the submenu to the viewport gutters', () => {
		const result = computeSubmenuPosition({
			viewport: VIEWPORT,
			anchor: { left: 900, top: 790 },
			menuWidth: 240,
			submenu,
			side: 'right',
			offsetTop: 100
		});

		expect(result).toEqual({
			left: VIEWPORT.width - MENU_VIEWPORT_GUTTER_PX - submenu.width,
			top: VIEWPORT.height - MENU_VIEWPORT_GUTTER_PX - submenu.height
		});
	});
});
