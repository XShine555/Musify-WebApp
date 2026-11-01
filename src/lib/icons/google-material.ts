import type { IconifyIcon } from '@iconify/svelte';

// Iconify identifiers for the Material Symbols used by the Figma components.
export const addIcon = 'material-symbols:add';
export const chevronRightIcon = 'material-symbols:chevron-right-rounded';
export const cloudUploadIcon = 'material-symbols:cloud-upload-outline-rounded';
export const closeIcon: IconifyIcon = {
	body: '<path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor"/>',
	width: 24,
	height: 24
};
export const createNewFolderIcon = 'material-symbols:create-new-folder-outline-rounded';
export const deleteOutlineIcon = 'material-symbols:delete-outline-rounded';
export const devicesOutlineIcon = 'material-symbols:desktop-windows-outline-rounded';
export const editIcon = 'material-symbols:edit-outline-rounded';
export const baselineExploreIcon = 'material-symbols:explore-outline-rounded';
export const expandMoreIcon = 'material-symbols:keyboard-arrow-down-rounded';
export const favoriteIcon: IconifyIcon = {
	body: '<path d="m12 21-1.45-1.32C5.4 15.01 2 11.93 2 8.15 2 5.07 4.42 2.65 7.5 2.65c1.74 0 3.41.81 4.5 2.09a5.99 5.99 0 0 1 4.5-2.09c3.08 0 5.5 2.42 5.5 5.5 0 3.78-3.4 6.86-8.55 11.54z" fill="currentColor"/>',
	width: 24,
	height: 24
};
export const favoriteOutlineIcon: IconifyIcon = {
	body: '<path d="M16.5 2.65c-1.74 0-3.41.81-4.5 2.09a5.99 5.99 0 0 0-4.5-2.09C4.42 2.65 2 5.07 2 8.15c0 3.78 3.4 6.86 8.55 11.54L12 21l1.45-1.32C18.6 15.01 22 11.93 22 8.15c0-3.08-2.42-5.5-5.5-5.5M12.1 18.2l-.1.1-.1-.1C7.14 13.89 4 11.04 4 8.15c0-2 1.5-3.5 3.5-3.5 1.54 0 3.04.99 3.57 2.36h1.87c.52-1.37 2.02-2.36 3.56-2.36 2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05" fill="currentColor"/>',
	width: 24,
	height: 24
};
export const homeIcon = 'material-symbols:home-outline-rounded';
export const baselineLibraryMusicIcon = 'material-symbols:menu-book-outline-rounded';
export const listEndIcon = 'material-symbols:playlist-play';
export const listPlusIcon = 'material-symbols:format-list-bulleted-add';
export const moreVertIcon = 'material-symbols:more-vert-rounded';
export const notificationsNoneIcon = 'material-symbols:notifications-outline-rounded';
export const personOutlineIcon = 'material-symbols:person-outline-rounded';
export const pauseIcon = 'material-symbols:pause-rounded';
export const playActionIcon: IconifyIcon = {
	body: '<path d="M8 5.14v13.72c0 .78.85 1.25 1.5.83l10.2-6.86a1 1 0 0 0 0-1.66L9.5 4.31c-.65-.42-1.5.05-1.5.83z" fill="currentColor"/>',
	width: 24,
	height: 24
};
// The playback arrow and transport controls use the exact Figma vector geometry.
export const playArrowIcon: IconifyIcon = {
	body: '<path d="M4 22V2L20 12L4 22Z" fill="currentColor"/>',
	width: 24,
	height: 24
};
export const queueMusicIcon = 'material-symbols:queue-music';
// These controls use custom Figma vectors that are not exact Material Symbols matches.
export const playerShuffleIcon: IconifyIcon = {
	body: '<path d="M14.5 22V19.5H17.75L13.7812 15.5313L15.5625 13.75L19.5 17.6875V14.5H22V22H14.5ZM3.75 22L2 20.25L17.75 4.5H14.5V2H22V9.5H19.5V6.25L3.75 22ZM8.46875 10.2188L2 3.75L3.75 2L10.2188 8.46875L8.46875 10.2188Z" fill="currentColor"/>',
	width: 24,
	height: 24
};
export const playerRepeatIcon: IconifyIcon = {
	body: '<path d="M5.69295 20.0512L6.73382 21.029C6.97873 21.259 7.09629 21.5274 7.08649 21.8342C7.07669 22.1409 6.95913 22.4093 6.73382 22.6394C6.48891 22.8693 6.19828 22.9894 5.86194 22.9994C5.5256 23.0094 5.23456 22.8989 4.98883 22.6681L1.8356 19.7061C1.71314 19.5911 1.6262 19.4665 1.57477 19.3323C1.52334 19.1981 1.49844 19.0543 1.50008 18.9009C1.50171 18.7476 1.52742 18.6038 1.57722 18.4696C1.62702 18.3354 1.71355 18.2108 1.83683 18.0957L4.99006 15.1339C5.23497 14.9038 5.526 14.7938 5.86316 14.8038C6.20032 14.8136 6.49095 14.9333 6.73504 15.1626C6.95954 15.3927 7.07711 15.6611 7.08771 15.9678C7.09833 16.2745 6.98077 16.5429 6.73504 16.773L5.69417 17.7507H18.1222V14.2999C18.1222 13.974 18.2397 13.701 18.4748 13.4809C18.7099 13.2608 19.0006 13.1504 19.3468 13.1497C19.6929 13.1489 19.9839 13.2593 20.2199 13.4809C20.4558 13.7025 20.573 13.9755 20.5713 14.2999V17.7507C20.5713 18.3833 20.3317 18.9251 19.8525 19.376C19.3732 19.8269 18.7965 20.052 18.1222 20.0512H5.69295ZM18.3058 6.24804H5.87663V9.69884C5.87663 10.0247 5.75908 10.2982 5.52396 10.5189C5.28884 10.7398 4.99821 10.8498 4.65208 10.8491C4.30594 10.8484 4.01531 10.7379 3.7802 10.5179C3.54508 10.2978 3.42752 10.0247 3.42752 9.69884V6.24804C3.42752 5.6154 3.66754 5.074 4.14756 4.62386C4.62759 4.17373 5.20395 3.94828 5.87663 3.94751H18.3058L17.265 2.96979C17.0201 2.73974 16.9026 2.47134 16.9123 2.1646C16.9221 1.85786 17.0397 1.58947 17.265 1.35941C17.5099 1.12936 17.8006 1.00973 18.1369 1.00053C18.4733 0.99133 18.7642 1.10137 19.01 1.33065L22.1632 4.29259C22.2857 4.40762 22.3726 4.53223 22.4241 4.66643C22.4755 4.80063 22.5008 4.94441 22.5 5.09777C22.4991 5.25115 22.4738 5.39493 22.4241 5.52913C22.3743 5.66332 22.2873 5.78794 22.1632 5.90296L19.01 8.86489C18.7651 9.09494 18.4744 9.20537 18.1381 9.19617C17.8017 9.18697 17.5107 9.06696 17.265 8.83613C17.0405 8.60608 16.923 8.33769 16.9123 8.03095C16.9017 7.72422 17.0193 7.45582 17.265 7.22577L18.3058 6.24804Z" fill="currentColor"/>',
	width: 24,
	height: 24
};
export const searchIcon = 'material-symbols:search';
export const shareIcon = 'material-symbols:ios-share-rounded';
export const settingsOutlineIcon = 'material-symbols:settings-outline-rounded';
export const logoutIcon = 'material-symbols:logout-rounded';
export const featuredPlaylistShuffleIcon = playerShuffleIcon;
// Skip controls use local vector data so their artwork and sizing stay deterministic.
export const skipNextIcon: IconifyIcon = {
	body: '<path d="M19.9615 20.875V3.12501C19.9615 2.62209 20.1314 2.20083 20.4711 1.86121C20.8107 1.5216 21.2306 1.3512 21.7307 1.35001C22.2308 1.34883 22.6513 1.51923 22.9922 1.86121C23.3331 2.2032 23.5023 2.62446 23.5 3.12501V20.875C23.5 21.3779 23.3301 21.7998 22.9904 22.1406C22.6507 22.4814 22.2308 22.6512 21.7307 22.65C21.2306 22.6488 20.8107 22.4784 20.4711 22.1388C20.1314 21.7992 19.9615 21.3779 19.9615 20.875ZM0.5 19.3219V4.67814C0.5 4.14564 0.676923 3.71668 1.03077 3.39126C1.38461 3.06584 1.79743 2.90314 2.26923 2.90314C2.41666 2.90314 2.57884 2.91793 2.75577 2.94751C2.93269 2.97709 3.09487 3.05105 3.24231 3.16939L14.2115 10.5356C14.4769 10.7131 14.6762 10.9279 14.8095 11.18C14.9428 11.432 15.0089 11.7054 15.0077 12C15.0065 12.2947 14.9404 12.5686 14.8095 12.8218C14.6786 13.0751 14.4793 13.2892 14.2115 13.4644L3.24231 20.8306C3.09487 20.949 2.93269 21.0229 2.75577 21.0525C2.57884 21.0821 2.41666 21.0969 2.26923 21.0969C1.79743 21.0969 1.38461 20.9342 1.03077 20.6088C0.676923 20.2833 0.5 19.8544 0.5 19.3219Z" fill="currentColor"/>',
	width: 24,
	height: 24
};
export const skipPreviousIcon: IconifyIcon = {
	body: '<path d="M0.5 20.875V3.12501C0.5 2.62209 0.669846 2.20083 1.00954 1.86121C1.34923 1.5216 1.76913 1.3512 2.26923 1.35001C2.76933 1.34883 3.18982 1.51923 3.53069 1.86121C3.87156 2.2032 4.04082 2.62446 4.03846 3.12501V20.875C4.03846 21.3779 3.86862 21.7998 3.52892 22.1406C3.18923 22.4814 2.76933 22.6512 2.26923 22.65C1.76913 22.6488 1.34923 22.4784 1.00954 22.1388C0.669846 21.7992 0.5 21.3779 0.5 20.875ZM20.7577 20.8306L9.78846 13.4644C9.52308 13.2869 9.32433 13.0727 9.19223 12.8218C9.06013 12.571 8.99349 12.297 8.99231 12C8.99113 11.703 9.05777 11.4296 9.19223 11.18C9.32669 10.9303 9.52544 10.7155 9.78846 10.5356L20.7577 3.16939C20.9051 3.05105 21.0673 2.97709 21.2442 2.94751C21.4212 2.91793 21.5833 2.90314 21.7308 2.90314C22.2026 2.90314 22.6154 3.06584 22.9692 3.39126C23.3231 3.71668 23.5 4.14564 23.5 4.67814V19.3219C23.5 19.8544 23.3231 20.2833 22.9692 20.6088C22.6154 20.9342 22.2026 21.0969 21.7308 21.0969C21.5833 21.0969 21.4212 21.0821 21.2442 21.0525C21.0673 21.0229 20.9051 20.949 20.7577 20.8306Z" fill="currentColor"/>',
	width: 24,
	height: 24
};
export const volumeDownIcon = 'material-symbols:volume-down-rounded';
export const volumeOffIcon = 'material-symbols:volume-off-rounded';
export const volumeUpIcon = 'material-symbols:volume-up';
