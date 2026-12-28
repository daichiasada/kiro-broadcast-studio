# Video generation and editing: skills, MCP servers and resources

Research date: 2026-12-28. Scope: what Kiro CLI agents could use to give Kiro Broadcast Studio (React + Vite + SVG, Node/Hono, Amplify Gen 3 in ap-northeast-1) video generation and editing: 15s/30s CMs, a 3-minute English demo video, SVG character animation, captions, thumbnails, cut/concat/overlay, TTS narration.

Method: GitHub pages and API, `npm view`, PyPI JSON, official docs pages, and `aws agent-toolkit` (us-east-1). No AWS credentials were configured on this machine, so `aws bedrock list-foundation-models` could not run. Bedrock model availability below comes from the Bedrock model cards and lifecycle pages instead. The GitHub API hit its anonymous rate limit partway through, so some last-commit dates come from the repo `commits/<branch>.atom` feed. Anything not confirmed is marked **UNVERIFIED**.

## Headline findings

- **The AWS-native video and image models the project assumed are gone.** Amazon Nova Reel (v1:0 and v1:1), Nova Canvas and Nova Sonic v1 went Legacy in March 2026 and reached end of life on 2026-09-30 (Sonic v1 on 2026-09-14). Calls now fail with `ResourceNotFoundException`. The awslabs `nova-canvas-mcp-server` has been removed from the awslabs/mcp repo.
- **OpenAI Sora 2 and the Videos API were shut down on 2026-09-24.** The **Gemini API Veo 3.1 previews were shut down on 2026-10-22.** Google now points developers to Gemini Omni Flash.
- **The local ElevenLabs MCP and the Runway API MCP repos are archived.** Both vendors moved to hosted remote MCP servers plus official skills.
- **Remotion fits this stack best.** It is React, renders headless on macOS from Node, and ships official Agent Skills and an `llms.txt`. It costs nothing for individuals and companies of up to 3 people. Larger companies pay.
- **On AWS, Amazon Polly generative voices run in ap-northeast-1 (Tokyo).** For generated video clips on Bedrock, the only active model is Luma Ray2, and only in us-west-2.

## Summary table

| # | Name | Publisher | Type | License / cost | Fit |
|---|------|-----------|------|----------------|-----|
| 1 | Remotion + official Agent Skills + llms.txt | Remotion (remotion-dev org) | Framework (npm) + 14 skills + docs | Remotion License: free for individuals and companies of up to 3 people; Company license from $25/seat/month or $0.01/render (minimum $100/month) | **High** |
| 2 | Remotion MCP (`https://remotion.dev/mcp`) | Remotion | Remote MCP (licensing, plus experimental skills over MCP) | Free; OAuth | Low |
| 3 | Amazon Polly (generative/neural TTS) | AWS | AWS API via SDK, CLI or AWS MCP Server | Pay per character; AWS account | **High** |
| 4 | Amazon Transcribe subtitles (SRT/VTT) | AWS | AWS API | Pay per second of audio | Medium |
| 5 | Agent Toolkit for AWS: AWS MCP Server, aws-core power, `aws-media-services` skill | AWS (aws org) | Remote MCP + skills + Kiro Power | Apache-2.0; AWS usage billed | Medium |
| 6 | AWS Elemental MediaConvert | AWS | AWS API (transcode, captions, thumbnails) | Pay per output minute | Medium-Low |
| 7 | Luma Ray2 on Amazon Bedrock | AWS / Luma AI | Bedrock model (async video) | Paid per video; us-west-2 only | Medium-Low |
| 8 | Amazon Nova 2 Sonic / Nova 2.5 Sonic | AWS | Bedrock speech-to-speech | Paid; Tokyo available | Low |
| 9 | Amazon Nova Reel / Canvas / Sonic v1 + awslabs nova-canvas MCP | AWS | Bedrock models / MCP | End of life | **Avoid** |
| 10 | FFmpeg (official docs and binary) | FFmpeg project | CLI tool + docs | LGPL-2.1+ (GPL if GPL parts are enabled); free | **High** (as a tool) |
| 11 | Shotstack CLI + skill + remote MCP | Shotstack | Skill + CLI (npm) + remote MCP | CLI Apache-2.0; API uses credits, free sandbox renders carry a watermark | Medium |
| 12 | Gemini Omni Flash + `google-gemini/gemini-skills` + Gemini Docs MCP | Google | Skills + remote docs MCP + paid API | Skills Apache-2.0; API paid | Medium |
| 13 | GenMedia MCP servers (Veo, Gemini Omni, Chirp 3, Lyria, AVTool) | Google Cloud (GoogleCloudPlatform org) | stdio MCP (Go binaries / Docker) + skills | Apache-2.0; Google Cloud project billing; not an officially supported Google product | Low-Medium |
| 14 | Runway Dev MCP + `runwayml/skills` | Runway | Remote MCP + skills | Skills MIT; API credits | Medium-Low |
| 15 | ElevenLabs hosted MCP + `elevenlabs/skills` | ElevenLabs | Remote MCP (OAuth) + skills | Skills MIT; free tier has no commercial license, paid plans from $6/month | Medium |
| 16 | Mux MCP (`https://mcp.mux.com`, `@mux/mcp`) | Mux | Remote or stdio MCP | Apache-2.0; Mux account, usage billed | Low |
| 17 | Cloudinary MCP servers (incl. Video) | Cloudinary | Remote or stdio MCP | MIT repo; Cloudinary account, free tier plus paid | Low-Medium |
| 18 | C2PA libraries (`@contentauth/c2pa-node`) | Content Authenticity Initiative (contentauth org) | npm library | MIT; free | Medium |
| 19 | W3C WebVTT spec | W3C | Doc | Free | Medium (reference) |
| 20 | Anthropic skills (`slack-gif-creator`, `algorithmic-art`) | Anthropic | Skills | Per-skill license (UNVERIFIED for each) | Low |
| 21 | OpenAI Sora 2 / Videos API | OpenAI | API | Shut down | **Avoid** |

