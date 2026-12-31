# Requirements: A/B test and city-sim UI

Source: GitHub issue #177. Owner request: 「ABテストをしたい。都市型シミュレーションゲームのようなUIも作ってみてほしい」 (We want an A/B test, and a UI like a city-building simulation game.)

Variant A is the current UI. Variant B wraps the same town and the same data in a city-sim style UI. The test measures which one makes visitors engage more. B adds presentation only: no new mechanics, no backend data, no AWS service.

## R1 Variant assignment
概要: 訪問者を A/B に 50/50 で割り当て、固定し、URLで強制でき、切替リンクを出す。
- R1.1 WHEN a visitor loads the app with no stored variant THEN the system SHALL assign variant `a` or `b` with equal probability, using a random anonymous id (not the guest email) and a stable hash of it.
- R1.2 The system SHALL persist the anonymous id and the variant in `localStorage` and SHALL reuse them on every later load, so a visitor sees the same variant.
- R1.3 WHEN the URL has `?ui=a` or `?ui=b` (case-insensitive) THEN the system SHALL use that variant and persist it. This wins over any stored value.
- R1.4 IF `localStorage` is unavailable THEN the system SHALL still assign a variant from an in-memory id and SHALL NOT throw.
- R1.5 The system SHALL show a small footer control "View: A | B" with aria labels, operable by keyboard. WHEN the visitor picks a variant THEN the system SHALL persist it, record a `switch_variant` event and show that variant.
- R1.6 Assignment SHALL be pure and unit tested, including a 50/50 split over many random ids.

## R2 Variant A is unchanged
- R2.1 WHEN the variant is `a` THEN the system SHALL render exactly the current UI. The only addition SHALL be the footer control from R1.5.
- R2.2 Existing tests, the demo flow and data shall behave the same in A.

## R3 Variant B: city-sim UI
概要: 同じ街を、都市シミュレーションゲーム風のHUD・建設メニュー・ミニマップなどで包む。
- R3.1 HUD: variant B SHALL show a top bar of game-style indicator chips: Kiros count, On air state, Programs count, CM count, AWS Health as "city status" (beacon colour and label) and a clock. Values come from existing state only.
- R3.2 Build menu: variant B SHALL show a toolbar styled as a build menu holding the existing actions only: demo event buttons, "Run the trigger now", the drill (as an "Emergency" tool) and reset guest. Each button SHALL call the same handler and follow the same disabled rules as in A.
- R3.3 Zoom and pan: variant B SHALL let the visitor zoom and pan the town by mouse wheel, pinch, drag, on-screen +/-/reset buttons and the keyboard (`+`, `-`, arrows, `0`). The view SHALL be clamped to the town. The existing `data-town-pan` and cutaway behaviour SHALL keep working.
- R3.4 Minimap: variant B SHALL show a small drawn schematic of the three buildings, park and road with the current viewport. WHEN the visitor clicks it or uses its keyboard controls THEN the view SHALL recentre.
- R3.5 Info panel: variant B SHALL show the selected building or Kiro in a side panel (bottom sheet on phone), built from existing data.
- R3.6 Tooltip card: WHEN a building or Kiro is hovered or focused (or tapped on phone) THEN variant B SHALL show a card with name, floor and state. The card SHALL use `role="tooltip"` with `aria-describedby`, and Escape SHALL dismiss it.
- R3.7 Ticker: variant B SHALL show a news ticker of existing events (event log, status lines, health events). It SHALL pause on hover and focus. WHEN reduced motion is requested THEN it SHALL be a static list. Live announcements SHALL be `aria-live="polite"` and limited.
- R3.8 All art SHALL be drawn for this project. No AWS logo or icons, no third-party assets (see `.kiro/steering/brand.md`).
- R3.9 B SHALL NOT add game mechanics (no money, scores, placing or removing buildings), new data, new tables or new AWS services.

