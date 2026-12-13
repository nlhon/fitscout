"""
Fetching layer.

Everything the analyzer needs from the network goes through a `Fetcher`, so tests
(and offline audits of saved HTML) can swap in a `StaticFetcher`.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, Optional, Protocol
from urllib.parse import urljoin, urlparse

import httpx

USER_AGENT = "Mozilla/5.0 (compatible; AEO-Analyzer/1.0; +https://example.com/aeo-analyzer)"


@dataclass
class FetchResult:
    url: str
    status: int
    text: str
    headers: Dict[str, str] = field(default_factory=dict)
    elapsed_ms: Optional[float] = None
    error: Optional[str] = None

    @property
    def ok(self) -> bool:
        return self.error is None and 200 <= self.status < 300


class Fetcher(Protocol):
    def get(self, url: str) -> FetchResult: ...


class HttpFetcher:
    """Real HTTP fetcher (sync, small timeouts, follows redirects)."""

    def __init__(self, timeout: float = 15.0, user_agent: str = USER_AGENT):
        self._client = httpx.Client(
            timeout=timeout,
            follow_redirects=True,
            headers={"User-Agent": user_agent, "Accept-Language": "en"},
        )

    def get(self, url: str) -> FetchResult:
        try:
            resp = self._client.get(url)
            return FetchResult(
                url=str(resp.url),
                status=resp.status_code,
                text=resp.text,
                headers={k.lower(): v for k, v in resp.headers.items()},
                elapsed_ms=resp.elapsed.total_seconds() * 1000 if resp.elapsed else None,
            )
        except httpx.HTTPError as exc:
            return FetchResult(url=url, status=0, text="", error=f"{type(exc).__name__}: {exc}")

    def close(self) -> None:
        self._client.close()


class StaticFetcher:
    """Serves pre-loaded responses keyed by URL; anything else is a 404."""

    def __init__(self, pages: Dict[str, str], headers: Optional[Dict[str, Dict[str, str]]] = None):
        self.pages = pages
        self.headers = headers or {}

    def get(self, url: str) -> FetchResult:
        if url in self.pages:
            return FetchResult(url=url, status=200, text=self.pages[url], headers=self.headers.get(url, {}))
        return FetchResult(url=url, status=404, text="")


def site_root(url: str) -> str:
    p = urlparse(url)
    return f"{p.scheme}://{p.netloc}"


def well_known(url: str, path: str) -> str:
    return urljoin(site_root(url) + "/", path.lstrip("/"))
