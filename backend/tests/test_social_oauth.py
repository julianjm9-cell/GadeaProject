from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.social_oauth import router
from test_access_control import client


def test_social_callback_only_returns_to_local_terrace():
    app = FastAPI()
    app.include_router(router)
    with TestClient(app) as client:
        for provider in ("instagram", "facebook", "tiktok", "youtube"):
            result = client.get(
                f"/api/social-oauth/{provider}/callback",
                params={"state": "a" * 43, "code": "short-lived-code", "next": "https://example.org"},
                follow_redirects=False,
            )
            assert result.status_code == 303
            assert result.headers["location"].startswith(
                f"http://127.0.0.1:4317/api/conexiones/directas/{provider}/volver?"
            )
            assert "example.org" not in result.headers["location"]
            assert result.headers["referrer-policy"] == "no-referrer"
            assert result.headers["cache-control"] == "no-store"
        assert client.get("/api/social-oauth/youtube/callback").status_code == 400
        assert client.get("/api/social-oauth/unknown/callback").status_code == 404
        denied = client.get("/api/social-oauth/youtube/callback", params={"state": "a" * 43, "error": "access_denied"}, follow_redirects=False)
        assert "error=access_denied" in denied.headers["location"]


def test_social_callback_is_public_in_main_application(client):
    test_client, _ = client
    result = test_client.get(
        "/api/social-oauth/instagram/callback",
        params={"state": "a" * 43, "code": "short-lived-code"},
        follow_redirects=False,
    )
    assert result.status_code == 303
    assert result.headers["location"].startswith("http://127.0.0.1:4317/")
