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


# ---- regression tests from the stress test ----------------------------------
from src.aeo.analyzer import SiteContext, analyze_page  # noqa: E402

OPEN = SiteContext(RobotsPolicy("User-agent: *\nAllow: /\n"), None, True)


def test_blocking_all_search_crawlers_caps_score():
    blocked = SiteContext(RobotsPolicy("User-agent: *\nDisallow: /\n"), None, True)
    page = analyze_page(f"{ROOT}/products/linen-midi-dress", fixture("good_pdp.html"), blocked)
    assert page["score"] == 10.0 and page["grade"] == "F"
    assert page["uncapped_score"] > 70
    assert "every answer-engine crawler" in page["caps"][0]["reason"]


def test_noindex_caps_score():
    html = fixture("good_pdp.html").replace("<head>", '<head><meta name="robots" content="noindex">', 1)
    page = analyze_page(f"{ROOT}/products/linen-midi-dress", html, OPEN)
    assert page["score"] <= 20


def test_keyword_stuffing_is_discounted():
    stuffed = ("<html lang=en><body><h1>Dress</h1><p>" + "100% cotton true to size size guide machine wash "
               "free returns free shipping $10 4.5 out of 5 made in Italy " * 20 + "</p></body></html>")
    page = analyze_page(f"{ROOT}/products/a", stuffed, OPEN)
    assert page["stats"]["repetition"] > 0.3
    assert page["categories"]["answerability"]["score"] <= 25
    assert page["score"] <= 50
    assert finding(page, "repetition")["status"] == "fail"


def test_french_page_scores_like_english_equivalent():
    fr = ("<html lang=fr><body><h1>Robe en lin</h1><p>Robe midi 100 % lin. Taille normalement. Guide des tailles. "
          "Lavage en machine à 30°. Retours gratuits sous 30 jours. Livraison gratuite dès 100 €. 189 €</p></body></html>")
    en = ("<html lang=en><body><h1>Linen dress</h1><p>Midi dress 100% linen. Fits true to size. Size guide. "
          "Machine wash at 30. Free returns within 30 days. Free shipping over $100. $189</p></body></html>")
    a = analyze_page("https://x.fr/produits/robe", fr, OPEN)
    b = analyze_page(f"{ROOT}/products/dress", en, OPEN)
    assert a["page_type"] == "product"
    assert abs(a["score"] - b["score"]) < 3


def test_microdata_product_is_recognised():
    md = ('<html><body><div itemscope itemtype="https://schema.org/Product"><h1 itemprop="name">Wool Coat</h1>'
          '<img itemprop="image" src="/c.jpg"><p itemprop="description">Grey wool coat.</p><meta itemprop="sku" content="WC-1">'
          '<div itemprop="brand" itemscope itemtype="https://schema.org/Brand"><span itemprop="name">Exemple</span></div>'
          '<div itemprop="offers" itemscope itemtype="https://schema.org/Offer"><meta itemprop="priceCurrency" content="EUR">'
          '<span itemprop="price">300</span><link itemprop="availability" href="https://schema.org/InStock"></div>'
          '</div></body></html>')
    page = analyze_page(f"{ROOT}/products/coat", md, OPEN)
    assert page["stats"]["microdata_entities"] == 3
    assert finding(page, "product_schema")["status"] == "pass"
    assert page["extractable_facts"]["price"] == "300 EUR"
    assert page["extractable_facts"]["brand"] == "Exemple"


def test_listing_with_quick_add_buttons_is_a_category():
    html = "<html><body><h1>New in</h1>" + "<div>Dress $99 <button>Add to bag</button></div>" * 10 + "</body></html>"
    page = analyze_page(f"{ROOT}/whats-hot", html, OPEN)
    assert page["page_type"] == "category"


def test_bare_exchanges_mention_is_not_a_returns_policy():
    html = "<html><body><h1>Shirt</h1><p>Exchanges? No. Add to cart.</p></body></html>"
    page = analyze_page(f"{ROOT}/products/shirt", html, OPEN)
    assert finding(page, "returns")["status"] == "fail"
