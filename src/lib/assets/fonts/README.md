# DM Sans

The application self-hosts the upright variable DM Sans font from the official [Google Fonts source](https://github.com/google/fonts/tree/main/ofl/dmsans).

- Downloaded on 2026-10-09 from `ofl/dmsans/DMSans[opsz,wght].ttf`.
- Source file: `dm-sans-variable.ttf` (kept to regenerate the subsets; not served).
- SHA-256: `8cd08d97e89c24d0aa92edd2f0f4c8ee6195eee9b7c9f154865a58b02f0c1c0d`.
- License: SIL Open Font License 1.1; retain the accompanying `OFL.txt` when redistributing the font.

`theme/fonts.css` declares the font without changing document typography. Components select it explicitly. Figma's Medium style is implemented with numeric weight 500; the string-valued style-name tokens are not valid CSS weights.

## Served subsets

The app serves two WOFF2 subsets with the optical size axis fixed at 14 (the only value the components use) and the full weight axis. `dm-sans-variable-latin.woff2` is preloaded by `AppShell`; `dm-sans-variable-latin-ext.woff2` is downloaded only when a page shows one of its characters. The `unicode-range` values in `theme/fonts.css` must match the ranges used here.

Regenerate them with [fonttools](https://github.com/fonttools/fonttools) (`pip install fonttools brotli`):

```sh
pyftsubset dm-sans-variable.ttf --layout-features='*' --flavor=woff2 \
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" \
  --output-file=latin.woff2
fonttools varLib.instancer latin.woff2 opsz=14 -o dm-sans-variable-latin.woff2

pyftsubset dm-sans-variable.ttf --layout-features='*' --flavor=woff2 \
  --unicodes="U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF" \
  --output-file=latin-ext.woff2
fonttools varLib.instancer latin-ext.woff2 opsz=14 -o dm-sans-variable-latin-ext.woff2
```
