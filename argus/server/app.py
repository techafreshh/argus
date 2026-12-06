"""Walking-skeleton FastAPI app for ARGUS lap 1."""

import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request, Response
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from argus.scheduler.cadence import start_scheduler, stop_scheduler
from argus.server.routes_agui import router as agui_router
from argus.server.routes_alerts import router as alerts_router
from argus.server.routes_ask import router as ask_router
from argus.server.routes_auth import auth_enabled, current_user, gate_request
from argus.server.routes_auth import router as auth_router
from argus.server.routes_channels import router as channels_router
from argus.server.routes_enso import router as enso_router
from argus.server.routes_eval import router as eval_router
from argus.server.routes_reports import router as reports_router
from argus.server.routes_spend import router as spend_router
from argus.server.routes_toolbox import router as toolbox_router
from argus.server.routes_verify import router as verify_router
from argus.server.routes_watches import router as watches_router
from argus.store.db import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    init_db()
    start_scheduler()
    try:
        yield
    finally:
        stop_scheduler()


app = FastAPI(title="ARGUS", lifespan=lifespan)


@app.middleware("http")
async def dashboard_gate(request: Request, call_next):
    """Whole-app GitHub gate while armed: SPA pages bounce to sign-in, API
    paths 401, crawlers (`og-image`, favicons), healthz and auth endpoints
    stay open. No-op until the GitHub OAuth keys exist."""
    if auth_enabled():
        decision = gate_request(request.url.path, request.method)
        if decision["kind"] != "open" and current_user(request) is None:
            if decision["kind"] == "page" and request.method in ("GET", "HEAD"):
                return RedirectResponse(
                    f"/api/auth/login?next={request.url.path}", status_code=302
                )
            return JSONResponse(
                status_code=401,
                content={"detail": "Sign in with GitHub to use ARGUS."},
            )
    return await call_next(request)

# Create the database synchronously at import so plain `TestClient(app)`
# usage (without lifespan) still sees `data/argus.db`; the lifespan hook
# above covers real server boots.
init_db()

app.include_router(spend_router)
app.include_router(auth_router)
app.include_router(watches_router)
app.include_router(verify_router)
app.include_router(ask_router)
app.include_router(alerts_router)
app.include_router(agui_router)
app.include_router(reports_router)
app.include_router(eval_router)
app.include_router(enso_router)
app.include_router(channels_router)
app.include_router(toolbox_router)

_STATIC_DIR = Path(__file__).with_name("static")
_ASSETS_DIR = _STATIC_DIR / "assets"
_PLACEHOLDER = """<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>ARGUS</title></head>
<body><h1>ARGUS &mdash; under construction</h1></body>
</html>"""


if _ASSETS_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=_ASSETS_DIR, html=False), name="assets")

_SST_DIR = _STATIC_DIR / "sst"
if _SST_DIR.is_dir():
    app.mount("/sst", StaticFiles(directory=_SST_DIR, html=False), name="sst")


@app.exception_handler(405)
async def method_not_allowed_as_not_found(_request: Request, _exc: Exception) -> JSONResponse:
    # The skeleton exposes no method-specific operations, so a wrong-method
    # call targets an operation that does not exist: report a uniform 404
    # (without reading the body, so malformed payloads never hang or 500).
    return JSONResponse(status_code=404, content={"detail": "Not Found"})


@app.get("/healthz")
@app.get("/api/healthz")
def healthz() -> dict[str, bool]:
    return {"ok": True}


@app.get("/robots.txt")
def robots() -> Response:
    # The landing pitch is for crawlers; the ops room and API are not.
    body = "User-agent: *\nAllow: /\nDisallow: /api/\n"
    return Response(body, media_type="text/plain")


@app.get("/sitemap.xml")
def sitemap() -> Response:
    base = os.environ.get("ARGUS_PUBLIC_URL", "").rstrip("/") or ""
    urls = [f"{base}/"] if base else ["/"]
    body = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(
            f"  <url><loc>{u}</loc><changefreq>weekly</changefreq></url>\n"
            for u in urls
        )
        + "</urlset>\n"
    )
    return Response(body, media_type="application/xml")


@app.get("/", response_class=HTMLResponse)
def index() -> str:
    index_file = _STATIC_DIR / "index.html"
    if index_file.is_file():
        return index_file.read_text(encoding="utf-8")
    return _PLACEHOLDER


@app.get("/{full_path:path}", response_class=HTMLResponse)
def spa_fallback(full_path: str) -> Response:
    # Client-side routing: known SPA routes serve the shell so deep links like
    # /app/alerts work. API paths stay JSON 404s — the routers above have
    # already matched everything real. Real files in the bundle root
    # (favicons, og-image) are served as themselves for crawlers. Anything else
    # gets the styled landing 404: same shell body, but HTTP 404 so crawlers
    # and the audit see a real missing-page status.
    if full_path.startswith(("api", "api/", "assets", "assets/", "sst", "sst/")):
        return JSONResponse(status_code=404, content={"detail": "Not Found"})
    if not full_path.startswith(".."):
        candidate = (_STATIC_DIR / full_path).resolve()
        if candidate.is_file() and _STATIC_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
    first = full_path.split("/", 1)[0]
    known_first = {"", "app", "watchlist", "alerts", "receipts", "reports",
                   "spend-eval", "analogs", "toolbox", "channels"}
    index_file = _STATIC_DIR / "index.html"
    status = 200 if first in known_first else 404
    if index_file.is_file():
        return HTMLResponse(index_file.read_text(encoding="utf-8"), status_code=status)
    return JSONResponse(status_code=404, content={"detail": "Not Found"})
