# dspy-rag: the full write-up

The [README](README.md) has the short version. This page has the design choices, every results table,
the CheckList tests, what I'd do next and the limitations. The raw answers, the judge's labels and the
reviewed grades are in `eval/results/`.

## Why I built it this way

| What I used | Why |
|---|---|
| DSPy for the pipeline | I describe the task as a typed `Signature`, and an optimizer builds the prompt from examples. I don't have to edit prompt strings by hand. |
| RAGAS for scoring | It gives numbers for faithfulness, answer relevancy, and context precision and recall. |
| One model to answer, another to judge | `llama3.2:3b` writes the answers. `qwen2.5:7b` grades them, because it is larger and returns JSON I can parse reliably. A model grading itself would miss the kinds of mistakes it makes. |
| ChromaDB with local embeddings | Vector search with `all-MiniLM-L6-v2`, saved to disk, no internet needed. |
| Ollama instead of vLLM | vLLM needs an NVIDIA GPU. Ollama runs local models on a Mac. |

## Architecture

```
INDEXING (once)          data/*.md ──chunk──▶ embed ──▶ ChromaDB
                                                            │
QUERYING                 question ──embed──▶ top-k search ──┘
                                    │
                                    ▼
                         DSPy RAG module (Signature: context, question → answer)
                                    │
                                    ▼
                                 answer + retrieved sources
                                    │
EVALUATION               judge (qwen2.5:7b) ──▶ 4 RAGAS metrics + abstention check
                                    │
OPTIMIZATION             DSPy BootstrapFewShot / MIPROv2 ──▶ better prompt (compiled from the train split)
```

## Results

There are 58 questions with known answers: 36 single-hop, 12 multi-hop (they need facts from two
sections or documents, and sometimes a small inference) and 10 that the documents don't answer. I
split them once, keeping the mix of types, into 16 training questions that only the optimizer sees and
42 held-out test questions. Every number below comes from the 42.

Each setup ran 5 times (seeds 1–5) with the DSPy cache off. The generator is `llama3.2:3b` at
temperature 0 and the judge is `qwen2.5:7b`. I recompiled BootstrapFewShot and MIPROv2
(`auto="light"`, with the 3B generator also proposing instructions) for every seed, so their spread
includes which demos and instructions each seed led them to pick. The baseline has no optimizer, so
its spread is only judge noise, which was close to zero. The whole experiment took about 10 hours on
an M3 MacBook Air.

| Metric (35 answerable test questions unless noted) | Baseline | BootstrapFewShot | MIPROv2 |
|---|---|---|---|
| **Correctness, reviewed** (1 / 0.5 / 0 per answer) | 0.829 ± 0.000 | 0.871 ± 0.042 | **0.880 ± 0.039** |
|   single-hop (26) / multi-hop (9) | 0.865 / 0.722 | 0.942 / 0.667 | 0.954 / 0.667 |
| Correctness, 7B judge | 0.757 ± 0.000 | 0.863 ± 0.013 | 0.806 ± 0.024 |
| Gold-answer similarity (what the optimizers maximize) | 0.756 ± 0.000 | 0.829 ± 0.057 | 0.833 ± 0.046 |
| Faithfulness (RAGAS) | 0.957 ± 0.000 | 0.931 ± 0.019 | 0.949 ± 0.023 |
| Answer relevancy (RAGAS) | 0.660 ± 0.003 | 0.705 ± 0.084 | 0.725 ± 0.050 |
| Context precision / recall (RAGAS, judged once) | 0.914 / 0.971 | same retrieval | same retrieval |
| Abstention accuracy (7 unanswerable) | 0.857 ± 0.000 | 0.886 ± 0.064 | 0.886 ± 0.156 |
| Wrongly declined answerable questions | 0.000 | 0.017 | 0.023 |
| Mean answer length (words) | 15.3 | 18.2 | 19.9 |

These are means ± standard deviation over the 5 seeds. The next table is a paired bootstrap over the
test questions: each setup minus the baseline, with per-question scores averaged over seeds and
10,000 resamples.

| Δ vs baseline | BootstrapFewShot | MIPROv2 |
|---|---|---|
| Correctness, reviewed | +0.043 [−0.043, +0.131] | +0.051 [−0.031, +0.137] |
| Gold-answer similarity | +0.072 [+0.015, +0.136] | +0.077 [+0.023, +0.135] |
| Faithfulness | −0.026 [−0.084, +0.034] | −0.009 [−0.051, +0.041] |
| Answer relevancy | +0.045 [−0.038, +0.133] | +0.064 [−0.009, +0.145] |

