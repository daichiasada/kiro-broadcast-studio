---
name: lesson-quiz-designer
description: Design a short lesson and multiple-choice quiz about one Kiro or AWS topic (for example AWS Amplify Gen 3, Amazon Bedrock, AWS Health) for Kiro Broadcast Studio. Produces 1-3 learning objectives tagged with an AWS exam guide domain and a Bloom level, a 4-7 scene talk-program outline in the app's programs.json shape with one Kiro character per scene, and 3-5 quiz items with a rationale for every option, all from official sources. Use when asked to make a lesson, quiz, explainer program or teaching segment, or to turn an official AWS or Kiro page into something viewers can learn from and test themselves on.
---
# Lesson and quiz designer

Read first: `.kiro/steering/edu-fact-sources.md`, `edu-writing-style.md`, `edu-accessibility.md`, and the content policy in `product.md`.

## Inputs (ask if missing)
- Topic: one Kiro or AWS idea, narrow enough for 5 minutes (e.g. "Amplify preview vs production").
- Audience level: `beginner` (default; no AWS experience) or `practitioner` (has used the AWS console).
- Length: number of scenes (4-7) and `sceneSeconds`. Scenes x `sceneSeconds` must be 300 to 900 s, as `app/src/programs.test.ts` requires.

## Steps
1. **Objectives.** Write 1-3 learning objectives. Each starts with an observable verb ("explain", "choose", "identify"), not "understand".
   - Tag each with a Bloom level from the revised taxonomy: remember, understand, apply, analyze, evaluate, create. Beginners: mostly remember to apply. Source for the levels: Vanderbilt Center for Teaching, Bloom's Taxonomy guide by P. Armstrong (2010), https://cft.vanderbilt.edu/wp-content/uploads/sites/59/Blooms-Taxonomy.pdf (CC BY-NC; use the level names only).
   - When it fits, tag an exam guide domain and task, paraphrased:
     - CLF-C02 (AWS Certified Cloud Practitioner): https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html. Domains: 1 Cloud Concepts, 2 Security and Compliance, 3 Cloud Technology and Services, 4 Billing, Pricing, and Support.
     - AIF-C01 (AWS Certified AI Practitioner): https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html. Domains: 1 Fundamentals of AI and ML, 2 Fundamentals of GenAI, 3 Applications of Foundation Models, 4 Guidelines for Responsible AI, 5 Security, Compliance, and Governance for AI Solutions.
     - Exam guides are CC BY-SA 4.0. Write "Aligned with" and never "official prep"; we are not endorsed by AWS.
   - Kiro-only topics usually have no exam domain: write `"examDomain": null`.
2. **Facts.** Collect every fact per `edu-fact-sources.md`: official URL plus `asOf` date, numbers only if the source shows them. Read with `aws___read_documentation` or the kiro.dev `.md` twin. Drop anything you cannot source.
3. **Scenes.** Outline 4-7 scenes in the existing talk-program shape: program fields `id`, `kind: "article"`, `title`, `source {name, url}`, `sceneSeconds`, `summary`, and `scenes[]` with `title` and `text`.
   - Give each scene one Kiro character as the speaker, chosen by its role in `app/src/catalog.ts` (e.g. Engineer Kiro builds, Ops Kiro monitors, Master Control Kiro airs, Programming Kiro decides). Put it in a lesson-only `kiro` field; strip that field before copying into `programs.json`.
   - Scene 1 sets a real problem. The last scene recaps the objectives. Scene text: 2-4 sentences, 60 words or fewer, our own words.
4. **Quiz.** Write 3-5 multiple-choice items, each tied to one objective. Rules, paraphrased from C. J. Brame, "Writing good multiple choice test questions", Vanderbilt CFT (2013), https://sites.google.com/view/cynthia-brame/teaching-guides/writing-good-multiple-choice-test-questions (CC BY-NC 4.0; rules restated, not copied):
   - The stem alone states one clear problem; a reader could answer it before seeing the options.
   - Put words shared by every option in the stem. Avoid negatives; if you must use one, write NOT in capitals.
   - One correct answer and three plausible distractors built from real beginner mistakes.
   - Options are similar in length and grammar, and none gives away the answer.
   - No "all of the above" and no "none of the above".
   - Include at least one item at the apply level or higher (a short scenario).
   - Give a one-sentence rationale for every option, right or wrong, so wrong answers teach too.
