"""Run Sprint 5 checks against a newly allocated synthetic-only local stack."""

import hashlib
import os
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import traceback
from datetime import UTC, datetime, timedelta
from pathlib import Path
from urllib.request import urlopen
from uuid import uuid4

FRONTEND = Path(__file__).resolve().parents[1]
BACKEND = FRONTEND.parent / "health-monitor-platform-backend"
sys.path.insert(0, str(BACKEND))
from app.models.health import Patient
from app.services.imports import import_archive
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from tests.helpers import export, record


def free_port():
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


def source_digest(root):
    """Ignore private/generated files; never read an environment or secret file."""
    result = {}
    for folder, directories, files in os.walk(root):
        directories[:] = [
            name
            for name in directories
            if name
            not in {
                ".git",
                ".venv",
                "__pycache__",
                ".mypy_cache",
                ".pytest_cache",
                ".ruff_cache",
            }
        ]
        for name in files:
            if name.startswith(".env") or name.endswith((".pyc", ".log")):
                continue
            path = Path(folder) / name
            result[str(path.relative_to(root))] = hashlib.sha256(
                path.read_bytes()
            ).digest()
    return result


def run(args, cwd=FRONTEND, env=None):
    # Never print command arguments, environment values or raw exceptions.
    result = subprocess.run(args, cwd=cwd, env=env, capture_output=True, check=False)
    if result.returncode:
        print(
            "Failed command: "
            + Path(args[0]).name
            + " "
            + (args[1] if len(args) > 1 else ""),
            flush=True,
        )
        if Path(args[0]).name == "pytest":
            for line in result.stdout.decode().splitlines():
                if line.startswith("FAILED "):
                    for key, value in (env or {}).items():
                        if value and any(
                            word in key
                            for word in ["TOKEN", "PASSWORD", "DATABASE_URL"]
                        ):
                            line = line.replace(value, "[redacted]")
                    print(line[:250], flush=True)
        if args[0] == "node":
            diagnostic = result.stderr.decode()
            for key, value in (env or {}).items():
                if value and any(
                    word in key for word in ["TOKEN", "PASSWORD", "DATABASE_URL"]
                ):
                    diagnostic = diagnostic.replace(value, "[redacted]")
            print(diagnostic[-2200:], flush=True)
        raise RuntimeError(
            "A validation command failed; inspect synthetic-only output privately"
        )
    output = result.stdout.decode()
    if args[0].endswith(("ruff", "mypy", "pytest", "alembic")):
        print(output.strip(), flush=True)
    return output.strip()


def wait_http(origin):
    for _ in range(120):
        try:
            with urlopen(origin, timeout=1) as response:
                if response.status == 200:
                    return
        except OSError:
            time.sleep(0.2)
    raise RuntimeError("Synthetic local process did not become healthy")