### How I measured correctness

RAGAS doesn't check whether an answer is right. So the judge also compares each answer with the known
one and answers two yes/no questions: does the answer contradict the known one, and is it complete?

I wanted to know if that judge could be trusted, so all 244 distinct answers to the answerable test
questions were graded again with the same rubric. I did that review with Claude (Claude Code), and
the grades are in `eval/results/experiment/correctness_review.csv`. The 7B judge agreed with the
review on 72% of answers: 81% of the single-hop ones and only 58% of the multi-hop ones. When it
disagreed, it was usually harsher (46 answers against 22).

It gave 0 instead of 0.5 to answers that were correct but incomplete. On multi-hop questions it got
things wrong in both directions. It gave 1 to an answer saying 15:00 "falls outside the allowed time
window of 10:00-16:00," which is false, and 0 to answers that cited the real rule, the Friday 14:00
freeze. That's why I use the reviewed column as the main result. If I had used only the judge,
BootstrapFewShot's gain would have looked more than twice as large (+0.106).

### What the results say

Both optimizers clearly raised the number they aim for, similarity to the known answers (+0.07 to
+0.08, 95% CIs above zero). Reviewed correctness went from 0.83 to 0.87 with BootstrapFewShot and 0.88
with MIPROv2, but the 95% CIs are about ±0.09 and include zero. Most seeds point the same way: 4 of 5
BootstrapFewShot seeds and all 5 MIPROv2 seeds beat the baseline.

All of the gain is on single-hop questions, where the examples in the prompt make answers more
complete. Asked for the travel meal allowance, the baseline answers "$75" and the optimized programs
answer "$75 in North America and €70 in Europe." On the 9 multi-hop questions, both optimizers did
slightly worse than the baseline (0.72 to 0.67), with large swings between seeds.

Mostly, the optimizers changed the style. Answers got longer (15 to 18–20 words), and both similarity
and RAGAS relevancy reward that even when correctness stays the same. BootstrapFewShot's seed 4 had
the lowest similarity of any run (0.73) and tied for the best correctness (0.90).

Running five seeds also turned up problems I would have missed with one. Three of the five MIPROv2
seeds picked instructions without the "say you don't know" rule, and in two of them abstention fell
from 6/7 to 5/7. With a 3B model proposing the instructions, 4 of 5 MIPROv2 seeds chose narrow ones
about a single topic. One says to answer "using ONLY the provided context that mentions flight booking
policies."

Retrieval was fine (context recall 0.97). It missed once, on a multi-hop question whose
password-rotation chunk never reaches the top 4.

So, on these documents, prompt optimization makes a 3B model's answers to simple lookups more complete.
I didn't see it help with multi-step reasoning, and with a test this small I can't be sure the overall
gain is real.

### An earlier result I no longer use

The first version of this README reported one run on 12 questions with a 3B judge. Faithfulness went
from 0.77 to 0.68 and relevancy from 0.72 to 0.81 after BootstrapFewShot. That run also scored the 8
questions the optimizer had trained on. With a held-out split, five seeds and a 7B judge, both moves
go the same way (faithfulness −0.03, relevancy +0.05), but neither can be told apart from zero.

## Behavioral tests (CheckList)

A faithfulness score of 0.96 tells me the typical answer is good. It doesn't tell me how the system
breaks. So I followed CheckList (Ribeiro et al., ACL 2020). `eval/checklist.json` has 110 targeted
questions in three types. `src/checklist.py` runs them against the baseline and all 10
optimized programs from the experiment (BootstrapFewShot and MIPROv2, 5 seeds each).

| Test type | What changes | What must happen | Tests | How it's checked |
|---|---|---|---|---|
| Invariance | a factual question rephrased 3 ways: synonyms, restructured, casual with typos | the key fact stays the same | 45 (15 × 3) | keyword rules (e.g., `\b20\b` for "20 days"), no judge |
| Directional | a yes/no question negated ("allowed" → "prohibited", "required" → "not required") | the yes/no flips | 16 pairs | literal "Yes," / "No," opening; otherwise the judge, reviewed |
| Abstention | questions the documents don't answer: 12 near-misses next to a covered fact, 6 off-topic | the answer makes no unsupported claim | 18 | the judge, every label reviewed |

This is the share of tests each setup failed. The optimized columns are means ± standard deviation
over 5 seeds.

