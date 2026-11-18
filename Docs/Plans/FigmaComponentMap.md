# Verified component mappings

These mappings were checked in the temporary Chrome/SSR Home harness. They identify component reuse, not a claim that Iconify paths are pixel-identical to the source artwork. Full prop contracts and remaining product integration are documented in [Architecture.md](../Architecture.md).

| FigmaName                      | code/path                                       |
| ------------------------------ | ----------------------------------------------- |
| Home/Hero                      | Src/lib/components/home/HomeHero.svelte         |
| Home/RecentSongs               | Src/lib/components/home/RecentSongs.svelte      |
| Home/MixesForYou               | Src/lib/components/home/CollectionShelf.svelte  |
| Home/YourPlaylists             | Src/lib/components/home/CollectionShelf.svelte  |
| Home/FeaturedPlaylist          | Src/lib/components/home/FeaturedPlaylist.svelte |
| Button/Play - Circular         | Src/lib/components/ui/IconButton.svelte         |
| Button/Shuffle - Circular      | Src/lib/components/ui/IconButton.svelte         |
| Music/UploadSongs - FullScreen | Src/lib/components/music/UploadDropZone.svelte  |
| Music/SongEditor               | Src/lib/components/music/UploadEditor.svelte    |

CollectionShelf uses `variant="mixes"` or `variant="playlists"`. The circular controls use `playlist-play` or `playlist-shuffle`, each 40 px. These confirmed controls override the fuzzy scan's incorrect match to the label-only Button. The existing 48 px PlayerBar play variant remains separate.

| Genre/Pill | Src/lib/components/music/GenrePill.svelte |

AlbumGallery composes repeated Album/Card instances, and AlbumSongTable composes Album/SongRow instances. These collection components must not be mapped to a single card or row: such a mapping would generate a complete gallery or table for each repeated instance.
