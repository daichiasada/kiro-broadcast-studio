# Educational content capabilities: skills, MCP servers and references

Research date: 2026-12-28. Scope: sources that can help Kiro CLI agents design lessons and quizzes, write learning objectives, explain IT concepts to beginners in plain language, make content accessible, and keep AWS/Kiro facts current. Nothing was installed. Every claim below comes from a page, repo, or package registry fetched on the research date; anything not confirmed is marked **UNVERIFIED**. All source text is paraphrased.

Kiro CLI plug-in points used below (from [kiro.dev/docs/skills](https://kiro.dev/docs/skills.md), [kiro.dev/docs/mcp/configuration](https://kiro.dev/docs/mcp/configuration.md), [kiro.dev/docs/powers](https://kiro.dev/docs/powers.md)):

- **Skill**: folder with `SKILL.md` in `.kiro/skills/<name>/` (workspace) or `~/.kiro/skills/`. Custom agents load skills only when listed in `resources`, e.g. `"skill://.kiro/skills/*/SKILL.md"`.
- **Steering**: Markdown in `.kiro/steering/*.md` (modes: always, auto, fileMatch, manual).
- **MCP server**: `.kiro/settings/mcp.json` (workspace) or `~/.kiro/settings/mcp.json`, or the `mcpServers` field of an agent JSON (highest priority). Local servers use `command`/`args`/`env`; remote servers use `url` (plus `headers` or `oauth`). Secrets use `${VAR}`. The CLI does not read `.env` files, so export variables before starting `kiro-cli`.
- **Power**: Agent Plugins bundle (`plugin.json`, `skills/`, `mcp.json`). Supported in Kiro CLI v3.

## Summary table

| # | Name | Publisher | Type | License / cost | Fit |
|---|------|-----------|------|----------------|-----|
| 1 | AWS MCP Server (Agent Toolkit for AWS) | AWS | Remote MCP (via stdio proxy or OAuth) | Free service; proxy Apache-2.0 | **High** |
| 2 | Agent Toolkit for AWS skills / `aws-core` power | AWS | Skills + Power | Free; repo license UNVERIFIED | Medium |
| 3 | AWS Knowledge MCP Server | AWS (awslabs) | Remote MCP, no auth | Free, rate-limited | Medium (fallback) |
| 4 | AWS Documentation MCP Server | AWS (awslabs) | Local stdio MCP (uvx) | Apache-2.0, free | Medium |
| 5 | Kiro docs `llms.txt` / `llms-full.txt` / `.md` twins | Kiro (Amazon) | Docs (Markdown) | Free to read; content license UNVERIFIED | **High** |
| 6 | Kiro Powers repo (`kirodotdev/powers`) | Kiro (Amazon) | Powers | No license file (default all rights reserved) | Low |
| 7 | AWS Certified Cloud Practitioner (CLF-C02) exam guide | AWS T&C | Doc (HTML/MD/PDF) | CC BY-SA 4.0 (docs.aws.amazon.com) | **High** |
| 8 | AWS Certified AI Practitioner (AIF-C01) exam guide | AWS T&C | Doc (HTML/MD/PDF) | CC BY-SA 4.0 | **High** |
| 9 | AWS Well-Architected Framework | AWS | Doc | CC BY-SA 4.0 | Medium |
| 10 | AWS Skill Builder / AWS Educate | AWS T&C | Learning sites | Free tier + paid; site terms personal use only | Medium (link targets) |
| 11 | Google developer documentation style guide | Google | Doc (HTML) | CC BY 4.0 | **High** |
| 12 | Google Technical Writing courses (incl. accessibility) | Google | Course (HTML, `.md.txt`) | CC BY 4.0 | **High** |
| 13 | Microsoft Writing Style Guide | Microsoft | Doc (HTML) | All rights reserved | Medium (reference only) |
| 14 | Microsoft Learn MCP Server | Microsoft | Remote MCP, no auth | Free; repo CC-BY-4.0 | Low |
| 15 | WCAG 2.2 | W3C | Standard (HTML) | W3C Document License | **High** |
| 16 | W3C WAI media/captions + cognitive (COGA) guidance | W3C WAI | Doc (HTML) | W3C Document License | **High** |
| 17 | Plain language guides (digital.gov / PlainLanguage.gov archive) | US GSA | Doc (HTML, GitHub MD) | Public domain / CC0 | **High** |
| 18 | CAST UDL Guidelines 3.0 | CAST | Doc (HTML/PDF) | UNVERIFIED (cite CAST) | Medium |
| 19 | Bloom's Taxonomy teaching guide | Vanderbilt Center for Teaching | Doc | CC BY-NC (guide); graphic CC BY 2.0 | Medium |
| 20 | Writing good multiple-choice test questions | Vanderbilt CFT (C. Brame) | Doc | CC BY-NC 4.0 | **High** (paraphrase only) |
| 21 | Anthropic `skill-creator` skill | Anthropic | Skill | Apache-2.0 | Medium |
| 22 | Anthropic `discernment-nudge` skill | Anthropic | Skill | Apache-2.0 | Medium |
| 23 | Anthropic `doc-coauthoring` skill | Anthropic | Skill | UNVERIFIED (no LICENSE.txt in folder) | Medium |
| 24 | Anthropic `academy-guide` skill | Anthropic | Skill | Apache-2.0 | Low |
| 25 | UNESCO GenAI guidance + AI competency frameworks | UNESCO | Doc (PDF) | CC BY-SA 3.0 IGO (frameworks) | Medium |
| 26 | OECD / EC AI Literacy (AILit) Framework | OECD + European Commission | Doc (PDF/HTML) | UNVERIFIED | Medium |
| 27 | OpenStax Introduction to Computer Science | OpenStax (Rice Univ.) | Open textbook | CC BY-NC-SA 4.0 (not CC BY) | Low |
| 28 | MDN MCP server | Mozilla | Remote MCP (experimental) | Free; code MPL-2.0 | Low |
| 29 | Khan Academy / Khanmigo | Khan Academy | Courses / AI tutor | CC BY-NC-SA (KA content); ToS non-commercial | Low (avoid) |
| 30 | Hugging Face Learn courses | Hugging Face | Courses | Apache-2.0 (course repo) | Low |
| 31 | DeepLearning.AI courses | DeepLearning.AI | Courses | UNVERIFIED | Low |
| 32 | Canvas / Moodle MCP servers | Third parties | MCP | Various | Avoid (not official) |

---

## Candidates

### 1. AWS MCP Server (Agent Toolkit for AWS)
1. **Publisher / proof**: AWS. Documented in the AWS user guide at [docs.aws.amazon.com/agent-toolkit](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/llms.txt). GA announced on the [AWS News Blog](https://aws.amazon.com/blogs/aws/the-aws-mcp-server-is-now-generally-available/).
2. **What it does**: A managed MCP server. Its knowledge tools are `aws___search_documentation` and `aws___read_documentation`; the docs say these need no credentials. Search covers AWS docs, API references, What's New posts, blogs, and AWS skills. `aws___retrieve_skill` loads AWS-written skills. It also has authenticated tools that call AWS APIs and run scripts.
3. **Form**: Remote MCP at `https://aws-mcp.us-east-1.api.aws/mcp`, reached through a local stdio proxy that signs requests with SigV4, or directly over OAuth 2.1.
4. **License / cost**: The guide says the toolkit has no additional charge; you pay only for AWS resources you use. Proxy packages `mcp-proxy-for-aws` and `mcp-proxy-for-aws-cli` are Apache-2.0 on PyPI. Content it returns from docs.aws.amazon.com is CC BY-SA 4.0 (see item 7).
5. **Last update**: The doc history's newest entry is 2026-09-30 (six more Regions). Proxy v2.0.3 was uploaded to PyPI on 2026-12-23.
6. **Kiro CLI**: From the AWS guide (`~/.kiro/settings/mcp.json` or `.kiro/settings/mcp.json`):
   ```json
   { "mcpServers": { "aws-mcp": {
       "command": "uvx", "timeout": 100000, "transport": "stdio",
       "args": ["mcp-proxy-for-aws-cli@latest", "https://aws-mcp.us-east-1.api.aws/mcp",
                "--metadata", "AWS_REGION=us-west-2", "--skip-auth"] } } }
   ```
   `--skip-auth` is documented. With it and no credentials, only docs search and skills work, which is enough for fact-checking. Alternative: `kiro-cli mcp add --name aws-mcp --url https://aws-mcp.us-east-1.api.aws/mcp` (OAuth). The Kiro `aws-mcp` power uses the `mcp-proxy-for-aws@latest` package name instead. Both names exist on PyPI at the same version.
7. **Safety / data**: When credentials are present, agents can run real AWS API calls under your IAM identity. For a content factory, run with no credentials or with a read-only IAM role, and disable API tools with `disabledTools`. Calls are logged in CloudTrail. The visualization tool sends data to Amazon Bedrock. AWS recommends removing `aws-knowledge-mcp-server` and `aws-api-mcp-server` when you adopt this server, to avoid tool conflicts.
8. **Fit: High.** It is the official way to check AWS facts at runtime, including Amplify, Bedrock, and AWS Health docs and What's New posts. It directly supports keeping talk programs and CMs current.

### 2. Agent Toolkit for AWS skills / `aws-core` power
1. **Publisher / proof**: AWS, GitHub org `aws`: [github.com/aws/agent-toolkit-for-aws](https://github.com/aws/agent-toolkit-for-aws).
2. **What it does**: Plugins and skills for AWS work, such as service selection, CDK, serverless, and observability (`aws-core`), plus Bedrock/AgentCore agents (`aws-agents`). None of them teach or design lessons.
3. **Form**: Skills (SKILL.md plus references) and a Kiro power.
4. **License / cost**: Free. Repo license UNVERIFIED (the GitHub API was rate-limited during this research).
5. **Last update**: UNVERIFIED for the repo. The Agent Toolkit went GA on 2026-04-30 per the doc history.
6. **Kiro CLI**: `npx skills add aws/agent-toolkit-for-aws/skills`, or `aws agent-toolkit add-skill ... --agent kiro` (installs globally into `~/.kiro`). Or install the `aws-core` power.
7. **Safety**: Some skills drive deployments. Install only the skills you need, workspace-scoped where possible.
8. **Fit: Medium.** The skills are accurate sources for explaining AWS to the infrastructure/ops floor, but they are not about teaching. Item 1 can already fetch them on demand.

### 3. AWS Knowledge MCP Server
1. **Publisher / proof**: AWS Labs, [awslabs/mcp README](https://github.com/awslabs/mcp/tree/main/src/aws-knowledge-mcp-server).
2. **What it does**: Remote tools to search and read AWS docs, What's New posts, blogs, Well-Architected, and Amplify docs, plus Regional availability and `retrieve_skill`.
3. **Form**: Remote MCP, `https://knowledge-mcp.global.api.aws` (Streamable HTTP).
4. **License / cost**: Free, no authentication, rate-limited. The awslabs repo is Apache-2.0.
5. **Last update**: Last README commit 2026-09-12. Marked GA.
6. **Kiro CLI**: `{"mcpServers":{"aws-knowledge-mcp-server":{"url":"https://knowledge-mcp.global.api.aws","type":"http"}}}`
7. **Safety**: Read-only. The README says telemetry is not used for model training. The AWS MCP Server guide now recommends switching to item 1.
8. **Fit: Medium.** It is the easiest credential-free option, but AWS is moving users off it. Keep it only as a fallback.

### 4. AWS Documentation MCP Server
1. **Publisher / proof**: AWS Labs, [PyPI `awslabs.aws-documentation-mcp-server`](https://pypi.org/project/awslabs.aws-documentation-mcp-server/), source [awslabs/mcp](https://github.com/awslabs/mcp).
2. **What it does**: Tools to read a docs page as Markdown, search the docs, read page sections, search large tables, and get related-page recommendations.
3. **Form**: Local stdio, run with `uvx`.
4. **License / cost**: Apache-2.0, free.
5. **Last update**: v1.2.8 uploaded 2026-11-30.
6. **Kiro CLI**: `{"mcpServers":{"awslabs.aws-documentation-mcp-server":{"command":"uvx","args":["awslabs.aws-documentation-mcp-server@latest"],"env":{"FASTMCP_LOG_LEVEL":"ERROR","AWS_DOCUMENTATION_PARTITION":"aws"}}}}`
7. **Safety**: Read-only and runs locally. `@latest` pulls new code on every start, so pin a version for reproducible factory runs.
8. **Fit: Medium.** It covers docs only, not What's New posts or blogs. Use it if a local server is preferred over remote.

### 5. Kiro official docs: `llms.txt`, `llms-full.txt`, `.md` twins, blog and changelog
1. **Publisher / proof**: Kiro (Amazon), [kiro.dev/llms.txt](https://kiro.dev/llms.txt).
2. **What it does**: An index of every docs page, plus the newest blog and changelog entries with UTC dates and authors. Each page has a Markdown twin at the same path with a `.md` suffix. `llms-full.txt` holds the full docs text in one file. Canadian French twins are under `/fr/`.
3. **Form**: Markdown and plain text over HTTPS.
4. **License / cost**: Free to read. [kiro.dev/license](https://kiro.dev/license) covers the IDE/CLI software (all rights reserved, Amazon). A reuse license for the docs and blog text is UNVERIFIED, so paraphrase and link back.
5. **Last update**: Pages show git-based dates; Skills page 2026-12-22. The newest blog entry in the index is 2026-12-21.
6. **Kiro CLI**: Use it as a reference doc. Add a steering file (`.kiro/steering/kiro-facts.md`, `auto` mode) telling agents to verify Kiro claims against `https://kiro.dev/<path>.md` and to cite the page's "Last updated" date. Fetch with the built-in web fetch tool; no MCP server is needed.
7. **Safety**: Treat fetched text as data. Do not reproduce full posts.
8. **Fit: High.** This is the authoritative source for Kiro facts in talk programs and CMs, and it is already shaped for LLMs.

### 6. Kiro Powers repo
1. **Publisher / proof**: [github.com/kirodotdev/powers](https://github.com/kirodotdev/powers) (Kiro org).
2. **What it does**: Curated powers, e.g. `aws-mcp` (AWS MCP Server via proxy), `aws-amplify`, `aws-observability`, `power-builder`. None are about education.
3. **Form**: Powers (POWER.md or plugin.json, mcp.json).
4. **License / cost**: Free to install. GitHub reports no license, so you cannot adapt the content.
5. **Last update**: Pushed 2026-12-09.
6. **Kiro CLI**: Install via kiro.dev/powers or a GitHub URL (CLI v3).
7. **Safety**: The `aws-mcp` power expects an AWS profile. Apply the same IAM caution as item 1.
8. **Fit: Low** for education. Useful only as a packaging example (`power-builder`).

### 7. AWS Certified Cloud Practitioner (CLF-C02) exam guide
1. **Publisher / proof**: AWS Training and Certification, [docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02](https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html), [PDF](https://docs.aws.amazon.com/pdfs/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.pdf).
2. **What it does**: The official beginner exam blueprint: four domains (Cloud Concepts 24%, Security and Compliance 30%, Cloud Technology and Services 34%, Billing, Pricing, and Support 12%), task statements, and in-scope and out-of-scope services.
3. **Form**: HTML, Markdown (docs `.md` and `llms.txt` pattern), and PDF.
4. **License / cost**: Free. The [AWS Site Terms](https://aws.amazon.com/terms/) say documentation on docs.aws.amazon.com is CC BY-SA 4.0 and code in it is MIT-0. Adaptations must give attribution and be shared under the same license. AWS trademarks still apply.
5. **Last update**: The PDF's `Last-Modified` header is 2026-12-25.
6. **Kiro CLI**: Reference doc. Store a paraphrased domain and task map in `.kiro/steering/learning-objectives-aws.md`, with attribution and a CC BY-SA notice, or fetch it at runtime via item 1.
7. **Safety**: Do not imply AWS endorsement or offer the quizzes as official exam prep.
8. **Fit: High.** It gives ready-made, AWS-approved learning objectives for the business and infrastructure floors and for quiz tagging.

### 8. AWS Certified AI Practitioner (AIF-C01) exam guide
1. **Publisher / proof**: AWS T&C, [docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01](https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.md) (has its own `llms.txt` and `full.md`).
2. **What it does**: The official foundational blueprint for AI/ML and generative AI on AWS. Domain 1 (fundamentals of AI and ML) is 20% of the scored content. It maps to the Bedrock topics the station covers.
3. **Form**: HTML, Markdown, PDF.
4. **License / cost**: CC BY-SA 4.0 (docs.aws.amazon.com). Free.
5. **Last update**: UNVERIFIED exact date. The search index shows a 2026 PDF build.
6. **Kiro CLI**: Same as item 7.
7. **Safety**: Same as item 7.
8. **Fit: High.** Use it for Bedrock and Kiro-related lessons.

### 9. AWS Well-Architected Framework
1. **Publisher / proof**: AWS, [docs.aws.amazon.com/wellarchitected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html).
2. **What it does**: Six pillars of cloud design best practice, a natural spine for the infrastructure/ops floor.
3. **Form**: HTML and PDF. Also searchable through items 1 and 3.
4. **License / cost**: CC BY-SA 4.0, free.
5. **Last update**: UNVERIFIED.
6. **Kiro CLI**: Fetch at runtime through the MCP server; no separate setup.
7. **Safety**: None beyond attribution.
8. **Fit: Medium.** It is accurate but written for practitioners, so it needs plain-language rewriting for beginners.

### 10. AWS Skill Builder and AWS Educate
1. **Publisher / proof**: AWS T&C, [skillbuilder.aws](https://skillbuilder.aws/), [AWS Educate](https://aws.amazon.com/education/awseducate/), [Training FAQ](https://aws.amazon.com/training/faqs/).
2. **What it does**: Skill Builder: AWS says it offers 900+ free self-paced courses, with paid Individual and Team subscriptions for labs and practice exams. AWS Educate: free learning paths open from age 13 with only an email address.
3. **Form**: Websites. No public API or MCP server was found (UNVERIFIED).
4. **License / cost**: Free tiers plus paid subscriptions. The AWS Site Terms grant only personal, non-derivative use of AWS Site content outside docs.aws.amazon.com. Do not copy course content.
5. **Last update**: Pages live as of 2026-12. Course-level dates UNVERIFIED.
6. **Kiro CLI**: Keep a curated list of "learn more" links in a steering file. No integration.
7. **Safety**: Check links regularly for rot.
8. **Fit: Medium.** These are the right next-step links after each program, but not a content source.

### 11. Google developer documentation style guide
1. **Publisher / proof**: Google, [developers.google.com/style](https://developers.google.com/style).
2. **What it does**: Style and terminology rules for technical writing: voice, inclusive language, accessible writing, word list, and formatting.
3. **Form**: HTML.
4. **License / cost**: The page footer says content is CC BY 4.0 (code samples Apache 2.0). You may adapt it with attribution. Free.
5. **Last update**: 2026-10-09.
6. **Kiro CLI**: Steering file `.kiro/steering/writing-style.md` (always on for content agents), containing a short paraphrased rule set with attribution to Google.
7. **Safety**: None.
8. **Fit: High.** Its open license makes it the best base for a house style, and its rules suit beginner IT explanations.

### 12. Google Technical Writing courses
1. **Publisher / proof**: Google, [developers.google.com/tech-writing](https://developers.google.com/tech-writing). Courses: Technical Writing One and Two, Tech Writing for Accessibility, and Writing Helpful Error Messages. Facilitator guides are included.
2. **What it does**: Short lessons on clear sentences, lists, audience, and accessible writing.
3. **Form**: HTML, plus Markdown-like `.md.txt` twins linked from the index.
4. **License / cost**: CC BY 4.0, free.
5. **Last update**: Technical Writing One 2025-03-28; accessibility course 2025-03-31.
6. **Kiro CLI**: Turn it into a skill `.kiro/skills/plain-tech-explainer/` with a checklist and an attributed `references/` file.
7. **Safety**: None.
8. **Fit: High.** It is directly about explaining technical ideas to non-experts.

### 13. Microsoft Writing Style Guide
1. **Publisher / proof**: Microsoft, [learn.microsoft.com/style-guide](https://learn.microsoft.com/en-us/style-guide/welcome/).
2. **What it does**: Voice, bias-free communication, global English, and terminology for tech writing.
3. **Form**: HTML.
4. **License / cost**: The page states all rights reserved. Free to read only.
5. **Last update**: 2026-10-15.
6. **Kiro CLI**: Link only, as a secondary check. Do not copy text into steering.
7. **Safety**: Copyright. Paraphrase general principles only.
8. **Fit: Medium.** The content is good, but the license blocks adaptation. Google (item 11) covers the same ground under CC BY.

### 14. Microsoft Learn MCP Server
1. **Publisher / proof**: Microsoft, [github.com/MicrosoftDocs/mcp](https://github.com/MicrosoftDocs/mcp).
2. **What it does**: Search and fetch for Microsoft documentation and code samples.
3. **Form**: Remote MCP `https://learn.microsoft.com/api/mcp`, no auth.
4. **License / cost**: Free. Repo CC-BY-4.0.
5. **Last update**: Repo pushed 2026-12-23.
6. **Kiro CLI**: `{"mcpServers":{"microsoft-learn":{"url":"https://learn.microsoft.com/api/mcp"}}}`
7. **Safety**: Read-only, first-party docs.
8. **Fit: Low.** It covers Microsoft and Azure only, not AWS or Kiro. It does not provide the Microsoft Learn training content as lesson templates.

### 15. WCAG 2.2
1. **Publisher / proof**: W3C, [w3.org/TR/WCAG22](https://www.w3.org/TR/WCAG22/).
2. **What it does**: Testable accessibility success criteria, e.g. captions (1.2.2, 1.2.4), contrast, pause/stop/hide for animation (2.2.2), three flashes (2.3.1), and reading level (3.1.5).
3. **Form**: HTML standard.
4. **License / cost**: Free. The [W3C document license](https://www.w3.org/copyright/document-license/) allows copying with a notice. Link and paraphrase rather than modifying the spec text.
5. **Last update**: W3C Recommendation, 12 December 2024 version.
6. **Kiro CLI**: Steering file `.kiro/steering/accessibility.md` (fileMatch on UI and scene files) with the criteria that apply to animated scenes and CMs, each linked to its criterion.
7. **Safety**: Animated characters and CM effects must respect the flash and motion criteria.
8. **Fit: High.** The app is an animated web app aimed at beginners.

### 16. W3C WAI media (captions) and cognitive accessibility guidance
1. **Publisher / proof**: W3C WAI, [Captions/Subtitles](https://www.w3.org/WAI/media/av/captions/), [Supplemental guidance](https://www.w3.org/WAI/WCAG2/supplemental/), [Making Content Usable (COGA)](https://www.w3.org/TR/coga-usable/).
2. **What it does**: Practical advice for captions, transcripts, and audio description, plus design patterns for people with cognitive and learning disabilities, such as clear words and one idea per sentence.
3. **Form**: HTML.
4. **License / cost**: Free, W3C document license.
5. **Last update**: Captions page 2024-09-17. The cognitive guidance UI was updated in 2022.
6. **Kiro CLI**: Fold it into the same accessibility steering file. It can back a "caption + transcript" requirement for every talk program and CM.
7. **Safety**: None.
8. **Fit: High.** It fits the TV-station format directly.

### 17. Plain language guides (digital.gov and the PlainLanguage.gov archive)
1. **Publisher / proof**: US General Services Administration. [digital.gov/guides/plain-language](https://digital.gov/guides/plain-language) (plainlanguage.gov now redirects there). The original content is archived at [github.com/GSA/plainlanguage.gov](https://github.com/GSA/plainlanguage.gov).
2. **What it does**: Principles for writing for your audience, plain-language writing, content design, and testing whether readers understand.
3. **Form**: HTML. The archive also holds the original Markdown.
4. **License / cost**: US Government work, public domain in the US, with a worldwide CC0 1.0 waiver (from the repo LICENSE.md). You can adapt freely.
5. **Last update**: The archive repo was archived on 2025-09-23. The digital.gov guides are live.
6. **Kiro CLI**: Steering (`plain-language.md`) plus a reviewer skill checklist. The text can be copied verbatim if needed, since it is CC0.
7. **Safety**: None.
8. **Fit: High.** It is the most freely reusable plain-language source.

### 18. CAST Universal Design for Learning (UDL) Guidelines 3.0
1. **Publisher / proof**: CAST, [udlguidelines.cast.org](https://udlguidelines.cast.org/).
2. **What it does**: A framework for multiple means of engagement, representation, and action and expression, aimed at learner agency.
3. **Form**: HTML, plus a downloadable graphic organizer and translations.
4. **License / cost**: Free to read. CAST asks for a citation (CAST, 2024). The reuse license is **UNVERIFIED** (no permissions page found), so treat it as copyrighted and paraphrase.
5. **Last update**: Version 3.0 released 2024-07-30.
6. **Kiro CLI**: Reference doc. A lesson-design skill can include a short paraphrased checklist with a link.
7. **Safety**: Copyright uncertainty. Do not copy the graphic organizer.
8. **Fit: Medium.** It is useful for offering the same lesson as a scene, text, and quiz.

### 19. Bloom's Taxonomy teaching guide (Vanderbilt CFT)
1. **Publisher / proof**: Vanderbilt University Center for Teaching, by P. Armstrong (2010). The original [CFT PDF](https://cft.vanderbilt.edu/wp-content/uploads/sites/59/Blooms-Taxonomy.pdf) and an [archive copy](https://derekbruff.org/vanderbilt-cft-teaching-guides-archive/blooms-taxonomy/) hosted by a former CFT director.
2. **What it does**: Explains the original and revised (Anderson and Krathwohl) levels: remember, understand, apply, analyze, evaluate, create.
3. **Form**: HTML and PDF.
4. **License / cost**: The guide is CC BY-NC. The widely reused Vanderbilt graphic is CC BY 2.0. The taxonomy itself is a published academic framework, and its level names are facts you can use.
5. **Last update**: 2010. The archive copy states it will not be updated.
6. **Kiro CLI**: In the lesson/quiz skill, tag each learning objective and question with a Bloom level, citing the guide. Do not copy the guide's text.
7. **Safety**: NC license. Promotional use may count as commercial, so paraphrase only.
8. **Fit: Medium.** It is the standard vocabulary for objectives. The source is old but stable.

### 20. Writing good multiple-choice test questions (Vanderbilt CFT)
1. **Publisher / proof**: By C. J. Brame (2013), first published by the Vanderbilt CFT. Now hosted on the [author's site](https://sites.google.com/view/cynthia-brame/teaching-guides/writing-good-multiple-choice-test-questions).
2. **What it does**: Item-writing rules: the stem should pose a definite problem; distractors should be plausible and drawn from common errors; avoid "all/none of the above"; keep option length and grammar parallel; write higher-order items using Bloom levels.
3. **Form**: HTML.
4. **License / cost**: CC BY-NC 4.0, free.
5. **Last update**: 2013 (original). The hosting page date is UNVERIFIED.
6. **Kiro CLI**: Paraphrase the rules into a quiz-writing skill checklist (`.kiro/skills/quiz-designer/`) with attribution.
7. **Safety**: NC license, so paraphrase the rules and do not copy text. The hosting is a personal site, though the authorship is clear.
8. **Fit: High.** These are evidence-based rules for the quiz feature.

### 21. Anthropic `skill-creator`
1. **Publisher / proof**: Anthropic, [github.com/anthropics/skills/skills/skill-creator](https://github.com/anthropics/skills/tree/main/skills/skill-creator).
2. **What it does**: Guides creating and editing skills, running evals, and tuning skill descriptions so they trigger reliably.
3. **Form**: Skill (Agent Skills standard, which Kiro supports).
4. **License / cost**: Apache-2.0 (LICENSE.txt in the folder), free.
5. **Last update**: Repo last commit 2026-12-22.
6. **Kiro CLI**: Copy it to `.kiro/skills/skill-creator/`. Some parts assume Claude Code tooling, so review before use.
7. **Safety**: It may run scripts. Review them first.
8. **Fit: Medium.** It helps the factory build the education skills recommended below.

### 22. Anthropic `discernment-nudge`
1. **Publisher / proof**: Anthropic, [skills/discernment-nudge](https://github.com/anthropics/skills/tree/main/skills/discernment-nudge).
2. **What it does**: After a substantive answer, adds 2–3 follow-up questions that help the user check facts, probe the reasoning, and notice missing context. It is based on Anthropic's AI Fluency framework. It deliberately skips purely educational explanations.
3. **Form**: Skill.
4. **License / cost**: Apache-2.0, free.
5. **Last update**: Folder last commit 2026-08-17.
6. **Kiro CLI**: Copy and adapt it into a "critical viewer" segment, e.g. end-of-program questions that prompt viewers to check claims.
7. **Safety**: None.
8. **Fit: Medium.** It is a good pattern for reflective questions and teaching AI literacy, but needs adapting to the broadcast format.

### 23. Anthropic `doc-coauthoring`
1. **Publisher / proof**: Anthropic, [skills/doc-coauthoring](https://github.com/anthropics/skills/tree/main/skills/doc-coauthoring).
2. **What it does**: A three-stage writing workflow: gather context, refine structure, then test the draft with a fresh agent that has no context.
3. **Form**: Skill.
4. **License / cost**: **UNVERIFIED**. The folder has no LICENSE.txt and the repo-level license is null. The README says "many" skills are Apache 2.0.
5. **Last update**: 2025-12-04.
6. **Kiro CLI**: Use it as a pattern. Reimplement the reader-test step yourself rather than copying the skill.
7. **Safety**: License unclear.
8. **Fit: Medium.** The reader-test step works well as a plain-language QA gate run by a Kiro subagent.

### 24. Anthropic `academy-guide`
1. **Publisher / proof**: Anthropic, [skills/academy-guide](https://github.com/anthropics/skills/tree/main/skills/academy-guide).
2. **What it does**: Recommends Claude Academy courses when users ask how to use Claude.
3. **Form**: Skill. Apache-2.0. Last commit 2026-08-18.
4–7. Free. Copying it is easy, but it is Claude-specific.
8. **Fit: Low.** The pattern (recommend only on a strong catalog match, never invent catalog content) is worth reusing for linking to AWS Skill Builder and Kiro docs.

### 25. UNESCO: Guidance for generative AI in education and research; AI competency frameworks
1. **Publisher / proof**: UNESCO, [Guidance (2023)](https://www.unesco.org/en/articles/guidance-generative-ai-education-and-research), [AI competency framework for students (2024)](https://unesdoc.unesco.org/ark:/48223/pf0000391105), [for teachers (2024)](https://unesdoc.unesco.org/ark:/48223/pf0000391104).
2. **What it does**: Human-centred policy guidance (data privacy, an age limit for independent use of GenAI tools) and competency frameworks for AI literacy.
3. **Form**: PDF, in many languages.
4. **License / cost**: The competency frameworks are CC BY-SA 3.0 IGO (stated in the PDFs and on UNESDOC). The license of the 2023 Guidance is UNVERIFIED. Free.
5. **Last update**: Guidance 2023 (page updated January 2026); frameworks 2024.
6. **Kiro CLI**: Reference doc for a "responsible AI in education" steering note.
7. **Safety**: The age guidance matters if the station targets children.
8. **Fit: Medium.** It is policy-level guidance, useful for framing Bedrock and Kiro segments responsibly.

### 26. OECD / European Commission AI Literacy (AILit) Framework
1. **Publisher / proof**: OECD and European Commission, [OECD publication page](https://www.oecd.org/en/publications/empowering-learners-for-the-age-of-ai_65cd27d4-en.html), [EC news](https://education.ec.europa.eu/whats-new/news/new-ai-literacy-framework-helps-schools-prepare-learners-for-the-age-of-artificial-intelligence), [ailiteracyframework.org](https://ailiteracyframework.org/).
2. **What it does**: Competences in four domains (engage with, create with, manage, and shape AI) for primary and secondary learners.
3. **Form**: PDF and HTML.
4. **License / cost**: Free. License **UNVERIFIED** (the OECD page returned 403).
5. **Last update**: Launched 2026-06-18.
6. **Kiro CLI**: Reference doc for AI-literacy objectives.
7. **Safety**: None.
8. **Fit: Medium.** Its domains are a current, authoritative way to frame AI segments.

### 27. OpenStax Introduction to Computer Science
1. **Publisher / proof**: OpenStax (Rice University), [openstax.org](https://openstax.org/books/introduction-computer-science/pages/preface).
2. **What it does**: An open textbook covering computing, software architecture, data management, networking, and cloud basics, with problem sets.
3. **Form**: Web book and PDF.
4. **License / cost**: **CC BY-NC-SA 4.0**, not CC BY like many OpenStax books. Free.
5. **Last update**: Published 2024-11-13. The site shows ©2026.
6. **Kiro CLI**: Reference for concept accuracy only.
7. **Safety**: The NC and SA terms make adapting it into promotional content risky.
8. **Fit: Low.** It is useful for checking definitions, but don't reuse its text.

### 28. MDN MCP server
1. **Publisher / proof**: Mozilla, [developer.mozilla.org/en-US/mcp](https://developer.mozilla.org/en-US/mcp), [github.com/mdn/mcp](https://github.com/mdn/mcp).
2. **What it does**: Search MDN, fetch pages, and get browser compatibility data, including MDN's accessibility docs.
3. **Form**: Remote MCP `https://mcp.mdn.mozilla.net/` (experimental).
4. **License / cost**: Free. Code MPL-2.0. MDN content is reused under its own terms (UNVERIFIED here).
5. **Last update**: Launched mid-2026 per secondary sources (UNVERIFIED exact date).
6. **Kiro CLI**: `{"mcpServers":{"mdn":{"url":"https://mcp.mdn.mozilla.net/"}}}`
7. **Safety**: Mozilla stores query data during the experiment. Opt out with the `X-Moz-1st-Party-Data-Opt-Out: 1` header via `headers`. It may be withdrawn at any time.
8. **Fit: Low.** It helps with accessible front-end implementation, not with educational content.

### 29. Khan Academy / Khanmigo
1. **Publisher / proof**: Khan Academy, [Help Center reuse FAQ](https://support.khanacademy.org/hc/en-us/articles/202262954-Can-I-use-Khan-Academy-s-videos-name-materials-links-in-my-project).
2. **What it does**: Free courses. Khanmigo is a proprietary AI tutor. No public MCP server or skill was found (UNVERIFIED).
3–5. Khan-made content is CC BY-NC-SA. Khan defines advertising or marketing use by third parties as commercial.
6. Not applicable.
7. **Safety**: Using it in a product-promotion app conflicts with the NC terms.
8. **Fit: Low.** Avoid reusing content. Its pedagogy (mastery learning) can be cited as an idea only.

### 30. Hugging Face Learn
1. **Publisher / proof**: Hugging Face, [huggingface.co/learn](https://huggingface.co/learn), course repo [huggingface/course](https://github.com/huggingface/course).
2. **What it does**: Free courses on LLMs, agents, MCP, and more.
3–5. The course repo is Apache-2.0. Free. Dates UNVERIFIED.
6. Reference only.
7. None.
8. **Fit: Low.** The courses target ML practitioners and say nothing about AWS or Kiro.

### 31. DeepLearning.AI
1. **Publisher / proof**: [deeplearning.ai/courses](https://www.deeplearning.ai/courses/) (site reachable).
2–5. Short courses, many free. License **UNVERIFIED** (assume all rights reserved).
6–8. **Fit: Low.** Use as a link target at most.

### 32. Canvas (Instructure) and Moodle MCP servers
1. **Publisher / proof**: No official Instructure MCP server was found. A secondary source claims Instructure is piloting MCP for Canvas (UNVERIFIED). All Canvas MCP repos found are personal projects. For Moodle, the [Moodle Marketplace `local_mcp`](https://marketplace.moodle.com/plugins/local_mcp) plugin is maintained by an individual (Eduardo Kraus), not Moodle HQ. `moodle.org/plugins/webservice_mcp` is a community plugin directory entry.
2–7. These plugins run inside an LMS and touch student records, which are covered by FERPA and GDPR.
8. **Fit: Avoid.** They are not official, and the station has no LMS.

Not checked in depth: Open edX (platform, AGPL; no official MCP found), AWS style guide (no public AWS writing style guide found; [AWS Prescriptive Guidance on writing for RAG](https://docs.aws.amazon.com/prescriptive-guidance/latest/writing-best-practices-rag/introduction.html) exists, CC BY-SA 4.0, medium relevance), aws-samples workshops (licenses vary per repo, usually MIT-0; UNVERIFIED).

---

## Recommended set

1. **AWS MCP Server, docs-only mode** → **MCP server**. Add to the content agents' `mcpServers` with `--skip-auth` and no AWS credentials, and disable API-calling tools via `disabledTools`. Fact-check agents use it to verify every AWS claim against current docs and What's New posts before a talk program or CM ships. If remote setup is a problem, fall back to the AWS Knowledge MCP Server.
2. **Kiro `llms.txt` + `.md` twins** → **steering file** `.kiro/steering/fact-sources.md`. It tells agents to cite a kiro.dev `.md` page or docs.aws.amazon.com page, with its last-updated date, for each Kiro or AWS fact. Content older than a set age gets flagged for re-check.
3. **AWS CLF-C02 + AIF-C01 exam guides** → **reference doc** (`research/` or `references/`, paraphrased, CC BY-SA 4.0 attribution). This gives one learning-objective map for all floors. Each lesson and quiz item is tagged with an exam domain or task and a Bloom level.
4. **Quiz/lesson designer** → **new skill** `.kiro/skills/lesson-quiz-designer/`, built with Anthropic `skill-creator`. Its checklist is paraphrased from Brame's MCQ rules (CC BY-NC, attribute), the Bloom levels, and UDL 3.0 (cite CAST). It outputs objectives, scene outline, quiz items with rationale for each distractor, and a short recap.
5. **House writing style** → **steering file** `.kiro/steering/writing-style.md`. It combines the Google developer style guide and Google tech-writing courses (CC BY 4.0, attribute) with the plain-language guides (CC0). It is always on for script and CM agents and includes a reader-test step, modeled on `doc-coauthoring`, run by a fresh subagent.
6. **Accessibility rules** → **steering file** `.kiro/steering/accessibility.md` (fileMatch on scene, CM, and UI files). It covers WCAG 2.2 criteria for captions, contrast, motion, flashes, and reading level, plus WAI captions and COGA guidance, each linked to its source.

## Avoid

- **Community Canvas and Moodle MCP servers**: they are not from Instructure or Moodle HQ, they touch student data, and the project has no LMS.
- **Khan Academy and OpenStax Intro to CS content reuse**: both carry NonCommercial-ShareAlike terms. Khan explicitly counts marketing use as commercial, and this app promotes AWS and Kiro.
- **Copying AWS blog, Skill Builder, or other non-docs AWS pages**: the AWS Site Terms allow only personal, non-derivative use outside docs.aws.amazon.com. Talk programs that retell blog posts should paraphrase briefly, credit the post, and link to it.
- **Microsoft Writing Style Guide text**: all rights reserved. Use Google's CC BY guide instead.
- **Running the AWS MCP Server with full credentials in the content factory**: it can run real AWS API calls. Use docs-only mode or a read-only role.
- **AWS Knowledge MCP Server and AWS MCP Server together**: AWS warns the overlapping tools confuse agents. Pick one.
- **Microsoft Learn MCP and MDN MCP for content work**: they are off-topic for AWS and Kiro facts. MDN also logs queries during its experiment.
- **`@latest` package pins in unattended factory runs**: each start pulls new code. Pin versions such as `awslabs.aws-documentation-mcp-server@1.2.8` and `mcp-proxy-for-aws-cli@2.0.3`.
