import importlib.util
import os
from pathlib import Path

import pytest


@pytest.fixture
def setup_mail(tmp_path, monkeypatch):
    path = Path(__file__).resolve().parents[2] / "infra" / "activar-correo-gmail.py"
    spec = importlib.util.spec_from_file_location("mail_setup", path)
    setup = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(setup)
    monkeypatch.setattr(setup, "CONFIG", tmp_path / "test.env")
    monkeypatch.setattr(setup, "recreate", lambda: None)
    monkeypatch.setattr(setup, "active", lambda: True)
    return setup


def test_setup_uses_tls_and_never_overwrites_existing_config(setup_mail):
    setup = setup_mail
    with pytest.raises(ValueError):
        setup.configuration("malformed\nvalue")
    setup.activate(setup.configuration("a" * 16))
    stored = setup.CONFIG.read_text()
    assert "SMTP_SSL=true" in stored and "SMTP_PORT=465" in stored
    if os.name == "posix":
        assert setup.CONFIG.stat().st_mode & 0o077 == 0
    with pytest.raises(FileExistsError):
        setup.activate("overwrite")
    assert setup.CONFIG.read_text() == stored


def test_setup_rolls_back_if_backend_unavailable(setup_mail, monkeypatch):
    operations = []
    monkeypatch.setattr(setup_mail, "active", lambda: False)
    monkeypatch.setattr(setup_mail, "recreate", lambda: operations.append(setup_mail.CONFIG.exists()))
    with pytest.raises(RuntimeError):
        setup_mail.activate("test")
    assert operations == [True, False]
    assert not setup_mail.CONFIG.exists()
