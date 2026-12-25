"""API HTTP : `create_app` assemble un routeur par domaine et sert l'interface web."""

import logging
from pathlib import Path

from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.responses import FileResponse

from coach import telemetry
from coach.api import accounts, activities, admin, garmin, performance, plans
from coach.api.deps import Context
from coach.config import Settings, load_settings

logger = logging.getLogger("coach")


def health():
    return {"status": "ok"}


def _log_settings(settings: Settings) -> None:
    logger.info("Savapav démarré avec %s", {
        "data_dir": str(settings.data_dir),
        "db_path": str(settings.db_path),
        "fit_dir": str(settings.fit_dir),
        "web_dir": str(settings.web_dir),
        "cookie_secure": settings.cookie_secure,
        "llm_base_url": settings.llm_base_url,
        "llm_model": settings.llm_model,
        "llm_timeout_s": settings.llm_timeout_s,
    })


def _serve_web(app: FastAPI, web_dir: Path) -> None:
    """Interface web (build Vite) : fichiers statiques, et index.html pour toutes les routes du front."""
    if not (web_dir / "index.html").exists():
        return

    @app.get("/{path:path}", include_in_schema=False)
    def web(path: str):
        if path.startswith("api/"):
            raise HTTPException(404)
        file = (web_dir / path).resolve()
        if path and file.is_file() and file.is_relative_to(web_dir):
            return FileResponse(file)
        return FileResponse(web_dir / "index.html", headers={"Cache-Control": "no-cache"})


def create_app(settings: Settings) -> FastAPI:
    app = FastAPI(title="Savapav", docs_url="/api/docs", openapi_url="/api/openapi.json")
    telemetry.setup(app)
    app.state.context = Context(settings)
    _log_settings(settings)

    api = APIRouter(prefix="/api")
    api.get("/health")(health)
    for domain in (accounts, admin, garmin, activities, performance, plans):
        api.include_router(domain.router)
    app.include_router(api)

    # En dernier : cette route capte tous les chemins.
    _serve_web(app, settings.web_dir.resolve())
    return app


app = create_app(load_settings())