## R4 Measurement
概要: 匿名のイベントを記録し、A/B比較できるようにする。個人情報は送らない。
- R4.1 The system SHALL record these events with the variant: `exposure` (once per page load), `kiro_click`, `drill_run`, `panel_open`, `building_open`, `switch_variant`, and `time_bucket` (at 10, 30, 60 and 180 seconds, once each, only while the page is visible).
- R4.2 Each event SHALL carry only: anonymous id, variant, event name, optional short `detail` (at most 40 characters, `[a-z0-9_:-]`), optional time bucket and a viewport-width bucket. It SHALL NOT carry the guest email, user id, free text, IP or any personal data.
- R4.3 Tracking SHALL be asynchronous, SHALL use the bearer token like other API calls, and SHALL drop events silently on failure. It SHALL NOT block or slow the UI.
- R4.4 The server SHALL accept events at `POST /api/ab` only with a valid bearer token, SHALL validate against a strict allowlist (event names, variant, detail charset and length), SHALL cap the body size, SHALL write one JSON log line `{"kbs":"ab","v":1,"t":ISO,"anon":..,"variant":..,"event":..}` plus optional fields, and SHALL answer 204. Invalid or unauthenticated requests SHALL be rejected.
- R4.5 No database table, migration or new AWS service SHALL be added for this. Events live in the existing server logs.

## R5 Report
- R5.1 A script `app/scripts/ab-report.mjs` SHALL read NDJSON from a file or stdin, ignore non-JSON lines and lines where `kbs` is not `ab`, and dedupe visitors by anonymous id.
- R5.2 Per variant it SHALL print: unique visitors, exposures, and the rate of visitors with at least one `kiro_click`, `drill_run`, `panel_open`, `building_open`, and each reached time bucket.
- R5.3 It SHALL print a two-proportion z-test p-value per metric and SHALL warn when a variant has fewer than 100 visitors.
- R5.4 Its calculations SHALL be exported pure functions with unit tests on a sample fixture.
- R5.5 `app/README.md` SHALL document how to switch variants, where events are logged, how to run the report and the significance caveat.

## R6 Accessibility
- R6.1 Text in B SHALL be at least 11px on phone and have contrast of at least 3:1 (checked with `src/town/contrast.ts`).
- R6.2 All B controls SHALL be real elements, keyboard operable, with visible focus and aria labels. Touch targets SHALL be at least 44px on phone.
- R6.3 WHEN `prefers-reduced-motion` is set THEN B SHALL not animate zoom easing or the ticker (see `useReducedMotion.ts`).
- R6.4 On phone the HUD SHALL wrap to two rows and the build menu SHALL be a horizontal scroll strip.

## R7 Bundle and constraints
- R7.1 Variant B code SHALL live in a separate `React.lazy` chunk loaded only when the variant is `b`. Variant A visitors SHALL NOT download it.
- R7.2 `src/town/bundle.test.ts` SHALL keep the existing +21.5 kB gzip limit for the entry set that A loads, and SHALL add a separate documented cap for the B chunk. A limit SHALL be raised only if unavoidable, with the reason written down.
- R7.3 No new dependency SHALL be added (R16.29 pins `package.json`).
- R7.4 UI text SHALL be English. No em dashes. Gated paths (`.github/`, `.kiro/agents|hooks|settings|steering`, `app/migrations/`, `AGENTS.md`, production config) SHALL NOT be edited.

## Spec change: owner approved by feedback quoted above (issue #189)
Owner feedback on the first B release: 「新しいUIはいいと思うが、もっとKiroっぽい色合いにしてほしいかも あと、都市のなかみもドラスティックに変えて欲しかった」 (The new UI is good, but make the colours feel more like Kiro. Also change the inside of the city drastically.) This approves R8 and R9 below. Earlier owner rule: 「上限を上げてもYOI」 (raising limits is fine). It allows raising JS size caps for B when the reason is written down (R7.2, design.md).

