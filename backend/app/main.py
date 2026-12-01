"""FastAPI application entry point."""

from fastapi import FastAPI

app = FastAPI(
    title="Holandés Errante API",
    description="Backend API for the Holandés Errante Bar website.",
    version="0.1.0",
)


@app.get("/api/v1", tags=["system"])
def get_api_info() -> dict[str, str]:
    """Return basic information about the running API."""
    return {"name": "Holandés Errante API", "version": app.version}
