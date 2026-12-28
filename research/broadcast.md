# Broadcast domain knowledge: skills, MCP servers and resources

Research date: 2026-12-28. Scope: what the Kiro CLI software factory needs to know about how real TV stations work (programming and traffic, CM delivery, master control and playout, emergency alerts, loudness, captions, file delivery, as-run reports and 放送確認書) and about broadcast IT (IP video, cloud playout). CM 考査 is out of scope.

How this was checked: each candidate was opened on the publisher's own site (web fetch, `curl`, or the AWS CLI). Where a site blocked automated access (HTTP 403), the evidence comes from search results on the official domain, and the entry says so. Anything that could not be confirmed is marked **UNVERIFIED**. All descriptions are paraphrased; no quote is longer than 30 words.

Licence shorthand used below:
- **Free, all rights reserved**: free to read and download. We may describe it in our own words with a link. We may not copy large parts or re-host the file.
- **Open licence**: an explicit licence (Apache-2.0, MIT-0, CC BY) allows reuse under its terms.

## Summary table

| # | Name | Publisher | Type | Language | Licence / cost | Fit |
|---|------|-----------|------|----------|----------------|-----|
| 1 | `aws-media-services` agent skill | AWS (Agent Toolkit for AWS) | Skill (SKILL.md + 31 references) | EN | Free; repo is Apache-2.0; licence of this skill's files UNVERIFIED | High |
| 2 | Guidance for Playout Origination and Master Control Operation on AWS | AWS Solutions | HTML + PDF diagram | EN | Free | Medium |
| 3 | MediaLive schedule and SCTE 35 docs | AWS docs | HTML | EN | Free | Medium |
| 4 | MediaTailor channel assembly docs | AWS docs | HTML | EN | Free | High |
| 5 | aws-samples media repos | AWS Samples (GitHub) | Code | EN | Apache-2.0 / MIT-0 | Low |
| 6 | AWS MCP Server (Agent Toolkit) | AWS | MCP (remote) | EN | Free server; AWS usage billed | Medium |
| 7 | テレビＣＭ素材搬入基準 (2023-02) + CM metadata XSD | 民放連 (JBA) + 日本広告業協会 (JAAA) | PDF + XSD + sample XML | JA | Free, all rights reserved (no licence stated) | High |
| 8 | T032 音声レベル運用規準 運用ガイドライン (2020-06-01) | 民放連 (JBA) | PDF | JA | Free, all rights reserved (no licence stated) | High |
| 9 | T035-2026 / T031-2022 / T034-2022 file-based program exchange | 民放連 (JBA) | PDF | JA | Free, all rights reserved (no licence stated) | Medium |
| 10 | ARIB TR-B32 loudness guidelines | ARIB | PDF | EN (free, v1.5-E1) / JA (paid, v1.7) | EN free; JA bought from ARIB Web Store by non-members | Medium |
| 11 | ARIB TR-B31, TR-B14, STD-B10, STD-B36/B37 | ARIB | PDF | JA (paid) / some old EN | JA paid; EN translations free but old | Low |
| 12 | 放送法 (Broadcast Act), Article 108 | e-Gov (Digital Agency) / 総務省 | HTML, XML API, PDF | JA (old EN on soumu.go.jp) | Free; Japanese laws are not copyrighted | Medium |
| 13 | Lアラート (L-Alert) | 総務省 (operator since 2026-12; FMMC before) | HTML, PDF | JA | Free to read; joining the service needs an application | Medium |
| 14 | Jアラート (J-Alert) | 消防庁 (FDMA) | HTML, PDF | JA | Free to read | Low |
| 15 | 放送確認書 materials | JAAA / 民放連 | HTML, PDF | JA | UNVERIFIED (JAAA site under maintenance until 2027-01-05) | Medium |
| 16 | NHK STRL (技研) R&D articles | NHK 放送技術研究所 | HTML, PDF | JA | Free to read | Low |
| 17 | SMPTE ST 2021 BXF + EG 2021-3 BXF use cases | SMPTE | PDF (+ XSD in zip) | EN | Free since 2026-06-17; all rights reserved | High |
| 18 | SMPTE ST 2110 / ST 2067 (IMF) | SMPTE | PDF | EN | Free; all rights reserved | Low |
| 19 | EBU R 128 (v5, 2023) + Tech 3343 | EBU | PDF | EN | Free | Medium |
| 20 | ITU-R BS.1770-6 (12/2026) | ITU-R | PDF | EN (+ other UN languages) | Free | Medium |
| 21 | ATSC A/85:2026-07 | ATSC | PDF | EN | Free | Low |
| 22 | ATSC A/331 (ATSC 3.0 AEA signalling) | ATSC | PDF | EN | Free | Low |
| 23 | EBU-TT-D (Tech 3380 v1.0.1) | EBU | PDF | EN | Free | Low |
| 24 | W3C WebVTT and TTML IMSC 1.2 | W3C | HTML | EN | Free; W3C document licence | Medium |
| 25 | SCTE 35 (35-1 / 35-2) and SCTE 104 | SCTE | PDF | EN | Free (per SCTE); pages blocked automated fetch | Medium |
| 26 | IAB Tech Lab VAST 4.4 / VMAP | IAB Tech Lab | MD + XSD (GitHub), PDF | EN | Free; licence wording differs between sources (see section) | Medium |
| 27 | AMWA NMOS IS-04 / IS-05 | AMWA | MD + RAML/JSON on GitHub | EN | Apache-2.0 | Low |
| 28 | FCC 47 CFR Part 11 (EAS) + FEMA IPAWS (CAP) | FCC / FEMA | HTML, PDF | EN | Public domain (US government) | Low |
| 29 | Ad-ID | Ad-ID LLC (4A's + ANA) | HTML | EN | Free to read; codes cost money | Low |
| 30 | DVB specifications | DVB Project | PDF | EN | UNVERIFIED | Low |
| 31 | Mux MCP server | Mux | MCP (remote / npm) | EN | Needs Mux account | Low |
| 32 | Bitmovin MCP server | Bitmovin | MCP (remote) | EN | Needs Bitmovin account | Low |
| 33 | Brightcove MCP server | Brightcove | MCP (remote) | EN | Needs Brightcove account, MCP must be enabled | Low |
| 34 | Imagine, Telestream (announced MCP work) | Vendors | Press only | EN | UNVERIFIED | Low |
| 35 | Grass Valley, Harmonic, Avid, Vizrt | Vendors | None found | – | – | – |

---

## AWS

### 1. `aws-media-services` agent skill (Agent Toolkit for AWS)
1. **Publisher / proof**: AWS. Returned by `aws agent-toolkit get-skill-metadata --skill-name aws-media-services --region us-east-1` (skillVersion v2) and read with `aws agent-toolkit get-skill-file`. Parent project: https://github.com/aws/agent-toolkit-for-aws (calls itself the official, AWS-supported home of MCP servers, skills and plugins).
2. **Covers**: design, review and troubleshooting of MediaConnect, MediaLive, MediaConvert, MediaPackage v2, MediaTailor and CloudFront workflows. Its reference files include `workflow-linear-channel.md` (MediaLive input switching compared with MediaTailor channel assembly), `workflow-ad-insertion.md` (SCTE-35, SSAI), `workflow-subtitles-accessibility.md` (CEA-608/708, WebVTT, TTML, burn-in), `workflow-resilience-patterns.md` and per-service troubleshooting. **Informs**: master control and playout, CM insertion, captions, the gateway, and ops.
3. **Form**: skill (SKILL.md orchestrator plus 31 reference Markdown files), English.
4. **Licence / cost**: free. The GitHub repo is Apache-2.0, but `aws-media-services` was not found in the repo's `skills/` listing, so it seems to be served only from the remote catalogue. Its own licence is **UNVERIFIED**.
5. **Version / date**: skillVersion v2; the file has `version: 2`. No date is given.
6. **Use with Kiro CLI**: `aws agent-toolkit add-skill` (an existing subcommand), or copy into `.kiro/skills/aws-media-services/`. It can also be loaded at runtime through the AWS MCP Server `retrieve_skill` tool.
7. **Caveats**: it covers AWS services, not broadcast business rules. It knows nothing about 編成, 10桁CMコード, T032 or 放送確認書. The SKILL.md says the rule files must be loaded before any action, so expect long context use.
8. **Fit: High.** It is the only verified skill for the video side, and the linear-channel and SCTE-35 parts match our master control.

### 2. Guidance for Playout Origination and Master Control Operation on AWS
1. **Publisher / proof**: AWS Solutions Library. https://docs.aws.amazon.com/solutions/playout-origination-and-master-control-operation-on-aws/ (redirected from aws.amazon.com/solutions/guidance/...). Diagram PDF: https://d1.awsstatic.com/onedam/marketing-channels/website/aws/en_US/solutions/approved/documents/architecture-diagrams/playout-origination-and-master-control-operation-on-aws.pdf
2. **Covers**: a 10-step reference for cloud master control: contribution over MediaConnect, redundant broadcast routers on EC2 in two AZs, partner playout engines that produce "program out" with graphics, MediaLive/MediaPackage/MediaTailor for OTT, MediaConnect/MediaLive feeds to terrestrial or satellite distribution, multiviewers, and alarm-driven automatic re-routing through Lambda. **Informs**: the layout of the master control and gateway floors, and the ops monitoring story.
3. **Form**: HTML page + architecture PDF, English.
4. **Licence / cost**: free to read. AWS Guidance disclaimers apply. Summarise and link.
5. **Version / date**: page generated 2026-12-25. The PDF was first published around 2023-11 (search metadata).
6. **Use**: a short steering note, "how a real cloud MCR is wired", with the link.
7. **Caveats**: the playout engine itself is third-party (ISV) software on EC2, not an AWS service. It is a diagram, not a runbook.
8. **Fit: Medium.** Good mental model for the station floors. We will not build it.

### 3. AWS Elemental MediaLive: schedule and SCTE 35
1. **Publisher / proof**: AWS docs. https://docs.aws.amazon.com/medialive/latest/ug/working-with-schedule.html , https://docs.aws.amazon.com/medialive/latest/ug/x-actions-in-schedule.html , https://docs.aws.amazon.com/medialive/latest/ug/scte-35-message-processing.html
2. **Covers**: a running channel follows a schedule of timed actions: input switch, input prepare, static image and motion-graphics overlays, SCTE 35 insertion, ID3, pause. SCTE 35 and SCTE-104 handling includes ad avail blanking, blackout, passthrough and POIS conditioning. **Informs**: master control (playlist to actions), emergency cut-in (an immediate input switch plus an overlay is the AWS way to do a breaking-news crawl or slate), and CM breaks.
3. **Form**: HTML, English.
4. **Licence / cost**: free to read. Summarise and link.
5. **Version / date**: living docs, read 2026-12-28.
6. **Use**: reference links inside the playout steering file. The skill in item 1 already covers most of this.
7. **Caveats**: MediaLive costs money per channel-hour. Our app only simulates playout, so use this for vocabulary and behaviour, not as a dependency.
8. **Fit: Medium.**

### 4. AWS Elemental MediaTailor channel assembly
1. **Publisher / proof**: AWS docs. https://docs.aws.amazon.com/mediatailor/latest/ug/channel-assembly.html , https://docs.aws.amazon.com/mediatailor/latest/ug/channel-assembly-programs.html
2. **Covers**: builds a linear channel from existing VOD (and live) sources by stitching manifests only, without re-encoding. A channel has a schedule of "programs". Each VOD program can hold ad breaks placed at a millisecond offset, with a slate. Ad breaks need no SCTE-35 conditioning. Time-shift and program rules for audience cohorts are also covered. **Informs**: programming (編成) data model and CM break placement. This is the closest real AWS service to what our station already does.
3. **Form**: HTML, English.
4. **Licence / cost**: free to read.
5. **Version / date**: living docs, read 2026-12-28.
6. **Use**: steering note. Align our schedule entity (program, ad break offset, slate) with channel-assembly terms so a future real implementation is a small step.
7. **Caveats**: OTT only (HLS/DASH), with no SDI or terrestrial output.
8. **Fit: High** for the data model.

### 5. aws-samples media repositories
1. **Publisher / proof**: GitHub org `aws-samples` (GitHub search API, 2026-12-28).
2. **Covers**: `aws-medialive-channel-orchestrator` (web app to control MediaLive channels, MIT-0, last push 2024-11), `scte-marker-reporting-tools-for-medialive-users` (reports on SCTE marker activity, MIT-0, 2025-08), `sample-mediatailor-daily-report-automation` (MIT-0, 2026-05), `sample-medialive-mos-scoring` (MIT-0, 2026-12). `video-playout-on-aws` exists but is **archived** (last push 2023-06), as are several older workshops.
3. **Form**: code, English.
4. **Licence**: MIT-0 or Apache-2.0.
5. **Version / date**: as listed.
6. **Use**: do not install. At most, read the SCTE marker reporting tool for ideas on an as-run style report.
7. **Caveats**: samples, not supported products. Many are archived.
8. **Fit: Low.**

### 6. AWS MCP Server (Agent Toolkit for AWS)
1. **Publisher / proof**: AWS. https://github.com/aws/agent-toolkit-for-aws (Apache-2.0). Endpoint `https://aws-mcp.us-east-1.api.aws/mcp` through `uvx mcp-proxy-for-aws-cli@latest`.
2. **Covers**: AWS API access, sandboxed scripts, live AWS documentation search (no credentials needed for doc search), and runtime skill retrieval. AWS says it replaces the older AWS Labs MCP servers. **Informs**: ops and the gateway, and gives agents current MediaLive/MediaTailor docs.
3. **Form**: MCP server (remote) + Kiro power `aws-core`, English.
4. **Licence / cost**: Apache-2.0. AWS resources used are billed.
5. **Version / date**: repo read 2026-12-28.
6. **Use**: MCP entry in Kiro CLI settings. Give the factory a read-only IAM role (the toolkit offers agent-specific IAM condition keys).
7. **Caveats**: needs `uv`. With write permissions it can create real, billable media channels.
8. **Fit: Medium.**

---

## Japan

### 7. テレビＣＭ素材搬入基準【2023年２月改訂版】 and CM metadata XSD
1. **Publisher / proof**: 日本民間放送連盟 営業委員会 and 日本広告業協会 テレビ委員会 (jointly named on the cover). Official page: https://j-ba.or.jp/stance/jba100805.html . PDF: https://j-ba.or.jp/stance/files/c17dda62354e6a408505bf52da78144453705957.pdf . Schema: https://j-ba.or.jp/stance/files/TVCMMeta_v100.zip . Sample: https://j-ba.or.jp/stance/files/CM_YYYY09D15A.zip . Same page: 4K CM standard (2018-12), the 2026 list of accepted CM media (updated 2026-10-01), and Word templates (番組CM連絡表, スポットCMスケジュール表, CM素材在局依頼書).
2. **Covers** (read 2026-12-28, paraphrased):
   - Every CM must carry a **10桁CMコード**: a 4-character advertiser code issued by 共通コード管理センター plus a 6-character material code chosen by the advertiser, written `XXXX=YYYYYY`. Letters I and O, hyphens and spaces are not allowed. One material equals one code, and a code is never reused. A different length, audio mode, caption or even a small picture change means a new code. The code is used from production through 素材割付, 搬入 and the 放送確認書. A CM without a code cannot air.
   - Leader layout before the CM: about 5 s colour bars with a 1 kHz tone at -20 dBFS, then a 2 s credit (advertiser, CM name, code, duration, audio mode, caption yes/no), then 3 s of first-frame hold. At least 0.5 s of silence at the start and at the end of the CM, and a 3 s last-frame hold after it.
   - File delivery: file names `CM_<10-digit code>.<ext>`. Metadata is XML (`CM_<code>.XML`) following `TVCMMeta_v100.xsd`. Its fields include advertiser code, material code, CM name (max 30 characters), sponsor, duration (seconds), media type, drop-frame mode, HD/SD, aspect, audio format, start timecode, caption existence, and timestamps. Encoding is Shift_JIS.
   - Rules for captioned CMs and for returning materials.
   - **Informs**: ad agency (what a "finished CM" is), the gateway (receive and validate), master control (the code is the playout key), and as-run / 放送確認書.
3. **Form**: PDF (76 pages) + XSD + XML sample, Japanese.
4. **Licence / cost**: free download. No licence stated, so treat as all rights reserved: summarise in our own words, link, do not re-host the PDF. Field names from the XSD can be used to shape our own JSON (facts and identifiers are not protected expression), but do not ship the XSD file.
5. **Version / date**: 2023年2月改訂版, applied from 2023-04-01. XSD version 1.0.0 (made 2010-09).
6. **Use**: steering file `cm-delivery.md` (rules in our own words + links). Optionally a small skill that validates our CM objects (code format, 15/30 s duration, silence margins as metadata flags).
7. **Caveats**: each station decides which media it accepts. The 10-digit advertiser prefix is issued by a real registry, so the app must use clearly fake codes (for example a reserved prefix such as `KIRO`) and say they are fictional. A third-party copy exists on catv-connect.com; use the JBA original.
8. **Fit: High.** This is the real-world contract between ad agency and station.

### 8. 民放連技術規準 T032「テレビ放送における音声レベル運用規準」運用ガイドライン
1. **Publisher / proof**: 日本民間放送連盟. https://www.j-ba.or.jp/stance/files/8e35d79311b656d052fde17b0af636c7759f7ff8.pdf (cover: 2020.6.1 版, 日本民間放送連盟).
2. **Covers**: explains T032-2020 for production, delivery, playout and exchange. Programs and CMs are aligned to an average loudness of **-24 LKFS**, measured over the whole program, together with true peak and dynamic range rules. It gives measurement workflows for live shows, edited shows, MA, delivery QC (納品検査) and master control (マスター/主調整室). **Informs**: loudness checks for CMs and programs, delivery QC at the gateway, and the ops dashboard.
3. **Form**: PDF (63 pages), Japanese.
4. **Licence / cost**: free, no licence stated. Summarise and link.
5. **Version / date**: guideline 2020-06-01. The rule itself is T032-2020. The JBA T032 page and reference audio are mentioned in a JBA PDF but were not fetched (UNVERIFIED).
6. **Use**: one steering file `loudness.md` that combines T032 (Japan), ARIB TR-B32, ITU-R BS.1770 (the algorithm) and EBU R128 (the European target, -23 LUFS) so agents know which number applies.
7. **Caveats**: our CMs are generated by Bedrock and may have no real audio. Model loudness as metadata (integrated LKFS, true peak) plus a check, and do not claim real compliance.
8. **Fit: High.**

### 9. 民放連技術規準 T035-2026 / T031-2022 / T034-2022 (file-based program exchange)
1. **Publisher / proof**: 日本民間放送連盟. T035-2026 オンラインによるテレビ番組交換 (made 2022-01-19, revised 2026-05-20): https://www.j-ba.or.jp/stance/files/25c47fb0d1994bc95c052f15b4fe734ccbc85af9.pdf . T031-2022 ファイルベースメディアによるテレビ番組交換: https://www.j-ba.or.jp/stance/files/a607303dbb0ce92ffa866717e6b0a901ee26b5b1.pdf . T034-2022 metadata: https://www.j-ba.or.jp/stance/files/6962b9bc80b6f7248fced09f248f602b13faa1ac.pdf
2. **Covers**: programs and CMs are exchanged as MXF files following ARIB TR-B31, with XML metadata (T034 lists about 128 items, such as title, program ID, series and episode, and broadcast schedule and history events). Captions are MXF ANC following ARIB STD-B37, or ARIB STD-B36 files. One program per file. T035 chapter 8 covers CM files: T032 loudness, 0.5 s silence at both ends, continuous LTC timecode, and no caption text in the first second or after one second before the end. HD 1080i 59.94, 48 kHz audio. **Informs**: the gateway (what a delivered file and its metadata look like) and the production company.
3. **Form**: PDF, Japanese.
4. **Licence / cost**: free, no licence stated. Summarise and link.
5. **Version / date**: as above.
6. **Use**: reference section inside `cm-delivery.md` and a short `program-delivery.md` steering note.
7. **Caveats**: MXF essence is not relevant for a browser app. Use the metadata ideas, not the formats.
8. **Fit: Medium.**

### 10. ARIB TR-B32 デジタルテレビ放送番組におけるラウドネス運用規定
1. **Publisher / proof**: 電波産業会 (ARIB). Japanese page: https://www.arib.or.jp/kikaku/kikaku_hoso/tr-b32.html . English overview: https://www.arib.or.jp/english/std_tr/broadcasting/desc/tr-b32.html . English PDF: https://www.arib.or.jp/english/html/overview/doc/8-TR-B32v1_5-E1.pdf
2. **Covers**: loudness and true-peak operation for all finished programs **including CMs**, based on ITU-R BS.1770, plus check signals for meters. v1.7 (2026-10-09) adds guidance for content that is also streamed online. **Informs**: loudness.
3. **Form**: PDF. English translation 1.5-E1 (2016) or Japanese 1.7.
4. **Licence / cost**: **not all free.** The ARIB page says the Japanese version is free only to ARIB members; non-members buy it from the ARIB Web Store. The English translation is free to everyone. The English PDF says all rights reserved and forbids reproduction without ARIB permission. Summarise and link only.
5. **Version / date**: JA 1.7 (2026-10-09). EN 1.5-E1 (2016-09-29).
6. **Use**: link and short summary inside `loudness.md`.
7. **Caveats**: the user brief assumed ARIB TR-B/STD-B are free. That is true only for the English translations, which lag several versions behind.
8. **Fit: Medium.** JBA T032 says the same things in a free, current Japanese document.

### 11. Other ARIB documents (TR-B31, TR-B14, STD-B10, STD-B36/B37, EWS receiver)
1. **Publisher / proof**: ARIB. List: https://www.arib.or.jp/english/std_tr/broadcasting/sb_ej.html . TR-B31: https://www.arib.or.jp/english/std_tr/broadcasting/tr-b31.html . TR-B14: https://www.arib.or.jp/english/std_tr/broadcasting/tr-b14.html . STD-B36: https://www.arib.or.jp/english/std_tr/broadcasting/std-b36.html . EWS receiver (BTA R-001, English): https://www.arib.or.jp/english/html/overview/doc/6-BTA_R-001v1_0E3.pdf
2. **Covers**: TR-B31 file-based program exchange (MXF + XML). TR-B14 terrestrial DTV operation (6.14, 2026-10-09), which includes emergency warning (EWS) operation. STD-B10 service information (EPG / program tables). STD-B36 caption file exchange. STD-B37 caption data in ancillary packets. **Informs**: gateway, captions, EPG and emergency signalling, all at transmission level.
3. **Form**: PDF. Japanese (current) or English (old).
4. **Licence / cost**: Japanese versions are paid for non-members. English: TR-B31 1.1-E1 (2011) and TR-B14 6.7-E1 (2020) are free. STD-B36 has **no English version**.
5. **Version / date**: as listed.
6. **Use**: names and links only, in a glossary steering file.
7. **Caveats**: transmission-layer detail that a web app does not need. Which ARIB section defines the EWS start flag was not checked (UNVERIFIED).
8. **Fit: Low.**

### 12. 放送法 (Broadcast Act), especially Article 108
1. **Publisher / proof**: e-Gov 法令検索, Japanese government. API: `https://laws.e-gov.go.jp/api/2/law_data/325AC0000000132` (fetched 2026-12-28). Older English translation: https://www.soumu.go.jp/main_sosiki/joho_tsusin/eng/Resources/laws/pdf/090204_5.pdf
2. **Covers**: Article 108 (災害の場合の放送) requires core broadcasters (基幹放送事業者) to broadcast content that helps prevent or reduce damage when storms, heavy rain, floods, earthquakes, large fires or other disasters occur or threaten. Article 4 sets program editing principles, and broadcasters must keep program standards (番組基準). **Informs**: why our station's emergency bulletin outranks every CM and program.
3. **Form**: HTML / XML / PDF, Japanese.
4. **Licence / cost**: free. Japanese statutes are not protected by copyright (著作権法 Article 13).
5. **Version / date**: current text as served by e-Gov (latest amendment in effect 2025-10-01 according to the PDF file name).
6. **Use**: one paragraph in `emergency-alert.md`.
7. **Caveats**: we are a fictional station. Say so in the UI.
8. **Fit: Medium.**

### 13. Lアラート (災害情報共有システム, L-Alert)
1. **Publisher / proof**: 総務省 page: https://www.soumu.go.jp/menu_seisaku/ictseisaku/ictriyou/02ryutsu06_03000032.html . Notice of operator change: https://www.fmmc.or.jp/commons/
2. **Covers**: a shared platform through which local governments send evacuation orders and other disaster information to broadcasters, apps and web media at once. **Change found in this research**: FMMC stopped operating L-Alert at the end of November 2026, and the national government (総務省) runs it from December 2026. **Informs**: emergency alert. In a real station, L-Alert is one of the feeds behind 緊急 bulletins and data-broadcast tickers.
3. **Form**: HTML, PDF (rules and terms of use), Japanese.
4. **Licence / cost**: free to read. Receiving data needs an application. FMMC's old download page said commercial use may be refused because the system serves the public interest.
5. **Version / date**: operator change 2026-12-01.
6. **Use**: a paragraph in `emergency-alert.md` describing the real feed chain (L-Alert, J-Alert, JMA) next to our AWS Health trigger.
7. **Caveats**: do not connect to it. Older documents still point to FMMC.
8. **Fit: Medium** (domain understanding only).

### 14. Jアラート (全国瞬時警報システム, J-Alert)
1. **Publisher / proof**: 消防庁. https://www.fdma.go.jp/about/organization/post-18.html ; operating rules PDF: https://www.fdma.go.jp/mission/protection/items/protection001_05_J-ALERT_gyomu_kitei_r80518.pdf
2. **Covers**: the national system that pushes urgent warnings (ballistic missiles, earthquake early warnings, major tsunami warnings) by satellite and ground lines, starting municipal sirens and mobile alerts automatically. **Informs**: emergency-alert vocabulary.
3. **Form**: HTML, PDF, Japanese.
4. **Licence / cost**: free to read.
5. **Version / date**: operating rules dated 2026-05 (file name r80518).
6. **Use**: glossary line plus one paragraph in `emergency-alert.md`.
7. **Caveats**: J-Alert reaches people through municipal systems and phones, not directly through TV playout. Do not confuse it with 緊急警報放送 (EWS).
8. **Fit: Low.**

### 15. 放送確認書 (proof of broadcast) materials
1. **Publisher / proof**: JAAA tag page "テレビCM放送確認書": https://www.jaaa.ne.jp/tag/tvcm_checklist/ (search result: notice dated 2026-07-02 on corrections and reissues, by JBA and JAAA). Guideline page https://www.jaaa.ne.jp/guideline/tvcm_checklist/ showed a maintenance notice (2026-12-25 to 2027-01-05). Industry move to cloud 放送確認書 from April 2027 by 株式会社広告EDIセンター (ad-edi.com PDFs; seen in search only).
2. **Covers**: the 放送確認書 is the station's formal statement that each CM aired as ordered. It carries the 10桁CMコード (see item 7). **Informs**: the as-run report and an "affidavit" screen for the ad agency.
3. **Form**: HTML / PDF, Japanese.
4. **Licence / cost**: **UNVERIFIED** (pages unavailable during this research).
5. **Version / date**: 2026-07-02 notice (search snippet only).
6. **Use**: after 2027-01-05, re-check and add a paragraph to `programming-traffic-asrun.md`.
7. **Caveats**: content not read first-hand.
8. **Fit: Medium** (high relevance, low verification).

### 16. NHK 放送技術研究所 (STRL) R&D articles
1. **Publisher / proof**: NHK STRL, https://www.nhk.or.jp/strl/publica/rd/182/3.html (automatic captions for live programs) and related pages.
2. **Covers**: research articles on speech-recognition captions, accessibility and broadcast technology. **Informs**: captions (background only).
3. **Form**: HTML / PDF, Japanese.
4. **Licence / cost**: free to read; NHK copyright. Summarise and link.
5. **Version / date**: various (for example R&D No. 182, 2020).
6. **Use**: optional links in `captions.md`.
7. **Caveats**: research, not operating rules.
8. **Fit: Low.**

---

## International standards

### 17. SMPTE ST 2021 Broadcast Exchange Format (BXF) and EG 2021-3 BXF use cases
1. **Publisher / proof**: SMPTE, pub.smpte.org. ST 2021-1:2017 (requirements): https://pub.smpte.org/latest/st2021-1/ . ST 2021-2:2019 (protocol). ST 2021-4:2023 (schema): https://pub.smpte.org/latest/st2021-4/ . RP 2021-9:2017 (implementing BXF). EG 2021-3:2022 (use cases): https://pub.smpte.org/latest/eg2021-3/eg2021-3-2022.pdf . SMPTE opened its whole catalogue for free on 2026-06-17: https://www.smpte.org/blog/smpte-makes-its-standards-freely-accessible-openingstandards-library-to-the-global-media-technology-community
2. **Covers**: the XML message standard that traffic, automation (playout), program management and asset management systems use to exchange schedules, playlist updates, content, dub and purge orders, and **As Run** reports. EG 2021-3 has worked examples. In the As Run use case, automation reports each event as aired or as a discrepancy, and traffic reconciles planned against aired, especially billable spots. **Informs**: programming/traffic, master control and as-run reports. This is the international backbone of the 編成 → 送出 → 放送確認 loop.
3. **Form**: PDF (+ XSD in zip packages), English.
4. **Licence / cost**: free to download since 2026-06-17. The documents still say © SMPTE, all rights reserved. Summarise and link; do not copy schema text into the repo.
5. **Version / date**: as listed. The latest schema is ST 2021-4:2023.
6. **Use**: steering file `programming-traffic-asrun.md` that maps our tables (schedule, break, spot, as-run entry, discrepancy) to BXF concepts in our own words. Do not implement full BXF.
7. **Caveats**: large and US-centric (ISCI/Ad-ID). Japanese stations use their own traffic systems and 10桁CMコード, but the data flow is the same.
8. **Fit: High.**

### 18. SMPTE ST 2110 (IP video) and ST 2067 (IMF)
1. **Publisher / proof**: SMPTE. ST 2110 overview: https://pub.smpte.org/pub/ov2110-0/ov2110-0-2018.pdf ; ST 2110-20:2022: https://pub.smpte.org/pub/st2110-20/st2110-20-2022.pdf ; ST 2067-2 latest: https://pub.smpte.org/latest/st2067-2/
2. **Covers**: ST 2110 carries uncompressed video, audio and data as separate RTP streams on a common clock (PTP) inside a facility. IMF is a component-based mastering and delivery package. **Informs**: the gateway and infrastructure floor, as background only.
3. **Form**: PDF, English.
4. **Licence / cost**: free since 2026-06-17; all rights reserved.
5. **Version / date**: as listed.
6. **Use**: glossary entries only.
7. **Caveats**: our app has no studio IP plant. Building to these standards would be over-engineering.
8. **Fit: Low.**

### 19. EBU R 128 and EBU Tech 3343
1. **Publisher / proof**: EBU. https://tech.ebu.ch/docs/r/r128.pdf (downloaded; the publication page https://tech.ebu.ch/publications/r128 returned 403 to automated fetch). Tech 3343: https://tech.ebu.ch/docs/tech/tech3343.pdf
2. **Covers**: target program loudness -23.0 LUFS (live programs may vary within a tolerance), max true peak -1 dBTP, Loudness Range, and the note that LUFS equals LKFS. Tech 3343 is the practical how-to. **Informs**: loudness.
3. **Form**: PDF, English.
4. **Licence / cost**: free download.
5. **Version / date**: R 128 V5, November 2023 (first 2010).
6. **Use**: a comparison row in `loudness.md` (Japan -24 LKFS compared with Europe -23 LUFS).
7. **Caveats**: Japan follows ARIB/JBA, not EBU.
8. **Fit: Medium.**

### 20. ITU-R BS.1770 (loudness measurement algorithm)
1. **Publisher / proof**: ITU. https://www.itu.int/rec/R-REC-BS.1770 . ITU-R says all current Recommendations are freely available online (https://www.itu.int/pub/R-REC).
2. **Covers**: the K-weighted, gated loudness and true-peak algorithm that T032, TR-B32, R 128 and A/85 all point to. **Informs**: any loudness check we write.
3. **Form**: PDF, English (and other UN languages).
4. **Licence / cost**: free download; ITU copyright.
5. **Version / date**: **BS.1770-6 (12/2026)** is in force. -5 (11/2023) is superseded.
6. **Use**: link in `loudness.md`. If we ever measure real audio, use an existing open-source meter, not our own code.
7. **Caveats**: changed this month, so tools may still say -5.
8. **Fit: Medium.**

### 21. ATSC A/85 (US loudness recommended practice)
1. **Publisher / proof**: ATSC. https://www.atsc.org/atsc-documents/a85-techniques-for-establishing-and-maintaining-audio-loudness-for-digital-television/
2. **Covers**: US loudness practice: -24 LKFS target and CM/program transitions. The FCC made A/85 binding through the CALM Act rules. A quick-reference sheet is also published. **Informs**: loudness (US comparison).
3. **Form**: PDF, English.
4. **Licence / cost**: free download from the page. Direct `curl` of the PDF got 403 (bot protection).
5. **Version / date**: A/85:2026-07, approved 2026-07-08 (replaces A/85:2013).
6. **Use**: one line in `loudness.md`.
7. **Caveats**: US-specific.
8. **Fit: Low.**

### 22. ATSC A/331 (ATSC 3.0 signalling, including Advanced Emergency Alerting)
1. **Publisher / proof**: ATSC. For example https://www.atsc.org/wp-content/uploads/2025/10/A331-2025-10-Signaling-Delivery-Sync-FEC.pdf (search result on atsc.org).
2. **Covers**: ATSC 3.0 delivery and signalling, including how a receiver is woken and told about an emergency. **Informs**: emergency alert (concept of a wake-up flag plus rich content).
3. **Form**: PDF, English.
4. **Licence / cost**: free (ATSC publishes PDFs openly).
5. **Version / date**: A/331:2025-10 is the newest seen. Not opened (UNVERIFIED content).
6. **Use**: none beyond a glossary mention.
7. **Caveats**: transmission layer, US/Korea.
8. **Fit: Low.**

### 23. EBU-TT-D (EBU Tech 3380)
1. **Publisher / proof**: EBU. https://tech.ebu.ch/docs/tech/tech3380.pdf (downloaded).
2. **Covers**: a TTML subset for delivering subtitles to online players. **Informs**: captions.
3. **Form**: PDF, English.
4. **Licence / cost**: free.
5. **Version / date**: 1.0.1, May 2018.
6. **Use**: link only. W3C IMSC (item 24) supersedes it for most uses.
7. **Caveats**: European practice.
8. **Fit: Low.**

### 24. W3C WebVTT and TTML IMSC 1.2
1. **Publisher / proof**: W3C. https://www.w3.org/TR/webvtt1/ (Candidate Recommendation Draft, updated 2026-05-20). https://www.w3.org/TR/ttml-imsc1.2/ (W3C Recommendation, 2020-08-04).
2. **Covers**: WebVTT is the caption format the HTML `<track>` element plays, so it fits our React viewer directly. IMSC 1.2 is the TTML text and image profile used for subtitle delivery worldwide, including Japanese features such as ruby and slanted text. **Informs**: captions for programs, CMs and emergency bulletins on the viewer's TV.
3. **Form**: HTML, English.
4. **Licence / cost**: free; W3C document licence (copying with attribution is allowed for documents; summarise anyway).
5. **Version / date**: as above.
6. **Use**: steering file `captions.md`: WebVTT for the browser, mention IMSC/TTML and ARIB STD-B36/B37 as the broadcast-side formats, and the JBA rule of no caption text in the first and last second of a CM.
7. **Caveats**: WebVTT is still not a full Recommendation, but all browsers support it.
8. **Fit: Medium.**

### 25. SCTE 35 (Digital Program Insertion Cueing Message) and SCTE 104
1. **Publisher / proof**: SCTE. Catalogue pages on account.scte.org for SCTE 35-1 (legacy splice-based and time-based signalling) and SCTE 35-2 (event-based signalling) were found by search. A PDF named `ANSI-SCTE_35-1_2023r2.pdf` is on account.scte.org. SCTE pages say all SCTE standards are free to download (https://www.scte.org/resources/standards/). **All automated fetches returned 403**, so page content is from search results only.
2. **Covers**: the in-stream cue that marks where an ad break starts and how long it lasts, plus program boundaries and blackouts. SCTE 104 is the automation-to-encoder message that makes those cues. SCTE 35 is now split into part 1 and part 2. **Informs**: master control (CM break signalling), OTT ad insertion, and the as-run (segmentation events).
3. **Form**: PDF, English.
4. **Licence / cost**: free (per SCTE). The documents also say SCTE does not allow resale or commercialisation.
5. **Version / date**: 35-1 2023r2 according to the file name (UNVERIFIED). SCTE 104 version UNVERIFIED.
6. **Use**: the `aws-media-services` skill already explains SCTE-35 in AWS terms. Add two glossary lines and a link.
7. **Caveats**: could not be opened with tools. A human should download it in a browser if needed.
8. **Fit: Medium.**

### 26. IAB Tech Lab VAST 4.4 and VMAP
1. **Publisher / proof**: IAB Tech Lab. https://iabtechlab.com/standards/vast/ and the consolidated GitHub repo page https://interactiveadvertisingbureau.github.io/VAST/
2. **Covers**: VAST is the XML an ad server returns to a player or SSAI stitcher (creative files, tracking, Universal Ad ID). VMAP describes where ad breaks sit in content. VAST 4.4 and its XSD were published 2026-07-17, and the repos were merged on 2026-12-17. 4.4.1 is a schema-only candidate. VAST 4.3 has no separate XSD, so use the 4.2 XSD. **Informs**: if CMs are ever served to OTT viewers like real SSAI. It is not needed for linear 編成.
3. **Form**: Markdown + XSD on GitHub, older PDFs, English.
4. **Licence / cost**: free. **Licence conflict**: the GitHub page says CC BY 3.0, but the VAST 4.3 PDF on iabtechlab.com says CC BY-NC-ND. Summarise only, with attribution.
5. **Version / date**: VAST 4.4, 2026-07-17.
6. **Use**: glossary entry and a note in `cm-delivery.md`.
7. **Caveats**: digital-ad world, not TV traffic.
8. **Fit: Medium** (low for current scope).

### 27. AMWA NMOS IS-04 / IS-05
1. **Publisher / proof**: AMWA. https://specs.amwa.tv/nmos/ ; https://github.com/AMWA-TV/is-04 (LICENSE on branch `v1.3.x` is Apache-2.0).
2. **Covers**: discovery and registration (IS-04) and connection management (IS-05) of devices in ST 2110 IP facilities. **Informs**: the infrastructure floor (story only).
3. **Form**: Markdown + RAML/JSON schemas, English.
4. **Licence / cost**: Apache-2.0, free.
5. **Version / date**: IS-04 v1.3.x branch. Latest release tag not confirmed (GitHub API rate limit).
6. **Use**: glossary only.
7. **Caveats**: facility plumbing that a web app does not need.
8. **Fit: Low.**

### 28. FCC 47 CFR Part 11 (EAS) and FEMA IPAWS / CAP
1. **Publisher / proof**: eCFR: https://www.ecfr.gov/current/title-47/chapter-I/subchapter-A/part-11 (direct fetch was redirected to a bot check; section text seen through ecfr.gov search results). FEMA IPAWS-OPEN: https://www.fema.gov/emergency-managers/practitioners/integrated-public-alert-warning-system/technology-developers/ipaws-open
2. **Covers**: US stations must relay national EAS messages with header codes, Attention Signal, audio and End-of-Message. §11.45 forbids sending EAS codes or the Attention Signal, **or a simulation of them**, outside a real emergency or authorised test. IPAWS takes alerts in CAP 1.2 (an OASIS standard) with an IPAWS profile and sends them to broadcasters and phones. **Informs**: emergency alert. CAP is a clean model for our bulletin object (sender, urgency, severity, certainty, area, expiry).
3. **Form**: HTML / PDF, English.
4. **Licence / cost**: US federal works, public domain.
5. **Version / date**: eCFR current (snapshots dated 2026-11-03).
6. **Use**: a paragraph in `emergency-alert.md`: borrow CAP field names for our bulletin model, and never reproduce real alert tones (EAS Attention Signal, Japan's 緊急地震速報 chime) in the drill. That is illegal in the US and confusing anywhere.
7. **Caveats**: US law, but the safety lesson carries over.
8. **Fit: Low** as a source, **Medium** for the safety rule.

### 29. Ad-ID
1. **Publisher / proof**: Ad-ID LLC (joint venture of the 4A's and ANA). Support article: https://support.ad-id.org/support/solutions/articles/43000540378-components-of-an-ad-id-code
2. **Covers**: the US commercial identifier: a 4-character company prefix plus 7 characters (11 total), with a 12th character H for HD. It plays the same role as Japan's 10桁CMコード. **Informs**: CM identity (comparison).
3. **Form**: HTML, English.
4. **Licence / cost**: free to read. Real codes are paid.
5. **Version / date**: support article 2025-01.
6. **Use**: one line in the glossary.
7. **Caveats**: not used in Japan.
8. **Fit: Low.**

### 30. DVB specifications
1. **Publisher / proof**: DVB Project, https://dvb.org/specifications/ (page fetched but content not extracted).
2. **Covers**: European broadcast transmission, signalling and subtitling standards.
3. **Form**: PDF, English.
4. **Licence / cost**: **UNVERIFIED**.
5. **Version / date**: UNVERIFIED.
6. **Use**: none.
7. **Caveats**: Japan uses ISDB (ARIB), not DVB.
8. **Fit: Low.**

---

## Vendor skills and MCP servers

### 31. Mux MCP server
1. **Publisher / proof**: Mux. https://www.mux.com/docs/integrations/mcp-server (remote at `https://mcp.mux.com`, or `@mux/mcp` locally). Mux also has an agent plugin with skills: https://github.com/muxinc/mux-agent-plugin
2. **Covers**: two "Code Mode" tools (`search_docs`, `execute`) that run TypeScript against the Mux SDK: assets, live streams, captions, Mux Data. **Informs**: nothing in our AWS stack.
3. **Form**: MCP, English.
4. **Licence / cost**: needs a Mux account. Mux warns that destructive operations get no special treatment and recommends read-only tokens.
5. **Version / date**: docs read 2026-12-28.
6. **Use**: none.
7. **Caveats**: another vendor's platform.
8. **Fit: Low.**

### 32. Bitmovin MCP server
1. **Publisher / proof**: Bitmovin. https://developer.bitmovin.com/platform/docs/mcp-documentation (updated 2026-11-02, remote at `https://mcp.bitmovin.com`). Bitmovin also publishes `llms.txt` at https://developer.bitmovin.com/llms.txt
2. **Covers**: playback analytics, encoding status, player, Stream Lab tests, support tickets.
3. **Form**: MCP, English.
4. **Licence / cost**: needs a Bitmovin account.
5. **Version / date**: 2026-11-02.
6. **Use**: none.
7. **Caveats**: vendor platform.
8. **Fit: Low.**

### 33. Brightcove MCP server
1. **Publisher / proof**: Brightcove. https://apis.support.brightcove.com/general/brightcove-mcp-server.html (remote at `https://mcp.brightcove.com/mcp`, OAuth).
2. **Covers**: CMS, ingest with captions, players, live, analytics, delivery rules, and **"Cloud Playout and SSAI" tools for channels, schedules and server-side ad insertion**. Destructive tools ask for confirmation.
3. **Form**: MCP, English.
4. **Licence / cost**: needs a Brightcove account with MCP enabled.
5. **Version / date**: read 2026-12-28.
6. **Use**: none. Possibly study its tool names as an example of how a vendor models channel schedules.
7. **Caveats**: vendor platform.
8. **Fit: Low.**

### 34. Imagine Communications and Telestream (announced MCP work)
1. **Publisher / proof**: Imagine press page https://imaginecommunications.com/insights-and-resources/imagine-to-showcase-ai-and-mcp-strategy-at-ibc2026/ returned 403; the search snippet describes AI and an MCP strategy shown at IBC2026. Telestream: a press release (digitaljournal.com and sportsvideo.org, 2026-09) says Vantage is gaining MCP support for agents.
2. **Covers**: playout and ad-tech (Imagine), media processing (Telestream).
3. **Form**: no public MCP documentation found.
4. **Licence / cost**: commercial products.
5. **Version / date**: 2026-09 announcements.
6. **Use**: none.
7. **Caveats**: **UNVERIFIED**; announcements only.
8. **Fit: Low.**

### 35. Grass Valley, Harmonic, Avid, Vizrt
No official MCP server or agent skill was found in searches on 2026-12-28. Treat as **none exist (UNVERIFIED negative)**.

---

## Glossary (our own words)

| Japanese | English | Meaning |
|---|---|---|
| 編成 | Programming / scheduling | Deciding which program airs in which time slot, and where the CM breaks go. |
| 番組表 | Program schedule / EPG | The published timetable viewers see. |
| 運行 / CM運行 | Traffic | Placing ordered CMs into breaks, tracking orders, and preparing the playlist for master control. |
| 素材割付 | Spot allocation | Telling the station which CM material (by code) plays in which ordered slot. |
| 枠 / CM枠 | Avail / break slot | A time slot inside or between programs that can hold CMs. |
| タイムCM / スポットCM | Sponsored (time) CM / spot CM | Time CMs belong to a program's sponsors. Spot CMs are sold separately for station breaks. |
| 10桁CMコード | 10-digit CM code | Unique ID for one CM version: 4-character advertiser code plus 6-character material code. |
| 素材搬入 / オンライン送稿 | Material delivery / online delivery | Getting the finished CM file and metadata to the station by the deadline. |
| 搬入基準 | Delivery specification | Rules a delivered CM must follow: leader, silence, metadata, file name. |
| 納品検査 / QC | Delivery QC | Station checks of a received file (format, duration, loudness) before it can air. |
| マスター（主調整室） | Master control room (MCR) | Where the final channel output is assembled and sent out, following the playlist. |
| 送出 / プレイアウト | Playout | Playing programs and CMs to air at the exact scheduled time. |
| APS（自動番組送出装置） | Playout automation | System that runs the playlist frame-accurately. The term was seen in industry use but not checked in this research (UNVERIFIED). |
| プレイリスト / 運行表 | Playlist / running order | Second-by-second list of events that master control plays. |
| 放送確認書 | Proof of broadcast / affidavit | Station's statement to the advertiser that each CM aired as ordered, keyed by CM code. |
| 放送実績 / アズラン | As-run log | Automatic record of what actually aired and when, including discrepancies. |
| 差し替え | Replacement / make-good | Swapping material or re-airing a CM that failed or was pre-empted. |
| 緊急警報放送 (EWS) | Emergency warning broadcast | Special broadcast with a signal that can wake receivers, used for tsunami warnings and similar. |
| 緊急地震速報 | Earthquake early warning | JMA warning shown on air within seconds, often as a chime and caption. |
| 速報テロップ / L字 | News flash crawl / L-shaped screen | On-screen text or squeezed picture used to show breaking news without stopping the program. |
| Lアラート | L-Alert | National platform that sends local-government disaster information to media at once. |
| ラウドネス (LKFS / LUFS) | Loudness | Average perceived loudness of a whole program. Japan targets -24 LKFS. |
| トゥルーピーク | True peak | Highest real signal level, including peaks between samples. Kept below a ceiling. |
| 字幕放送 | Closed captions | Optional on-screen text of speech and sounds for viewers who need it. |
| SCTE-35 キュー | SCTE-35 cue | In-stream marker telling downstream systems an ad break or program boundary is coming. |

---

## Recommended set (max 6)

1. **`aws-media-services` skill (item 1) → skill.** Install into `.kiro/skills/aws-media-services/` with `aws agent-toolkit add-skill`, or load it through the AWS MCP Server. It covers playout, SCTE-35, captions and resilience in AWS terms. Confirm its licence before committing the files to Git; if unclear, install per user and do not commit.
2. **CM delivery (items 7, 9) → steering file `cm-delivery.md` + reference links.** Our own summary of the 10桁CMコード rules, leader and silence timing, `CM_<code>` file naming and metadata fields, using fictional advertiser codes. Link the JBA PDFs and XSD; do not copy them into the repo.
3. **Programming, traffic and as-run (items 17, 4, 15) → steering file `programming-traffic-asrun.md`.** Our own data-flow model: schedule → traffic (spot allocation) → playlist → as-run → discrepancy → 放送確認書, mapped to BXF concepts and to MediaTailor channel-assembly terms (program, ad break offset, slate).
4. **Loudness (items 8, 10, 20, 19) → steering file `loudness.md`.** One table: Japan T032 / ARIB TR-B32 (-24 LKFS), the BS.1770-6 algorithm, EBU R128 (-23 LUFS) for comparison. Rule: store loudness as metadata and check it, and never claim real compliance for generated audio.
5. **Emergency alert (items 12, 13, 14, 28) → steering file `emergency-alert.md`.** Why bulletins outrank everything (放送法 Art. 108), the real feed chain (L-Alert now run by 総務省, J-Alert, EWS), a CAP-shaped bulletin model, and safety rules: label drills clearly, never imitate real alert tones or chimes, AWS Health stays the only trigger.
6. **Captions (item 24) → steering file `captions.md`.** WebVTT in the viewer, IMSC/TTML and ARIB STD-B36/B37 named as the broadcast-side formats, and the JBA rule of no caption text in the first and last second of a CM.

## Avoid

- **Vendor MCP servers (Mux, Bitmovin, Brightcove; Imagine and Telestream unverified):** they need paid accounts on platforms we do not use, and some expose destructive tools. They add risk without adding domain knowledge.
- **Paid Japanese ARIB editions:** non-members must buy them, and ARIB forbids reproduction. Use the free JBA documents and ARIB English translations instead.
- **Third-party mirrors of standards** (for example the catv-connect.com copy of the CM 搬入基準, or SCTE PDFs on syftec.com): not authoritative, may be outdated, and re-hosting may break the publisher's terms. Always link the publisher's copy.
- **Building to ST 2110, NMOS, IMF, ATSC 3.0 AEA or DVB:** these are facility or transmission-layer standards. They do not apply to a browser simulation and would pull the factory into over-engineering.
- **Copying spec text into steering files** (VAST has conflicting licence statements, SMPTE and ARIB are all rights reserved, JBA has no licence). Paraphrase and link.
- **Real identifiers and real alert signals:** do not use real advertiser prefixes (10桁CMコード, Ad-ID) or reproduce EAS tones or the 緊急地震速報 chime. US rules (47 CFR §11.45) ban simulated EAS signals, and fake-but-real-looking alerts could alarm viewers.
- **Archived aws-samples** (`video-playout-on-aws`, old MediaLive workshops): unmaintained.

## Open items

- `aws-media-services` licence: not shown in the public repo listing. Check before committing its files.
- JAAA 放送確認書 pages: re-check after 2027-01-05 (site maintenance).
- SCTE 35-1/35-2 and SCTE 104 versions: blocked to tools (403). Confirm in a browser.
- JBA T032-2020 rule page and the JBA reference audio page: not fetched.