## R8 Kiro colours for B
概要: Bのクロームと都市の色を、kiro.dev公開のデザイントークン由来のKiroらしい紫系ダークに揃える。
- R8.1 Variant B chrome and the B city SHALL use one Kiro palette module, `src/variantB/kiro.ts`. Values come from the public kiro.dev design tokens converted to hex: page `#19161d`, surface `#211d25`, raised `#28242e`, border `#352f3d`, strong border `#5e5966`, text `#faf9fb`, muted text `#c1bec6`, accent `#9147ff`, accent high `#c59eff`, accent deep `#622ab7`, accent deepest `#471d86`, light tint `#e0ccff`.
- R8.2 Text SHALL have contrast of at least 4.5:1 and graphics (edges, lamps, focus ring, building outlines) at least 3:1 against their background. Check: unit tests in `theme.test.ts` use `contrastRatio` from `src/town/contrast.ts` for every token pair and fail when a pair drops below its threshold. Measured notes: white on `#9147ff` is 4.4:1, so the bright accent is for graphics only and text fills use `#622ab7` or `#471d86`; `#5e5966` is a decorative divider (2.2:1 or better, as `THEME.edge`).
- R8.3 The palette SHALL NOT copy any logo or asset. Fonts stay `system-ui` and `ui-monospace`. Characters keep `GHOST_BODY` and `GHOST_EYES` unchanged and are never placed in the purple rounded square (`.kiro/steering/brand.md`).
- R8.4 Variant A (its palette, `src/town/palette.ts`, `Town*.tsx`) SHALL NOT change.

## R9 Drastic B city
概要: Bの都市の中身を、街を俯瞰するシティビルダー風の区画マップに作り替える。機能はAと同じ。
- R9.1 B SHALL render the whole-town view as a new scene, `CityMap` in `src/variantB/city/`, built from the same props: a 2.5D city-builder grid (isometric or top-down) with named districts.
- R9.2 Districts SHALL be: a broadcast district with the station tower as its landmark; an ad agency district; a production lot; a residential district with a TV in every home; a cloud service district drawn as a data-center style zone.
- R9.3 Everything A offers SHALL remain present and working in B: every Kiro, every role, every building, selection, hover and focus, tooltip, info panel, hit targets (at least 44px on phone), the building cutaway, and every data binding (on air state, programs, CM, service health, event log).
- R9.4 The city SHALL add no game mechanics, data, tables or AWS calls (R3.9).
- R9.5 (superseded by R11.5, B draws its own cutaway) The building cutaway MAY reuse A's interiors framed in Kiro colours. The chosen approach is recorded in design.md.
- R9.6 Timers and day and night: `.kiro/specs/mvp-broadcast-studio` R16.6 forbids building day and night now, and R16.30 forbids per-frame JavaScript (`requestAnimationFrame`, `setInterval`) in the town sources. These rules apply to B as they do to A: B SHALL add no new timers and no day and night. Motion is CSS only, and is off under reduced motion (R6.3). Check: a unit test reads `src/variantB/city/` sources and finds no `requestAnimationFrame`, `setInterval` or `setTimeout`.
- R9.7 A SHALL be unchanged, and the entry set that A loads SHALL NOT grow. Only the B chunk cap may be raised, with the reason written down (R7.2).

## Spec change: owner approved by feedback quoted above (#177)
Owner feedback on the B city map: 「新しいマップは非常にいいです。以下方向で修正案をいくつか出して修正していって ・クラウドサービスは雲の上で動いているイメージにして ・クリックした時の部屋の様子が前回のUIを踏襲している。もっと部屋らしくして ・Kiroが部屋のそとにいるので、部屋の中に入れてほしい」 (The new map is very good. Please propose several fixes in these directions and apply them: show cloud services as running on clouds; the room shown on click still follows the previous UI, so make it more room-like; the Kiros stand outside the rooms, so put them inside.) This approves R10 to R13 below and supersedes R9.5.

## R10 Cloud services on clouds
概要: クラウドサービス地区を、雲の上で動いているように描く。
- R10.1 The cloud service district SHALL be drawn as one isometric cloud deck floating above the city, with the service racks standing on it.
- R10.2 The cloud deck SHALL keep all service tiles in one cluster, keep the AWS Health beacon, and keep every rack a real hit target with the same selection, tooltip and info panel as before.
- R10.3 Thin beams SHALL link the deck down to the station, agency and production lot. Beams SHALL be decorative (`aria-hidden`), SHALL NOT take pointer events, and SHALL stop moving under `prefers-reduced-motion`.

