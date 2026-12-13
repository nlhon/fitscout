"""
Orchestration: fetch a page (and site-level files), run checks, score, and
extract the facts an answer engine could quote.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from . import checks as C
from .fetcher import Fetcher, HttpFetcher, well_known
from .page import Page, _as_list
from .robots import RobotsPolicy

IMPACT_ORDER = {"high": 0, "medium": 1, "low": 2}


def grade(score: float) -> str:
    for cutoff, letter in ((90, "A"), (80, "B"), (65, "C"), (50, "D")):
        if score >= cutoff:
            return letter
    return "F"


@dataclass
class SiteContext:
    robots: RobotsPolicy
    llms_txt: Optional[str]
    sitemap_found: bool


def load_site_context(url: str, fetcher: Fetcher) -> SiteContext:
    r = fetcher.get(well_known(url, "/robots.txt"))
    robots = RobotsPolicy(r.text if r.ok and "<html" not in r.text[:500].lower() else None)
    l = fetcher.get(well_known(url, "/llms.txt"))
    llms = l.text if l.ok and "<html" not in l.text[:500].lower() else None
    sitemap_found = bool(robots.sitemaps)
    if not sitemap_found:
        s = fetcher.get(well_known(url, "/sitemap.xml"))
        sitemap_found = s.ok and ("<urlset" in s.text or "<sitemapindex" in s.text)
    return SiteContext(robots, llms, sitemap_found)


def _name(v: Any) -> Optional[str]:
    if isinstance(v, dict):
        return v.get("name")
    if isinstance(v, list):
        return ", ".join(filter(None, (_name(x) for x in v))) or None
    return str(v) if v else None


def extract_facts(ctx: C.Context) -> Dict[str, Optional[str]]:
    """What a crawler that reads only raw HTML could confidently state about this item."""
    p = ctx.product or {}
    text = ctx.page.text
    o = ctx.offers[0] if ctx.offers else {}
    variants = [v for v in _as_list(p.get("hasVariant")) if isinstance(v, dict)]

    def first(rx):
        m = rx.search(text)
        return m.group(0) if m else None

    def gather(key):
        vals = [_name(x.get(key)) for x in [p] + variants if x.get(key)]
        return ", ".join(dict.fromkeys(v for v in vals if v)) or None

    price = None
    if o.get("price") or o.get("lowPrice"):
        price = f"{o.get('price') or o.get('lowPrice')} {o.get('priceCurrency', '')}".strip()
    rating = p.get("aggregateRating") or {}
    return {
        "name": p.get("name") or (ctx.page.headings(1) or [None])[0],
        "brand": _name(p.get("brand")),
        "price": price or first(C.RE_PRICE),
        "availability": str(o.get("availability", "")).split("/")[-1] or None,
        "colors": gather("color"),
        "sizes": gather("size"),
        "materials": gather("material") or first(C.RE_COMPOSITION) or first(C.RE_MATERIAL_ANY),
        "fit": first(C.RE_FIT),
        "care": first(C.RE_CARE),
        "returns": first(C.RE_RETURNS),
        "rating": (f"{rating.get('ratingValue')} / {rating.get('bestRating', 5)} ({rating.get('reviewCount') or rating.get('ratingCount', '?')} reviews)"
                   if isinstance(rating, dict) and rating.get("ratingValue") else None),
    }


def analyze_page(url: str, html: str, site: SiteContext, status: int = 200,
                 headers: Optional[Dict[str, str]] = None) -> Dict[str, Any]:
    page = Page(url=url, html=html, status=status, headers=headers or {})
    page_type = C.detect_page_type(page)
    ctx = C.Context(page, page_type, site.robots, site.llms_txt, site.sitemap_found)

    findings: List[C.Finding] = [f for f in (chk(ctx) for chk in C.ALL_CHECKS) if f is not None]

    stuffed = page.repetition_ratio >= 0.3

    categories = {}
    total_weight, weighted = 0.0, 0.0
    for key, meta in C.CATEGORIES.items():
        fs = [f for f in findings if f.category == key and f.max > 0]
        mx = sum(f.max for f in fs)
        if mx == 0:
            continue
        pct = 100 * sum(f.earned for f in fs) / mx
        if key == "answerability" and stuffed:
            pct *= 0.25  # pattern matches on stuffed text are not trustworthy
        categories[key] = {"label": meta["label"], "weight": meta["weight"], "score": round(pct, 1)}
        total_weight += meta["weight"]
        weighted += pct * meta["weight"]
    score = round(weighted / total_weight, 1) if total_weight else 0.0

    # Gates: a page an engine can't fetch or can't quote can't score well, whatever its content.
    caps = []
    search = [r for r in site.robots.crawler_report(urlparse(url).path or "/") if r["purpose"] == "search"]
    blocked = sum(1 for r in search if not r["allowed"]) / len(search)
    if blocked == 1:
        caps.append({"cap": 10.0, "reason": "robots.txt blocks every answer-engine crawler from this page"})
    elif blocked > 0:
        caps.append({"cap": round(100 - 70 * blocked, 1),
                     "reason": f"robots.txt blocks {blocked:.0%} of answer-engine crawlers from this page"})
    if re.search(r"\b(noindex|none)\b", page.robots_directives):
        caps.append({"cap": 20.0, "reason": "page is marked noindex"})
    elif re.search(r"\bnosnippet\b", page.robots_directives):
        caps.append({"cap": 40.0, "reason": "page is marked nosnippet, so engines may not quote it"})
    if stuffed:
        caps.append({"cap": 50.0, "reason": "text looks keyword-stuffed; content checks discounted"})
    uncapped = score
    for c in caps:
        score = min(score, c["cap"])
    score = round(score, 1)

    # Priority = points at stake, high-impact first
    fixes = sorted((f for f in findings if f.status in ("fail", "warn")),
                   key=lambda f: (IMPACT_ORDER[f.impact], -(f.max - f.earned)))
    facts = extract_facts(ctx) if page_type == "product" else {}

    return {
        "url": url,
        "status": status,
        "page_type": page_type,
        "score": score,
        "uncapped_score": uncapped,
        "caps": caps,
        "grade": grade(score),
        "categories": categories,
        "findings": [f.to_dict() for f in findings],
        "top_fixes": [f.to_dict() for f in fixes[:8]],
        "extractable_facts": facts,
        "facts_coverage": round(100 * sum(1 for v in facts.values() if v) / len(facts), 1) if facts else None,
        "crawlers": site.robots.crawler_report(urlparse(url).path or "/"),
        "stats": {"words": page.word_count, "jsonld_entities": page.jsonld_count,
                  "microdata_entities": page.microdata_count, "lang": page.lang,
                  "repetition": round(page.repetition_ratio, 3),
                  "text_checks_supported": (page.lang or "en").split("-")[0].lower() in C.SUPPORTED_LANGS,
                  "schema_types": sorted({t for n in page.jsonld for t in _as_list(n.get("@type"))})},
    }


_PRODUCT_URL = re.compile(r"/(products?|p|item|dp|shop/[^/]+/[^/]+)/[^/?#]+", re.I)
_CATEGORY_URL = re.compile(r"/(collections?|category|categories|c|women|men)/[^/?#]+/?$", re.I)


def analyze(url: str, fetcher: Optional[Fetcher] = None, sample: int = 0) -> Dict[str, Any]:
    """
    Analyze one URL. With sample > 0, also follow up to `sample` internal links
    that look like product/category pages and report a site-level average.
    """
    if not re.match(r"^https?://", url):
        url = "https://" + url
    own = fetcher is None
    fetcher = fetcher or HttpFetcher()
    try:
        site = load_site_context(url, fetcher)
        res = fetcher.get(url)
        if not res.ok:
            return {"url": url, "error": res.error or f"HTTP {res.status}", "status": res.status}
        main = analyze_page(res.url, res.text, site, res.status, res.headers)
        result: Dict[str, Any] = {"url": res.url, "pages": [main], "site": {
            "robots_txt": site.robots.present, "llms_txt": bool(site.llms_txt), "sitemap": site.sitemap_found}}
        if sample > 0:
            links = Page(res.url, res.text).internal_links()
            products = [l for l in links if _PRODUCT_URL.search(urlparse(l).path)]
            cats = [l for l in links if _CATEGORY_URL.search(urlparse(l).path)]
            picks = list(dict.fromkeys(products[: max(1, sample - 1)] + cats[:1]))[:sample]
            for link in picks:
                if link == res.url:
                    continue
                r = fetcher.get(link)
                if r.ok:
                    result["pages"].append(analyze_page(r.url, r.text, site, r.status, r.headers))
        scores = [p["score"] for p in result["pages"]]
        result["site_score"] = round(sum(scores) / len(scores), 1)
        result["site_grade"] = grade(result["site_score"])
        return result
    finally:
        if own and hasattr(fetcher, "close"):
            fetcher.close()