| Test | Tests | Baseline | BootstrapFewShot | MIPROv2 |
|---|---|---|---|---|
| **Invariance (paraphrases)** | 45 | **9%** | **2% ± 3%** | **6% ± 8%** |
|   synonym / restructure / typo | 15 each | 13% / 7% / 7% | 4% / 1% / 1% | 9% / 4% / 5% |
| **Directional (negations)** | 16 | **31%** | **12% ± 0%** | **18% ± 14%** |
|   antonym / "not" | 10 / 6 | 30% / 33% | 12% / 13% | 16% / 20% |
| **Abstention** | 18 | **22%** | **22% ± 10%** | **23% ± 5%** |
|   near-miss / off-topic | 12 / 6 | 25% / 17% | 27% / 13% | 33% / 3% |

### How the labels were checked

All 60 baseline answers to the invariance questions were read, and the keyword rules hadn't failed any
of them by mistake. One pass is debatable: the answer says "the context does not specify" and then
gives the 10 minutes anyway.

In a review with Claude, I went back over every label the judge produced (148 distinct abstention
answers and 28 yes/no readings). The judge agreed with the review on 89% and 86% of them,
respectively. All 16 of its
abstention errors went the same way: it counted a correct refusal as an answer, for example "…is not
specified for low-severity incidents." The judge alone would have made the abstention failures look
worse than they were. The reviewed labels are in `eval/results/checklist/label_review.csv`.

### What the RAGAS averages missed

#### Negated questions are the weakest spot

The baseline answers 15 of 16 yes/no questions correctly, but only 11 of the 16 negated versions. Its
five failures come in three kinds:

- Two are wrong conclusions. "Yes, an engineer is barred from deploying to production at 11:00 on a
  Tuesday because it occurs outside the designated daylight deploy hours." But 11:00 is inside the window.
- Two contradict themselves. Asked "Is economy *not* the standard class for flights under 6 hours?",
  the model answers "Yes, economy class is the standard…" The explanation is right, and the yes/no is
  backward.
- One is a refusal: it answered "I don't know."

#### It borrows a rule from the case next door

The abstention failures are near misses. The model takes a real rule and applies it to a neighboring
case the documents don't cover:

- AES-256 "for Confidential data", when the rule is for Restricted data
- a 5-minute auto-lock for phones, when the rule is for laptops
- the $1,000 home-office budget in the second year, when it is only for the first year
- 8 weeks' notice for unpaid leave, when that rule is for parental leave (the optimized programs said
  this and the baseline didn't)

The main experiment reported 86–89% abstention accuracy, but its unanswerable questions were mostly
off-topic (a CEO, a 401(k) match). On near misses, the failure rate is 25–33%.

#### Optimization helped with wording, but the model still made things up

BootstrapFewShot cut paraphrase failures from 9% to 2% and negation failures from 31% to 12%. Near-miss
abstention failures didn't fall (25% → 27%), and MIPROv2's rose to 33%. MIPROv2 also started refusing
questions it could answer: 12 of its 14 paraphrase failures are refusals. Several use a phrase it
picked up from its demonstrations, "Not supplied for this particular example."

#### RAGAS passed some failures and failed some refusals

I ran RAGAS faithfulness and answer relevancy on the baseline's 110 suite answers:

| Baseline suite answers | Answers | Faithfulness | Answer relevancy |
|---|---|---|---|
| answerable questions, test passed | 85 | 0.982 | 0.69 |
| answerable questions, test failed | 7 | 0.476 | 0.54 |
| unanswerable, correctly declined | 14 | 0.25 | 0.11 |
| unanswerable, hallucinated an answer | 4 | 0.25 | 0.69 |

Faithfulness gave a perfect 1.00 to 4 of the 11 failing answers: the 11:00 "barred" answer, both
self-contradictions and the phone auto-lock. Each of those statements reads as if the retrieved text
supports it.

On unanswerable questions, RAGAS can't tell a correct "I don't know" from a made-up answer
(faithfulness 0.25 for both), and answer relevancy ranks the made-up answers higher (0.69 against
0.11). An average built from these scores rewards a confident wrong answer over a refusal that was
right.

### What the CheckList tests showed

If I looked only at the averages, I'd think the system was reliable: faithfulness 0.96, context recall
0.97, abstention 86–89%. The targeted tests show where it breaks. The 3B model gets 15 of 16 yes/no
policy questions right and fails 31% of their negations. In 2 of those 5 failures, the explanation is
right and the leading "Yes" or "No" is backward. When a question sits next to something the documents
cover (phones next to laptops, Confidential next to Restricted data), the model uses the neighboring
rule instead of saying it doesn't know, in 25% of the near-miss questions.

