"""
AEO checks for fashion pages.

Each check returns a Finding with points earned out of a maximum. Checks that do
not apply to the detected page type return None and are left out of the score.
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from typing import Any, Callable, Dict, List, Optional
from urllib.parse import urlparse

from .page import Page, _as_list
from .robots import RobotsPolicy

# ---------------------------------------------------------------------------
# Categories and their weight in the overall score
# ---------------------------------------------------------------------------
CATEGORIES: Dict[str, Dict[str, Any]] = {
    "crawler_access": {"label": "AI crawler access", "weight": 20},
    "structured_data": {"label": "Structured data", "weight": 25},
    "answerability": {"label": "Answerable product content", "weight": 25},
    "technical": {"label": "Technical readability", "weight": 15},
    "trust": {"label": "Entity & trust signals", "weight": 15},
}

# Text patterns cover English, French, German, Spanish and Italian, the main fashion e-commerce languages.
SUPPORTED_LANGS = ("en", "fr", "de", "es", "it")
FABRICS = (
    r"cotton|organic cotton|linen|wool|merino|cashmere|silk|polyester|recycled polyester|nylon|polyamide|"
    r"elastane|spandex|lycra|viscose|rayon|lyocell|tencel|modal|leather|suede|denim|acrylic|alpaca|mohair|hemp|"
    r"coton|lin|laine|soie|cachemire|cuir|daim|élasthanne|polyamide|"            # fr
    r"baumwolle|leinen|wolle|seide|kaschmir|leder|elasthan|polyamid|viskose|"      # de
    r"algodón|algodon|lino|lana|seda|cuero|poliéster|elastano|viscosa|"           # es
    r"cotone|seta|pelle|poliestere|poliammide"                                    # it
)
RE_COMPOSITION = re.compile(rf"\b\d{{1,3}}\s?%\s?(?:{FABRICS})\b", re.I)
RE_MATERIAL_ANY = re.compile(
    rf"\b(?:made (?:from|of|in)|fabric|material|composition|matière|tissu|stoff|tejido|composición|tessuto|"
    rf"composizione)\b.{{0,60}}\b(?:{FABRICS})\b", re.I)
RE_FIT = re.compile(
    r"\b(true to size|runs (?:small|large|big)|size (?:up|down)|relaxed fit|slim fit|regular fit|oversized fit|"
    r"tailored fit|loose fit|model (?:is|wears|is wearing)[^.]{0,40}(?:size|cm|ft|\d)|fits? (?:true|small|large)|"
    r"taille (?:normalement|grand|petit)|coupe (?:ample|ajustée|droite|oversize)|le mannequin (?:porte|mesure)|"
    r"fällt (?:normal|klein|groß|gross|weit) aus|passform|das model trägt|"
    r"talla (?:normal|grande|pequeña)|corte (?:holgado|ajustado|recto)|la modelo (?:lleva|mide)|"
    r"veste (?:regolare|piccolo|grande)|vestibilità|la modella indossa)",
    re.I,
)
RE_SIZE_GUIDE = re.compile(
    r"\b(size (?:guide|chart)|sizing (?:guide|chart|info)|find your size|measurements?|guide des tailles|"
    r"größentabelle|grössentabelle|größenberater|guía de tallas|tabla de tallas|guida alle taglie|tabella (?:delle )?taglie)\b",
    re.I)
RE_CARE = re.compile(
    r"\b(machine wash|hand wash|dry clean|do not (?:tumble|bleach|iron)|care instructions?|wash (?:cold|at \d+)|"
    r"lavage (?:en machine|à la main)|lavable en machine|nettoyage à sec|maschinenwäsche|handwäsche|pflegehinweise|"
    r"chemische reinigung|lavar a máquina|lavado a (?:máquina|mano)|lavaggio (?:in lavatrice|a mano))\b", re.I)
RE_RETURNS = re.compile(
    r"\b(free returns?|return policy|returns? within|\d+[- ]day returns?|easy returns?|free exchanges?|exchanges? within|"
    r"retours? gratuits?|retours? sous \d+|kostenlose rücksendung|rückgabe(?:recht)? (?:innerhalb|von)|"
    r"devoluci(?:ón|ones) gratuitas?|devoluciones en \d+|resi? gratuit[oi]|reso entro)\b", re.I)
RE_SHIPPING = re.compile(
    r"\b(free (?:shipping|delivery)|ships? (?:in|within)|delivery (?:in|within|times?)|express delivery|"
    r"livraison (?:gratuite|offerte|en \d)|kostenloser versand|lieferung in|envío gratuito|envío en|"
    r"spedizione gratuita|spedizione in)\b", re.I)
RE_PRICE = re.compile(r"(?:[$€£¥]|USD|EUR|GBP|AUD|CAD|SGD|CHF)\s?\d[\d,.]*|\d[\d,.]*\s?(?:USD|EUR|GBP|AUD|CAD|SGD|CHF|€|£)")
RE_ORIGIN = re.compile(
    r"\b(made in [A-Z][a-z]+|ethically made|organic|recycled|certified|GOTS|OEKO-TEX|B Corp|fair trade|"
    r"fabriqué en|hergestellt in|hecho en|fatto in|made in italy|biologique|recyclé|recycelt|reciclado|riciclato)\b", re.I)
RE_QUESTION_HEADING = re.compile(
    r"^¿?(how|what|which|why|when|where|is|are|can|does|do|should|will|comment|quel|quelle|est-ce|puis-je|"
    r"wie|was|welche|ist|kann|cómo|qué|cuál|puedo|come|quale|posso)\b.*\?$", re.I)
RE_FAQ_HEADING = re.compile(r"\b(faq|frequently asked|questions|fragen|preguntas|domande)\b", re.I)
RE_ADD_TO_CART = re.compile(
    r"add to (?:cart|bag|basket)|ajouter au panier|in den warenkorb|añadir a la (?:cesta|bolsa)|añadir al carrito|"
    r"aggiungi al carrello", re.I)
RE_PRODUCT_PATH = re.compile(r"/(products?|p|item|dp|produits?|produkte?|productos?|prodott[oi]|artikel)/[^/]+")
RE_CATEGORY_PATH = re.compile(
    r"/(collections?|category|categories|c|shop|women|men|kids|new-arrivals|new-in|sale|femme|homme|damen|herren|"
    r"mujer|hombre|donna|uomo)(/|$)")


@dataclass
class Finding:
    id: str
    category: str
    title: str
    status: str  # pass | warn | fail | info
    earned: float
    max: float
    detail: str
    recommendation: Optional[str] = None
    impact: str = "medium"  # high | medium | low

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def _finding(id, category, title, ratio, max_pts, detail, rec=None, impact="medium", warn_below=1.0, fail_below=0.4):
    ratio = max(0.0, min(1.0, ratio))
    status = "pass" if ratio >= warn_below else ("warn" if ratio >= fail_below else "fail")
    return Finding(id, category, title, status, round(ratio * max_pts, 2), max_pts, detail,
                   None if status == "pass" else rec, impact)


# ---------------------------------------------------------------------------
# Page-type detection
# ---------------------------------------------------------------------------
def detect_page_type(page: Page) -> str:
    # A listing that marks up its items as Products is a category page, not a product page.
    if page.entities("CollectionPage", "ItemList", "OfferCatalog") and len(page.entities("Product")) >= 2 \
            and not page.entities("ProductGroup"):
        return "category"
    if page.entities("Product", "ProductGroup") or (page.meta("og:type") or "").lower().startswith("product"):
        return "product"
    if page.entities("Article", "BlogPosting", "NewsArticle"):
        return "editorial"
    if page.entities("CollectionPage", "ItemList", "OfferCatalog"):
        return "category"
    path = urlparse(page.url).path.lower()
    # A product URL is a product page even when its content is hidden behind JavaScript;
    # that is exactly the case the product checks should penalise.
    if RE_PRODUCT_PATH.search(path):
        return "product"
    if RE_CATEGORY_PATH.search(path):
        return "category"
    if re.search(r"/(blog|journal|editorial|stories|magazine|guides?)/", path):
        return "editorial"
    if path in ("", "/"):
        return "home"
    # No URL hint: one or two cart buttons is a product page; many (quick-add tiles) or many
    # product links is a listing.
    carts = len(RE_ADD_TO_CART.findall(page.text))
    product_links = sum(1 for l in page.internal_links() if RE_PRODUCT_PATH.search(urlparse(l).path.lower()))
    if carts >= 3 or product_links >= 6:
        return "category"
    if carts:
        return "product"
    return "other"


# ---------------------------------------------------------------------------
# Context passed to every check
# ---------------------------------------------------------------------------
@dataclass
class Context:
    page: Page
    page_type: str
    robots: RobotsPolicy
    llms_txt: Optional[str]
    sitemap_found: bool

    @property
    def product(self) -> Optional[Dict[str, Any]]:
        # A ProductGroup's variants are nested Products, so prefer the group as the parent entity.
        items = self.page.entities("ProductGroup") or self.page.entities("Product")
        return items[0] if items else None

    @property
    def offers(self) -> List[Dict[str, Any]]:
        p = self.product or {}
        offers = []
        for o in _as_list(p.get("offers")):
            if isinstance(o, dict):
                offers.append(o)
                offers.extend(x for x in _as_list(o.get("offers")) if isinstance(x, dict))
        for variant in _as_list(p.get("hasVariant")):
            if isinstance(variant, dict):
                offers.extend(o for o in _as_list(variant.get("offers")) if isinstance(o, dict))
        return offers


# ---------------------------------------------------------------------------
# 1. AI crawler access
# ---------------------------------------------------------------------------
def check_search_crawlers(ctx: Context) -> Finding:
    path = urlparse(ctx.page.url).path or "/"
    report = [r for r in ctx.robots.crawler_report(path) if r["purpose"] == "search"]
    blocked = [r["agent"] for r in report if not r["allowed"]]
    ratio = 1 - len(blocked) / len(report)
    detail = "All answer-engine crawlers may fetch this page." if not blocked else f"Blocked: {', '.join(blocked)}."
    if not ctx.robots.present:
        detail = "No robots.txt found; every crawler is allowed by default. " + detail
    return _finding("search_crawlers", "crawler_access", "Answer-engine crawlers can fetch the page", ratio, 12, detail,
                    "Allow the search/browsing user agents (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, "
                    "PerplexityBot, Googlebot, Bingbot, Applebot) in robots.txt. Blocking them removes the page from "
                    "AI answers and citations.", "high", fail_below=0.85)


def check_training_crawlers(ctx: Context) -> Finding:
    report = [r for r in ctx.robots.crawler_report("/") if r["purpose"] == "training"]
    blocked = [r["agent"] for r in report if not r["allowed"]]
    detail = ("Training crawlers allowed." if not blocked else
              f"Training crawlers blocked: {', '.join(blocked)}. This is a legitimate business choice; it does not "
              "stop live AI search from citing you, but reduces how well models know the brand.")
    return Finding("training_crawlers", "crawler_access", "Model-training crawler policy", "info", 0, 0, detail,
                   None, "low")


def check_llms_txt(ctx: Context) -> Finding:
    ok = bool(ctx.llms_txt and len(ctx.llms_txt.strip()) > 20)
    return _finding("llms_txt", "crawler_access", "llms.txt published", 1.0 if ok else 0.0, 3,
                    "Found /llms.txt." if ok else "No /llms.txt at the site root.",
                    "Publish /llms.txt with a short brand summary and links to size guides, materials, care, shipping "
                    "and returns pages. Cheap to do; adoption by answer engines is still emerging.", "low")


def check_sitemap(ctx: Context) -> Finding:
    ok = ctx.sitemap_found or bool(ctx.robots.sitemaps)
    return _finding("sitemap", "crawler_access", "XML sitemap discoverable", 1.0 if ok else 0.0, 5,
                    "Sitemap found." if ok else "No sitemap in robots.txt or at /sitemap.xml.",
                    "Reference a sitemap (with product URLs and lastmod dates) in robots.txt so crawlers find new "
                    "drops and restocks quickly.", "medium")


# ---------------------------------------------------------------------------
# 2. Structured data
# ---------------------------------------------------------------------------
def check_product_schema(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "product":
        return None
    p = ctx.product
    if not p:
        return _finding("product_schema", "structured_data", "Product schema present", 0, 10,
                        "No schema.org Product found in JSON-LD or microdata.",
                        "Add a JSON-LD Product block with name, image, description, brand, sku/gtin and offers.", "high")
    fields = {"name": p.get("name"), "image": p.get("image"), "description": p.get("description"),
              "brand": p.get("brand"), "sku/gtin": p.get("sku") or p.get("gtin") or p.get("gtin13") or p.get("gtin12")
              or p.get("mpn") or p.get("productGroupID")}
    missing = [k for k, v in fields.items() if not v]
    return _finding("product_schema", "structured_data", "Product schema is complete", 1 - len(missing) / len(fields), 10,
                    "Product schema has all core fields." if not missing else f"Product schema is missing: {', '.join(missing)}.",
                    f"Add {', '.join(missing)} to the Product JSON-LD.", "high")


def check_offer_schema(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "product":
        return None
    offers = ctx.offers
    if not offers:
        return _finding("offer_schema", "structured_data", "Price & availability in schema", 0, 6,
                        "No Offer with price/availability.",
                        "Add offers{price, priceCurrency, availability} so assistants can answer 'how much' and "
                        "'is it in stock'.", "high")
    o = offers[0]
    have = [bool(o.get("price") or o.get("lowPrice")), bool(o.get("priceCurrency")), bool(o.get("availability"))]
    return _finding("offer_schema", "structured_data", "Price & availability in schema", sum(have) / 3, 6,
                    f"{len(offers)} offer(s); price/currency/availability: {have}.",
                    "Fill price, priceCurrency and availability on every Offer.", "high")


def check_apparel_attributes(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "product" or not ctx.product:
        return None
    p = ctx.product
    variants = [v for v in _as_list(p.get("hasVariant")) if isinstance(v, dict)]
    pool = [p] + variants
    attrs = {
        "color": any(x.get("color") for x in pool),
        "material": any(x.get("material") for x in pool),
        "size": any(x.get("size") for x in pool) or bool(p.get("variesBy")),
        "audience/gender": any(x.get("audience") or x.get("suggestedGender") for x in pool),
    }
    missing = [k for k, v in attrs.items() if not v]
    return _finding("apparel_attributes", "structured_data", "Apparel attributes (color, material, size)",
                    1 - len(missing) / len(attrs), 5,
                    "Apparel attributes present." if not missing else f"Missing apparel attributes: {', '.join(missing)}.",
                    "Add color, material, size (or a ProductGroup with hasVariant + variesBy) and audience. These are "
                    "the facts shoppers filter on when they ask an assistant ('black linen midi dress in size 8').", "high")


def check_reviews_schema(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "product" or not ctx.product:
        return None
    p = ctx.product
    ok = bool(p.get("aggregateRating") or p.get("review"))
    return _finding("reviews_schema", "structured_data", "Ratings & reviews in schema", 1.0 if ok else 0.0, 4,
                    "aggregateRating/review present." if ok else "No aggregateRating or review on Product.",
                    "Expose aggregateRating (and a few review snippets incl. fit feedback). Assistants lean heavily on "
                    "review consensus for 'is it worth it' and 'does it run small' questions.", "medium")


def check_policy_schema(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "product":
        return None
    offers = ctx.offers
    org = ctx.page.entities("Organization", "OnlineStore", "Store", "Corporation")
    has_return = any(o.get("hasMerchantReturnPolicy") for o in offers) or any(x.get("hasMerchantReturnPolicy") for x in org) \
        or bool(ctx.page.entities("MerchantReturnPolicy"))
    has_ship = any(o.get("shippingDetails") for o in offers) or bool(ctx.page.entities("OfferShippingDetails"))
    return _finding("policy_schema", "structured_data", "Return & shipping policy in schema", (has_return + has_ship) / 2, 4,
                    f"Return policy: {'yes' if has_return else 'no'}; shipping details: {'yes' if has_ship else 'no'}.",
                    "Add MerchantReturnPolicy and OfferShippingDetails (on the Offer or the Organization).", "medium")


def check_breadcrumbs(ctx: Context) -> Optional[Finding]:
    if ctx.page_type == "home":
        return None
    ok = bool(ctx.page.entities("BreadcrumbList"))
    return _finding("breadcrumbs", "structured_data", "BreadcrumbList schema", 1.0 if ok else 0.0, 3,
                    "BreadcrumbList present." if ok else "No BreadcrumbList.",
                    "Add BreadcrumbList so engines understand where the item sits (Women > Dresses > Midi).", "low")


def check_listing_schema(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "category":
        return None
    ok = bool(ctx.page.entities("ItemList", "CollectionPage", "OfferCatalog"))
    return _finding("listing_schema", "structured_data", "Collection / ItemList schema", 1.0 if ok else 0.0, 8,
                    "ItemList/CollectionPage present." if ok else "No ItemList or CollectionPage schema.",
                    "Mark up category pages as CollectionPage with an ItemList of product URLs.", "medium")


def check_article_schema(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "editorial":
        return None
    arts = ctx.page.entities("Article", "BlogPosting", "NewsArticle")
    a = arts[0] if arts else {}
    have = [bool(a), bool(a.get("author")), bool(a.get("datePublished") or a.get("dateModified")), bool(a.get("headline"))]
    return _finding("article_schema", "structured_data", "Article schema with author & date", sum(have) / 4, 8,
                    f"Article/author/date/headline: {have}.",
                    "Use Article/BlogPosting with headline, author (a real stylist/editor) and dates.", "medium")


def check_faq_schema(ctx: Context) -> Finding:
    ok = bool(ctx.page.entities("FAQPage", "QAPage"))
    return _finding("faq_schema", "structured_data", "FAQ / Q&A schema", 1.0 if ok else 0.0, 3,
                    "FAQPage/QAPage present." if ok else "No FAQPage or QAPage markup.",
                    "Mark up on-page fit, care and delivery FAQs as FAQPage. Even where Google no longer shows FAQ "
                    "rich results, the question/answer pairs are easy for answer engines to quote.", "low")


def check_jsonld_valid(ctx: Context) -> Finding:
    n = ctx.page.jsonld_errors
    return _finding("jsonld_valid", "structured_data", "JSON-LD parses cleanly", 1.0 if n == 0 else 0.0, 2,
                    "All JSON-LD blocks parse." if n == 0 else f"{n} JSON-LD block(s) failed to parse.",
                    "Fix the invalid JSON-LD (trailing commas, unescaped quotes); invalid blocks are ignored entirely.",
                    "medium")


# ---------------------------------------------------------------------------
# 3. Answerable product content (fashion specific)
# ---------------------------------------------------------------------------
def _text_check(ctx, id, title, regex, max_pts, rec, impact="high", types=("product",)) -> Optional[Finding]:
    if ctx.page_type not in types:
        return None
    m = regex.search(ctx.page.text)
    return _finding(id, "answerability", title, 1.0 if m else 0.0, max_pts,
                    f'Found: "{m.group(0)}".' if m else "Not found in the server-rendered text.", rec, impact)


def check_materials(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "product":
        return None
    comp = RE_COMPOSITION.search(ctx.page.text)
    loose = RE_MATERIAL_ANY.search(ctx.page.text)
    ratio = 1.0 if comp else (0.5 if loose else 0.0)
    detail = f'Composition: "{comp.group(0)}".' if comp else (f'Material mentioned: "{loose.group(0)}".' if loose
                                                                  else "No fabric/material information in the text.")
    return _finding("materials", "answerability", "Fabric composition stated", ratio, 5, detail,
                    "State exact composition (e.g. '100% organic cotton', '70% wool, 30% polyamide') in plain text, "
                    "not only in an image or a collapsed JS tab.", "high")


def check_fit(ctx):
    return _text_check(ctx, "fit", "Fit guidance (true to size, model size)", RE_FIT, 5,
                       "Add fit guidance in words: 'Runs small, size up', 'Relaxed fit', 'Model is 5'10\" and wears "
                       "size S'. Fit is the most asked fashion question in AI shopping.")


def check_size_guide(ctx):
    return _text_check(ctx, "size_guide", "Size guide reachable", RE_SIZE_GUIDE, 3,
                       "Link a crawlable HTML size chart (not an image or modal-only) from the product page.", "medium")


def check_care(ctx):
    return _text_check(ctx, "care", "Care instructions", RE_CARE, 2,
                       "Add care instructions as text (machine wash cold, dry flat...).", "low")


def check_returns(ctx):
    return _text_check(ctx, "returns", "Returns policy stated on page", RE_RETURNS, 3,
                       "Summarise the returns window on the page itself ('Free returns within 30 days').", "medium",
                       types=("product", "category", "home"))


def check_shipping(ctx):
    return _text_check(ctx, "shipping", "Shipping / delivery info", RE_SHIPPING, 2,
                       "State delivery times and thresholds ('Free delivery over $100, 2-4 days').", "low",
                       types=("product", "category", "home"))


def check_visible_price(ctx):
    return _text_check(ctx, "visible_price", "Price visible in HTML", RE_PRICE, 2,
                       "Render the price server-side so it exists in the HTML, not only after JavaScript runs.", "medium")


def check_description_depth(ctx: Context) -> Optional[Finding]:
    if ctx.page_type not in ("product", "category", "editorial"):
        return None
    targets = {"product": 120, "category": 150, "editorial": 600}
    wc = ctx.page.word_count
    target = targets[ctx.page_type]
    return _finding("description_depth", "answerability", "Enough descriptive text", wc / target, 4,
                    f"{wc} words of server-rendered text (target ≥ {target} for a {ctx.page_type} page).",
                    "Write a descriptive paragraph that answers who it's for, occasion, styling and how it compares; "
                    "category pages benefit from a short buying-guide intro.", "medium", fail_below=0.5)


def check_question_content(ctx: Context) -> Finding:
    heads = ctx.page.headings()
    q = [h for h in heads if RE_QUESTION_HEADING.match(h.strip())]
    faq_word = any(RE_FAQ_HEADING.search(h) for h in heads)
    ratio = 1.0 if (len(q) >= 2 or (q and faq_word)) else (0.5 if (q or faq_word) else 0.0)
    return _finding("question_content", "answerability", "Question-led content (Q&A, FAQs)", ratio, 3,
                    f"{len(q)} question-style heading(s)." + (" FAQ section found." if faq_word else ""),
                    "Add a short Q&A block in the words shoppers use ('Is this dress see-through?', 'Can I wear it to a "
                    "wedding?'). Answer engines lift these almost verbatim.", "medium")


def check_repetition(ctx: Context) -> Finding:
    r = ctx.page.repetition_ratio
    ratio = 1.0 if r < 0.15 else (0.5 if r < 0.3 else 0.0)
    return _finding("repetition", "answerability", "Text is not repetitive or keyword-stuffed", ratio, 2,
                    f"{r:.0%} of 6-word phrases are repeats.",
                    "Remove repeated boilerplate or keyword blocks. Stuffed text is not a reliable source for an "
                    "answer engine, and the analyzer heavily discounts content checks on such pages.", "high",
                    fail_below=0.5)


def check_sustainability(ctx: Context) -> Optional[Finding]:
    if ctx.page_type not in ("product", "home", "category"):
        return None
    m = RE_ORIGIN.search(ctx.page.text)
    return _finding("sustainability", "answerability", "Origin / sustainability facts", 1.0 if m else 0.0, 1,
                    f'Found: "{m.group(0)}".' if m else "No origin or certification claims found.",
                    "If true, state where it's made and any certifications. 'Sustainable X brands' is a common "
                    "AI-answer query.", "low")


# ---------------------------------------------------------------------------
# 4. Technical readability
# ---------------------------------------------------------------------------
def check_indexable(ctx: Context) -> Finding:
    d = ctx.page.robots_directives
    blocked = [x for x in ("noindex", "nosnippet", "none") if re.search(rf"\b{x}\b", d)]
    snippet = re.search(r"max-snippet\s*:\s*(-?\d+)", d)
    limited = snippet is not None and 0 <= int(snippet.group(1)) < 50
    ratio = 0.0 if blocked else (0.5 if limited else 1.0)
    detail = f"robots directives: '{d or 'none'}'."
    return _finding("indexable", "technical", "Indexable and quotable (no noindex / nosnippet)", ratio, 4, detail,
                    "Remove noindex/nosnippet (and tiny max-snippet limits) from pages you want quoted in AI answers.",
                    "high")


def check_server_rendered(ctx: Context) -> Finding:
    spa = ctx.page.has_spa_shell()
    wc = ctx.page.word_count
    ratio = 0.0 if spa else min(1.0, wc / 80)
    return _finding("server_rendered", "technical", "Content is server-rendered", ratio, 4,
                    f"{wc} words in raw HTML" + ("; looks like an empty JavaScript app shell." if spa else "."),
                    "Most AI crawlers do not run JavaScript. Server-render (SSR/SSG) product name, price, description, "
                    "materials and fit info.", "high", fail_below=0.5)


def check_title_meta(ctx: Context) -> Finding:
    title, desc = ctx.page.title or "", ctx.page.meta("description") or ""
    score = (0.5 if 10 <= len(title) <= 70 else (0.25 if title else 0)) + (0.5 if 50 <= len(desc) <= 170 else (0.25 if desc else 0))
    return _finding("title_meta", "technical", "Title & meta description", score, 2,
                    f"Title {len(title)} chars; meta description {len(desc)} chars.",
                    "Use a specific title (brand + product + key attribute) and a 50–160 char meta description.", "low")


def check_headings(ctx: Context) -> Finding:
    h1 = ctx.page.headings(1)
    ratio = 1.0 if len(h1) == 1 else (0.5 if h1 else 0.0)
    return _finding("headings", "technical", "Single clear H1", ratio, 1, f"{len(h1)} H1 tag(s).",
                    "Use exactly one H1 naming the product or collection.", "low")


def check_canonical_lang(ctx: Context) -> Finding:
    have = [bool(ctx.page.canonical), bool(ctx.page.lang)]
    return _finding("canonical_lang", "technical", "Canonical URL & language", sum(have) / 2, 2,
                    f"canonical: {ctx.page.canonical or 'missing'}; lang: {ctx.page.lang or 'missing'}.",
                    "Set <link rel=canonical> (colour/size variants pointing to one URL) and <html lang>.", "low")


def check_image_alt(ctx: Context) -> Finding:
    imgs = [i for i in ctx.page.images() if i["src"]]
    if not imgs:
        return _finding("image_alt", "technical", "Descriptive image alt text", 0.0, 2, "No images in the HTML.",
                        "Render product images in HTML with descriptive alt text.", "low")
    good = [i for i in imgs if i["alt"] and len(i["alt"].strip()) >= 8]
    return _finding("image_alt", "technical", "Descriptive image alt text", len(good) / len(imgs), 2,
                    f"{len(good)}/{len(imgs)} images have descriptive alt text.",
                    "Describe garment, colour and view in alt text ('Black linen midi dress, back view'). Multimodal "
                    "engines use it to match visual queries.", "low", warn_below=0.8)


# ---------------------------------------------------------------------------
# 5. Entity & trust signals
# ---------------------------------------------------------------------------
def check_organization(ctx: Context) -> Finding:
    orgs = ctx.page.entities("Organization", "OnlineStore", "Store", "Corporation", "Brand")
    o = orgs[0] if orgs else {}
    have = [bool(o), bool(o.get("logo")), bool(o.get("sameAs"))]
    return _finding("organization", "trust", "Organization / brand entity", sum(have) / 3, 5,
                    f"Organization: {'yes' if o else 'no'}; logo: {'yes' if have[1] else 'no'}; "
                    f"sameAs links: {len(_as_list(o.get('sameAs')))}.",
                    "Add Organization JSON-LD with logo and sameAs links (Instagram, TikTok, Wikipedia, Wikidata) so "
                    "engines resolve the brand as one entity.", "medium")


def check_open_graph(ctx: Context) -> Finding:
    keys = ["og:title", "og:description", "og:image", "og:type"]
    have = [bool(ctx.page.meta(k)) for k in keys]
    return _finding("open_graph", "trust", "Open Graph tags", sum(have) / 4, 3,
                    f"{sum(have)}/4 core OG tags present.",
                    "Add og:title, og:description, og:image and og:type (product for PDPs).", "low")


def check_visible_reviews(ctx: Context) -> Optional[Finding]:
    if ctx.page_type != "product":
        return None
    m = re.search(r"\b(\d[\d,]*\s+reviews?|\d(?:\.\d)?\s*(?:out of 5|/5|stars?))\b", ctx.page.text, re.I)
    return _finding("visible_reviews", "trust", "Reviews visible in HTML", 1.0 if m else 0.0, 4,
                    f'Found: "{m.group(0)}".' if m else "No review count or rating text in the raw HTML.",
                    "Render at least the rating summary and a few reviews server-side; review widgets loaded by "
                    "third-party JavaScript are usually invisible to AI crawlers.", "medium")


def check_trust_pages(ctx: Context) -> Finding:
    links = " ".join(ctx.page.internal_links()).lower()
    found = [k for k in ("about", "contact", "return", "shipping", "size") if k in links]
    return _finding("trust_pages", "trust", "Links to about/contact/policy pages", len(found) / 5, 3,
                    f"Linked: {', '.join(found) or 'none'}.",
                    "Link about, contact, shipping, returns and size-guide pages from every template (usually the footer).",
                    "low", warn_below=0.6)


ALL_CHECKS: List[Callable[[Context], Optional[Finding]]] = [
    check_search_crawlers, check_training_crawlers, check_llms_txt, check_sitemap,
    check_product_schema, check_offer_schema, check_apparel_attributes, check_reviews_schema, check_policy_schema,
    check_breadcrumbs, check_listing_schema, check_article_schema, check_faq_schema, check_jsonld_valid,
    check_materials, check_fit, check_size_guide, check_care, check_returns, check_shipping, check_visible_price,
    check_description_depth, check_question_content, check_repetition, check_sustainability,
    check_indexable, check_server_rendered, check_title_meta, check_headings, check_canonical_lang, check_image_alt,
    check_organization, check_open_graph, check_visible_reviews, check_trust_pages,
]
