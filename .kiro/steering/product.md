# Product: Kiro Broadcast Studio

Interactive web app: cute Kiro characters live and work in a cross-section of a virtual broadcast station.
Each floor/room maps to an IT layer (Business / Integration / Infrastructure & Ops).
Target contest: AWS "Amplify Your Ideas", category Personal Expression. Deadline: 2027-01-16 16:59 JST.

## Rules
- All UI text, generated output, submission article and demo video (<3 min) are in English.
- Discussion with the developer is in Japanese.
- Guest mode is mandatory: no password, judges can try it immediately.
- Tone: friendly, playful, educational. Never leave the user without feedback after a click.

## Content policy
- Programs, CM updates and any other editorial content come from official sources only: aws.amazon.com, docs.aws.amazon.com, kiro.dev and the official Kiro YouTube videos.
- Exception (spec change, needs owner approval, Refs #197): Japanese folktale programs may use public-domain works from Aozora Bunko (aozora.gr.jp) only. Pin each work by Aozora work ID, record author, author death year and Aozora copyright field, and exclude works with a copyright mark. Translation, narration and art are our own, with credit to the original and its Aozora card. Do not copy article text from index sites (miscdot.com). Broadcast on Kiro World only. Details: `.kiro/specs/folktale-programs/`.
- No personal blogs or community posts. Retell in our own words, credit the source and link to the original. Embed videos unchanged with the official player.
- Check `app/shared/programs.json` and `app/shared/updates.json` against the sources before submission (`node scripts/check-embeds.mjs`, skill refresh-content).
