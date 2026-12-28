---
name: video-production
description: Make, edit and check videos for kiro-broadcast-studio in the media/ workspace - 15s and 30s CMs, the 3-minute English demo, YouTube and X uploads, thumbnails, captions, narration and loudness - with Remotion (React) and ffmpeg. Use for any video, clip, thumbnail, caption or audio task.
---
# Video production

Workspace: `media/` (separate from the app). Remotion `4.0.551` pinned. Render locally; nothing is uploaded.
Remotion's own skills (remotion-best-practices, -create, -render, -captions, -multimedia and others) are installed per user in `~/.kiro/skills/`. Start from `remotion-best-practices`.

## Rules (read first)
- Kiro characters: use our own ghost art (same shape as `app/src/components/KiroCharacter.tsx`).
- The official Kiro logo is approved, under `.kiro/steering/brand.md`: only through `<KiroLogo />` from `src/brand/KiroLogo.tsx`, unaltered, with the trademark notice (`KIRO_TRADEMARK_NOTICE`) on the end card or in the description. Run `npm run brand` first. The AWS logo and AWS service icons are not approved.
- YouTube: never download, cut or re-edit YouTube videos (including the official Kiro videos the app embeds). Link to them instead.
- Facts in narration or on screen follow `.kiro/steering/edu-fact-sources.md`. Text follows `edu-writing-style.md`. Captions and motion follow `edu-accessibility.md` and `broadcast-captions.md`.
- Every published video needs captions (WebVTT or burned in by Remotion) and loudness measured (see below).
- Uploading to YouTube or X is an owner gate. Agents render and check; they do not publish.
- No alert tones, chimes or EWS-like sounds in any video (see `broadcast-emergency-alert.md`).

## Formats
| Use | Size | fps | Length |
|---|---|---|---|
| CM (in-app style) | 1920x1080 | 30 | exactly 15 s (450 frames) or 30 s (900 frames) |
| Contest demo / YouTube | 1920x1080 | 30 | under 3:00 for the contest |
| YouTube Shorts / X vertical | 1080x1920 | 30 | up to 60 s for a Short (check the platform rule before publishing) |
| Thumbnail | 1280x720 PNG | still | `remotion still` |

## Commands (from media/)
- Preview in the browser: `npm run studio`
- Render: `npx remotion render src/index.ts <CompositionId> out/<name>.mp4`
- Thumbnail: `npx remotion still src/index.ts <CompositionId> out/<name>.png --frame=<n>`
- Typecheck: `npm run typecheck`
- Inspect: `ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact out/<name>.mp4`

## Loudness
`node scripts/loudnorm.mjs out/in.mp4 out/final.mp4 -24` does two-pass ffmpeg loudnorm (`TP=-2`, `LRA=7`, same as `broadcast-loudness.md`) and writes `out/final.mp4.loudness.json`.
-24 LUFS is the Japan broadcast target (`broadcast-loudness.md`). For YouTube/X uploads -14 LUFS is common practice, but the platforms normalise themselves: pick one target per video and record it. Never call the result "broadcast compliant".

## ffmpeg recipes (this build has no drawtext/subtitles filters: draw text and captions in Remotion)
- Concat clips with the same codec: `printf "file '%s'\n" a.mp4 b.mp4 > list.txt && ffmpeg -f concat -safe 0 -i list.txt -c copy out.mp4`
- Trim without re-encode: `ffmpeg -ss 00:00:05 -to 00:00:20 -i in.mp4 -c copy clip.mp4` (cuts on keyframes; re-encode for frame accuracy)
- Replace or add audio: `ffmpeg -i video.mp4 -i voice.wav -map 0:v -map 1:a -c:v copy -c:a aac -shortest out.mp4`
- Screen recording to 1080p30: `ffmpeg -i rec.mov -vf "scale=1920:-2,fps=30" -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac rec.mp4`
- Add a WebVTT track (not burned): `ffmpeg -i in.mp4 -i captions.vtt -c copy -c:s mov_text out.mp4`
- Silence at head and tail (CM rule of thumb): render it in Remotion, then check with `ffmpeg -i out.mp4 -af silencedetect=n=-60dB:d=0.4 -f null -`

## Narration (later, AWS cost)
Amazon Polly in ap-northeast-1 (generative voices for quality; neural voices if caption timing marks are needed). Run through `../app/scripts/aws.sh`. Ask the owner before the first paid call.

## Definition of done for a video
1. `npm run typecheck` passes and the render finishes.
2. `ffprobe` shows the expected size, fps and duration.
3. Loudness JSON exists and `after.I` is within 1 LU of the target.
4. A still frame was looked at (screenshot read back) for layout, contrast and captions.
5. Facts on screen have a source in the composition's comment block.
