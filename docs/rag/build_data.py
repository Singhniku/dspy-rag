"""Writes data/*.json for these pages from the project's own result files. Nothing is typed in by hand.

    cd ~/dspy-rag && HF_HUB_OFFLINE=1 .venv/bin/python -B docs/rag/build_data.py
"""
import csv, json, sys
from collections import defaultdict
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent / "data"
sys.path.insert(0, str(ROOT))

from sentence_transformers import SentenceTransformer          # noqa: E402
from src import config                                          # noqa: E402
from src.ingest import chunk_text, load_documents               # noqa: E402
from src.rag import GenerateAnswer                              # noqa: E402

DOCS = {"01_leave_policy.md": "Leave", "02_expense_policy.md": "Expenses",
        "03_security_policy.md": "Security", "04_engineering_handbook.md": "Engineering"}
SETUPS = ("baseline", "bootstrap", "mipro")
RES = ROOT / "eval/results"
rows = lambda p: list(csv.DictReader(open(RES / p, encoding="utf-8")))
num = lambda s, d=4: None if s in ("", None) else round(float(s), d)
flat = lambda s: " ".join(str(s).split())


def save(name, doc):
    path = OUT / name
    path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{name}: {path.stat().st_size / 1024:.0f} KB")


# ---- pages, questions and where they sit -------------------------------------
chunks = [(DOCS[name], c) for name, text in load_documents()
          for c in chunk_text(text, config.CHUNK_SIZE, config.CHUNK_OVERLAP)]
gold = json.loads((ROOT / "eval/qa_gold.json").read_text())
model = SentenceTransformer(config.EMBED_MODEL)
cv = model.encode([c for _, c in chunks], normalize_embeddings=True)
qv = model.encode([q["question"] for q in gold], normalize_embeddings=True)
mean = cv.mean(0)
_, s, vt = np.linalg.svd(cv - mean, full_matrices=False)          # 384 numbers squeezed to three
proj = lambda v: (v - mean) @ vt[:3].T
scale = np.abs(proj(cv)).max()
kept = float((s[:3] ** 2).sum() / (s ** 2).sum())
xyz = lambda v: [round(float(x), 3) for x in proj(v) / scale]
pages = [{"doc": d, "text": t, "p": xyz(cv[i])} for i, (d, t) in enumerate(chunks)]

reviewed = {(r["id"], r["answer"]): (num(r["judge_7b"]), num(r["reviewed"])) for r in rows("experiment/correctness_review.csv")}
runs = {c: [rows(f"experiment/{c}_seed{sd}.csv") for sd in config.SEEDS] for c in SETUPS}


def answers(qid):
    out = {}
    for c in SETUPS:
        out[c] = []
        for rs in runs[c]:
            r = next(r for r in rs if r["id"] == qid)
            j, h = reviewed.get((qid, r["answer"]), (None, None))
            out[c].append({"a": flat(r["answer"]), "j": j, "r": h, **({} if h is not None else {"idk": int(float(r["abstained"]))})})
    return out


questions = []
for i, q in enumerate(gold):
    if q["split"] != "test":
        continue
    sims = cv @ qv[i]
    top = np.argsort(-sims)[: config.TOP_K]
    first = next(r for r in runs["baseline"][0] if r["id"] == q["id"])
    assert all(chunks[t][1] in first["contexts"] for t in top), q["id"]      # the pages must match the recorded run
    questions.append({"id": q["id"], "type": q["type"], "q": q["question"], "gold": q["ground_truth"], "p": xyz(qv[i]),
                      "top": [[int(t), round(float(sims[t]), 3)] for t in top], "answers": answers(q["id"])})
save("ask.json", {"dims": int(cv.shape[1]), "kept": round(kept, 3), "pages": pages, "questions": questions})

# ---- overview: four questions, and the overall scores --------------------------
per_run = rows("experiment/per_run_summary.csv")
seeds = [{"setup": r["config"], "right": num(r["correctness_reviewed"]), "like": num(r["gold_similarity"]),
          "words": num(r["answer_words"], 1)} for r in per_run]
avg = lambda c, k: round(float(np.mean([float(r[k]) for r in per_run if r["config"] == c])), 4)
save("overview.json", {"questions": [{**q, "answers": {c: q["answers"][c][0] for c in SETUPS}} for q in questions if q["id"] in ("q07", "q21", "q37", "q51")],
                       "right": {c: avg(c, "correctness_reviewed") for c in SETUPS}, "docs": [d for d, _ in chunks]})

# ---- how it works: one question followed all the way ------------------------------
qi = next(i for i, q in enumerate(gold) if q["id"] == "q21")
bars = lambda v: [int(round(127.5 + 127.5 * float(x) / 0.16)) if abs(x) < 0.16 else (255 if x > 0 else 0) for x in v]
text = (ROOT / "data/01_leave_policy.md").read_text()
save("how.json", {"q": gold[qi]["question"], "gold": gold[qi]["ground_truth"], "sims": [round(float(x), 3) for x in cv @ qv[qi]],
                  "docs": [d for d, _ in chunks], "page": {"doc": chunks[5][0], "text": chunks[5][1], "bars": bars(cv[5])}, "qbars": bars(qv[qi]),
                  "answer": next(flat(r["answer"]) for r in runs["baseline"][0] if r["id"] == "q21"), "size": config.CHUNK_SIZE, "overlap": config.CHUNK_OVERLAP,
                  "leave": text, "instructions": flat(GenerateAnswer.instructions)})

