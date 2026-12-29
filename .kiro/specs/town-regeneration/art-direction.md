# Town map art direction (issue #74)

日本語要約: 全体を「Kiro・各階・サービスタイルだけが主役、他は静か」という方針で統一します。線は2、角丸は4、色はパレットのキーのみ。各部屋は用途が分かる家具だけにします。テレビは各家の壁面の台の上に置きます。

## 1. Principles

1. Focus order: Kiros first, then floors and cutaway labels, then service tiles, then buildings, then everything else. Everything else is quiet: flat fills, no outlines on ground items, no repeats.
2. One level of detail: a prop is at most 3 shapes (body, one accent, one outline). No dots, bolts, pins, rivets, lamps on lamps.
3. Each item has a reason. If a prop cannot be named with the room's purpose, it is removed.
4. Everything is attached: wall items sit on a wall band, floor items on a floor band, street items on the kerb or a tree pit. Nothing floats.
5. Static only (R16.6, R16.30). Decoration is `aria-hidden`. Text on the map stays at least 18 units (MAP_FONT), and the existing contrast rules in `contrast.ts` apply.

## 2. Palette plan (keys in `town/palette.ts`)

Hue family: soft base, one saturated accent per room. Saturated hues are for the focus only (ON AIR lamp, tile status, Kiro props).

| Role | Key | Rule |
|------|-----|------|
| Sky, clouds | `sky`, `cloud` | Clouds have no stroke. |
| Ground, paths | `ground`, `sidewalk`, `street`, `streetMark` | Flat. One kerb colour (`sidewalk`). |
| Trees | `tree`, `trunk` | Only trees as greenery. Use `plants.shrub` for the few bushes. |
| Building shells | `building.*`, `house`, `window`, `roof` | Pastel, one hue per building as today. |
| Outline | `outline` | The only outline colour for props, shells and cards. `floors.cable`/dark `#1f2937` outlines are dropped. |
| Wood and furniture | `interior.desk`, `bench`, `rackEdge` | Warm neutrals. Desks `interior.desk`, shelves `library.wood` (moves to `interior`). |
| Screens | `interior.screen`, `interior.screenGlow` | The only dark fills in rooms. |
| Room accents | `interior.board`, `interior.note`, `interior.noteAlt`, `breakCorner.sofa` | At most two accents per room. Muted: no `#ef4444`, `#22c55e`, `#a855f7`, `#ec4899`, `#f97316`, `#facc15` outside `tile` and `emergency`. |
| Status | `tile.*`, `signal.*`, `tvGlow`, `emergency` | Saturated, reserved for state. |
| Kiros | `GHOST_BODY`, `GHOST_EYES` only | Per `brand.md`. |

New keys allowed: `interior.wall`, `interior.floor`, `interior.sofa`, `interior.rack`. Every other key of a removed module is deleted in the cleanup. No hex literal outside `palette.ts` (source.test.ts).

## 3. Shape grammar

| Property | Value |
|----------|-------|
| Stroke width | 2 units for every outlined shape (selection ring 5 stays as is). No 1, 1.5 or 3. Lines (cables, poles, lane marks) 2, lane marks 3 may be kept as fills not strokes. |
| Corner radius | 4 units for props and cards; 10 for building shells (existing); 2 for shelf slots. No capsule radii. |
| Outline colour | `PALETTE.outline`. |
| Shadows | None, except the existing Kiro ground ellipse. |
| Detail | At most 3 shapes per prop, at most 12 props per room, at most 1 repeated element per block (e.g. the 3 homes). |
| Min readable size | Props at least 10x10 units; smaller is dropped. |

## 4. Scale

Kiro height on the map is 90 x 0.6 = 54 drawn units (KIRO_HIT 40 stays).

| Prop | Size (w x h) |
|------|--------------|
| Desk / console top | 56 x 22 |
| Monitor | 18 x 14 |
| Sofa | 44 x 24 |
| TV on stand | 36 x 22 plus 10 stand |
| Floor lamp | 8 x 36 |
| Shelf unit | 60 x 40 |
| Plant pot | 14 x 22 |
| Door | 26 x 44 |

No prop is taller than a Kiro except the tower and trees.

## 5. Visual hierarchy by layer (draw order)

1. Sky (sun, 4 clouds, hills), tower.
2. Ground (flat), roads with lane marks and 2 crosswalks, kerb.
3. Park (pond, bridge, path, trees, 2 benches).
4. Building shells, floor plates, label cards, house shells.
5. Room sets (see section 6).
6. Signs (names, ON AIR).
7. Service tiles and Kiros on top.
Street furniture: lamps and trees only, 6 benches or bins in total.

## 6. Room contents

All rooms: back wall band (`interior.wall`), floor band (`interior.floor`), a reserved top band of 56 units under the label card. Wall items hang on the wall band; floor items stand on the floor band.

| Room | Purpose | Contents (max) |
|------|---------|----------------|
| Station 1F, master room | Master and infrastructure | Monitor wall (3 monitors in one row), console desk, ON AIR lamp (existing sign), 1 rack. The visit points stay. |
| Station 2F, gateway | Integration gateway lobby | Reception counter, break corner (sofa, small table, coffee machine), gateway door sign on the wall. |
| Station 3F, programming floor | Programming and operations | CM shelf and program shelf drawn as shelving units with visible slots (empty at count 0 looks intended), planning board on the wall above, one desk. |
| Ad agency | Studio-like office | Drafting table with lamp, mood board on the wall, camera on a tripod, 2 monitors on a desk, sketch rack. |
| Production company | Editing bay | Console with 2 timeline monitors, camera rig, tape rack and reel rack on the wall, clapper. |
| Homes (x3) | Watch the broadcast | Living room cutaway: window frame, TV on a stand on the wall side, sofa, floor lamp. Kiro sits near the sofa. |

Not allowed in any room: water coolers, bins, loose cable lines, floating crates, wall clocks, ivy, arched windows.

## 7. TV placement rule (homes)

- The TV stands on a stand against the back wall at the horizontal centre of the house, its bottom on the floor band.
- Sofa is centred in front, between TV and Kiro line of sight (sofa faces the TV; Kiro sits on the sofa's left end so the screen stays unobstructed).
- The Kiro hit box (40x40) never overlaps the TV screen; the screen shows the state text (STANDBY, ON AIR, etc.) at 18 units and keeps the `tvGlow` colour contrast.
- Lamp at the outer edge opposite the Kiro. Window on the side wall, never behind the TV.

## 8. Outside the buildings

- Facade of agency and production: 3 square windows, a door with an awning (on the outside). No arched windows, no ivy.
- One lamp per street corner; trees only at the road edges; the park keeps pond, bridge, path, trees, 2 benches.
- Station header: title plate only.
- Roofs: one dish or one vent per building.

## 9. Constraints that stay

KIRO_HIT, KIRO_SPOT, VISIT_SPOT, DOORS, floor plates, label cards, ServiceTiles geometry and text, `[data-building]` hit areas, MIN_TOWN_PX 780, MAP_FONT 18. The box tests (`allBoxes.testkit.ts`, `layout.test.ts`) remain the overlap gate for the new layers.
