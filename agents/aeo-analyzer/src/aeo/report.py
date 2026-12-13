"""Self-contained HTML report renderer (used by the web UI and the CLI)."""

from __future__ import annotations

from html import escape
from typing import Any, Dict

CSS = """
:root{--bg:#faf9f7;--card:#fff;--ink:#1d1b19;--muted:#6b665f;--line:#e7e3dd;--pass:#2f7d4f;--warn:#b7791f;--fail:#b3261e;--accent:#1d1b19}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif;background:var(--bg);color:var(--ink)}
main{max-width:1040px;margin:0 auto;padding:32px 20px 64px}h1{font-size:26px;margin:0 0 4px}h2{font-size:18px;margin:32px 0 12px}
.muted{color:var(--muted)}.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px}
form{display:flex;gap:8px;flex-wrap:wrap;margin:20px 0}input[type=text]{flex:1;min-width:260px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;font-size:15px}
select,button{padding:12px 14px;border-radius:10px;border:1px solid var(--line);font-size:15px;background:#fff}button{background:var(--accent);color:#fff;border:0;cursor:pointer}
.hero{display:grid;grid-template-columns:160px 1fr;gap:24px;align-items:center}.ring{width:150px;height:150px;border-radius:50%;display:grid;place-items:center;text-align:center}
.ring b{display:block;font-size:40px;line-height:1}.ring span{font-size:13px;color:var(--muted)}
.bars{display:grid;gap:10px}.bar{display:grid;grid-template-columns:200px 1fr 48px;gap:10px;align-items:center;font-size:14px}
.track{height:8px;background:var(--line);border-radius:4px;overflow:hidden}.fill{height:100%;border-radius:4px}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:600}
.pill{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:600;color:#fff}
.pass{background:var(--pass)}.warn{background:var(--warn)}.fail{background:var(--fail)}.info{background:#8a857e}
.fix{border-left:3px solid var(--fail);padding:10px 14px;margin:0 0 10px;background:#fff;border-radius:0 8px 8px 0}.fix.medium{border-color:var(--warn)}.fix.low{border-color:#8a857e}
.fix h3{margin:0 0 4px;font-size:15px}.page{margin-top:40px;padding-top:8px;border-top:2px solid var(--line)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:760px){.hero,.grid2{grid-template-columns:1fr}.bar{grid-template-columns:130px 1fr 40px}}
code{background:#f1eee9;padding:1px 5px;border-radius:4px;font-size:13px}.err{color:var(--fail)}
"""


def _color(score: float) -> str:
    return "var(--pass)" if score >= 80 else ("var(--warn)" if score >= 55 else "var(--fail)")


