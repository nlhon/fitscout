# Fashion AEO Analyzer

Scores a fashion web page (product, collection, editorial or home) for **Answer Engine Optimization**:
how likely ChatGPT, Claude, Perplexity, Gemini, Copilot and Google AI Overviews are to fetch it, understand it,
and quote it when a shopper asks things like *"best black linen midi dress under $200 that runs true to size"*.

See [PRODUCT_VALUE.md](PRODUCT_VALUE.md) for the assessment of this as a product.

## What it checks

| Category (weight) | Examples |
|---|---|
| AI crawler access (20) | robots.txt rules for 14 AI user agents, split into *search* (scored) and *training* (informational); llms.txt; sitemap |
| Structured data (25) | Product / ProductGroup completeness, Offer price + availability, apparel attributes (color, material, size, audience), ratings, MerchantReturnPolicy + shipping, breadcrumbs, FAQ, JSON-LD validity |
| Answerable product content (25) | fabric composition, fit guidance ("runs small", model size), size guide, care, returns, delivery, price in HTML, description depth, Q&A headings, origin/certifications |
| Technical readability (15) | server-rendered vs empty JS shell, noindex / nosnippet / max-snippet, title & meta, H1, canonical, lang, image alt text |
| Entity & trust (15) | Organization with logo + sameAs, Open Graph, reviews visible in raw HTML, links to about/contact/policy pages |

Checks adapt to the detected page type (product checks don't run on a blog post). Structured data is read from
JSON-LD and microdata. Text checks cover English, French, German, Spanish and Italian.

Some conditions cap the score whatever the content, because an engine that can't fetch or quote a page can't use it:

| Condition | Score cap |
|---|---|
| robots.txt blocks every answer-engine crawler | 10 |
| robots.txt blocks some of them | 100 − 70 × share blocked |
| `noindex` | 20 |
| `nosnippet` | 40 |
| Keyword-stuffed text (≥ 30% repeated 6-word phrases) | 50, and content checks count at 25% |

The output includes:

- an overall 0–100 score and grade, per-category scores
- **top fixes** ranked by impact and points at stake
- **"What an AI crawler can state"**: the product facts (price, colours, sizes, materials, fit, care, returns, rating)
  that can be extracted from the raw HTML. Each gap is a question an assistant can't answer from your site.

## Run

```bash
pip install -r requirements.txt

# Web UI + JSON API  →  http://localhost:8010
python -m uvicorn src.main:app --port 8010

# CLI
python cli.py https://brand.com/products/linen-dress
python cli.py https://brand.com --sample 5 --html report.html   # home + 5 sampled product/category pages
python cli.py https://brand.com/products/x --file saved.html    # audit saved or staging HTML
```

API:

- `POST /api/analyze` `{"url": "...", "sample": 0}`
- `POST /api/analyze-html` `{"url": "...", "html": "...", "fetch_site_files": true}`
- `GET /?url=...&sample=3` returns the HTML report

## Tests

```bash
python -m pytest -q
```

The tests run offline against fixtures in `tests/fixtures/` through a `StaticFetcher`.

## Limits

- It reads the raw HTML the way most AI crawlers do and does not execute JavaScript. That is deliberate, but pages
  that only work client-side will score low, even though Googlebot can render them.
- Text checks use patterns for five languages (en, fr, de, es, it); other languages are flagged as under-reported.
- The score measures *readiness*, not actual visibility. It doesn't query ChatGPT/Perplexity to see whether the brand
  is cited; see PRODUCT_VALUE.md for why that is the next feature.
- Some sites block unknown user agents or sit behind bot protection, which returns an error or a challenge page.
