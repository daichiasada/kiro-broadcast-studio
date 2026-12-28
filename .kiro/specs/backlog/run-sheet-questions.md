# Backlog: run sheet (運行表) open questions, issue #7

Status: waiting for the owner. Spec change: needs owner approval (R17 in `.kiro/specs/mvp-broadcast-studio/requirements.md`).
オーナーの回答待ち。R17 は承認されるまで実装しない。

Each question has a proposed default. If the owner says "use the defaults", the planner keeps R17 as written.
各質問に提案の初期値があります。「初期値でよい」と答えれば R17 のまま進めます。

| # | Question (English) | 質問 (日本語) | Proposed default | Affects |
|---|---|---|---|---|
| 1 | At what fixed time of day (JST) should Programming Kiro build the daily run sheet? | 運行表を毎日何時(JST)に作りますか。 | 06:00 JST, and on first load if none exists for today. | R17.5 |
| 2 | Should guests see the run sheet, or only the owner? | ゲストにも運行表を見せますか。オーナーだけにしますか。 | Everyone sees their own sheet, because every visitor is a guest (R6). | R17.12 |
| 3 | When a program is delivered or a CM is added, should rebuilds keep the old versions (history) or replace them? | 番組の納品やCM追加で作り直すとき、古い版を残しますか(履歴)。上書きしますか。 | Keep all versions (new row, version + 1); show the latest, past slots unchanged. | R17.6, R17.8 |
| 4 | Should the ad agency and the production company get their own view of the sheet (their own spots or programs only)? | 広告代理店と制作会社に、それぞれ専用の表示(自社のCMや番組だけ)を用意しますか。 | No. One station view only. A per-company view can follow later. | R17.7, R17.10 |
| 5 | How late is "late"? And may the run sheet ever be printed or exported? | 何分遅れたら「遅れ」としますか。印刷や書き出しは必要ですか。 | Late means more than 60 seconds after the planned start. No export, to avoid looking like a real 放送確認書. | R17.15, R17.13 |
| 6 | Should the plan cover only the rest of today, or the full 24 hours from 00:00 with past slots filled from as-run? | 計画は今日の残りだけにしますか。00:00からの24時間にしますか。 | Rest of the day from the build time; earlier slots are not shown. A full 24 hours would need a new stand-by reason "before the sheet existed" and a new requirement. | R17.1 |
