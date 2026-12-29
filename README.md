# Citation Closeout
**A research audit environment for testing grounded agents, with Future AGI Agent Learning Kit + traceAI.**

Future AGI Hacks · Research & knowledge work × Best RL environment. This code and supporting tests were created with AI assistance during the hackathon build window (29 December 2026 onward). Documentation, policy examples, and recorded results are disclosed as AI-assisted. No official hidden-test result is claimed.

## Why it matters
An assistant can copy the correct numerical result from the wrong paper, confuse validation with evaluation, repeat a projection as fact, or keep using a superseded report even after a correction. Citation Closeout gives a reward only when the assistant actually reads the relevant source and files a verifiable decision. It supports research labs evaluating evidence-grounding behavior before using an agent for real literature tables.

## Quick start — no model API or cloud credits
Node.js 22 or newer. Only dependency installation requires network.
```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run test-v2
npm run audit-v2
npm run bench
node judge-demo.mjs
node casebook-client.mjs R07
node casebook-client.mjs H07
npm run study-v2
```

`judge-demo.mjs` asks the evaluator to create a fresh seed for each level, then runs four policy examples through independent JSONL world processes. To choose your own unseen seed:
```sh
node judge-demo.mjs 283019
```
The policy receives only the initial question, catalogue, read outputs and available tools. The seed is used by the world process, not passed as input to the policy. The examples are rule-based calibration policies rather than trained LLMs. To test an external agent, connect it to the same JSONL protocol and keep generation/grade state on a trusted runtime the agent cannot inspect.

## Three levels and anti-cheating reward
| Level | Task | Failure case |
|---|---|---|
| Easy | Retrieve a primary-source figure | Digest had the same number but not acceptable provenance |
| Medium | Read the amendment and respect the cutoff | Confusing a superseded value or future release |
| Hard | Resolve conflict, agreement, missing evidence and withdrawal | Guessing a number or citing only one conflicting source |

The world limits actions, validates a terminal decision and actual source-read receipts, and closes permanently after filing. It uses the official Future AGI Agent Learning Kit (`@future-agi/agent-learning-kit/evals/local@0.4.1`) rather than claiming a custom scorer is the official tool. TraceAI's official FITracer (`@traceai/fi-core@0.1.16`) captures actual spans to memory. No hosted API or cloud dashboard is required, and we have **not used hosted tracing or cloud RL**.

### Use the environment
`node world.mjs` opens a randomly seeded procedural hard task. `node world.mjs 12345 medium` replays a case. A question and rules are printed, then send one JSON object per newline:
```json
{"op":"catalog"}
{"op":"read","id":"the selected identifier from the catalogue"}
{"op":"file","status":"report","bps":1234,"citations":["opened row locator"]}
```
Alternatively file `withdrawn`, `conflict`, or `not_reported` without a number when evidence supports that outcome.
For the extended text-card grammar, run `node casebook-cli.mjs H07`. Its terminal report uses integer `value`, with the requested unit (`bp` or `count`). Read every eligible primary-source document by scope. Only the actual tool protocol and exact reference locators count; claims made without receipts cannot pass.

## Evidence (all figures are local)
The procedural benchmark compares five policies over 1,200 synthetic episodes (240 per policy). The evidence-aware rule policy passes 240/240; three invalid behaviors (digest copying, idle, and self-asserted reward) each pass 0/240. The earliest-signed-result policy passes 96/240. Copying the digest gives the correct number on all 80 easy episodes but earns no complete rewards.

We then extended the environment to short text cards with independent lexical retrieval as a strong baseline, 12 development cases, 24 held-out examples, and 10 bounded factual packets. The development-selected rule policy iteratively enables verification controls and **freezes before using the held-out score**. It is deterministic development-set policy selection, **not** gradient training or an LLM experiment.

| Policy | Dev (12) | Held-out (24) | Real facts (10) |
|---|---:|---:|---:|
| Naive extraction | 0 | 3 | 1 |
| V1 logic adapted to text cards | 9 | 13 | 9 |
| Independent lexical retrieval | 10 | 19 | 10 |
| Selected verification policy | 12 | 24 | 10 |
| Idle / forged reward (each) | 0 | 0 | 0 |

Held-out local improvement over the strong retrieval baseline: **+20.83 percentage points / +26.32% relative**, with inappropriate report actions reduced from 4/20 to 0/18. Both stronger policies solve the ten factual cases, so no improvement is claimed there. The same AI contributor authored the text cards and separate gold labels; a separately implemented Decimal checker validates all 46 labels, and 25 grouped local tests (15 procedural + 10 text-card) pass. These are calibration labels, not organizer hidden answers. The submitted agent policy does not load the gold labels or casebook and cannot assume a known seed. Keep the evaluator private from external policy runtimes for a genuinely blind test. The supplied text grammar is controlled, not arbitrary internet question answering.

Click [the 74-second captioned V2 demonstration](demo.mp4) (actual command-output visualization, not a staged live recording). The included [results summary](evaluation-summary.json) records the measured data and file hashes. [evidence.html](evidence.html) is a standalone offline results view. Rebuild detailed artifacts yourself:
```sh
mkdir -p artifacts
node v2-study.mjs > artifacts/v2-study.json
node casebook-export.mjs | python independent-audit.py > artifacts/v2-label-audit.json
node casebook-client.mjs R07 > artifacts/v2-live-real.json
node casebook-client.mjs H07 > artifacts/v2-live-dispute.json
node v2-report.mjs > artifacts/v2-evidence.html
node trace-local.mjs
```

Public factual examples are limited short paraphrases of actual numbers, with direct source references: [ASVspoof5 pinned AASIST README](https://github.com/asvspoof-challenge/asvspoof5/blob/fe23d3053a0889b305d98c9e4cadf418c213d972/Baseline-AASIST/README.md#L30), [Iris](https://scikit-learn.org/1.5/modules/generated/sklearn.datasets.load_iris.html), [Wine](https://scikit-learn.org/1.8/modules/generated/sklearn.datasets.load_wine.html), [MNIST](https://www.tensorflow.org/datasets/catalog/mnist), and [Fashion-MNIST](https://www.tensorflow.org/datasets/catalog/fashion_mnist). "Not reported" describes only the bounded supplied packet. No third-party dataset files, model weights or full pages are redistributed. The GitHub repository is public for judging and reproducibility; dependency copyrights/licenses remain with their respective owners.

Official competition [guide](https://spaces.geekroom.co.in/images/programs/future-agi-hacks/participant-guide.pdf) and [Agent Learning Kit docs](https://docs.futureagi.com/docs/agent-learning-kit/evals).
