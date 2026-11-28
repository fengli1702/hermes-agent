"""Desktop-only commits keep the Python owner usable; backend changes still require restart."""
import os
import subprocess
from dataclasses import dataclass
from pathlib import Path

from gateway import code_skew
from hermes_cli import _startup_fast, gateway_runtime_cli, version_info


def _git(root: Path, *args: str) -> str:
    env = {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")},
           "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1"}
    return subprocess.run(
        ["git", "-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid",
         "-c", "commit.gpgsign=false", *args], cwd=root, env=env, capture_output=True,
        text=True, check=True,
    ).stdout.strip()


def _commit(root: Path, message: str) -> str:
    _git(root, "add", ".")
    _git(root, "commit", "-qm", message)
    return _git(root, "rev-parse", "HEAD")


@dataclass
class _Endpoint:
    code_sha: str
    capabilities: tuple = ("session-authority-v1",)


@dataclass
class _Verdict:
    endpoint: _Endpoint


def test_desktop_change_keeps_models_usable_but_backend_change_requires_restart(tmp_path, monkeypatch):
    _git(tmp_path, "init", "-q")
    (tmp_path / "backend.py").write_text("VALUE = 1\n", encoding="utf-8")
    desktop = tmp_path / "apps" / "desktop" / "skin.txt"
    desktop.parent.mkdir(parents=True)
    desktop.write_text("first skin", encoding="utf-8")
    boot = _commit(tmp_path, "initial")
    desktop.write_text("larger type", encoding="utf-8")
    current = _commit(tmp_path, "desktop skin")

    monkeypatch.setattr(code_skew, "_PROJECT_ROOT", tmp_path)
    monkeypatch.setattr(code_skew, "_boot_fingerprint", f"git:main:{boot}")
    monkeypatch.setattr(code_skew, "_fingerprint", lambda: f"git:main:{current}")
    monkeypatch.setattr(_startup_fast, "project_root_str", lambda: str(tmp_path))
    monkeypatch.setattr(version_info, "get_code_identity", lambda: {"sha": current})
    payload = gateway_runtime_cli._verdict_payload(_Verdict(_Endpoint(boot)))
    assert payload["runtime_compatible"] is True
    assert payload["client_code_sha"] == current
    assert payload["endpoint"]["code_sha"] == boot
    assert code_skew.detect_code_skew() is None

    (tmp_path / "backend.py").write_text("VALUE = 2\n", encoding="utf-8")
    current = _commit(tmp_path, "backend update")
    assert gateway_runtime_cli._verdict_payload(_Verdict(_Endpoint(boot)))["runtime_compatible"] is False
    assert code_skew.detect_code_skew() == (boot[:10], current[:10])


def test_unknown_revisions_and_backend_files_moved_into_desktop_are_not_compatible(tmp_path):
    _git(tmp_path, "init", "-q")
    (tmp_path / "backend.py").write_text("VALUE = 1\n", encoding="utf-8")
    boot = _commit(tmp_path, "initial")
    destination = tmp_path / "apps" / "desktop" / "backend.py"
    destination.parent.mkdir(parents=True)
    _git(tmp_path, "mv", "backend.py", "apps/desktop/backend.py")
    current = _commit(tmp_path, "move backend")
    assert not version_info.desktop_only_revision_change(tmp_path, boot, current)
    assert not version_info.desktop_only_revision_change(tmp_path, boot, "0" * 40)
    assert not version_info.desktop_only_revision_change(tmp_path, boot, "not-a-revision")
