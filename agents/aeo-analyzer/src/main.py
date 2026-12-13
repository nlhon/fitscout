"""
FastAPI app for the Fashion AEO Analyzer.

  GET  /                      HTML UI (form + report)   ?url=...&sample=0|3|5
  POST /api/analyze           JSON  {"url": "...", "sample": 0}
  POST /api/analyze-html      JSON  {"url": "...", "html": "..."} (audit saved/staging HTML)
"""

from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field

from src.aeo.analyzer import analyze, analyze_page, load_site_context
from src.aeo.fetcher import HttpFetcher
from src.aeo.report import render

app = FastAPI(title="Fashion AEO Analyzer", version="1.0.0",
              description="Scores fashion web pages for Answer Engine Optimization (AEO).")


class AnalyzeRequest(BaseModel):
    url: str = Field(..., examples=["https://brand.com/products/linen-midi-dress"])
    sample: int = Field(0, ge=0, le=10, description="Extra internal product/category pages to sample")


class AnalyzeHtmlRequest(BaseModel):
    url: str
    html: str
    fetch_site_files: bool = Field(True, description="Fetch robots.txt / llms.txt / sitemap from the live site")


@app.get("/", response_class=HTMLResponse)
async def ui(url: str = "", sample: int = 0) -> str:
    result = await run_in_threadpool(analyze, url, None, min(max(sample, 0), 10)) if url else None
    return render(result, url, sample)


@app.post("/api/analyze")
async def api_analyze(req: AnalyzeRequest):
    result = await run_in_threadpool(analyze, req.url, None, req.sample)
    if result.get("error"):
        raise HTTPException(status_code=502, detail=result)
    return result


@app.post("/api/analyze-html")
async def api_analyze_html(req: AnalyzeHtmlRequest):
    from src.aeo.fetcher import StaticFetcher

    def run():
        fetcher = HttpFetcher() if req.fetch_site_files else StaticFetcher({})
        try:
            return analyze_page(req.url, req.html, load_site_context(req.url, fetcher))
        finally:
            if hasattr(fetcher, "close"):
                fetcher.close()

    return await run_in_threadpool(run)


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("src.main:app", host=os.getenv("HOST", "0.0.0.0"), port=int(os.getenv("PORT", "8010")))
