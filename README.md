# dspy-rag

I wanted to learn how language models answer questions, and how you can tell whether the answers
are right. So I built a small question-answering system over a made-up company's policies, let
DSPy rewrite its prompts, and checked whether the answers got more correct.

Everything runs on my laptop with Ollama and ChromaDB, so you don't need a cloud API or any keys.
I worked on it in my own time from July to October 2026.

## The short version

Two pages with the diagram, the experiment and what I found:
[read it in the browser](https://singhniku.github.io/dspy-rag/), where the charts draw themselves as
you scroll, or [open the PDF](docs/dspy-rag-brief.pdf).

[![The two-page summary](docs/brief-preview-3.png)](https://singhniku.github.io/dspy-rag/)

## Results

42 questions the optimizers never saw, with 5 seeds per setup. The full tables are in
[EVALUATION.md](EVALUATION.md).

| | Baseline | BootstrapFewShot | MIPROv2 |
|---|---|---|---|
| Correctness, reviewed | 0.83 | 0.87 | 0.88 |
| Similarity to the gold answer (what the optimizers maximize) | 0.76 | 0.83 | 0.83 |
| Negated yes/no questions failed | 31% | 12% | 18% |
| Near-miss unanswerable questions failed | 25% | 27% | 33% |

- Similarity clearly went up, mostly because the answers got longer. Correctness went up a little
  too, but its 95% intervals include zero, so I can't be sure.
- Only the single-hop questions improved. Multi-hop answers got slightly worse (0.72 to 0.67).
- The baseline got 11 of the behavioral tests wrong, and RAGAS gave 4 of those answers a perfect
  faithfulness score.

## Try it

```bash
brew install ollama
ollama serve &                  # start the local model server
ollama pull llama3.2:3b         # generator
ollama pull qwen2.5:7b          # judge (~4.7 GB)
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

python -m src.ingest            # build the vector index from data/*.md
python -m src.ask "How much parental leave does the primary caregiver get?"
python -m src.evaluate --tag baseline                    # evaluate on the held-out split
python -m src.optimize                                   # BootstrapFewShot (--optimizer mipro for MIPROv2)
python -m src.evaluate --tag optimized --program models/optimized_rag.json
python -m src.experiment --mipro   # full experiment: every setup x 5 seeds (hours on an M3)
python -m src.checklist --ragas    # CheckList behavioral tests
```

On a 16 GB Mac, keep one model loaded at a time:
`OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_NUM_PARALLEL=2 ollama serve`

## Limitations

- The documents and test questions are made up, so a right answer has to come from looking it up.
  The test is also small: with 35 answerable questions, a 95% interval on a difference is about
  ±0.09.
- I used Claude Code to review the answers, so the correctness grades don't come from independent
  people. Every grade is in `eval/results/`, next to the one from the 7B judge.

[EVALUATION.md](EVALUATION.md) has the design choices, the CheckList method, what I'd do next and the
rest of the limitations.
