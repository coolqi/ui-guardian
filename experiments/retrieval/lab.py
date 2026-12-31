"""Offline retrieval experiment. Python stdlib + local Ollama; no cloud fallback."""
import argparse
import json
import math
import pathlib
import subprocess
import urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MODEL = "qwen3-embedding:0.6b"
METHODS = ("keyword", "vector", "hybrid", "rerank")


def embed(texts):
    request = urllib.request.Request(
        "http://127.0.0.1:11434/api/embed",
        data=json.dumps({"model": MODEL, "input": texts, "truncate": False}).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(request, timeout=90) as response:
        vectors = json.load(response)["embeddings"]
    if len(vectors) != len(texts) or len({len(v) for v in vectors}) != 1:
        raise ValueError("Inconsistent embedding output")
    return [normalize(v) for v in vectors]


def normalize(v):
    norm = math.hypot(*v)
    if not norm or not math.isfinite(norm):
        raise ValueError("Invalid embedding")
    return [n / norm for n in v]


def fusion(*lists):
    scores = {}
    for ranking in lists:
        for rank, key in enumerate(ranking, 1):
            scores[key] = scores.get(key, 0) + 1 / (10 + rank)
    return sorted(scores, key=scores.get, reverse=True)


def rank(signal, similarity):
    steps = signal["steps"]
    keyword = [s["intent"] for s in sorted(steps, key=lambda s: -len(s["keywords"]))]
    vector = sorted(similarity, key=similarity.get, reverse=True)
    hybrid = fusion(vector, keyword)
    # Only reorder the top three. TS policy suppresses generic quantity when decimal matches.
    excluded = {s["intent"] for s in steps if not s["selected"]}
    reranked = sorted(hybrid[:3], key=lambda k: (k in excluded, -similarity[k])) + hybrid[3:]
    return dict(keyword=keyword, vector=vector, hybrid=hybrid, rerank=reranked)


def retrieve(queries, mode):
    bridge = subprocess.run(
        ["node", "--experimental-strip-types", str(HERE / "bridge.ts")],
        input=json.dumps(dict(queries=queries, mode=mode)), text=True,
        cwd=ROOT, capture_output=True, check=True,
    )
    data = json.loads(bridge.stdout)
    catalog = {r["intent"]: r for r in data["catalog"]}
    descriptions = json.loads((HERE / "descriptions.json").read_text())
    if catalog.keys() != descriptions.keys():
        raise ValueError("Catalog drift")
    docs = [descriptions[k] + " " + t["hint"] for k, t in catalog.items()]
    vectors = embed(docs + queries)
    result = []
    for query, signal, v in zip(queries, data["signals"], vectors[len(docs):], strict=True):
        scores = {key: sum(x*y for x, y in zip(v, d)) for key, d in zip(catalog, vectors)}
        rankings = rank(signal, scores)
        top = rankings["hybrid"][0]
        # A semantic match is a lead, not evidence of scope or permission to substitute.
        matched = [s["intent"] for s in signal["steps"] if s["selected"]]
        verified = not signal["negated"] and matched == [top]
        candidate = catalog[top]["plan"]
        result.append(dict(query=query, rankings={k: v[:3] for k,v in rankings.items()},
                           cosine={k: round(v, 4) for k,v in scores.items()},
                           matches=matched, candidate=candidate,
                           action=candidate["decision"] if verified else "VERIFY"))
    return dict(model=MODEL, dimension=len(vectors[0]), mode=mode, selector="hybrid", results=result)


def evaluate():
    cases = json.loads((HERE / "cases.json").read_text())
    report = retrieve([q for _, q, _ in cases], "mixed")
    for row, (group, _, expected) in zip(report["results"], cases, strict=True):
        row.update(group=group, expected=expected)
    report["metrics"] = {}
    for group in ["all", "literal", "zh", "en"]:
        rows = [r for r in report["results"] if r["expected"] and group in ("all",r["group"])]
        stats = {}
        for method in METHODS:
            positions = [next((i for i,k in enumerate(r["rankings"][method],1)
                               if k==r["expected"]),0) for r in rows]
            stats[method] = dict(n=len(rows), top1=positions.count(1), top3=sum(bool(p) for p in positions),
                                 mrr3=round(sum(1/p for p in positions if p)/len(rows),3))
        report["metrics"][group]=stats
    guards=[r for r in report["results"] if r["expected"] is None]
    report["guards"]=dict(n=len(guards),verify=sum(r["action"]=="VERIFY" for r in guards))
    return report


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("query", nargs="?")
    parser.add_argument("--library", choices=["demo","antd","mixed"], default="mixed")
    args=parser.parse_args()
    if not args.query and args.library!="mixed":
        parser.error("Specify a query for single-library mode")
    try:
        report=retrieve([args.query],args.library) if args.query else evaluate()
    except subprocess.CalledProcessError as e:
        parser.exit(1, e.stderr)
    except (OSError, ValueError, KeyError) as e:
        parser.exit(1, f"Retrieval failed: {e}. Check local Ollama and {MODEL}.\n")
    print(json.dumps(report, ensure_ascii=False, indent=2))