## R11 B room interiors
概要: 建物をクリックした時の断面を、Bの等角投影に合わせた部屋らしい内装にする。
- R11.1 WHEN a building is opened THEN B SHALL render its own cutaway, `CityCutaway` in `src/variantB/city/`, built from the same props as A's `Town`, and SHALL NOT render A's interiors.
- R11.2 Each room SHALL be an isometric room box in the same projection as the map: floor, back wall, left wall, a door, windows and furniture that fits the room purpose (for example desk, monitors and mic in a studio; sofa and TV in a home).
- R11.3 The station SHALL show three stacked room boxes, one per floor.
- R11.4 Room colours SHALL come only from `src/variantB/kiro.ts`, with the contrast limits of R8.2.
- R11.5 R9.5 is superseded: B SHALL NOT reuse A's interiors. A's files (`components/Town*.tsx`, `town/*`) SHALL stay unchanged (R9.7).
- R11.6 Keyboard and screen reader behaviour of the cutaway (focus on open, Escape to close, labelled close button, labelled Kiros) SHALL be at least as good as A's.

## R12 Kiros inside rooms
概要: すべてのKiroを部屋の中に置く。地図でも断面でも。
- R12.1 On the map, every Kiro SHALL stand on the floor of its room, shown through a roof-off room window, and SHALL NOT be drawn outside any building.
- R12.2 In the cutaway, every Kiro SHALL stand on the room floor, fully inside the room box, at a readable scale of about 0.55 to 0.6 (A uses 0.6).
- R12.3 A unit test SHALL compute each Kiro position on the map and in every cutaway and fail when a position is outside its room bounds.
- R12.4 The map Kiro scale SHALL be measured so the figure fits the room height, and SHALL be recorded in design.md.
- R12.5 Hit areas SHALL stay at least 44px on touch (R6.2).

## R13 Phone map width
概要: スマホでは地図の最小幅を見直し、文字の可読性を保ったまま雲の領域も見えるようにする。
- R13.1 On a phone (under 640 px) the map SHALL keep text at 11 CSS px or more (R6.1) and SHALL let the user reach the cloud deck and every room by pan and zoom.
- R13.2 WHEN the map opens on a phone THEN the minimap SHALL show the viewport frame, including the cloud deck.

## Spec change: owner approved by feedback quoted above (#177)
オーナーの声: 「家のなかにズームアップできない」「クラウドメンテナスKiroもクラウド上にいてほしい」(clicking a home does nothing; the cloud Kiro should be on the cloud).

## R14 Homes open their living room, cloud Kiro on the cloud
概要: 家もクリック・キーボード・タップで開き、リビングの断面(ソファ、TV、住人のKiro)を見せる。クラウドのKiroは雲の上に立つ。
- R14.1 Each of the three homes on the map SHALL be one button (`role="button"`, `aria-label` "Home N, open the living room", `aria-expanded`, focus ring, at least 44 px at the smallest map width) that opens the B living room cutaway, like the station, ad agency and production company.
- R14.2 The home cutaway SHALL show the sofa, a TV with the same state word and glow as A and the map chip, and the resident viewer Kiro, all inside the room box. A unit test and an e2e test SHALL check that the TV and the Kiro are inside the room bounds for each home.
- R14.3 The open state of a home SHALL live in B (`CityShell`). A's `App`, `Town*`, `town/*` and A's rendered output SHALL NOT change (R9.7).
- R14.4 Back to town and Escape SHALL close the cutaway and return focus to the home; the map scroll position SHALL be restored; a home cutaway SHALL be centred in the pane (this is B's version of zooming into a building).
- R14.5 The cloud Kiro SHALL stand on the cloud deck, drawn after the deck and the pods, inside the deck bounds (`ROOM_BOUNDS.cloud`). The data center SHALL no longer have a room opening for it.

