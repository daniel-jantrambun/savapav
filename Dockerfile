# 1. Interface web (Vite)
FROM node:24-slim AS web
WORKDIR /web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci
COPY apps/web/ ./
RUN npm run build

# 2. API Python, qui sert aussi le build du front
FROM python:3.12-slim
WORKDIR /app
COPY --from=ghcr.io/astral-sh/uv:0.13.10 /uv /usr/local/bin/uv
ENV UV_PYTHON_DOWNLOADS=never UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
# Versions exactes de uv.lock. Les dépendances d'abord : leur couche reste en cache quand seul le code change.
COPY apps/api/pyproject.toml apps/api/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project --no-cache
COPY apps/api/src ./src
RUN uv sync --frozen --no-dev --no-editable --no-cache
ENV PATH="/app/.venv/bin:$PATH"
COPY --from=web /web/dist ./web/dist

ENV COACH_DATA_DIR=/data COACH_WEB_DIR=/app/web/dist
VOLUME /data
EXPOSE 8000
CMD ["uvicorn", "coach.api:app", "--host", "0.0.0.0", "--port", "8000"]
