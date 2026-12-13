from pathlib import Path

from fastapi.testclient import TestClient

from src.aeo.analyzer import analyze
from src.aeo.fetcher import StaticFetcher
from src.aeo.robots import RobotsPolicy

FIX = Path(__file__).parent / "fixtures"
ROOT = "https://shop.example"


def site(page_path, html, robots="User-agent: *\nAllow: /\nSitemap: https://shop.example/sitemap.xml\n", llms=None):
    pages = {f"{ROOT}{page_path}": html}
    if robots is not None:
        pages[f"{ROOT}/robots.txt"] = robots
    if llms:
        pages[f"{ROOT}/llms.txt"] = llms
    return StaticFetcher(pages)


def fixture(name):
    return (FIX / name).read_text()


def finding(page, fid):
    return next(f for f in page["findings"] if f["id"] == fid)


# ---- robots -----------------------------------------------------------------
def test_robots_specific_group_beats_wildcard():
    rp = RobotsPolicy("User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nUser-agent: PerplexityBot\nDisallow: /\n")
    assert rp.is_allowed("Googlebot", "/products/x")
    assert not rp.is_allowed("GPTBot", "/")
    assert not rp.is_allowed("PerplexityBot", "/products/x")


def test_robots_longest_match_and_wildcards():
    rp = RobotsPolicy("User-agent: *\nDisallow: /products/\nAllow: /products/*-dress$\n")
    assert rp.is_allowed("ClaudeBot", "/products/linen-dress")
    assert not rp.is_allowed("ClaudeBot", "/products/linen-dress/reviews")
    assert rp.is_allowed("ClaudeBot", "/about")


def test_missing_robots_allows_everything():
    rp = RobotsPolicy(None)
    assert not rp.present and all(r["allowed"] for r in rp.crawler_report())


# ---- full analysis ----------------------------------------------------------
def test_good_pdp_scores_high_and_extracts_facts():
    res = analyze(f"{ROOT}/products/linen-midi-dress",
                  fetcher=site("/products/linen-midi-dress", fixture("good_pdp.html"), llms="# Maison Exemple\nLinen clothing brand."))
    page = res["pages"][0]
    assert page["page_type"] == "product"
    assert page["score"] >= 90, page["top_fixes"]
    facts = page["extractable_facts"]
    assert facts["price"] == "189.00 USD"
    assert facts["colors"] == "Black" and facts["sizes"] == "S"
    assert "linen" in facts["materials"].lower()
    assert facts["fit"]
    assert facts["rating"].startswith("4.6")
    assert page["facts_coverage"] == 100.0


def test_spa_pdp_blocked_crawlers_scores_low():
    robots = "User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nUser-agent: PerplexityBot\nUser-agent: GPTBot\nDisallow: /\n"
    res = analyze(f"{ROOT}/products/coat", fetcher=site("/products/coat", fixture("spa_pdp.html"), robots=robots))
    page = res["pages"][0]
    assert page["score"] < 40
    assert finding(page, "server_rendered")["status"] == "fail"
    assert finding(page, "search_crawlers")["status"] == "fail"
    assert finding(page, "indexable")["status"] == "warn"  # max-snippet:0
    assert finding(page, "training_crawlers")["max"] == 0  # informational, not scored
    assert page["top_fixes"][0]["impact"] == "high"


def test_broken_jsonld_is_reported_and_text_fallback_detects_product():
    res = analyze(f"{ROOT}/products/wool-coat", fetcher=site("/products/wool-coat", fixture("broken_jsonld.html")))
    page = res["pages"][0]
    assert page["page_type"] == "product"
    assert finding(page, "jsonld_valid")["status"] == "fail"
    assert finding(page, "product_schema")["earned"] == 0
    assert page["extractable_facts"]["price"] == "$420"


def test_category_and_editorial_page_types():
    cat = '<html><body><h1>Dresses</h1><a href="/products/a">A</a></body></html>'
    ed = ('<html><head><script type="application/ld+json">{"@type":"BlogPosting","headline":"How to style linen",'
          '"author":{"@type":"Person","name":"Ana"},"datePublished":"2026-05-01"}</script></head><body><h1>x</h1></body></html>')
    fetcher = StaticFetcher({f"{ROOT}/collections/dresses": cat, f"{ROOT}/journal/linen": ed})
    c = analyze(f"{ROOT}/collections/dresses", fetcher=fetcher)["pages"][0]
    e = analyze(f"{ROOT}/journal/linen", fetcher=fetcher)["pages"][0]
    assert c["page_type"] == "category" and any(f["id"] == "listing_schema" for f in c["findings"])
    assert e["page_type"] == "editorial" and finding(e, "article_schema")["status"] == "pass"
    assert not any(f["id"] == "product_schema" for f in c["findings"] + e["findings"])


def test_sampling_follows_product_links():
    home = '<html><body><h1>Shop</h1><a href="/products/linen-midi-dress">Dress</a><a href="/about">About</a></body></html>'
    fetcher = StaticFetcher({f"{ROOT}/": home, f"{ROOT}/products/linen-midi-dress": fixture("good_pdp.html")})
    res = analyze(f"{ROOT}/", fetcher=fetcher, sample=3)
    assert [p["page_type"] for p in res["pages"]] == ["home", "product"]
    assert res["site_score"] == round(sum(p["score"] for p in res["pages"]) / 2, 1)


def test_fetch_error_is_returned():
    res = analyze(f"{ROOT}/missing", fetcher=StaticFetcher({}))
    assert res["error"] == "HTTP 404"


# ---- API --------------------------------------------------------------------
def test_api_analyze_html_and_ui():
    from src.main import app

    client = TestClient(app)
    r = client.post("/api/analyze-html", json={"url": f"{ROOT}/products/x", "html": fixture("good_pdp.html"),
                                               "fetch_site_files": False})
    assert r.status_code == 200 and r.json()["page_type"] == "product"
    ui = client.get("/")
    assert ui.status_code == 200 and "Fashion AEO Analyzer" in ui.text
