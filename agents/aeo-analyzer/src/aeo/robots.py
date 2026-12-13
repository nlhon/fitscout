"""
Minimal robots.txt evaluator focused on AI / answer-engine crawlers.

We implement group matching ourselves (rather than urllib.robotparser) so we can
tell apart "explicitly blocked", "blocked via wildcard" and "allowed".
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

# (user-agent token, operator, purpose)
# purpose: "search" = fetches pages to cite them in live answers (blocking costs visibility)
#          "training" = collects data for model training (blocking is a legitimate business choice)
AI_CRAWLERS: List[Tuple[str, str, str]] = [
    ("OAI-SearchBot", "OpenAI (ChatGPT search)", "search"),
    ("ChatGPT-User", "OpenAI (ChatGPT browsing)", "search"),
    ("GPTBot", "OpenAI", "training"),
    ("Claude-SearchBot", "Anthropic (Claude search)", "search"),
    ("Claude-User", "Anthropic (Claude browsing)", "search"),
    ("ClaudeBot", "Anthropic", "training"),
    ("PerplexityBot", "Perplexity", "search"),
    ("Perplexity-User", "Perplexity (browsing)", "search"),
    ("Googlebot", "Google (Search + AI Overviews)", "search"),
    ("Google-Extended", "Google (Gemini training)", "training"),
    ("Bingbot", "Microsoft (Bing + Copilot)", "search"),
    ("Applebot", "Apple (Siri / Spotlight)", "search"),
    ("Applebot-Extended", "Apple (AI training)", "training"),
    ("CCBot", "Common Crawl", "training"),
]


@dataclass
class _Group:
    agents: List[str]
    rules: List[Tuple[str, str]]  # (allow|disallow, path)


def _parse(text: str) -> Tuple[List[_Group], List[str]]:
    groups: List[_Group] = []
    sitemaps: List[str] = []
    current: Optional[_Group] = None
    last_was_agent = False
    for raw in text.splitlines():
        line = raw.split("#", 1)[0].strip()
        if not line or ":" not in line:
            continue
        key, value = line.split(":", 1)
        key, value = key.strip().lower(), value.strip()
        if key == "sitemap":
            sitemaps.append(value)
            continue
        if key == "user-agent":
            if current is None or not last_was_agent:
                current = _Group(agents=[], rules=[])
                groups.append(current)
            current.agents.append(value.lower())
            last_was_agent = True
        elif key in ("allow", "disallow") and current is not None:
            current.rules.append((key, value))
            last_was_agent = False
        else:
            last_was_agent = False
    return groups, sitemaps


def _pattern_match(pattern: str, path: str) -> bool:
    if pattern == "":
        return False
    anchored = pattern.endswith("$")
    if anchored:
        pattern = pattern[:-1]
    parts = pattern.split("*")
    pos = 0
    for i, part in enumerate(parts):
        if i == 0:
            if not path.startswith(part):
                return False
            pos = len(part)
        else:
            idx = path.find(part, pos)
            if idx < 0:
                return False
            pos = idx + len(part)
    return pos == len(path) if anchored else True


class RobotsPolicy:
    def __init__(self, text: Optional[str]):
        self.present = text is not None
        self.groups, self.sitemaps = _parse(text or "")

    def _group_for(self, agent: str) -> Tuple[Optional[_Group], bool]:
        """Returns (group, is_specific). Exact product-token match wins, else '*'."""
        agent_l = agent.lower()
        best, best_len = None, -1
        for g in self.groups:
            for a in g.agents:
                if a != "*" and agent_l == a and len(a) > best_len:
                    best, best_len = g, len(a)
        if best is not None:
            return best, True
        for g in self.groups:
            if "*" in g.agents:
                return g, False
        return None, False

    def is_allowed(self, agent: str, path: str = "/") -> bool:
        group, _ = self._group_for(agent)
        if group is None:
            return True
        verdict, length = True, -1
        for kind, pattern in group.rules:
            if _pattern_match(pattern, path):
                plen = len(pattern)
                # Longest match wins; on tie, allow wins.
                if plen > length or (plen == length and kind == "allow"):
                    verdict, length = (kind == "allow"), plen
        return verdict

    def crawler_report(self, path: str = "/") -> List[Dict[str, object]]:
        out = []
        for token, operator, purpose in AI_CRAWLERS:
            group, specific = self._group_for(token)
            out.append(
                {
                    "agent": token,
                    "operator": operator,
                    "purpose": purpose,
                    "allowed": self.is_allowed(token, path),
                    "rule_source": "specific" if specific else ("wildcard" if group else "none"),
                }
            )
        return out