def _page_section(p: Dict[str, Any]) -> str:
    out = [f'<section class="page"><h2>{escape(p["url"])}</h2>',
           f'<p class="muted">Detected page type: <b>{escape(p["page_type"])}</b> · {p["stats"]["words"]} words · '
           f'schema types: {escape(", ".join(map(str, p["stats"]["schema_types"])) or "none")}</p>']
    c = _color(p["score"])
    bars = "".join(
        f'<div class="bar"><span>{escape(cat["label"])}</span><div class="track"><div class="fill" '
        f'style="width:{cat["score"]}%;background:{_color(cat["score"])}"></div></div><b>{cat["score"]:.0f}</b></div>'
        for cat in p["categories"].values())
    out.append(f'<div class="card hero"><div class="ring" style="background:conic-gradient({c} {p["score"]*3.6}deg,var(--line) 0)">'
               f'<div style="background:#fff;width:118px;height:118px;border-radius:50%;display:grid;place-items:center">'
               f'<div><b>{p["score"]:.0f}</b><span>grade {p["grade"]}</span></div></div></div><div class="bars">{bars}</div></div>')

    if p.get("caps"):
        reasons = "; ".join(escape(c["reason"]) + f' (max {c["cap"]:.0f})' for c in p["caps"])
        out.append(f'<div class="fix" style="margin-top:16px"><h3>Score capped at {p["score"]:.0f} '
                   f'<span class="muted" style="font-weight:400">· would be {p["uncapped_score"]:.0f} otherwise</span>'
                   f'</h3><div>{reasons}</div></div>')
    if not p["stats"].get("text_checks_supported", True):
        out.append(f'<p class="muted">Page language "{escape(str(p["stats"].get("lang")))}" is outside the supported '
                   f'set (en, fr, de, es, it); content checks may under-report.</p>')
    if p["top_fixes"]:
        out.append("<h2>Top fixes</h2>")
        for f in p["top_fixes"]:
            out.append(f'<div class="fix {f["impact"]}"><h3>{escape(f["title"])} '
                       f'<span class="muted" style="font-weight:400">· {f["impact"]} impact · '
                       f'+{f["max"]-f["earned"]:.1f} pts</span></h3><div class="muted">{escape(f["detail"])}</div>'
                       f'<div>{escape(f["recommendation"] or "")}</div></div>')

    left = ""
    if p.get("extractable_facts"):
        rows = "".join(f'<tr><th>{escape(k)}</th><td>{escape(v) if v else "<span class=err>not extractable</span>"}</td></tr>'
                       for k, v in p["extractable_facts"].items())
        left = (f'<div class="card"><h2 style="margin-top:0">What an AI crawler can state</h2>'
                f'<p class="muted">Facts readable from raw HTML ({p["facts_coverage"]:.0f}% coverage). Gaps here '
                f'are questions an assistant can\'t answer about this product from your site.</p><table>{rows}</table></div>')
    crawl = "".join(
        f'<tr><td><code>{escape(r["agent"])}</code></td><td>{escape(r["operator"])}</td><td>{r["purpose"]}</td>'
        f'<td><span class="pill {"pass" if r["allowed"] else ("fail" if r["purpose"]=="search" else "warn")}">'
        f'{"allowed" if r["allowed"] else "blocked"}</span></td></tr>' for r in p["crawlers"])
    right = (f'<div class="card"><h2 style="margin-top:0">AI crawler access</h2><table><tr><th>Agent</th><th>Operator</th>'
             f'<th>Use</th><th></th></tr>{crawl}</table></div>')
    out.append(f'<div class="grid2" style="margin-top:24px">{left or ""}{right}</div>')

    rows = "".join(
        f'<tr><td><span class="pill {f["status"]}">{f["status"]}</span></td><td>{escape(f["title"])}<div class="muted">'
        f'{escape(f["detail"])}</div></td><td>{escape(f["category"].replace("_", " "))}</td>'
        f'<td>{f["earned"]:.1f}/{f["max"]:.0f}</td></tr>' for f in p["findings"])
    out.append(f'<h2>All checks</h2><div class="card"><table><tr><th></th><th>Check</th><th>Category</th><th>Points</th></tr>'
               f'{rows}</table></div></section>')
    return "".join(out)


def render(result: Dict[str, Any] | None, url: str = "", sample: int = 0, standalone_form: bool = True) -> str:
    form = ""
    if standalone_form:
        opts = "".join(f'<option value="{n}"{" selected" if n == sample else ""}>{label}</option>'
                       for n, label in ((0, "This page only"), (3, "+ sample 3 pages"), (5, "+ sample 5 pages")))
        form = (f'<form method="get" action="/"><input type="text" name="url" placeholder="https://brand.com/products/linen-midi-dress" '
                f'value="{escape(url)}" required><select name="sample">{opts}</select><button>Analyze</button></form>')
    body = ""
    if result is not None:
        if result.get("error"):
            body = f'<div class="card err">Could not analyze {escape(result["url"])}: {escape(result["error"])}</div>'
        else:
            s = result["site"]
            multi = len(result["pages"]) > 1
            body = (f'<div class="card"><b>Site</b> · robots.txt: {"yes" if s["robots_txt"] else "no"} · llms.txt: '
                    f'{"yes" if s["llms_txt"] else "no"} · sitemap: {"yes" if s["sitemap"] else "no"}'
                    + (f' · <b>site score {result["site_score"]:.0f} ({result["site_grade"]})</b> across '
                       f'{len(result["pages"])} pages' if multi else "") + "</div>"
                    + "".join(_page_section(p) for p in result["pages"]))
    return (f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>Fashion AEO Analyzer</title><style>{CSS}</style></head><body><main>'
            f'<h1>Fashion AEO Analyzer</h1><p class="muted">How ready is a fashion page to be found, understood and quoted by '
            f'ChatGPT, Claude, Perplexity, Gemini and Google AI Overviews?</p>{form}{body}</main></body></html>')
