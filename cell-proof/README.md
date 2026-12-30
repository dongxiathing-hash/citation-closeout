# Cite the cell, not just the number
An optional, source-backed judge lab for Citation Closeout V3.2. It asks a practical question: **may I quote this count, for this exact place and period, as final and comparable?**

[Complete 1:47 judging demo: live lab, then the original V3.2 tasks](evidence/jury-demo.mp4)

The [primary record for France, 1 January 2025](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/TPS00001?freq=A&geo=FR&indic_de=JAN&time=2025) contains **68,882,600**, with the flag **p = provisional** in the frozen release. The draft has the correct digits. Its mistake is saying the figure is final. The agent opens the primary series, flags the caveat before filing, and cites the exact cell. [Watch a 33-second live run](evidence/live-jury.mp4) or inspect the actual [grading screenshot](evidence/jury-decision.png), [trace screenshot](evidence/jury-trace.png), and [machine-readable browser receipt](evidence/browser-live.json).

## Run it and change the question
From the repository root, use Node.js 22+, npm and Python 3.9+. No keys, subscription, paid model or GPU.
```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run cell-studio  # open http://127.0.0.1:8787 ; Ctrl-C to exit
```
Click **Run the local jury**. Compare the verified decision to doing nothing, copying a secondary note, or reading numbers without flags. Select population or tourism and change the seed: the world rebuilds the packet from real table cells and runs the grader locally. Trace IDs change on each run. The UI never sends anything externally; opening a source link is optional. The lab complements, not replaces, the original easy/medium/hard text worlds.

```sh
npm run jury-cells                   # one genuine local FITracer/ALK receipt
npm run study-cells                  # full frozen trial, per table and role
npm run test-cells                   # replay aggregate, mixed draft, fault and process receipts
node cell-proof/serve.mjs --table TOUR_OCC_ARNAT --seed 7429
```
The last command exposes only public instructions and JSONL tools to a separate client: send `{"op":"catalog"}`, read the returned IDs, then file once. For untrusted agents, isolate the worker and its files at OS level; the sample uses subprocesses, not a security sandbox. To sample a later release, fetch into an **empty** directory (`python3 cell-proof/fetch.py NEW_DIR`), then run `node cell-proof/jury.mjs --all --data NEW_DIR`. Label new results with their release; future revisions may change the numbers.

## Why the score means something
The policy reads literal fields from the SDMX/TSV table. A separate Python implementation derives expected values from JSON-stat coordinates. Before scoring, the builder rejects disagreement in full dimension keys, counts, flags or occupied coverage. Each receipt preserves the source URL, exact TSV token, row/column, JSON-stat position, version time and both source hashes. These are **two encodings from the same publisher**, not independent measurements.

This is a *declared quotation contract*, not a rule imposed by Eurostat. An unflagged count is quoted as printed; estimated/imputed counts are labeled approximate. Provisional figures, breaks in comparability and other caveats are not accepted as unqualified exact claims. A missing/forecast-only cell does not supply an observed count here. The original seven ALK checks still apply: decision, typed value, admissible citation, actual reads, coverage, format and action budget.

## What the frozen trial did and did not establish
The [plan and freeze record](PLAN.md) cover 27 EU countries, 2015–2025; four development cells were excluded. Population supplied 293 new tests and tourism 891. The datasets were downloaded after model-free policy/reader implementations were frozen. They are public for reproduction now, not secret benchmark data.

| Policy on the same 1,184 cells | Exact seven-check passes | Wrong exact submissions |
|---|---:|---:|
| Source-verifying policy | 1,184 | 0 |
| Separate flag-aware table specialist | 1,184 | 0 |
| Coordinate-correct, number-only reader | 1,121 | 63 |
| Do nothing | 0 | 0 |
| Copy a synthetic secondary note | 0 | 1,184 |

Here, a wrong exact means an exact terminal report without all seven checks, not necessarily wrong digits. [Full per-source results](evidence/frozen-trial.json).

**Tied the strongest specialist; no general performance gain is claimed.** Independent-process tests also submitted the correct value and status with the *wrong opened coordinate*: all eight lost exactly the citation check. In deliberately modified copies, a count-only comparison caught 240/288 disagreements, the complete comparison 288/288; all 192 harmless layout changes passed. On constructed drafts backed by the 1,184 real cells the agent kept 556 valid claims and corrected or qualified 628 incorrect/overconfident claims. None of these are errors attributed to Eurostat. No learned model or organizer leaderboard was evaluated. The original 476-packet natural-text results are unchanged.

**Attribution.** Eurostat: [population](https://doi.org/10.2908/TPS00001), [tourism](https://doi.org/10.2908/TOUR_OCC_ARNAT); retrieved 30 December 2026. Customized EU-country extracts: [TPS00001 data-code link](https://ec.europa.eu/eurostat/databrowser/view/TPS00001/), [TOUR_OCC_ARNAT data-code link](https://ec.europa.eu/eurostat/databrowser/view/TOUR_OCC_ARNAT/default/table), accessed 30 December 2026. [Official source receipts](data/sources.json) · [flag definitions](https://ec.europa.eu/eurostat/en/data/database) · [reuse policy](https://ec.europa.eu/eurostat/help/copyright-notice). The selected extracts are reproduced; packets, synthesized drafts, layout and scoring are our transformations. Eurostat does not endorse or take responsibility for this interpretation.

**Human-led, AI-assisted.** The entrant set the project goal, constraints and release criteria; AI authored the implementation, assembled the attributed extracts and executed the tests. No independent human code review is claimed.
