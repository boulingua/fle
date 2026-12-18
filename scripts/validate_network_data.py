#!/usr/bin/env python3
"""Validate public/network/graph.json against the Materials Network schema.

Defense-in-depth on top of `kit/scripts/build_network.py` — that script is the
producer; this script is the consumer-side gate. If someone edits the JSON
by hand or a future builder regresses, this catches it.

Hard fails (exit 1):
  1. Any node missing `id` | `type` | `title` | `url`
  2. Duplicate node `id`
  3. Duplicate node `url` (separate offence: two distinct ids pointing at
     the same page would split the graph in confusing ways)
  4. Any edge referencing a `source` or `target` that isn't a known node
     (= dangling edge)
  5. Any node carrying a `topic` that isn't declared in `data/topics.yml`
  6. Article nodes differ from the 20-course catalogue and its source units.

Soft warnings (printed, not blocking):
  - Article URLs missing from the rendered site
"""
from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

import yaml

REPO = Path(__file__).resolve().parent.parent
GRAPH = REPO / "public" / "network" / "graph.json"
TOPICS = REPO / "data" / "topics.yml"
CONTENT_UNITS_GLOB = "content/*/units/*/index.md"


def fail(msg: str) -> None:
    print(f"::error::{msg}", file=sys.stderr)


def main() -> int:
    if not GRAPH.exists():
        fail(f"missing {GRAPH.relative_to(REPO)} — run kit build first")
        return 1
    with GRAPH.open(encoding="utf-8") as fh:
        data = json.load(fh)

    nodes = data.get("nodes") or []
    edges = data.get("edges") or []
    if not nodes:
        fail("graph.json has zero nodes")
        return 1

    fails = 0

    # 1. Required fields per node
    for n in nodes:
        for k in ("id", "type", "title", "url"):
            if k not in n or n[k] in (None, ""):
                fail(f"node missing required field {k!r}: {n.get('id', '<no id>')}")
                fails += 1

    # 2/3. Duplicate id and duplicate url
    id_counts = Counter(n.get("id") for n in nodes if n.get("id"))
    for nid, c in id_counts.items():
        if c > 1:
            fail(f"duplicate node id ({c}×): {nid}")
            fails += 1
    url_counts = Counter(
        n.get("url") for n in nodes
        if n.get("url") and n.get("type") == "article"
    )
    for url, c in url_counts.items():
        if c > 1:
            fail(f"duplicate article url ({c}×): {url}")
            fails += 1

    # 4. Dangling edges
    known = {n["id"] for n in nodes if n.get("id")}
    for i, e in enumerate(edges):
        s, t = e.get("source"), e.get("target")
        if s not in known:
            fail(f"edge[{i}] dangling source: {s!r}")
            fails += 1
        if t not in known:
            fail(f"edge[{i}] dangling target: {t!r}")
            fails += 1

    # 5. Topic registry coherence
    if TOPICS.exists():
        with TOPICS.open(encoding="utf-8") as fh:
            topics = yaml.safe_load(fh) or []
        topic_ids = {t.get("id") for t in topics if t.get("id")}
        for n in nodes:
            tid = n.get("topic")
            if tid and tid not in topic_ids:
                fail(f"node {n.get('id')} carries unregistered topic {tid!r}")
                fails += 1

    # Match the complete source catalogue to the built graph and its URLs.
    sections = {f"kurs_{level}" for level in ("a1", "a2", "b1", "b2", "c1")}
    for track, last in [("gm", 10), ("e", 13)]:
        grades = list(range(5, last + 1))
        sections.update(f"track_{track}_kl{grade:02}" for grade in grades)
        overview = REPO / "content" / f"filiere-{track}" / "_index.md"
        meta = yaml.safe_load(overview.read_text(encoding="utf-8").split("---\n", 2)[1])
        if meta["classes"] != grades:
            fail(f"{overview}: expected grades {grades}")
            fails += 1
    expected = Counter((course, nr) for course in sections for nr in range(1, 13))
    article_nodes = [n for n in nodes if n.get("type") == "article"]
    urls = {}
    seen_exams = set()
    for path in REPO.glob(CONTENT_UNITS_GLOB):
        meta = yaml.safe_load(path.read_text(encoding="utf-8").split("---\n", 2)[1])
        if meta["page_type"] != "unit":
            continue
        course = path.relative_to(REPO / "content").parts[0]
        key = course, meta["unit_nr"]
        exam = REPO / "content" / meta["exam"]["page"] / "index.md"
        if exam in seen_exams or not exam.is_file():
            fail(f"{path}: duplicate or missing exam {exam}")
            fails += 1
        seen_exams.add(exam)
        if key in urls:
            fail(f"duplicate course and unit number {key}")
            fails += 1
        urls[key] = f"/fle/{course}/units/{meta['slug']}/"
    actual = Counter((n["course"], n["unit_nr"]) for n in article_nodes)
    if actual != expected or actual != Counter(urls.keys()):
        fail("expected 12 units per course in the sources and the discovery graph")
        fails += 1

    warns = 0
    for node in article_nodes:
        key = node["course"], node["unit_nr"]
        url = node["url"]
        if urls.get(key) != url:
            fail(f"{key}: expected {urls.get(key)}, found {url}")
            fails += 1
        if not (REPO / "public" / url.removeprefix("/fle/") / "index.html").is_file():
            print(f"  warn: article node {node['id']} -> {url} has no page", file=sys.stderr)
            warns += 1

    print(f"Validated {len(nodes)} nodes, {len(edges)} edges, "
          f"{len(article_nodes)} articles ({fails} hard / {warns} soft).")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
