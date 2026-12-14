"""Server management for Vite preview, external E2E_BASE_URL, and strict subpath hosting."""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
import http.server
import mimetypes
import os
from pathlib import Path
import posixpath
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request

REPO_DIR = Path("/home/antigravity/almalinux-etc-prirucka")
DEFAULT_DIST_DIR = REPO_DIR / "dist"

mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")


def get_free_port(host: str = "127.0.0.1") -> int:
    """Bind an ephemeral TCP port on `host` and return its port number."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind((host, 0))
        return int(sock.getsockname()[1])


def run_build(repo_dir: Path | str = REPO_DIR) -> None:
    """Run `npm run build` in `repo_dir`. Called only when explicitly requested or dist is missing."""
    repo_path = Path(repo_dir)
    proc = subprocess.run(
        ["npm", "run", "build"],
        cwd=str(repo_path),
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(
            f"npm run build failed (exit {proc.returncode}):\n"
            f"STDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}"
        )


def stop_process_group(
    proc: subprocess.Popen[str] | None,
    timeout_s: float = 5.0,
) -> None:
    """Gracefully terminate a process group with SIGTERM, escalating to SIGKILL on timeout."""
    if proc is None:
        return
    try:
        if proc.poll() is None:
            pgid = os.getpgid(proc.pid)
            os.killpg(pgid, signal.SIGTERM)
            try:
                proc.wait(timeout=timeout_s)
            except subprocess.TimeoutExpired:
                try:
                    os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                    proc.wait(timeout=timeout_s)
                except ProcessLookupError:
                    pass
    except ProcessLookupError:
        pass
    finally:
        if proc.stdout is not None:
            try:
                proc.stdout.close()
            except OSError:
                pass


def start_vite_preview(
    repo_dir: Path | str = REPO_DIR,
    port: int | None = None,
    timeout_s: float = 15.0,
) -> tuple[subprocess.Popen[str], str]:
    """Launch `vite preview` bound to 127.0.0.1:<port> and wait until HTTP 200 is served."""
    repo_path = Path(repo_dir)
    chosen_port = port if port is not None else get_free_port()
    vite_bin = repo_path / "node_modules" / ".bin" / "vite"
    if vite_bin.is_file():
        cmd = [
            str(vite_bin),
            "preview",
            "--host",
            "127.0.0.1",
            "--port",
            str(chosen_port),
            "--strictPort",
            "--bypass-lock",
        ]
    else:
        cmd = [
            "npx",
            "--no-install",
            "vite",
            "preview",
            "--host",
            "127.0.0.1",
            "--port",
            str(chosen_port),
            "--strictPort",
            "--bypass-lock",
        ]

    proc = subprocess.Popen(
        cmd,
        cwd=str(repo_path),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        start_new_session=True,
    )
    base_url = f"http://127.0.0.1:{chosen_port}/"
    deadline = time.monotonic() + timeout_s
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            output = proc.stdout.read() if proc.stdout is not None else ""
            stop_process_group(proc)
            raise RuntimeError(
                f"vite preview exited early with code {proc.returncode}:\n{output}"
            )
        try:
            with urllib.request.urlopen(base_url, timeout=0.5) as resp:
                if resp.status == 200:
                    return proc, base_url
        except Exception:
            time.sleep(0.1)

    stop_process_group(proc)
    raise TimeoutError(f"vite preview failed to respond at {base_url} within {timeout_s}s")


@contextmanager
def resolve_target_server(
    base_url: str | None = None,
    build: bool = False,
    port: int | None = None,
    repo_dir: Path | str = REPO_DIR,
) -> Iterator[str]:
    """Resolve an existing E2E URL or manage a `vite preview` server for `repo_dir`."""
    repo_path = Path(repo_dir)
    explicit = (base_url or "").strip() or (os.environ.get("E2E_BASE_URL") or "").strip()
    if explicit:
        if build:
            run_build(repo_path)
        yield explicit.rstrip("/")
        return

    dist_index = repo_path / "dist" / "index.html"
    if build or not dist_index.is_file():
        run_build(repo_path)

    proc, preview_url = start_vite_preview(repo_dir=repo_path, port=port)
    try:
        yield preview_url.rstrip("/")
    finally:
        stop_process_group(proc)


class QuietThreadingHTTPServer(http.server.ThreadingHTTPServer):
    """Threaded HTTP server ignoring benign client disconnect errors."""

    allow_reuse_address = True
    daemon_threads = True

    def handle_error(self, request: object, client_address: object) -> None:
        _, exc, _ = sys.exc_info()
        if isinstance(exc, (BrokenPipeError, ConnectionResetError)):
            return
        super().handle_error(request, client_address)


def make_subpath_handler(
    dist_dir: Path | str,
    prefix: str,
) -> type[http.server.SimpleHTTPRequestHandler]:
    """Create a strict HTTP handler mounting `dist_dir` exclusively under `/<prefix>/`."""
    stripped = prefix.strip("/")
    if not stripped:
        raise ValueError(f"Subpath prefix must be non-empty, got {prefix!r}")
    norm_prefix = f"/{stripped}"
    prefix_slash = f"{norm_prefix}/"
    real_dist = os.path.realpath(os.fspath(dist_dir))

    class SubpathHTTPHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args: object, **kwargs: object) -> None:
            super().__init__(*args, directory=real_dist, **kwargs)  # type: ignore[arg-type]

        def log_message(self, format: str, *args: object) -> None:  # noqa: A002
            pass

        def _is_traversal_or_outside(self, req_path: str) -> bool:
            if not req_path.startswith(prefix_slash):
                return True
            rel = req_path[len(prefix_slash):]
            return any(segment == ".." for segment in rel.split("/"))

        def translate_path(self, path: str) -> str:
            req_path = urllib.parse.unquote(urllib.parse.urlsplit(path).path)
            if self._is_traversal_or_outside(req_path):
                return os.path.join(real_dist, "__nonexistent__")
            rel = req_path[len(prefix_slash):]
            clean_rel = posixpath.normpath("/" + rel).lstrip("/")
            words = [w for w in clean_rel.split("/") if w and w not in (".", "..")]
            candidate = os.path.realpath(os.path.join(real_dist, *words))
            if candidate != real_dist and not candidate.startswith(real_dist + os.sep):
                return os.path.join(real_dist, "__nonexistent__")
            return candidate

        def _handle_prefix(self) -> bool:
            parsed = urllib.parse.urlsplit(self.path)
            req_path = urllib.parse.unquote(parsed.path)
            if req_path == norm_prefix:
                loc = prefix_slash + (("?" + parsed.query) if parsed.query else "")
                self.send_response(301)
                self.send_header("Location", loc)
                self.end_headers()
                return True
            if self._is_traversal_or_outside(req_path):
                self.send_error(404, "Not Found (outside subpath prefix)")
                return True
            return False

        def do_GET(self) -> None:
            if not self._handle_prefix():
                super().do_GET()

        def do_HEAD(self) -> None:
            if not self._handle_prefix():
                super().do_HEAD()

    return SubpathHTTPHandler


def start_subpath_server(
    dist_dir: Path | str = DEFAULT_DIST_DIR,
    prefix: str = "/almalinux-etc-prirucka",
) -> tuple[QuietThreadingHTTPServer, threading.Thread, str]:
    """Start a strict static subpath server returning `(server, thread, url_with_slash)`."""
    port = get_free_port()
    norm_prefix = "/" + prefix.strip("/")
    handler_cls = make_subpath_handler(dist_dir, norm_prefix)
    srv = QuietThreadingHTTPServer(("127.0.0.1", port), handler_cls)
    thread = threading.Thread(target=srv.serve_forever, daemon=True)
    thread.start()
    return srv, thread, f"http://127.0.0.1:{port}{norm_prefix}/"


@contextmanager
def subpath_server(
    dist_dir: Path | str | None = None,
    prefix: str = "/almalinux-etc-prirucka",
) -> Iterator[str]:
    """Context manager serving `dist_dir` strictly under `/<prefix>/`."""
    target_dist = Path(dist_dir) if dist_dir is not None else DEFAULT_DIST_DIR
    if not (target_dist / "index.html").is_file():
        raise FileNotFoundError(
            f"Built dist/index.html not found at {target_dist / 'index.html'}"
        )
    srv, thread, url = start_subpath_server(target_dist, prefix=prefix)
    try:
        yield url
    finally:
        srv.shutdown()
        srv.server_close()
        thread.join(timeout=2.0)