---

## 1. Remotion (framework, official Agent Skills, llms.txt)

1. **Publisher:** Remotion, an official org account. Framework at https://github.com/remotion-dev/remotion, skills at https://github.com/remotion-dev/skills (mirrored from `packages/skills` in the monorepo). Docs: https://www.remotion.dev/docs/ai/skills
2. **What it does:** You write videos as React components and render them to MP4/WebM/GIF/stills headlessly through Chrome Headless Shell plus a bundled Rust/FFmpeg compositor (`@remotion/compositor-darwin-arm64`, 4.0.551). The official skills are `remotion-best-practices` (a router to the others), `-create`, `-markup`, `-studio`, `-render`, `-captions`, `-elements`, `-maps`, `-saas`, `-interactivity`, `-docs`, `-license`, `-upgrade` and `-multimedia`. The render skill can also export an OpenTimelineIO timeline. Related MIT-licensed packages: `@remotion/captions`, `@remotion/install-whisper-cpp` (local transcription) and `@remotion/media-utils`. `@remotion/lambda` renders on AWS Lambda.
3. **Form:** npm packages, Agent Skills (SKILL.md folders), and docs (`https://www.remotion.dev/llms.txt`, plus `.md` versions of every page).
4. **License and cost:** The core packages (`remotion`, `@remotion/renderer`, `@remotion/cli`, `@remotion/lambda`) use the Remotion License, which is source-available, not OSI open source. The Free License covers individuals, for-profit companies with up to 3 employees, non-profits, and evaluation. Anyone else needs a Company License: "Creators" at $25 per seat per month for manual or agent-assisted video making, or "Automators" at $0.01 per render, sold in 1,000-render packs with a $100/month minimum, for automated or in-app rendering. Enterprise starts at $500/month. Remotion 5.0 will count contractors and founders toward headcount (Company License from 4 people) and will require Automators to enable usage-reporting telemetry. The skills package has no separate LICENSE file, so treat it as part of the Remotion monorepo license (UNVERIFIED as to any separate terms).
5. **Last release:** `remotion` 4.0.551, published 2026-12-21. The monorepo was pushed 2026-12-28 and the skills repo 2026-12-21.
6. **Kiro CLI plug-in:** No MCP server is needed. Install the skills into the workspace with `npx skills add remotion-dev/skills` (writes `.agents/skills/`, which Kiro CLI 3.7.1+ reads), or `npx remotion skills add` inside a Remotion project. You can also copy each skill folder into `.kiro/skills/<name>/SKILL.md`. Point agents at `https://www.remotion.dev/llms.txt`. Rendering runs with `npx remotion render <comp> out.mp4` or `renderMedia()` from the Node API.
7. **Data and safety:** Rendering happens locally, and video content is not uploaded. Telemetry sends a render event (license key if set, IP address, production/dev flag) only when a `licenseKey` is set for server-side rendering. Client-side `renderMediaOnWeb()` sends an event even without a key. Remotion adds no watermark, and you own your compositions.
8. **Fit: High.** It is the same language and framework as the app, so the existing SVG Kiro characters can be imported as React components and animated frame by frame (`useCurrentFrame`, `interpolate`, `spring`). It handles 15s/30s CMs and the 3-minute demo, burned-in captions, thumbnails via `renderStill`, and audio tracks for Polly narration. **Action:** confirm which license tier applies to your organization's headcount before rendering commercially.

Sources: https://www.remotion.dev/docs/ai/skills · https://www.remotion.dev/docs/license/pricing.md · https://github.com/remotion-dev/remotion/blob/main/LICENSE.md · https://www.remotion.dev/docs/telemetry.md · https://www.remotion.dev/docs/license/5-0-changes.md · https://www.remotion.dev/llms.txt

## 2. Remotion MCP server