5. **Checks.** Run the `edu-writing-style.md` rules (canonical terms, no hype, defined terms, US spelling) and the `edu-accessibility.md` rules (transcript exists, no color-only cues, reading level).
6. **Reader test.** Start a fresh subagent with only the scenes and quiz (no sources, no answers key). Ask it to list what it could not understand and to answer the quiz. Fix unclear text. If it gets an item right for the wrong reason, or two options both look correct, rewrite that item.

## Output format
1. One JSON block:
   `{ "objectives": [{ "id", "text", "bloom", "examGuide", "examDomain" }], "program": { ...programs.json shape, scenes with "kiro" }, "quiz": [{ "objective", "stem", "options": [{ "text", "correct", "rationale" }] }], "sources": [{ "url", "asOf" }] }`
2. A short Markdown review: objectives met, reader-test findings and fixes, UNVERIFIED items, and anything left out.

## Worked mini example (abridged: 4 scenes, 1 quiz item)
Source: AWS Amplify User Guide, "Use environments for your apps", https://docs.aws.amazon.com/amplify/latest/userguide/multi-environments.html, as of 2026-12-28.

```json
{
  "objectives": [{ "id": "o1", "text": "Choose the right Amplify environment for testing a change and for releasing it.",
    "bloom": "apply", "examGuide": "CLF-C02", "examDomain": "3 Cloud Technology and Services (task 3.8: frontend web and mobile services)" }],
  "program": { "id": "a-amplify-environments", "kind": "article", "title": "Preview before production",
    "source": { "name": "AWS Amplify User Guide: environments", "url": "https://docs.aws.amazon.com/amplify/latest/userguide/multi-environments.html" },
    "sceneSeconds": 75, "summary": "Why Amplify gives every app a place to test and a place to go live.",
    "scenes": [
      { "kiro": "Engineer Kiro", "title": "Two places", "text": "An environment is a separate place where your app runs. Amplify gives every app two to start with: preview and production. Each one has its own URL, settings and secrets." },
      { "kiro": "Ops Kiro", "title": "Preview is for testing", "text": "With GitHub or GitLab connected, a push to a branch other than main deploys to preview by default. You get a live URL to try the change." },
      { "kiro": "Master Control Kiro", "title": "Production is live", "text": "Production is the app your users see. By default it deploys from the main branch, and its URL stays the same." },
      { "kiro": "Programming Kiro", "title": "Separate data", "text": "If the app has a backend, each environment keeps its own database and sign-in users. A test user in preview cannot sign in to production." } ] },
  "quiz": [{ "objective": "o1",
    "stem": "You changed the sign-up page and want to try it on a live URL before your users see it. Where should the change deploy first?",
    "options": [
      { "text": "The preview environment", "correct": true, "rationale": "Preview is the environment for testing changes on a live URL." },
      { "text": "The production environment", "correct": false, "rationale": "Production is what users see, so testing there exposes them to the change." },
      { "text": "The main Git branch", "correct": false, "rationale": "A push to main deploys to production by default." },
      { "text": "A second copy of production", "correct": false, "rationale": "Extra environments in Amplify are custom pre-production stages, such as staging or QA, not copies of production." } ] }],
  "sources": [{ "url": "https://docs.aws.amazon.com/amplify/latest/userguide/multi-environments.html", "asOf": "2026-12-28" }]
}
```

Review (example): objective o1 is covered by scenes 2-3 and the quiz item. 4 x 75 s = 300 s passes the length test. A full lesson adds a recap scene (5 x 75 s = 375 s) and 2-4 more items. The free-plan environment limit is on the same page but left out to keep one idea per scene. UNVERIFIED: none.
