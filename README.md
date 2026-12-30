# Citation Closeout · V3.2
**A research-audit environment that rewards evidence, not just a plausible numerical answer.**  
Future AGI Hacks · Research & knowledge work × Best RL environment.

A report can contain the right number from the wrong paper. It can confuse validation with evaluation, recycle a target as an observation, or report an obsolete value after a withdrawal. Citation Closeout lets research teams test these failure modes before trusting an agent with a literature table.

**[Watch the V3.2 captioned demonstration](demo-v32.mp4)** · [Offline evidence viewer](evidence-v32.html) · [Results and reproducibility record](v32-results.json)

**[Run the source-backed judge lab](cell-proof/README.md)** · [Complete 1:47 demo, including live browser run](cell-proof/evidence/jury-demo.mp4) · [Actual Future AGI trace](cell-proof/evidence/jury-trace.png). Change the seed, inspect one real Eurostat cell, and see which of the agents passes; the original text benchmark remains unchanged.

**Human-led, AI-assisted.** The entrant set the goal and evaluation constraints; AI implemented the software and ran its tests. This is a local runnable environment and deterministic reference policy, **not** an official leaderboard result, hosted rollout, or evaluated LLM.

## Judge it in one minute

Node.js 22+. Only dependency installation needs network; no model/API key, account, GPU, or cloud credits.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run demo
npm test
npm run study-v32
npm run audit-v32
npm run trace-v32
```

The demo runs the frozen V3.2 policy in the public JSONL client, with a separate trusted world process holding the expected decision. It audits a bounded real-source count, a later unresolved measurement, a confidence-only interval, and a long contradictory packet. Then it exercises stale-value, unread-source and self-awarded-reward negative controls. The silent video visualizes actual local program output, edited for clarity; it is not a staged live screenshot or hosted trace dashboard.

## One job: close an evidence decision

| Level | Task | What should fail |
|---|---|---|
| Easy | Retrieve exact primary-source observation for the requested scope | Correct number copied from a digest; wrong split |
| Medium | Respect filing cutoff, correction, and typed quantity | Forecast copied as a fact; approximate value reported as exact |
| Hard | Inspect all eligible filings; resolve withdrawal, uncertainty or conflicting reports | Stale exact report, omitted contradiction, guessed interval or unsupported citation |

The original procedural levels remain runnable via `node judge-demo.mjs` (fresh seeds) and `node judge-demo.mjs 283019` (your seed). The richer V3.2 task extends this to bounded, natural/controlled text cards and exact typed outputs: an observed point, approximate center, range, confidence interval or margin, conflict, withdrawal, uncertainty or absence. Evidence of absence requires full eligible-source coverage. The latest genuinely relevant unresolved observation cannot silently resurrect an older number.

### Dynamic yet finite environment

For N eligible primary documents, the instance validator proves a constructive minimum N+2 actions (catalogue, N reads, file) and gives N+3 actions. Its citation cap is the number of eligible line locators (at least one); all conflict witnesses can be expressed. Invalid instances are rejected before opening the game. The client sees public observations and tool replies, never an expected answer from the world.

**The actual reward is the conjunction of seven Future AGI ALK checks**: decision, typed quantity, admissible evidence, actual read receipts, full eligible coverage, exact submission format and action budget. A missing check, wrong citation, unread source, fabricated reward or unnecessary guessed number earns zero; there is one terminal submission. The official local SDK is pinned at `@future-agi/agent-learning-kit@0.4.1`; `v3-world.mjs` invokes `LocalEvaluator`, checks real output, and rejects unexpected cloud execution. The real FITracer integration (`@traceai/fi-core@0.1.16`) instruments the actual tool calls and ALK outcomes in memory. No hosted receiver, cloud RL or unrelated API service is required.

```sh
# Run a supplied typed case as a standalone trusted world:
node v3-cli.mjs V3D06
# Or evaluate a private adjudicated packet, separate from the policy runtime:
node v3-cli.mjs --packet my-case.json
# Reference-policy client against such a packet:
node v32-client.mjs --packet my-case.json
```

Send one JSON object per line; all actions are validated.

```json
{"op":"catalog"}
{"op":"read","id":"identifier-from-catalog"}
{"op":"file","status":"report","value":8120,"citations":["exact-opened-locator"]}
```

Rate values are integer basis points; count values are integers. An `approximate` answer uses `value`; an `interval` uses `intervalKind` (`range`, `confidence`, `margin`), `lower`, `upper`, and `confidenceBp` only for explicitly stated confidence. Non-numeric statuses `withdrawn`, `conflict`, `ambiguous`, `not_reported` omit numeric fields. `not_reported` cites `INDEX` only after coverage; other outcomes cite opened authoritative rows. See the public `v3-world.mjs` rulebook and author-created `v32-devcases.mjs` examples for fixture schema.

For a blind external-agent test, keep case generation, adjudicated answers and the world runtime inaccessible to the agent. Separate subprocesses alone are not OS sandboxing. The example policy has no imports from labels, casebook or grader, and never retries with score feedback. Public demonstration labels are not secret challenges; judges should create unseen cases.

## Evidence: local independent evaluation, not official results

We used separate reviewers to test frozen policies on private independently authored evidence packets. These are **local independent challenge results**, not organizer tests, public leaderboard placement, or guaranteed generalization. Private holdout cases and expected answers are excluded from this repository. Results are presented for both the earlier and expanded test sets; the latter is the primary, harder combined suite, not an independent replication of the first.

| Independent suite | Strong fixed typed-evidence baseline | V3.2 frozen policy | Relative improvement |
|---|---:|---:|---:|
| Earlier 404-case suite | 268/404 (66.34%) | 301/404 (74.50%) | +12.31% |
| **Expanded 476-case suite** | **311/476 (65.34%)** | **324/476 (68.07%)** | **+4.18%** |

V3.2 made **0 incorrect terminal exact-report decisions on each suite**, as measured by the independent grader. This narrowly defined safety metric does not mean that all responses are correct or hallucination-free: the policy abstains conservatively and still fails some cases. The larger suite is decisive evidence that the earlier improvement did not fully generalize. The earlier independent grader audit also accepted 464 legal witnesses (including alternate evidence), rejected all 4,152 invalid actions, and rejected all 16 structurally invalid instances. We do not label these as organizer scores.

### Reproducible calibration and regression

The public developer-authored fixtures exercise 619 scenarios (legacy, typed, structural, guarded natural sentences and controlled combinations); V3.2 passes 619/619 against their separate labels, compared with V3.1's 546/619. All 55 test groups pass. The unchanged V3 evaluator rejects 5,517 deliberately invalid terminal controls and accepts all 619 valid constructive witnesses. These targeted developer tests are intentionally easier to solve than the private independent suite; they are **not** a generalization benchmark.

Original V1/V2 evidence is preserved as historical context: [captioned V2 demo](demo.mp4), [V2 results](evaluation-summary.json), [V2 offline viewer](evidence.html). On the original 240 procedural cases per policy, the reference policy passed 240/240; idle, digest copying, and self-asserted reward each passed 0/240. On the original 24 author-labeled held-out V2 text cases, strong independent lexical retrieval passed 19/24 and selected verification passed 24/24. Those smaller tests are not substituted for the larger independent suites above.

## Boundaries and reproduction

This bounded grammar is not open-domain reading or a trained model. It deliberately rejects unrepresentable units and unknown qualifiers rather than rounding or guessing; new natural phrasing can still fail. There is no model API or live website scraping. A separate local test can use a real LLM policy, but such results must be independently measured and are not claimed here. Development and evaluation were AI-assisted. The human entrant remains responsible for understanding the work and presenting any shortlisted demonstration.

Key source files: `v3-world.mjs` (unchanged grade/protocol), `v32-policy.mjs` and `v32-semantics.mjs` (frozen reference), `v32-test.mjs`, `v32-report.mjs` and `v32-negative.mjs` (local verification), `v32-trace.mjs` (actual local FITracer). The release fingerprint is recorded in `v32-results.json`. The prior V3/V3.1 parsers and authored fixtures remain only for comparative reproduction.

The public factual examples contain short normalized factual extracts with direct source links: [ASVspoof5 pinned AASIST README](https://github.com/asvspoof-challenge/asvspoof5/blob/fe23d3053a0889b305d98c9e4cadf418c213d972/Baseline-AASIST/README.md#L30), [Iris](https://scikit-learn.org/1.5/modules/generated/sklearn.datasets.load_iris.html), [Wine](https://scikit-learn.org/1.8/modules/generated/sklearn.datasets.load_wine.html), [MNIST](https://www.tensorflow.org/datasets/catalog/mnist), and [Fashion-MNIST](https://www.tensorflow.org/datasets/catalog/fashion_mnist). The original text benchmark redistributes no third-party dataset files, model weights or full webpages. The optional cell-proof lab includes four attributed, explicitly reusable Eurostat public aggregate data responses; its source-specific license and transformation notes are in [cell-proof/README.md](cell-proof/README.md). “Not reported” applies only to the supplied packet, not to the whole literature.

[Future AGI Hacks participant guide](https://spaces.geekroom.co.in/images/programs/future-agi-hacks/participant-guide.pdf) · [Official ALK documentation](https://docs.futureagi.com/docs/agent-learning-kit/evals)
