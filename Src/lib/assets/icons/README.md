# Figma icon exports

These SVGs are original exports from **Musify - MusicWebApp**, retrieved through Figwright on 2026-10-09. They are retained as historical design-verification references. The user subsequently selected Iconify as the preferred icon implementation; current controls use local Iconify data rather than these image URLs. See the architecture guide's icon policy. Preserve these reference paths, colors, view boxes, and root dimensions.

| Asset stem      | Dark source | Light source | Intended slot           |
| --------------- | ----------- | ------------ | ----------------------- |
| `house-active`  | `8:165`     | `141:8579`   | Active Home navigation  |
| `house-default` | `8:169`     | `141:8582`   | Default Home navigation |
| `search`        | `11:143`    | `141:8504`   | TopBar search field     |
| `bell`          | `11:148`    | `141:8507`   | TopBar notifications    |
| `heart-accent`  | `11:289`    | `141:8474`   | Player like control     |
| `shuffle`       | `11:290`    | `141:8477`   | Player shuffle control  |
| `skip-back`     | `11:291`    | `141:8478`   | Previous track          |
| `play`          | `11:292`    | `141:8481`   | Accent play button      |
| `skip-forward`  | `11:293`    | `141:8482`   | Next track              |
| `repeat`        | `11:294`    | `141:8483`   | Player repeat control   |
| `monitor`       | `11:295`    | `141:8492`   | Playback device         |
| `volume`        | `11:296`    | `141:8493`   | Player volume           |
| `list`          | `11:297`    | `141:8497`   | Open queue              |
| `close`         | `131:3958`  | `141:8274`   | Close queue             |

Each row has `-dark.svg` and `-light.svg` files. These names identify the inspected appearance; they do not imply additional active, disabled, muted, or paused designs. A future documented custom-icon exception may reference an original asset; standard controls use Iconify and theme tokens.

The exported roots are 24 × 24 px. Figma rounds SVG viewport dimensions, including the fractional notification icon; its original scaled artwork remains inside the exported viewport. Do not scale every icon with a broad image rule.

Exports of nested SideBar instance icons failed with Figwright connection errors. The current SideBar instead uses the user-preferred Iconify mappings, preserving semantic purpose and state colors. Do not substitute the accent Heart reference asset for a neutral Favorites icon or claim the library shapes are identical to the original paths.
