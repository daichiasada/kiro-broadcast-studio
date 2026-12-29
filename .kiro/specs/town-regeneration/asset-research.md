# Asset research for the town map (issue #74)

日本語要約: Kenney、Tabler、Lucide、Phosphor などを調べましたが、どれも「家具が見える断面図」の絵柄には合いません。結論は、既存の手描きSVGをそのまま使い、第三者の素材は入れないことです。ライセンスは各公式ページで確認しました（2026-12-29）。

## Method

Each licence was read on the official page or the licence file in the project repository. The test was fixed in advance:

1. Licence allows commercial use and inlining static paths, with attribution we can meet.
2. Style fits a flat 2D cutaway: furniture side view, 2 unit stroke, 4 unit radius, palette keys only (art-direction.md section 3).
3. Inlined paths keep the production JS within R16.29 (35 kB gzip over baseline, no new dependency, no runtime fetch).
4. No conflict with `.kiro/steering/brand.md` (no AWS logos or service icons, no altered Kiro logo).

## Licence table

| Candidate | Licence (source) | Attribution | Fit for a flat cutaway at this scale | Verdict |
|-----------|------------------|-------------|--------------------------------------|---------|
| Kenney | CC0, "attribution is not required" ([kenney.nl/support](https://kenney.nl/support)) | No | Packs are raster sprites or 3D, mostly game tiles. The vector furniture packs use their own outlines and palettes, so each asset would need recolouring. | Reject: wrong style, little to gain |
| OpenGameArt | Per asset: CC0, CC-BY 3.0/4.0, CC-BY-SA, OGA-BY, GPL ([FAQ](https://opengameart.org/content/faq)) | Depends | Mixed art styles and mostly raster sprites. CC-BY-SA and GPL force share-alike on derivatives. | Reject: licence and style differ per file |
| game-icons.net | CC BY 3.0, credit the author ([about](https://game-icons.net/about.html)) | Yes, "Icons made by {author}. Available on https://game-icons.net" | Single-colour fantasy and RPG glyphs (swords, potions). Few office or living-room items. | Reject: theme mismatch, attribution cost |
| Tabler Icons | MIT, Pawel Kuna ([LICENSE](https://raw.githubusercontent.com/tabler/tabler-icons/main/LICENSE)) | Copyright notice with the copied paths | 24 px line icons for UI, with a 2 px stroke. Front-facing symbols, not furniture in a room. At 10 to 56 units they lose the room context and add nothing a rect cannot say. | Reject: not scene art |
| Lucide | ISC, with MIT for the Feather-derived icons ([LICENSE](https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE)) | Copyright notice with the copied paths | Same UI line-icon style as Tabler. A few icons (tv, monitor, lamp) exist, but they are 24 px glyphs, not props that sit on a floor band. | Reject: not scene art |
| Phosphor | MIT ([LICENSE](https://raw.githubusercontent.com/phosphor-icons/core/main/LICENSE)) | Copyright notice with the copied paths | UI icon family in six weights. Same limits as above. | Reject: not scene art |
| OpenMoji | CC BY-SA 4.0 for graphics ([GitHub README](https://github.com/hfg-gmuend/openmoji)) | Yes, "All emojis designed by OpenMoji ... License: CC BY-SA 4.0" | Emoji with their own palette and thick outlines. Share-alike would apply to derivative art. | Reject: licence and style |
| Iconify | A framework that serves many icon sets. Each set keeps its own licence. The docs page could not be read by the fetch tool, so no licence was taken from it. | Per set | It would add a runtime or a fetch, which R16.29 forbids. Its Tabler, Lucide and Phosphor sets are covered above. | Reject: no new dependency |
| unDraw | Free, no attribution, but "add them in an app" is listed as a use where you "should not proceed" ([license](https://undraw.co/license)) | No | Large decorative scenes with their own palette, not tile-scale props. | Reject: licence wording excludes app use |
| npm SVG scene packages | The npm search for "svg scene illustration" returned renderers (three, react-zdog) and avatar sets (DiceBear: MIT and CC-BY 4.0), no cutaway furniture set ([registry search](https://registry.npmjs.org/-/v1/search?text=svg%20scene%20illustration&size=8)) | | Any dependency breaks the pinned dependency lists in `bundle.test.ts` (R16.29). | Reject: no dependency allowed, nothing suitable |

Brand check: none of the candidates is used, so nothing conflicts with `brand.md`. The AWS logo and AWS service icons stay out of the town. Kiros keep `GHOST_BODY` and `GHOST_EYES`.

## Verdict

No library beats the existing hand-drawn SVG.

- Style: the map needs furniture seen from the side with one stroke width, one radius and palette-only colours. Icon sets are 24 px glyphs with their own stroke and no fills. Scene packs bring their own palettes. Recolouring and re-stroking every path costs more than drawing a rect.
- Size: a prop is at most 3 shapes (art-direction.md section 3). A rect, circle or short path in `R`/`C`/`P` is smaller than a copied icon path with its attribution.
- Licence: only CC0 and MIT or ISC sources are free of obligation. The MIT and ISC sets still need a copyright notice kept with the copied paths, and nothing from them fits.
- Rules: no new dependency and no runtime fetch (R16.29). Static paths copied in would be allowed, but there is nothing worth copying.

Result: no third-party asset is used. `CREDITS.md` at the repo root records this and has a table ready for any later addition. No credit line is needed in the app footer or README.

## What FEAT-002 adds instead

- `app/src/town/style.ts`: tokens `STROKE` 2, `RADIUS` 4, `SHELL_RADIUS` 10, `SLOT_RADIUS` 2, `MIN_PROP` 10, the prop sizes of art-direction.md section 4, and box helpers `onFloor`, `propBox`, `inset`, `tv`, `sofa`, `lamp`, `shelfUnit`, `deskWithMonitors`. They return plain boxes (no JSX) so later branches draw them with `R`/`C`/`P`.
- Palette keys `interior.wall`, `interior.floor`, `interior.sofa`, `interior.rack` in `app/src/town/palette.ts`.
- Tests in `app/src/town/style.test.ts`.
