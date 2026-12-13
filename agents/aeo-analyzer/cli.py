"""
Command-line runner.

  python cli.py https://brand.com/products/x                 # summary to stdout
  python cli.py https://brand.com --sample 5 --html out.html # sample pages, write HTML report
  python cli.py https://brand.com/p/x --json                 # full JSON
  python cli.py https://brand.com/p/x --file saved.html      # audit a saved HTML file (no page fetch)
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from src.aeo.analyzer import analyze, analyze_page, load_site_context
from src.aeo.fetcher import HttpFetcher, StaticFetcher
from src.aeo.report import render


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Fashion AEO Analyzer")
    ap.add_argument("url")
    ap.add_argument("--sample", type=int, default=0, help="extra internal product/category pages to analyze")
    ap.add_argument("--file", help="analyze this local HTML file as the page at URL")
    ap.add_argument("--offline", action="store_true", help="with --file: don't fetch robots.txt/llms.txt/sitemap")
    ap.add_argument("--json", action="store_true", help="print full JSON")
    ap.add_argument("--html", help="write an HTML report to this path")
    args = ap.parse_args(argv)

    if args.file:
        fetcher = StaticFetcher({}) if args.offline else HttpFetcher()
        site = load_site_context(args.url, fetcher)
        page = analyze_page(args.url, Path(args.file).read_text(encoding="utf-8", errors="replace"), site)
        result = {"url": args.url, "pages": [page], "site_score": page["score"], "site_grade": page["grade"],
                  "site": {"robots_txt": site.robots.present, "llms_txt": bool(site.llms_txt),
                           "sitemap": site.sitemap_found}}
    else:
        result = analyze(args.url, sample=args.sample)

    if result.get("error"):
        print(f"error: {result['error']}", file=sys.stderr)
        return 1
    if args.html:
        Path(args.html).write_text(render(result, args.url, standalone_form=False), encoding="utf-8")
        print(f"wrote {args.html}", file=sys.stderr)
    if args.json:
        print(json.dumps(result, indent=2, default=str))
        return 0

    for p in result["pages"]:
        print(f"\n{p['url']}\n  type={p['page_type']}  score={p['score']:.0f}  grade={p['grade']}")
        for cat in p["categories"].values():
            print(f"    {cat['label']:<28} {cat['score']:5.0f}")
        if p["top_fixes"]:
            print("  top fixes:")
            for f in p["top_fixes"][:5]:
                print(f"    [{f['impact']}] {f['title']}: {f['recommendation']}")
    if len(result["pages"]) > 1:
        print(f"\nSite score {result['site_score']:.0f} ({result['site_grade']}) over {len(result['pages'])} pages")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
