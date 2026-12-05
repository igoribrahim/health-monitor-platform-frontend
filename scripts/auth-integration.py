"""Allocate and destroy an isolated synthetic database for the auth browser test."""

import json
import os
import subprocess
import time
from pathlib import Path
from uuid import uuid4

frontend = Path(__file__).resolve().parents[1]
backend = frontend.parent / "health-monitor-platform-backend"
container = "healthsync-auth-test-" + uuid4().hex
started = False
try:
    subprocess.run(
        [
            "docker",
            "run",
            "--detach",
            "--name",
            container,
            "--publish",
            "127.0.0.1::5432",
            "--tmpfs",
            "/var/lib/postgresql/data",
            "--env",
            "POSTGRES_HOST_AUTH_METHOD=trust",
            "--env",
            "POSTGRES_DB=healthsync_auth_synthetic",
            "postgres:17",
        ],
        check=True,
        capture_output=True,
    )
    started = True
    for _attempt in range(100):
        result = subprocess.run(
            ["docker", "exec", container, "pg_isready", "-U", "postgres"],
            capture_output=True,
        )
        if result.returncode == 0:
            break
        time.sleep(0.2)
    else:
        raise RuntimeError("Synthetic PostgreSQL unavailable")
    inspection = json.loads(subprocess.check_output(["docker", "inspect", container]))[
        0
    ]
    port = inspection["NetworkSettings"]["Ports"]["5432/tcp"][0]["HostPort"]
    url = f"postgresql+psycopg://postgres@127.0.0.1:{port}/healthsync_auth_synthetic"
    environment = {**os.environ, "SYNTHETIC_AUTH_DATABASE_URL": url}
    migration = """
import os
from unittest.mock import patch
from alembic.config import Config
from alembic import command
from app.core.config import Settings
settings = Settings(
    _env_file=None, database_url=os.environ['SYNTHETIC_AUTH_DATABASE_URL']
)
with patch('app.core.config.get_settings', return_value=settings):
    command.upgrade(Config('alembic.ini'), 'head')
    command.check(Config('alembic.ini'))
"""
    subprocess.run(
        [str(backend / ".venv/bin/python"), "-c", migration],
        cwd=backend,
        env=environment,
        check=True,
    )
    subprocess.run(
        ["node", "scripts/auth-smoke.mjs"], cwd=frontend, env=environment, check=True
    )
    if os.environ.get("SMOKE_BACKEND_IMAGE"):
        subprocess.run(
            [str(backend / ".venv/bin/python"), "scripts/container_smoke.py"],
            cwd=backend, env=environment, check=True,
        )

finally:
    if started:
        subprocess.run(
            ["docker", "rm", "--force", container], capture_output=True, check=True
        )
