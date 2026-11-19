const MENU_NAVIGATION_KEYS = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End']);

export function navigateMenuItems(event: KeyboardEvent, menuRoot: HTMLElement): boolean {
	if (!MENU_NAVIGATION_KEYS.has(event.key)) {
		return false;
	}

	const activeElement = document.activeElement;
	const activeMenu =
		activeElement instanceof HTMLElement
			? activeElement.closest<HTMLElement>('[role="menu"]')
			: null;
	const menu = activeMenu && menuRoot.contains(activeMenu) ? activeMenu : menuRoot;
	const menuItems = Array.from(
		menu.querySelectorAll<HTMLElement>(
			':scope > [role="menuitem"]:not(:disabled):not([aria-disabled="true"])'
		)
	);

	if (menuItems.length === 0) {
		return false;
	}

	const currentIndex = menuItems.findIndex((item) => item === activeElement);
	let nextIndex: number;

	if (event.key === 'Home') {
		nextIndex = 0;
	} else if (event.key === 'End') {
		nextIndex = menuItems.length - 1;
	} else if (event.key === 'ArrowDown') {
		nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % menuItems.length;
	} else {
		nextIndex =
			currentIndex < 0
				? menuItems.length - 1
				: (currentIndex - 1 + menuItems.length) % menuItems.length;
	}

	event.preventDefault();
	menuItems[nextIndex]?.focus();

	return true;
}
