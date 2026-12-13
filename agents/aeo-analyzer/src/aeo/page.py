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


def _microdata_value(el) -> Any:
    if el.has_attr("itemscope"):
        return _microdata_item(el)
    if el.name == "meta":
        return el.get("content")
    if el.name in ("a", "link", "area"):
        return el.get("href")
    if el.name in ("img", "source", "video", "audio", "iframe", "embed"):
        return el.get("src")
    if el.name in ("data", "meter") and el.has_attr("value"):
        return el.get("value")
    if el.name == "time" and el.has_attr("datetime"):
        return el.get("datetime")
    return el.get("content") or el.get_text(" ", strip=True)


def _microdata_item(scope) -> Dict[str, Any]:
    item: Dict[str, Any] = {"@type": [t.split("/")[-1] for t in str(scope.get("itemtype", "Thing")).split()]}
    for el in scope.find_all(attrs={"itemprop": True}):
        # Only properties whose nearest itemscope ancestor is this scope belong to it.
        owner = el.find_parent(attrs={"itemscope": True})
        if owner is not scope:
            continue
        for name in str(el["itemprop"]).split():
            val = _microdata_value(el)
            if name in item:
                item[name] = _as_list(item[name]) + [val]
            else:
                item[name] = val
    if len(item["@type"]) == 1:
        item["@type"] = item["@type"][0]
    return item


@dataclass
class Page:
    url: str
    html: str
    status: int = 200
    headers: Dict[str, str] = field(default_factory=dict)
    soup: BeautifulSoup = field(init=False, repr=False)
    jsonld: List[Dict[str, Any]] = field(init=False, default_factory=list)
    jsonld_errors: int = field(init=False, default=0)
    jsonld_count: int = field(init=False, default=0)
    microdata_count: int = field(init=False, default=0)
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
            found = list(_walk(data))
            self.jsonld_count += len(found)
            self.jsonld.extend(found)
        # Microdata (common in older Shopify / Magento themes) is merged into the same entity list.
        for scope in self.soup.find_all(attrs={"itemscope": True}):
            if scope.has_attr("itemprop"):
                continue  # nested items are reached through their parent
            found = list(_walk(_microdata_item(scope)))
            self.microdata_count += len(found)
            self.jsonld.extend(found)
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
    def repetition_ratio(self) -> float:
        """Share of 6-word phrases that repeat an earlier one: ~0 for normal copy, high for keyword stuffing."""
        words = self.text.lower().split()
        if len(words) < 60:
            return 0.0
        shingles = [" ".join(words[i:i + 6]) for i in range(len(words) - 5)]
        return 1 - len(set(shingles)) / len(shingles)

    @property
    def script_bytes(self) -> int:
        return sum(len(s.get_text() or "") for s in self.soup.find_all("script"))

    def has_spa_shell(self) -> bool:
        """Heuristic: an empty app root plus little server-rendered text."""
        root = self.soup.find(id=re.compile(r"^(root|app|__next|__nuxt)$"))
        return bool(root is not None and len(root.get_text(strip=True)) < 50 and self.word_count < 150)
