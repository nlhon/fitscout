"""
HTML page model: parses once, exposes the signals the checks need.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from typing import Any, Dict, Iterable, List, Optional
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup


def _as_list(v: Any) -> List[Any]:
    if v is None:
        return []
    return v if isinstance(v, list) else [v]


def _types(node: Dict[str, Any]) -> List[str]:
    return [str(t).split("/")[-1] for t in _as_list(node.get("@type"))]


def _walk(node: Any) -> Iterable[Dict[str, Any]]:
    """Yield every dict that carries an @type, at any depth (handles @graph, nesting)."""
    if isinstance(node, dict):
        if "@type" in node:
            yield node
        for v in node.values():
            yield from _walk(v)
    elif isinstance(node, list):
        for item in node:
            yield from _walk(item)


@dataclass
class Page:
    url: str
    html: str
    status: int = 200
    headers: Dict[str, str] = field(default_factory=dict)
    soup: BeautifulSoup = field(init=False, repr=False)
    jsonld: List[Dict[str, Any]] = field(init=False, default_factory=list)
    jsonld_errors: int = field(init=False, default=0)
    text: str = field(init=False, default="")

    def __post_init__(self) -> None:
        self.soup = BeautifulSoup(self.html, "lxml")
        for tag in self.soup.find_all("script", attrs={"type": re.compile(r"ld\+json", re.I)}):
            raw = (tag.string or tag.get_text() or "").strip()
            if not raw:
                continue
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                self.jsonld_errors += 1
                continue
            self.jsonld.extend(_walk(data))
        body = self.soup.body or self.soup
        clone = BeautifulSoup(str(body), "lxml")
        for t in clone(["script", "style", "noscript", "template", "svg"]):
            t.decompose()
        self.text = re.sub(r"\s+", " ", clone.get_text(" ")).strip()

    # ---- structured data -------------------------------------------------
    def entities(self, *type_names: str) -> List[Dict[str, Any]]:
        wanted = {t.lower() for t in type_names}
        return [n for n in self.jsonld if any(t.lower() in wanted for t in _types(n))]

    def microdata_types(self) -> List[str]:
        return [str(t.get("itemtype", "")).split("/")[-1] for t in self.soup.find_all(attrs={"itemtype": True})]

    # ---- head ------------------------------------------------------------
    def meta(self, name: str) -> Optional[str]:
        tag = self.soup.find("meta", attrs={"name": re.compile(f"^{re.escape(name)}$", re.I)}) or self.soup.find(
            "meta", attrs={"property": re.compile(f"^{re.escape(name)}$", re.I)}
        )
        if tag and tag.get("content") is not None:
            return str(tag["content"]).strip()
        return None

    @property
    def title(self) -> Optional[str]:
        return self.soup.title.get_text(strip=True) if self.soup.title else None

    @property
    def canonical(self) -> Optional[str]:
        link = self.soup.find("link", rel=lambda r: r and "canonical" in [x.lower() for x in _as_list(r)])
        return urljoin(self.url, link["href"]) if link and link.get("href") else None

    @property
    def lang(self) -> Optional[str]:
        return self.soup.html.get("lang") if self.soup.html else None

    @property
    def robots_directives(self) -> str:
        parts = [self.meta("robots") or "", self.headers.get("x-robots-tag", "")]
        return ",".join(p for p in parts if p).lower()

    # ---- body ------------------------------------------------------------
    def headings(self, level: Optional[int] = None) -> List[str]:
        tags = [f"h{level}"] if level else [f"h{i}" for i in range(1, 7)]
        return [h.get_text(" ", strip=True) for h in self.soup.find_all(tags)]

    def images(self) -> List[Dict[str, Optional[str]]]:
        return [{"src": i.get("src") or i.get("data-src"), "alt": i.get("alt")} for i in self.soup.find_all("img")]

    def internal_links(self) -> List[str]:
        host = urlparse(self.url).netloc
        out = []
        for a in self.soup.find_all("a", href=True):
            href = urljoin(self.url, a["href"]).split("#")[0]
            if urlparse(href).netloc == host:
                out.append(href)
        return list(dict.fromkeys(out))

    @property
    def word_count(self) -> int:
        return len(self.text.split())

    @property
    def script_bytes(self) -> int:
        return sum(len(s.get_text() or "") for s in self.soup.find_all("script"))

    def has_spa_shell(self) -> bool:
        """Heuristic: an empty app root plus little server-rendered text."""
        root = self.soup.find(id=re.compile(r"^(root|app|__next|__nuxt)$"))
        return bool(root is not None and len(root.get_text(strip=True)) < 50 and self.word_count < 150)