def main():
    before = source_digest(BACKEND)
    baseline_env = {
        key: os.environ[key]
        for key in [
            "PATH",
            "HOME",
            "TMPDIR",
            "LANG",
            "LC_ALL",
            "DOCKER_HOST",
            "DOCKER_CONTEXT",
        ]
        if key in os.environ
    }
    endpoint = os.environ.get("DOCKER_HOST") or run(
        ["docker", "context", "inspect", "--format", "{{.Endpoints.docker.Host}}"]
    )
    assert endpoint.startswith("unix://"), "Only a local Unix Docker socket is allowed"
    label = "healthsync-sprint5-" + uuid4().hex[:10]
    container = label + "-db"
    password = secrets.token_hex(24)
    writer_password = secrets.token_hex(24)
    token = secrets.token_hex(32)
    patient = uuid4()
    organization = "synthetic-sprint5"
    database = "healthsync_sprint5"
    children = []
    network_created = False
    container_created = False
    try:
        run(["docker", "network", "create", label])
        network_created = True
        docker_env = dict(baseline_env, POSTGRES_PASSWORD=password)
        run(
            [
                "docker",
                "run",
                "--detach",
                "--pull=never",
                "--name",
                container,
                "--network",
                label,
                "--label",
                "healthsync.synthetic=sprint5",
                "--log-driver",
                "none",
                "--memory",
                "512m",
                "--tmpfs",
                "/var/lib/postgresql/data:rw,noexec,nosuid,size=512m",
                "--publish",
                "127.0.0.1::5432",
                "--env",
                "POSTGRES_PASSWORD",
                "--env",
                "POSTGRES_DB=" + database,
                "postgres:17",
                "-c",
                "log_statement=none",
                "-c",
                "log_min_error_statement=panic",
                "-c",
                "log_parameter_max_length=0",
                "-c",
                "log_parameter_max_length_on_error=0",
            ],
            env=docker_env,
        )
        container_created = True
        mapping = run(["docker", "port", container, "5432/tcp"])
        assert mapping.startswith("127.0.0.1:")
        port = int(mapping.split(":")[-1])
        admin_url = (
            f"postgresql+psycopg://postgres:{password}@127.0.0.1:{port}/{database}"
        )
        writer_url = f"postgresql+psycopg://sprint5_reader:{writer_password}@127.0.0.1:{port}/{database}"
        env = {
            **baseline_env,
            "PYTHONDONTWRITEBYTECODE": "1",
            "DATABASE_URL": admin_url,
            "TEST_DATABASE_URL": admin_url,
            "POC_IMPORT_TOKEN": token,
            "POC_PATIENT_ID": str(patient),
            "POC_ORGANIZATION_KEY": organization,
        }
        engine = create_engine(
            admin_url, hide_parameters=True, connect_args={"connect_timeout": 2}
        )
        for _ in range(120):
            try:
                with engine.connect() as connection:
                    assert (
                        connection.scalar(text("SELECT current_database()")) == database
                    )
                break
            except SQLAlchemyError:
                time.sleep(0.2)
        else:
            raise RuntimeError("Synthetic PostgreSQL did not become healthy")
        for args in [
            ["ruff", "check", "."],
            ["ruff", "format", "--check", "."],
            ["mypy"],
            ["pytest"],
            ["alembic", "upgrade", "head"],
            ["alembic", "check"],
        ]:
            print("Backend check: " + args[0], flush=True)
            check_env = {
                key: value for key, value in env.items() if not key.startswith("POC_")
            }
            run([str(BACKEND / ".venv/bin" / args[0]), *args[1:]], BACKEND, check_env)
        with Session(engine) as session:
            others = [uuid4(), uuid4()]
            session.add_all(
                [
                    Patient(
                        id=patient,
                        organization_key=organization,
                        identifier="synthetic-authorized",
                    ),
                    Patient(
                        id=others[0],
                        organization_key=organization,
                        identifier="synthetic-peer",
                    ),
                    Patient(
                        id=others[1],
                        organization_key="synthetic-other",
                        identifier="synthetic-foreign",
                    ),
                ]
            )
            session.commit()
            rows = [
                record(
                    value="71.400000000001",
                    sourceName="Synthetic Integration Scale",
                    startDate="2026-09-01 08:00:00 +0000",
                    endDate="2026-09-01 08:00:00 +0000",
                ),
                record(
                    value="70.2",
                    sourceName="Synthetic Integration Scale",
                    startDate="2026-09-10 08:00:00 +0000",
                    endDate="2026-09-10 08:00:00 +0000",
                ),
            ]
            for source in [
                "Synthetic Integration Watch",
                "Synthetic Integration Phone",
            ]:
                rows.append(
                    record(
                        type="HKQuantityTypeIdentifierStepCount",
                        value="500",
                        unit="count",
                        sourceName=source,
                        startDate="2026-09-02 00:00:00 +0000",
                        endDate="2026-09-03 00:00:00 +0000",
                    )
                )
            rows.append(
                record(
                    type="HKQuantityTypeIdentifierStepCount",
                    value="0",
                    unit="count",
                    startDate="2026-09-03 00:00:00 +0000",
                    endDate="2026-09-04 00:00:00 +0000",
                )
            )
            import_archive(session, patient, export(*rows))
            start = datetime(2026, 1, 1, tzinfo=UTC)
            large = []
            for index in range(10001):
                instant = (start + timedelta(seconds=index)).strftime(
                    "%Y-%m-%d %H:%M:%S +0000"
                )
                large.append(
                    record(
                        startDate=instant,
                        endDate=instant,
                        sourceName="Synthetic Limit Fixture",
                    )
                )
            import_archive(session, patient, export(*large))
            for other in others:
                import_archive(
                    session,
                    other,
                    export(
                        record(
                            sourceName="SYNTHETIC_OUT_OF_SCOPE_CANARY",
                            startDate="2026-09-05 00:00:00 +0000",
                            endDate="2026-09-05 00:00:00 +0000",
                        ),
                        record(
                            type="HKQuantityTypeIdentifierStepCount",
                            value="100",
                            unit="count",
                            sourceName="SYNTHETIC_OUT_OF_SCOPE_CANARY",
                            startDate="2026-09-03 00:00:00 +0000",
                            endDate="2026-09-04 00:00:00 +0000",
                        ),
                    ),
                )
        with engine.begin() as connection:
            # Only generated hex is used in this fresh instance; no existing roles exist.
            connection.execute(
                text(
                    f"CREATE ROLE sprint5_reader LOGIN PASSWORD '{writer_password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS"
                )
            )
            connection.execute(
                text("REVOKE ALL ON DATABASE healthsync_sprint5 FROM PUBLIC")
            )
            connection.execute(
                text("GRANT CONNECT ON DATABASE healthsync_sprint5 TO sprint5_reader")
            )
            connection.execute(text("GRANT USAGE ON SCHEMA public TO sprint5_reader"))
            connection.execute(
                text(
                    "GRANT SELECT ON patients, data_sources, health_measurements, import_jobs TO sprint5_reader"
                )
            )
        runtime = create_engine(writer_url, hide_parameters=True)
        with runtime.connect() as connection:
            assert connection.scalar(text("SELECT current_database()")) == database
            assert connection.scalar(text("SELECT current_user")) == "sprint5_reader"
            assert not connection.scalar(
                text(
                    "SELECT rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls FROM pg_roles WHERE rolname=current_user"
                )
            )
            assert not connection.scalar(
                text(
                    "SELECT has_database_privilege(current_user,current_database(),'TEMP')"
                )
            )
            for table in [
                "patients",
                "data_sources",
                "health_measurements",
                "import_jobs",
            ]:
                assert connection.scalar(
                    text("SELECT has_table_privilege(current_user, :table, 'SELECT')"),
                    {"table": table},
                )
                assert not connection.scalar(
                    text(
                        "SELECT has_table_privilege(current_user, :table, 'INSERT,UPDATE,DELETE,TRUNCATE')"
                    ),
                    {"table": table},
                )
        counts_sql = "SELECT (SELECT count(*) FROM patients), (SELECT count(*) FROM health_measurements), (SELECT count(*) FROM data_sources), (SELECT count(*) FROM import_jobs)"
        with engine.connect() as connection:
            counts_before = tuple(connection.execute(text(counts_sql)).one())
        backend_port, frontend_port = free_port(), free_port()
        api_origin, portal_origin = (
            f"http://127.0.0.1:{backend_port}",
            f"http://127.0.0.1:{frontend_port}",
        )
        runtime_env = {**env, "DATABASE_URL": writer_url}
        runtime_env.pop("TEST_DATABASE_URL", None)
        with (
            tempfile.TemporaryFile() as backend_log,
            tempfile.TemporaryFile() as frontend_log,
        ):
            backend = subprocess.Popen(
                [
                    str(BACKEND / ".venv/bin/python"),
                    "-m",
                    "uvicorn",
                    "app.main:app",
                    "--host",
                    "127.0.0.1",
                    "--port",
                    str(backend_port),
                    "--no-access-log",
                    "--log-level",
                    "critical",
                ],
                cwd=BACKEND,
                env=runtime_env,
                stdout=backend_log,
                stderr=backend_log,
            )
            children.append(backend)
            wait_http(api_origin + "/health")
            front_env = {
                **baseline_env,
                "PORTAL_MODE": "api",
                "HEALTH_API_BASE_URL": api_origin,
                "HEALTH_API_TOKEN": token,
                "NEXT_TELEMETRY_DISABLED": "1",
            }
            frontend = subprocess.Popen(
                [
                    "node",
                    "node_modules/next/dist/bin/next",
                    "start",
                    "--hostname",
                    "127.0.0.1",
                    "--port",
                    str(frontend_port),
                ],
                cwd=FRONTEND,
                env=front_env,
                stdout=frontend_log,
                stderr=frontend_log,
            )
            children.append(frontend)
            wait_http(portal_origin)
            smoke_env = {
                **front_env,
                "INTEGRATION_ORIGIN": portal_origin,
                "INTEGRATION_PHASE": "healthy",
            }
            print(
                run(["node", "scripts/integration-smoke.mjs"], env=smoke_env),
                flush=True,
            )
            with engine.begin() as connection:
                connection.execute(
                    text("REVOKE SELECT ON patients FROM sprint5_reader")
                )
            print(
                run(
                    ["node", "scripts/integration-smoke.mjs"],
                    env={**smoke_env, "INTEGRATION_PHASE": "failure"},
                ),
                flush=True,
            )
            with engine.begin() as connection:
                connection.execute(text("GRANT SELECT ON patients TO sprint5_reader"))
            bad_port = free_port()
            unauthorized = subprocess.Popen(
                [
                    "node",
                    "node_modules/next/dist/bin/next",
                    "start",
                    "--hostname",
                    "127.0.0.1",
                    "--port",
                    str(bad_port),
                ],
                cwd=FRONTEND,
                env={**front_env, "HEALTH_API_TOKEN": secrets.token_hex(32)},
                stdout=frontend_log,
                stderr=frontend_log,
            )
            children.append(unauthorized)
            bad_origin = f"http://127.0.0.1:{bad_port}"
            wait_http(bad_origin)
            print(
                run(
                    ["node", "scripts/integration-smoke.mjs"],
                    env={
                        **smoke_env,
                        "INTEGRATION_ORIGIN": bad_origin,
                        "INTEGRATION_PHASE": "unauthorized",
                    },
                ),
                flush=True,
            )
            with engine.connect() as connection:
                assert (
                    tuple(connection.execute(text(counts_sql)).one()) == counts_before
                )
            for stream in [backend_log, frontend_log]:
                stream.seek(0)
                content = stream.read()
                assert all(
                    secret.encode() not in content
                    for secret in [
                        token,
                        password,
                        writer_password,
                        "SYNTHETIC_OUT_OF_SCOPE_CANARY",
                        "Synthetic Integration Scale",
                    ]
                )
        runtime.dispose()
        engine.dispose()
        assert source_digest(BACKEND) == before
        print(
            "PASS: read-only runtime; unchanged synthetic row counts; no canaries in process logs; backend source unchanged.",
            flush=True,
        )
    finally:
        for child in reversed(children):
            child.terminate()
            try:
                child.wait(timeout=10)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait()
        if container_created:
            run(["docker", "stop", "--time", "5", container])
            run(["docker", "rm", container])
        if network_created:
            run(["docker", "network", "rm", label])


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001 - keep secrets out of the CLI error boundary
        print(
            type(exc).__name__
            + " at "
            + ", ".join(
                str(frame.lineno) for frame in traceback.extract_tb(exc.__traceback__)
            ),
            file=sys.stderr,
        )
        print(
            "FAIL: synthetic integration stopped; no secret-bearing exception was printed.",
            file=sys.stderr,
        )
        sys.exit(1)
