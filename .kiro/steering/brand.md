---
inclusion: auto
name: brand
description: How to use the official Kiro logo and the Kiro and AWS names in the app, videos, thumbnails, README and posts. Use whenever a logo, icon, product name or trademark notice appears.
---
# Brand: Kiro logo and names

## Decisions (owner, 2026-12-28)
1. Use the official Kiro logo. The AWS logo and AWS service icons are NOT approved yet (owner gate).
2. Customise the Kiro ghost from the logo into the characters of this world: each role gets small props and personality (for example Master Control Kiro wears a headset). This changes the mark; AWS trademark guidelines say not to alter marks. The owner knows and accepts this risk.
- Upstream has no license file (README says All Rights Reserved) and Kiro is an AWS trademark. Agents follow the rules below to keep use clean.

## Source
- File: `assets/kiro-icon.png` in https://github.com/kirodotdev/Kiro, pinned at commit `efac9e3a1e15f48b347d83bf6e8d1488e6808520`, SHA-256 `dabfd743...d617a3` (full value in `media/scripts/fetch-brand.mjs`).
- Not committed to our repo. Get it with `cd media && npm run brand` (it checks the hash). If upstream changes the file, the script fails: tell the owner, do not just update the pin.

## Two different things
- **The logo** (purple rounded square with the white ghost): only unaltered, only to refer to Kiro the product. Rules below.
- **Kiro characters** (the traced ghost from `app/src/components/kiroGhost.ts` with props): the people of our world. Rules in "Rules for characters".

## Rules for the logo
- Use it only to refer to Kiro the product: "Built with Kiro", the Kiro tile in the cloud, an end card, a slide about Kiro.
- Never as the logo of Kiro Broadcast Studio, never as our favicon or app icon, never merged with our name or another mark.
- Unaltered: no recolour, crop, rotation, stretch, outline, shadow, animation of its parts, added faces or props. Scaling is fine; keep it square.
- Minimum size 48 px. Clear space of a quarter of its size on every side (`KiroLogo` in `media/src/brand/KiroLogo.tsx` does this).
- Do not imply that AWS made, sponsors or endorses this project.

## Rules for characters (decision 2)
- Body: only `GHOST_BODY` and `GHOST_EYES` from `kiroGhost.ts` (traced from the icon). White body, black eyes, like the icon. Never edit the path by hand.
- Personality comes from layers on top: props (headset, cap, glasses, clipboard and so on), a small accent colour on props only, eye expressions (blink, happy, surprised), small motions. Keep it friendly and simple.
- Never: change the body shape or proportions, add a mouth that changes the character's identity, put text or other brands on it, make it look sad, hurt, angry or scary, or put it in political, violent, sexual or misleading scenes.
- Never put a character inside the purple rounded square (that is the logo), and never use a character as our app icon.
- Wherever characters appear in public (app footer, video end card or description, README), show the trademark notice.

## Trademark notice (required wherever the logo appears)
Use `KIRO_TRADEMARK_NOTICE` from `media/src/brand/KiroLogo.tsx`:
"Kiro and the Kiro logo are trademarks of Amazon.com, Inc. or its affiliates. Kiro Broadcast Studio is an independent project and is not endorsed by Amazon."
- Videos: on the end card or in the description (YouTube/X).
- App and README: in the footer or the README.

## Names in text
- "Kiro", "AWS", "AWS Amplify", "Amazon Bedrock" are fine as plain words that refer to the products.
- Open question for the owner: the app name "Kiro Broadcast Studio" contains the Kiro mark. Check the contest rules before publishing widely.
