---
inclusion: auto
name: brand
description: How to use the official Kiro logo and the Kiro and AWS names in the app, videos, thumbnails, README and posts. Use whenever a logo, icon, product name or trademark notice appears.
---
# Brand: Kiro logo and names

## Decision (owner, 2026-12-28)
- The owner decided to use the official Kiro logo. The AWS logo and AWS service icons are NOT approved yet (owner gate).
- Upstream has no license file (README says All Rights Reserved) and Kiro is an AWS trademark. The owner accepts that risk. Agents follow the rules below to keep use clean.

## Source
- File: `assets/kiro-icon.png` in https://github.com/kirodotdev/Kiro, pinned at commit `efac9e3a1e15f48b347d83bf6e8d1488e6808520`, SHA-256 `dabfd743...d617a3` (full value in `media/scripts/fetch-brand.mjs`).
- Not committed to our repo. Get it with `cd media && npm run brand` (it checks the hash). If upstream changes the file, the script fails: tell the owner, do not just update the pin.

## Rules for the logo
- Use it only to refer to Kiro the product: "Built with Kiro", the Kiro tile in the cloud, an end card, a slide about Kiro.
- Never as the logo of Kiro Broadcast Studio, never as our favicon or app icon, never merged with our name or another mark.
- Unaltered: no recolour, crop, rotation, stretch, outline, shadow, animation of its parts, added faces or props. Scaling is fine; keep it square.
- Minimum size 48 px. Clear space of a quarter of its size on every side (`KiroLogo` in `media/src/brand/KiroLogo.tsx` does this).
- Our characters stay our own ghost art. Do not turn the logo into a character, and do not make our characters look like the logo.
- Do not imply that AWS made, sponsors or endorses this project.

## Trademark notice (required wherever the logo appears)
Use `KIRO_TRADEMARK_NOTICE` from `media/src/brand/KiroLogo.tsx`:
"Kiro and the Kiro logo are trademarks of Amazon.com, Inc. or its affiliates. Kiro Broadcast Studio is an independent project and is not endorsed by Amazon."
- Videos: on the end card or in the description (YouTube/X).
- App and README: in the footer or the README.

## Names in text
- "Kiro", "AWS", "AWS Amplify", "Amazon Bedrock" are fine as plain words that refer to the products.
- Open question for the owner: the app name "Kiro Broadcast Studio" contains the Kiro mark. Check the contest rules before publishing widely.