1. **Publisher:** Remotion. https://www.remotion.dev/docs/license/mcp.md. A separate npm package, `@remotion/mcp` 4.0.539 (MIT, 2026-10-26), also exists. Its role is UNVERIFIED beyond the package metadata.
2. **What it does:** It manages licenses (create a project, open Stripe checkout, manage team members, fetch license keys). It can also serve Remotion skills over the experimental "Skills over MCP" extension. Remotion says you do not need the MCP to make videos.
3. **Form:** Remote Streamable HTTP MCP at `https://remotion.dev/mcp`, with OAuth.
4. **License and cost:** Free to connect. It can start paid checkouts.
5. **Last update:** Docs current as of December 2026.
6. **Kiro CLI:** `{"mcpServers":{"remotion":{"url":"https://remotion.dev/mcp"}}}`. Kiro handles OAuth in the browser. Whether Kiro CLI consumes skills over MCP is UNVERIFIED. Kiro docs mention MCP-served skills in the IDE panel.
7. **Data and safety:** It can trigger purchases, so do not add `buy_license` to `autoApprove`.
8. **Fit: Low.** Use the local skills instead. Connect this only to manage a license.

## 3. Amazon Polly (TTS narration)

1. **Publisher:** AWS. https://docs.aws.amazon.com/polly/latest/dg/generative-voices.html
2. **What it does:** Text-to-speech. The generative engine offers natural English voices (en-US Danielle, Joanna, Matthew, Ruth, Stephen, Tiffany and others) in MP3, OGG or PCM, with SSML partly supported.
3. **Form:** AWS API (`@aws-sdk/client-polly` 3.1197.0, Apache-2.0, 2026-12-23). An agent can call it through the AWS MCP Server (#5) or the AWS CLI.
4. **License and cost:** Pay per character. Generative voices cost more than neural (see https://aws.amazon.com/polly/pricing/). Requires an AWS account.
5. **Status:** Active. **The generative engine is available in ap-northeast-1 (Tokyo).** The bidirectional streaming API is not available in Tokyo, but it is not needed for offline narration.
6. **Kiro CLI:** Call it from a Node script in the repo (`SynthesizeSpeech`) using the existing AWS credentials and Region `ap-northeast-1`. Do not put credentials in code.
7. **Data and safety:** Text is processed by AWS. Under AWS Service Terms 50.3, AWS may use and store Polly content to improve services unless your organization opts out through an AI services opt-out policy. Output counts as "Your Content" (50.2). The generative engine does not support speech marks, so caption timing needs either the neural engine (which does) or transcription.
8. **Fit: High.** Polly is the cheapest AWS-native narration path in the app's own Region. Pair it with Remotion `<Audio>` for the demo voice-over.

Sources: https://docs.aws.amazon.com/polly/latest/dg/generative-voices.html · https://aws.amazon.com/service-terms/

## 4. Amazon Transcribe subtitles

1. **Publisher:** AWS. https://docs.aws.amazon.com/transcribe/latest/dg/subtitles.html
2. **What it does:** Batch transcription jobs can output WebVTT and SRT subtitle files. The default start index is 0, so set `OutputStartIndex` to 1 for most players.
3. **Form:** AWS API. Available in ap-northeast-1.
4. **License and cost:** Pay per second of audio.
5. **Status:** Active.
6. **Kiro CLI:** Use an SDK script or the AWS MCP Server. Input audio must be in S3.
7. **Data and safety:** Audio goes to AWS. The Service Terms 50.3 content-use and opt-out note applies.
8. **Fit: Medium.** For narration you wrote yourself, you can build captions directly from the script plus Polly neural speech marks, or with Remotion's local whisper.cpp captions, without uploading anything. Transcribe is useful for recorded screen captures with live speech.

## 5. Agent Toolkit for AWS (AWS MCP Server, aws-core Power, `aws-media-services` skill)

1. **Publisher:** AWS. https://github.com/aws/agent-toolkit-for-aws (Apache-2.0, last commit 2026-12-24). The skills catalog is served by `aws agent-toolkit` in AWS CLI 2.44.8.
2. **What it does:** The AWS MCP Server provides AWS API access and doc search. The `aws-core` Kiro Power bundles that server, skills and steering. `aws-media-services` (skill v2, verified with `aws agent-toolkit get-skill-metadata --region us-east-1`) covers designing, deploying and troubleshooting **streaming and VOD workflows** across MediaConnect, MediaLive, MediaConvert, MediaPackage v2, MediaTailor and CloudFront. It includes references for MediaConvert rules, VOD pipelines, and subtitles/accessibility. **It does not cover video generation or creative editing.** `search-skills` takes `--search-query` (1–1000 chars). Queries for "video generation", "text to speech" and "nova reel" returned no media-generation skills. Only `aws-media-services` and the general `amazon-bedrock` skill came up.
3. **Form:** Remote MCP (via `uvx mcp-proxy-for-aws-cli@latest https://aws-mcp.us-east-1.api.aws/mcp`), a Kiro Power, and skills (`npx skills add aws/agent-toolkit-for-aws/skills`, or `aws agent-toolkit get-skill-file`).
4. **License and cost:** Apache-2.0. Underlying AWS usage is billed.
5. **Last update:** 2026-12-24.
6. **Kiro:** Install the `aws-core` Power from https://kiro.dev/powers/#aws-core, or add an mcp.json entry with `"command":"uvx","args":["mcp-proxy-for-aws-cli@latest","https://aws-mcp.us-east-1.api.aws/mcp"]` and `env` `AWS_PROFILE`/`AWS_REGION` set via `${ENV}`.
7. **Data and safety:** The agent acts with your IAM credentials. Use a least-privilege profile limited to Polly, Transcribe, Bedrock InvokeModel/StartAsyncInvoke, S3 on one bucket, and MediaConvert.
8. **Fit: Medium.** This is the easiest way for factory agents to call Polly, Transcribe, Bedrock and MediaConvert. `aws-media-services` only matters if you transcode or package (for example HLS) with MediaConvert.

Sources: `aws agent-toolkit get-skill-metadata --skill-name aws-media-services --region us-east-1` (run 2026-12-28) · https://github.com/aws/agent-toolkit-for-aws

## 6. AWS Elemental MediaConvert

1. **Publisher:** AWS. https://docs.aws.amazon.com/general/latest/gr/mediaconvert.html
2. **What it does:** File transcoding (H.264/H.265, HLS/DASH), caption burn-in or sidecar captions, frame-capture thumbnails, and clip/stitch from multiple inputs.
3. **Form:** AWS API (`@aws-sdk/client-mediaconvert`). There is no dedicated awslabs MCP server. Use the AWS MCP Server.
4. **License and cost:** Pay per output minute.
5. **Status:** Active. The endpoint exists in ap-northeast-1 (250 concurrent jobs per on-demand queue).
6. **Kiro:** Use an SDK script or the AWS MCP Server, plus the `aws-media-services` skill for job-settings rules.
7. **Data and safety:** Media stays in your AWS account (S3).
8. **Fit: Medium-Low.** Remotion and FFmpeg already cover cut, concat and overlay locally. MediaConvert pays off only for server-side packaging at scale inside the Amplify backend.

## 7. Luma Ray2 on Amazon Bedrock

1. **Publisher:** Luma AI, sold through AWS Bedrock. https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-luma-ai-ray2.html
2. **What it does:** Text- or image-to-video clips through async invoke. The model card examples show 5s, 720p, 16:9. A 9s option is UNVERIFIED in this session.
3. **Form:** Bedrock model `luma.ray-v2:0` (StartAsyncInvoke, output written to S3).
4. **License and cost:** Paid per generated video, billed by AWS (Bedrock Marketplace terms apply to third-party models).
5. **Status:** Active, **us-west-2 only**, no cross-Region profile. The app in Tokyo would have to call Oregon.
6. **Kiro:** Use an SDK script or the AWS MCP Server, with Region set to `us-west-2` for this call only.
7. **Data and safety:** Prompts are processed in us-west-2. Bedrock abuse detection may store inputs and outputs for up to 30 days (Service Terms 50.12.2). Do not remove provenance data (50.12.6). Whether Ray2 output carries a watermark or C2PA is UNVERIFIED. Ray2 is a third-party model, so it is not in the AWS generative AI indemnity list (50.10).
8. **Fit: Medium-Low.** Use it for photoreal B-roll or backgrounds only. It will not keep the SVG Kiro characters on-model, so animate the characters in Remotion.

## 8. Amazon Nova 2 Sonic / Nova 2.5 Sonic

1. **Publisher:** AWS. Model cards `model-card-amazon-nova-2-sonic` and `model-card-amazon-nova-2-5-sonic`.
2. **What it does:** Real-time conversational speech-to-speech over a bidirectional stream.
3. **Form:** Bedrock bidirectional streaming API.
4. **Cost:** Paid.
5. **Status:** Both are Active in us-east-1, us-west-2, eu-north-1 and **ap-northeast-1**. Nova 2.5 Sonic has an EOL no sooner than 2027-10-05. Nova 2 Sonic is covered by AWS indemnity. Both list watermarking support.
6. **Kiro:** Via the SDK.
7. **Data and safety:** Output carries a watermark. Do not strip it.
8. **Fit: Low** for pre-recorded narration, where Polly is simpler. It could suit a live "talk to the Kiro anchor" feature later.

## 9. AVOID: Amazon Nova Reel, Nova Canvas, Nova Sonic v1, and the awslabs nova-canvas MCP

- Nova Reel `amazon.nova-reel-v1:0` (Tokyo/Ireland/Virginia) and `v1:1` (us-east-1 only, the version needed for clips longer than 6s, up to 2 minutes) both reached **EOL on 2026-09-30**. So did Nova Canvas `amazon.nova-canvas-v1:0`. Nova Sonic v1 reached EOL on 2026-09-14. Sources: https://docs.aws.amazon.com/bedrock/latest/userguide/model-lifecycle-legacy.html and https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-reel.html
- PyPI `awslabs.nova-canvas-mcp-server` was last released at 1.0.15 on 2026-03-24 and is no longer in the `awslabs/mcp` `src/` tree.
- The Nova v1 user guide (https://docs.aws.amazon.com/nova/latest/userguide/what-is-nova.html) still lists these models. That page is outdated, and agents trained on it will try to use them.

## 10. FFmpeg

1. **Publisher:** The FFmpeg project. https://ffmpeg.org (GitHub mirror at https://github.com/FFmpeg/FFmpeg, org account).
2. **What it does:** Cut, concat, overlay, `drawtext`, `subtitles` burn-in, audio mixing (`amix`, `loudnorm`), thumbnails, and encoding.
3. **Form:** CLI tool plus official docs (https://ffmpeg.org/documentation.html). **No official skill or MCP server exists.**
4. **License and cost:** LGPL-2.1-or-later. Builds with GPL components enabled (for example libx264) are GPL. Free. See https://ffmpeg.org/legal.html
5. **Last release:** FFmpeg 9.1 "Gauss", 2026-11-20.
6. **Kiro:** Install with Homebrew (`brew install ffmpeg`; not installed on this Mac, so it needs user approval). Agents call it through the shell. A small project skill (`.kiro/skills/ffmpeg-recipes/SKILL.md`) with vetted command recipes would help. Write it yourselves, citing the official filter docs.
7. **Data and safety:** Fully local. Check codec patent and licensing obligations only if you redistribute binaries.
8. **Fit: High** as a utility for post-processing Remotion output (concat CM variants, loudness normalization, captions for screen recordings). Avoid the `ffmpeg-static` npm package (individual maintainer, GPL-3.0) and `@ffmpeg/ffmpeg` (community `ffmpegwasm` org, not the FFmpeg project) as primary dependencies.

## 11. Shotstack (CLI + skill + remote MCP)

1. **Publisher:** Shotstack. https://shotstack.io/docs/guide/agents/cli.md and https://github.com/shotstack/shotstack-cli (last commit 2026-12-16). npm `@shotstack/cli` 0.17.3 (Apache-2.0).
2. **What it does:** Cloud video editing from a JSON timeline (tracks, clips, text, captions, audio, transitions), templates with merge fields, and optional AI asset generation. The CLI validates edits offline and opens them in a browser "Studio" for review before rendering.
3. **Form:** Skill (`skills/shotstack/SKILL.md` in the CLI repo), CLI, and remote MCP at `https://mcp.shotstack.io/` (Streamable HTTP, OAuth or `x-api-key` header).
4. **License and cost:** The CLI is Apache-2.0. The API runs on credits: new accounts get 10 free credits (about 10 minutes) valid for 30 days. The `stage` sandbox renders for free with a watermark, while AI generation is always charged. Validation and Studio previews need no key.
5. **Last update:** 2026-12-16.
6. **Kiro:** Install the skill with `npx skills add shotstack/shotstack-cli`. For MCP: `{"mcpServers":{"shotstack":{"url":"https://mcp.shotstack.io/","headers":{"x-api-key":"${SHOTSTACK_API_KEY}"}}}}`. Approve the env var in Kiro settings.
7. **Data and safety:** Assets must be public HTTPS URLs or uploaded through its Ingest API, so media leaves your account. Studio share links are public snapshots, and unauthenticated ones last 30 days.
8. **Fit: Medium.** It is a good fallback for template-driven CMs if local rendering is a problem, but it duplicates what Remotion does locally and adds a vendor.

## 12. Google Gemini Omni Flash + `gemini-skills` + Gemini Docs MCP

1. **Publisher:** Google (google-gemini org). https://aistudio.google.com/docs/coding-agents.md and https://github.com/google-gemini/gemini-skills (Apache-2.0, last commit 2026-12-18).
2. **What it does:** `gemini-omni-flash-api` is a skill with helper scripts for generating 3–15s videos with native audio and for multi-turn editing or extension (up to 30s total). `gemini-api-cli` generates images, speech, music and video to disk. The Gemini Docs MCP provides live doc search.
3. **Form:** Skills, a remote docs MCP at `https://gemini-api-docs-mcp.dev`, the paid Gemini API, and `@google/genai` 3.12.0 (Apache-2.0).
4. **License and cost:** Skills are Apache-2.0. The API is paid and needs a Google AI Studio key.
5. **Status:** Veo 3.1 Preview in the Gemini API was shut down on 2026-10-22. Omni Flash is the current model.
6. **Kiro:** `npx skills add google-gemini/gemini-skills --skill gemini-omni-flash-api` (or copy into `.kiro/skills/`). MCP entry: `{"url":"https://gemini-api-docs-mcp.dev"}`. Keep the API key in `${GEMINI_API_KEY}`.
7. **Data and safety:** Prompts and media go to Google. **Every generated video carries an invisible SynthID watermark.** Editing uploaded video is not available in the EEA, Switzerland or the UK. Recognizable people and YouTube URLs as sources are not supported. Data-use terms differ between free and paid tiers (UNVERIFIED in this session; read the Gemini API terms).
8. **Fit: Medium.** It is the strongest current vendor option for short generated clips with sound (for example a 15s CM opener). Character consistency with the SVG Kiro characters is UNVERIFIED.

## 13. Google Cloud GenMedia MCP servers

1. **Publisher:** GoogleCloudPlatform org. https://github.com/GoogleCloudPlatform/genmedia-creative-studio/tree/main/experiments/mcp-genmedia (Apache-2.0, last commit 2026-12-27).
2. **What it does:** Separate MCP servers for Gemini Image, Gemini Omni, Veo (GA on Vertex), Gemini TTS, Chirp 3 HD TTS, Lyria music, Gemini transcription, and AVTool (FFmpeg-based compositing and concatenation). It also ships skills such as `genmedia-video-editor` and `genmedia-producer`.
3. **Form:** stdio MCP, either as Go binaries or `ghcr.io/googlecloudplatform/genmedia-*` Docker images. Listed in the official MCP Registry.
4. **License and cost:** Apache-2.0. Needs a Google Cloud project, ADC credentials and a GCS bucket. Usage is billed.
5. **Last update:** 2026-12-27.
6. **Kiro:** `"command":"docker","args":["run","-i","--rm","-e","GOOGLE_CLOUD_PROJECT","-e","GENMEDIA_BUCKET",...,"ghcr.io/googlecloudplatform/genmedia-veo:latest"]`, with `env` from `${GOOGLE_CLOUD_PROJECT}`. The README's alternative installer pipes `curl | bash`. Avoid that and pin a release instead.
7. **Data and safety:** The README says it is **not an officially supported Google product** (it lives under `experiments/`). Media is uploaded to GCS. Veo and Gemini output carries SynthID.
8. **Fit: Low-Medium.** It is powerful, but it adds a second cloud and needs a GCP setup.

## 14. Runway Dev MCP + `runwayml/skills`

1. **Publisher:** Runway. https://dev.runwayml.com/agents and https://github.com/runwayml/skills (MIT, last commit 2026-10-30). The old `runwayml/runway-api-mcp-server` is **archived**.
2. **What it does:** Seven skills (`runway-dev`, `-setup`, `-models`, `-model-routers`, `-characters`, `-recipes`, `-workflows`) teach an agent to build Runway's image, video and audio APIs into an app. The Dev MCP gives account context (models, prices, credit balance, failed-task debugging). It does **not** generate media itself.
3. **Form:** Skills, plus a remote MCP whose exact URL is UNVERIFIED (it is in Runway's MCP guide, which was not fetched). SDK `@runwayml/sdk` 4.32.0 (Apache-2.0).
4. **License and cost:** Skills are MIT. Generation uses paid credits and needs a Runway Dev account.
5. **Last update:** Skills 2026-10-30, SDK 2026-12-08.
6. **Kiro:** `npx skills add runwayml/skills`. Keep the API key in the app server env (`${RUNWAYML_API_SECRET}`), never in chat.
7. **Data and safety:** Prompts and media go to Runway. Watermark and C2PA behavior is UNVERIFIED.
8. **Fit: Medium-Low.** It is useful if you want in-app generated video as a feature. For one-off CMs it adds cost without solving character consistency.

## 15. ElevenLabs hosted MCP + `elevenlabs/skills`

1. **Publisher:** ElevenLabs. https://elevenlabs.io/docs/eleven-api/resources/mcp-server and https://github.com/elevenlabs/skills (MIT, last commit 2026-12-15). The local `elevenlabs/elevenlabs-mcp` is **archived**.
2. **What it does:** TTS, speech-to-text, sound effects, music, dubbing, voice design, and image/video generation on "Flows". The skills include `text-to-speech`, `speech-to-text`, `sound-effects`, `music` and `dubbing`.
3. **Form:** Remote MCP at `https://api.elevenlabs.io/v1/mcp` (OAuth), skills, and SDK `@elevenlabs/elevenlabs-js` 2.86.0 (MIT).
4. **License and cost:** The free plan (10k credits/month) has **no commercial license**. Starter ($6/month) adds a commercial license and music commercial use.
5. **Last update:** SDK 2026-12-22.
6. **Kiro:** `{"mcpServers":{"elevenlabs":{"url":"https://api.elevenlabs.io/v1/mcp"}}}`, with OAuth handled by Kiro. Install skills with `npx skills add elevenlabs/skills`.
7. **Data and safety:** Text and audio go to ElevenLabs. Generated file links expire after about 2 hours. Retrying a running generation charges again. Voice cloning needs consent from the voice owner.
8. **Fit: Medium.** It offers better voices and SFX/music than Polly, but adds a paid vendor. Prefer Polly unless voice quality is the deciding factor for the contest.

## 16. Mux MCP

1. **Publisher:** Mux. https://www.mux.com/docs/integrations/mcp-server. npm `@mux/mcp` 16.8.0 (Apache-2.0, 2026-12-21).
2. **What it does:** Video hosting and streaming, uploads, auto-generated subtitle tracks, and Mux Data analytics. A "Code Mode" exposes two tools (`search_docs`, `execute` TypeScript against the Mux SDK in a Mux sandbox).
3. **Form:** Remote MCP at `https://mcp.mux.com` (OAuth, or a Basic token header), or stdio via `@mux/mcp`.
4. **Cost:** Mux account, usage billed.
5. **Last update:** 2026-12-21.
6. **Kiro:** `{"url":"https://mcp.mux.com","headers":{"Authorization":"Basic ${MUX_BASIC}"}}`. Use a read-only token for safety, because destructive calls get no special handling.
7. **Data and safety:** Media is hosted by Mux.
8. **Fit: Low.** It covers hosting and playback, not creation. Consider it only if the station needs real video hosting.

## 17. Cloudinary MCP servers

1. **Publisher:** Cloudinary. https://github.com/cloudinary/mcp-servers (MIT, last commit 2026-11-19). npm `@cloudinary/video-mcp` 0.2.0 (2026-11-25).
2. **What it does:** Upload and transform media (URL-based video trimming, overlays, thumbnails), generate video from images, visual transcripts, and MediaFlows automations.
3. **Form:** Remote MCP (for example `https://video.mcp.cloudinary.com/mcp`, OAuth or headers) or stdio (`npx -y --package @cloudinary/video-mcp -- mcp start`).
4. **Cost:** Cloudinary account, free tier plus paid. Some features are paid.
5. **Last update:** 2026-11-25.
6. **Kiro:** Remote `url` plus `headers: {"cloudinary-url":"${CLOUDINARY_URL}"}`.
7. **Data and safety:** Media is stored at Cloudinary.
8. **Fit: Low-Medium.** It is handy for on-the-fly thumbnails and web delivery, but overlaps with Amplify hosting and CloudFront.

## 18. C2PA / Content Credentials (`@contentauth/c2pa-node`)

1. **Publisher:** Content Authenticity Initiative (Adobe-led, contentauth org). https://github.com/contentauth/c2pa-js (MIT, pushed 2026-12-23).
2. **What it does:** Reads and writes C2PA manifests that label media as AI-generated or edited.
3. **Form:** npm library, version 0.12.5 (2026-12-18).
4. **Cost:** Free.
5. **Last update:** 2026-12-18.
6. **Kiro:** Add as a dev dependency in a post-render script.
7. **Data and safety:** Local. YouTube auto-labels uploads that contain C2PA metadata as AI-generated, and that label cannot be removed (see the rules section).
8. **Fit: Medium.** Use it to keep or add provenance on generated clips. Decide deliberately whether to add C2PA to the demo, because of the YouTube auto-label.

## 19. W3C WebVTT

https://www.w3.org/TR/webvtt1/ (W3C Candidate Recommendation Draft). This is the reference caption format for `<track>` on the app's web player and for sidecar captions. Free. **Fit: Medium** as a reference document for a captions skill.

## 20. Anthropic skills (`anthropics/skills`)

https://github.com/anthropics/skills (Anthropic org, pushed 2026-12-22). This repo has no video skill. The closest are `slack-gif-creator` (animated GIFs) and `algorithmic-art`, and `skill-creator` helps author a project-specific video skill. The license for each skill is UNVERIFIED (the repo has no SPDX license). **Fit: Low.** Use `skill-creator` to write your own `kiro-video` skill.

## 21. AVOID: OpenAI Sora 2 / Videos API

OpenAI's guide says the Sora 2 models and Videos API were shut down on 2026-09-24 with no one-to-one replacement. The `openai/skills` repo has `speech`, `transcribe` and `imagegen` skills but no video skill. Source: https://developers.openai.com/api/docs/guides/video-generation

---

## Rules for using generated or edited video (official sources)

**YouTube Terms of Service** (https://www.youtube.com/t/terms): You may show YouTube videos through the embeddable YouTube player. Downloading, reproducing, altering or modifying YouTube content is prohibited unless YouTube expressly authorizes it or YouTube and the rights holders give prior written permission. Automated access such as scrapers is also prohibited. In practice: **embed YouTube clips in the app with the official player, and never download or re-edit them into a CM or the demo.** Only use footage you own or footage licensed for editing.

**YouTube AI disclosure** (https://support.google.com/youtube/answer/14328491): Creators must disclose realistic AI-generated or altered content, and AI-generated music is listed as needing disclosure. Clearly non-realistic animation (cartoon Kiro characters) and production help such as AI-written scripts, thumbnails or captions do not need disclosure. YouTube may auto-label content that carries C2PA metadata, and that label cannot be changed. Photoreal B-roll from Ray2 or Omni, or generated music, means you should tick "AI use" when uploading.

**AWS Trademark Guidelines** (https://aws.amazon.com/trademark-guidelines/): **"Kiro" is listed as an AWS Mark** (Section 17), as are Amazon Bedrock, Amazon Nova and Amazon Polly. The key points:
- AWS customers in good standing get a license to the **"Powered by AWS"** logo only, from the AWS Co-Marketing Tools page, unaltered, never combined with your own marks, and never implying affiliation (Sections 3(a), 9).
- Any other AWS logo needs AWS approval in advance (Section 4).
- Fair use means plain text only (no logos), true factual statements, and the "[Your app] built with [AWS Mark]" format (Section 13).
- AWS Marks must not be combined into your product names or logos (Section 7). **The name "Kiro Broadcast Studio" and the use of Kiro-styled mascot characters conflict with Section 7 unless the contest rules or AWS grant permission.** Check with the contest organizer, or rename to something like "Broadcast Studio, built with Kiro".
- Do not imitate AWS trade dress (Section 10). Contact: trademarks@amazon.com.

**Kiro brand page:** UNVERIFIED. No public Kiro brand or logo guideline page was found on kiro.dev (`/brand`, `/press` and `/legal` return 404). The Kiro contest terms pages (for example https://kiro.dev/2026/holiday-terms/) render client-side and could not be read here. **Read the specific contest's official rules for logo, mascot and video-submission terms before production.**

**AWS Service Terms** (https://aws.amazon.com/service-terms/):
- Output from AWS AI Services is Your Content, but may not be unique (50.2).
- AWS may use Polly and Transcribe content to improve services unless you opt out (50.3).
- You must not remove or alter provenance data or watermarks on Bedrock output (50.12.6).
- AWS IP indemnity covers Nova 2 Sonic and other listed first-party models (50.10), but not third-party Bedrock models such as Luma Ray2.

**Music:** Do not use commercial songs. Use self-made audio, licensed stock audio, or vendor music whose plan grants commercial use (for example ElevenLabs Starter or higher), and disclose AI music on YouTube.

---

## Recommended set (max 5)

1. **Remotion + official skills + llms.txt** (#1). This is the core engine for CMs, the 3-minute demo, SVG character animation, captions and thumbnails, all local and in React. Confirm the license tier first.
2. **Amazon Polly generative voices in ap-northeast-1** (#3). This provides the English narration within the existing AWS account and Region.
3. **FFmpeg (official) plus a small project skill of vetted recipes** (#10). Use it for concat, loudness normalization and caption burn-in on screen recordings.
4. **Agent Toolkit for AWS (aws-core Power / AWS MCP Server)** (#5). This lets factory agents call Polly, Transcribe and Bedrock safely with a least-privilege profile. Add `aws-media-services` only if MediaConvert packaging is adopted.
5. **Gemini Omni Flash skill (`gemini-omni-flash-api`)** (#12), optional. Use it only if a CM needs generated photoreal or ambient clips with sound. Luma Ray2 on Bedrock (us-west-2) is the AWS-billed alternative.

## Avoid

- **Amazon Nova Reel / Nova Canvas / Nova Sonic v1 and `awslabs.nova-canvas-mcp-server`.** They reached end of life in September 2026, and older docs and agent training data still recommend them.
- **OpenAI Sora 2 / Videos API.** Shut down on 2026-09-24.
- **Gemini API Veo 3.1 preview models.** Shut down on 2026-10-22. Use Omni Flash, or Veo GA on Vertex.
- **`elevenlabs/elevenlabs-mcp` (local) and `runwayml/runway-api-mcp-server`.** Both are archived. Use the vendors' hosted MCPs and skills instead.
- **`lumalabs/luma-api-mcp`.** It is an official org repo, but the last push was 2025-04-18, so it is stale. Use Ray2 through Bedrock or Luma's SDK instead.
- **`ahujasid/blender-mcp` and other individual-account MCPs** (Blender, generic "video MCP" servers). They are not published by the Blender Foundation or a vendor. No official Blender Foundation MCP was found (`blender/blender-mcp` returns 404).
- **`ffmpeg-static` (individual maintainer, GPL-3.0) as a production dependency.** Install FFmpeg from the official project or Homebrew, or rely on Remotion's bundled compositor.
- **Downloading or re-editing YouTube videos** for CMs or the demo (YouTube ToS), and **using AWS or Kiro logos without permission** (AWS Trademark Guidelines Sections 4, 7, 9 and 13).

## Not verified / open items

- Adobe (Firefly Services API, any official Adobe MCP or skill), Stability AI official MCP (`Stability-AI/stability-ai-mcp-server` returns 404), Black Forest Labs (image only, no video), and Hugging Face video skills (the `huggingface/skills` repo has none) were not found or not checked in depth.
- Whether Kiro CLI supports skills over MCP, as Remotion offers.
- The exact Runway Dev MCP URL, and watermark/C2PA behavior for Runway and Luma Ray2.
- Polly, Transcribe, MediaConvert and Bedrock prices were not quoted. Check the AWS pricing pages or the AWS Pricing Calculator.