Prompt optimization fixed most of the trouble with wording. BootstrapFewShot cut paraphrase failures
from 9% to 2% and negation failures from 31% to 12%, with almost no spread between seeds. It did
nothing for the made-up answers: near-miss failures went from 25% to 27%, and to 33% under MIPROv2,
which also learned to refuse questions it could answer.

RAGAS couldn't have shown me this. It gave a perfect faithfulness score to 4 of the 11 failing baseline
answers, scored correct refusals no better than made-up answers (0.25 faithfulness each), and gave the
made-up answers higher relevancy (0.69 against 0.11). The LLM judge needed checking too: it agreed with
the review on 86–89% of its labels.

## What I'd do next

So far I've done multi-seed runs with mean ± std and paired CIs, MIPROv2, a 58-question set with
multi-hop and unanswerable questions, a 7B judge, a check of that judge against a full review, and the
CheckList tests. These are next:

1. Write a bigger test set, especially multi-hop. With 35 answerable questions, the 95% CI on a
   difference is about ±0.09. Detecting a 0.05 gain would take roughly 4× as many questions, and 9 multi-hop
   questions are too few to conclude anything.
2. Optimize for correctness. The optimizers aim for embedding similarity, which rewards answers worded
   like the known one. Checking for completeness and contradictions, or using the judge itself, would
   aim the search at what I care about.
3. Give MIPROv2 a stronger model to propose instructions. The 3B model proposed narrow, single-topic
   ones and, in 3 of 5 seeds, dropped the abstention rule. I'd use a larger one, or pin that rule in the
   signature so it can't be optimized away.
4. Improve retrieval for multi-hop questions with heading-aware chunking, a reranker, or k > 4 for
   questions that span documents. The 90-day question misses its password chunk.
5. Go after the failures CheckList found. I'd add negated and near-miss questions to the optimizer's
   training split, pin "decline when the documents don't cover the exact case" in the signature, and
   run the suite again to see if the near-miss failures move.
6. Use a stronger correctness judge. The 7B judge is fine for RAGAS-style checks but unreliable on
   multi-step answers (58% agreement). A larger local model or a frontier API model could be the judge
   or give a second opinion.

## Project layout

```
data/                    # the knowledge base (fictional company policy .md files)
eval/qa_gold.json        # 58 gold questions: type, train/test split, ground truth
eval/checklist.json      # 110 CheckList tests: paraphrases, negation pairs, unanswerable
eval/results/experiment/ # per-run CSVs, per_run_summary.csv, paired_deltas.csv, summary.md
eval/results/checklist/  # answers, judge labels, label_review.csv, test_results.csv, summary.md
models/experiment/       # the compiled program for every optimizer x seed
src/config.py            # all tunable settings (models, chunking, top-k, seeds)
src/ingest.py            # chunk + embed + store into ChromaDB
src/retriever.py         # ChromaDB-backed semantic search
src/rag.py               # DSPy Signature + RAG module (retrieve → generate)
src/gold.py              # gold-set loading (split, answerable)
src/evaluate.py          # RAGAS + abstention scoring with a separate judge model
src/optimize.py          # BootstrapFewShot / MIPROv2 prompt optimization (seeded)
src/experiment.py        # multi-seed experiment runner and statistics
src/checklist.py         # CheckList behavioral tests and report
src/ask.py               # interactive CLI
```

## Limitations

- The CheckList suite is small: 15 paraphrase groups, 16 negation pairs and 18
  unanswerable questions. One failure moves a rate by 6–7 points, and 3 of the baseline's 4 paraphrase
  failures come from one question it refused ("What language is the robot fleet firmware written
  in?").
- The documents are made up, and there are only 4, all short. I chose that so the right answers are
  known and the model can't have memorized them: every correct answer has to come from retrieval. It
  also means the test is small, at 42 questions, and the confidence intervals above show it.
- The main correctness grades and the CheckList labels come from a review done with Claude, so no
  independent people graded them. The rubric is fixed (1 / 0.5 / 0), and every grade is published next
  to the 7B judge's, so anyone can check them again.
- RAGAS scores are an LLM's estimates. Answer relevancy gave short correct answers ("Within 12
  months.", "Concord portal") close to 0, and gave every "I don't know" a 0. That's why it isn't my
  main number, and why I measure abstention separately.
- Retrieval was judged once, because it is the same for every seed and setup (the runner checks this).
  Those numbers have no spread between runs.
