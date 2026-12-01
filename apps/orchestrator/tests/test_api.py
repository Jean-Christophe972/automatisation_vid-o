from fastapi.testclient import TestClient

from contentmachine.api import app

client = TestClient(app)


def test_health_without_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    body = client.get("/health").json()
    assert body["status"] == "ok"
    assert body["ready_for_jobs"] is False
    assert "GEMINI_API_KEY" in body["missing_required"]


def test_health_with_key_never_leaks_it(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "secret-value-123")
    for path in ("/health", "/config"):
        r = client.get(path)
        assert r.status_code == 200
        assert "secret-value-123" not in r.text
    assert client.get("/health").json()["ready_for_jobs"] is True
    assert client.get("/config").json()["GEMINI_API_KEY"]["set"] is True


def test_http_client_logs_never_expose_urls():
    """Régression 01/12 : httpx écrivait l'URL de Telegram (avec le jeton du bot) dans les journaux Railway."""
    import logging
    import contentmachine.api  # noqa: F401  (configure les journaux)
    assert logging.getLogger("httpx").getEffectiveLevel() >= logging.WARNING