# ---- the prompts the tools built ---------------------------------------------------
idk = lambda c, k: [[q["q"], q["answers"][c][k]["a"], q["answers"][c][k]["idk"]] for q in questions if q["type"] == "unanswerable"]
prompts = [{"setup": "baseline", "note": flat(GenerateAnswer.instructions), "examples": [], "idk": idk("baseline", 0)}]
for c in SETUPS[1:]:
    for sd in config.SEEDS:
        p = json.loads((ROOT / f"models/experiment/{c}_seed{sd}.json").read_text())["generate.predict"]
        prompts.append({"setup": c, "run": sd, "note": flat(p["signature"]["instructions"]),
                        "examples": [[flat(d["question"]), flat(d["answer"])] for d in p["demos"]], "idk": idk(c, sd - 1)})
save("prompts.json", prompts)

# ---- did it help: ranges, runs, and every question's mean mark ------------------------
deltas = [{"setup": r["config"], "metric": {"correctness_reviewed": "right", "gold_similarity": "like"}[r["metric"]], "d": num(r["delta"]),
           "lo": num(r["ci_low"]), "hi": num(r["ci_high"])} for r in rows("experiment/paired_deltas.csv") if r["metric"] in ("correctness_reviewed", "gold_similarity")]
per_q = []
for q in questions:
    if q["type"] == "unanswerable":
        continue
    like = {c: round(float(np.mean([float(next(r for r in rs if r["id"] == q["id"])["gold_similarity"]) for rs in runs[c]])), 4) for c in SETUPS}
    right = {c: round(float(np.mean([a["r"] for a in q["answers"][c]])), 4) for c in SETUPS}
    per_q.append({"id": q["id"], "two": q["type"] == "multi_hop", "q": q["q"], "gold": q["gold"], "like": like, "right": right,
                  "a": {c: q["answers"][c][0]["a"] for c in SETUPS}})
save("help.json", {"deltas": deltas, "seeds": seeds, "perq": per_q, "mean": {c: {k: avg(c, n) for k, n in (("right", "correctness_reviewed"), ("like", "gold_similarity"), ("words", "answer_words"))} for c in SETUPS}})

# ---- trick questions -------------------------------------------------------------------
suite = json.loads((ROOT / "eval/checklist.json").read_text())
results = defaultdict(dict)
for r in rows("checklist/test_results.csv"):
    results[r["test"]][r["program"]] = r["passed"] == "True"
said = {r["id"]: flat(r["answer"]) for r in rows("checklist/answers_baseline.csv")}
order = ["baseline"] + [f"{c}_seed{i}" for c in SETUPS[1:] for i in config.SEEDS]
bits = lambda t: "".join("1" if results[t][p] else "0" for p in order)
tricks = [{"deck": "reword", "kind": v["kind"], "ask": g["original"], "q": v["question"], "want": g["fact"], "said": said[f"{g['id']}/{v['kind']}"],
           "first": said[f"{g['id']}/original"], "pass": bits(f"{g['id']}/{v['kind']}")} for g in suite["invariance"] for v in g["variants"]]
tricks += [{"deck": "flip", "kind": d["negation"], "ask": d["original"], "first": said[d["id"] + "/original"], "q": d["negated"], "want": d["negated_expect"],
            "said": said[d["id"] + "/negated"], "pass": bits(d["id"])} for d in suite["directional"]]
tricks += [{"deck": "near" if a["kind"] == "near_miss" else "off", "q": a["question"], "why": a.get("resembles") or "", "said": said[a["id"]], "pass": bits(a["id"])} for a in suite["abstention"]]
save("tricks.json", tricks)

# ---- the marker, marked --------------------------------------------------------------------
qtext = {q["id"]: q["question"] for q in gold}
qgold = {q["id"]: q["ground_truth"] for q in gold}
review = [[r["id"], int(r["type"] == "multi_hop"), num(r["judge_7b"]), num(r["reviewed"]), flat(r["answer"])] for r in rows("experiment/correctness_review.csv")]
labelled = {r["id"]: r for r in rows("checklist/ragas_baseline_labeled.csv")}
asked = {r["id"]: r for r in rows("checklist/answers_baseline.csv")}
ragas = [{"q": asked[i]["question"], "a": flat(asked[i]["answer"]), "faith": num(r["faithfulness"], 2), "id": i} for i, r in labelled.items() if r["failed"] == "True"]
used = {r[0] for r in review}
save("judge.json", {"q": {k: qtext[k] for k in used}, "gold": {k: qgold[k] for k in used}, "review": review, "ragas": ragas})

# ---- the numbers the pages show, to compare with EVALUATION.md ---------------------------------
agree = lambda l: f"{sum(r[2] == r[3] for r in l)}/{len(l)} = {sum(r[2] == r[3] for r in l) / len(l):.1%}"
print("judge agrees:", agree(review), "| simple", agree([r for r in review if not r[1]]), "| two-step", agree([r for r in review if r[1]]),
      "| harsher", sum(r[2] < r[3] for r in review), "kinder", sum(r[2] > r[3] for r in review))
for c in SETUPS:
    for two in (False, True):
        v = [q["right"][c] for q in per_q if q["two"] == two]
        print(c, "two-step" if two else "simple", len(v), round(float(np.mean(v)), 3))
for deck in ("reword", "flip", "near", "off"):
    l = [t for t in tricks if t["deck"] == deck]
    f = lambda a, b: np.mean([t["pass"][a:b].count("0") / (b - a) for t in l])
    print(deck, len(l), f"{f(0, 1):.3%} {f(1, 6):.3%} {f(6, 11):.3%}")
