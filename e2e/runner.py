"""CLI test runner with dynamic tier discovery, Chromium reuse, and JSON reporting."""

from __future__ import annotations

from pathlib import Path
import sys

# Allow invocation via `python3 -m e2e.runner` or `python3 e2e/runner.py` from any CWD,
# while removing `e2e/` from sys.path so `e2e/selectors.py` never shadows stdlib `selectors`.
_E2E_DIR = Path(__file__).resolve().parent
_REPO_ROOT = _E2E_DIR.parent
sys.path = [p for p in sys.path if Path(p or ".").resolve() != _E2E_DIR]
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

import argparse
from dataclasses import asdict
import importlib
import importlib.util
import json
import re
import time
import traceback
from typing import Any

from playwright.sync_api import sync_playwright

from e2e.helpers import launch_chromium
from e2e.models import (
    E2ETestCase,
    TestContext,
    TestResult,
    collect_module_tests,
)
from e2e.server import REPO_DIR, resolve_target_server

TIER_MODULES: dict[int, str] = {
    1: "e2e.tier1_features",
    2: "e2e.tier2_boundaries",
    3: "e2e.tier3_pairwise",
    4: "e2e.tier4_scenarios",
}


def build_parser() -> argparse.ArgumentParser:
    """Create the CLI argument parser for the opaque-box E2E runner."""
    parser = argparse.ArgumentParser(
        prog="e2e.runner",
        description="Opaque-box Playwright E2E runner for AlmaLinux /etc Příručka.",
    )
    parser.add_argument(
        "--tier",
        choices=["1", "2", "3", "4", "all"],
        default="all",
        help="Test tier to execute (1, 2, 3, 4, or all; default: all).",
    )
    parser.add_argument(
        "--base-url",
        default=None,
        help="Target base URL (overrides E2E_BASE_URL; otherwise manages vite preview).",
    )
    parser.add_argument(
        "--build",
        action="store_true",
        help="Run `npm run build` before starting managed preview server.",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=None,
        help="Port for managed `vite preview` server (default: auto-selected free port).",
    )
    parser.add_argument(
        "--json-report",
        type=Path,
        default=None,
        help="Optional path to write structured JSON execution summary.",
    )
    parser.add_argument(
        "--fail-fast",
        action="store_true",
        help="Stop execution immediately after the first failed or errored test.",
    )
    parser.add_argument(
        "--timeout-ms",
        type=int,
        default=10_000,
        help="Default Playwright action/navigation timeout in milliseconds (default: 10000).",
    )
    parser.add_argument(
        "--filter",
        default=None,
        help="Filter tests by regex/substring across id, feature, name, or tags.",
    )
    parser.add_argument(
        "--list",
        action="store_true",
        help="List matching tests and exit without starting Vite or Chromium.",
    )
    parser.add_argument(
        "--headed",
        action="store_true",
        help="Launch Chromium with headless=False for visual inspection.",
    )
    return parser


def _parse_selected_tiers(tier_arg: str) -> list[int]:
    if tier_arg == "all":
        return [1, 2, 3, 4]
    return [int(tier_arg)]


def _matches_filter(case: E2ETestCase, pattern: str) -> bool:
    haystacks = [case.id, case.feature, case.name, *case.tags]
    try:
        regex = re.compile(pattern, re.IGNORECASE)
        return any(regex.search(item) is not None for item in haystacks)
    except re.error:
        needle = pattern.lower()
        return any(needle in item.lower() for item in haystacks)


def _write_json_report(report_path: Path, payload: dict[str, Any]) -> None:
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def discover_tests(
    selected_tiers: list[int],
) -> tuple[list[E2ETestCase], list[tuple[int, str]]]:
    """Load and validate tests for `selected_tiers`.

    Returns `(cases, missing_tiers)` where missing tiers are checked via
    `importlib.util.find_spec` so genuine errors inside an existing module
    always raise immediately rather than being masked as missing.
    """
    discovered: list[E2ETestCase] = []
    missing_tiers: list[tuple[int, str]] = []

    for tier_num in selected_tiers:
        mod_name = TIER_MODULES[tier_num]
        spec = importlib.util.find_spec(mod_name)
        if spec is None or spec.loader is None:
            missing_tiers.append((tier_num, mod_name))
            continue

        mod = importlib.import_module(mod_name)
        raw_cases = (
            mod.get_tests()
            if hasattr(mod, "get_tests")
            else collect_module_tests(vars(mod))
        )
        if not isinstance(raw_cases, list) or len(raw_cases) == 0:
            raise ValueError(
                f"Tier {tier_num} module {mod_name!r} returned no E2E test cases"
            )

        for case in raw_cases:
            if not isinstance(case, E2ETestCase):
                raise TypeError(
                    f"Tier {tier_num} module {mod_name!r} yielded non-E2ETestCase entry: {case!r}"
                )
            if case.tier != tier_num:
                raise ValueError(
                    f"Test {case.id!r} in {mod_name!r} has tier={case.tier}, expected tier={tier_num}"
                )
            discovered.append(case)

    seen_ids: set[str] = set()
    for case in discovered:
        if case.id in seen_ids:
            raise ValueError(f"Duplicate E2E test ID detected: {case.id!r}")
        seen_ids.add(case.id)

    return discovered, missing_tiers


def _execute_case(case: E2ETestCase, ctx: TestContext) -> TestResult:
    start = time.monotonic()
    try:
        case.fn(ctx)
    except AssertionError as exc:
        elapsed_ms = (time.monotonic() - start) * 1000.0
        return TestResult(
            id=case.id,
            tier=case.tier,
            feature=case.feature,
            name=case.name,
            status="failed",
            duration_ms=round(elapsed_ms, 2),
            error=str(exc) or "AssertionError",
            traceback=traceback.format_exc(),
        )
    except Exception as exc:
        elapsed_ms = (time.monotonic() - start) * 1000.0
        return TestResult(
            id=case.id,
            tier=case.tier,
            feature=case.feature,
            name=case.name,
            status="errored",
            duration_ms=round(elapsed_ms, 2),
            error=f"{exc.__class__.__name__}: {exc}",
            traceback=traceback.format_exc(),
        )

    elapsed_ms = (time.monotonic() - start) * 1000.0
    return TestResult(
        id=case.id,
        tier=case.tier,
        feature=case.feature,
        name=case.name,
        status="passed",
        duration_ms=round(elapsed_ms, 2),
    )


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for `e2e.runner`."""
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.timeout_ms <= 0:
        print(
            f"[E2E] Invalid --timeout-ms {args.timeout_ms}: must be > 0",
            file=sys.stderr,
        )
        return 2
    if args.port is not None and not (1 <= args.port <= 65535):
        print(
            f"[E2E] Invalid --port {args.port}: must be in 1..65535",
            file=sys.stderr,
        )
        return 2

    selected_tiers = _parse_selected_tiers(args.tier)

    try:
        all_cases, missing_tiers = discover_tests(selected_tiers)
    except Exception as exc:
        print(
            f"[E2E] Error loading tier module(s): {exc}",
            file=sys.stderr,
        )
        traceback.print_exc(file=sys.stderr)
        return 2

    if missing_tiers:
        missing_desc = ", ".join(
            f"Tier {t} ({mod})" for t, mod in missing_tiers
        )
        print(
            f"[E2E] Missing requested tier module(s): {missing_desc}. "
            "Create the tier module(s) before running this selection.",
            file=sys.stderr,
        )
        if args.json_report is not None:
            _write_json_report(
                args.json_report,
                {
                    "status": "missing_tiers",
                    "tiers": selected_tiers,
                    "missing_tiers": [
                        {"tier": t, "module": mod} for t, mod in missing_tiers
                    ],
                    "summary": {
                        "total": 0,
                        "passed": 0,
                        "failed": 0,
                        "errored": 0,
                        "duration_ms": 0.0,
                    },
                    "results": [],
                },
            )
        return 2

    cases = (
        [c for c in all_cases if _matches_filter(c, args.filter)]
        if args.filter
        else all_cases
    )
    if not cases:
        print(
            f"[E2E] No tests matched --filter {args.filter!r} across tier(s) {selected_tiers}.",
            file=sys.stderr,
        )
        return 2

    if args.list:
        for case in cases:
            tags_str = f" tags={list(case.tags)}" if case.tags else ""
            print(f"[{case.id}] (Tier {case.tier}) {case.feature} :: {case.name}{tags_str}")
        print(f"Total matching tests: {len(cases)}")
        return 0

    results: list[TestResult] = []
    suite_start = time.monotonic()

    try:
        with resolve_target_server(
            base_url=args.base_url,
            build=args.build,
            port=args.port,
            repo_dir=REPO_DIR,
        ) as target_url:
            print(
                f"[E2E] Running {len(cases)} test(s) for tier(s) {selected_tiers} "
                f"against {target_url}",
                flush=True,
            )
            with sync_playwright() as pw:
                browser = launch_chromium(pw, headless=not args.headed)
                try:
                    ctx = TestContext(
                        base_url=target_url,
                        browser=browser,
                        timeout_ms=args.timeout_ms,
                        repo_dir=REPO_DIR,
                        dist_dir=REPO_DIR / "dist",
                        subpath_dist_dir=REPO_DIR / "dist",
                    )
                    for case in cases:
                        res = _execute_case(case, ctx)
                        results.append(res)
                        label = {
                            "passed": "PASS",
                            "failed": "FAIL",
                            "errored": "ERROR",
                        }[res.status]
                        print(
                            f"[{label}] {res.id} | {res.feature} | {res.name} "
                            f"({res.duration_ms:.1f}ms)",
                            flush=True,
                        )
                        if res.error:
                            print(f"       -> {res.error}", flush=True)
                        if res.status != "passed" and args.fail_fast:
                            print("[E2E] Stopping early due to --fail-fast.", flush=True)
                            break
                finally:
                    browser.close()
    except Exception as exc:
        print(f"[E2E] Infrastructure/server startup error: {exc}", file=sys.stderr)
        traceback.print_exc(file=sys.stderr)
        return 2

    total_duration_ms = round((time.monotonic() - suite_start) * 1000.0, 2)
    passed = sum(1 for r in results if r.status == "passed")
    failed = sum(1 for r in results if r.status == "failed")
    errored = sum(1 for r in results if r.status == "errored")
    total = len(results)

    print(
        f"[E2E] Summary: total={total} passed={passed} failed={failed} "
        f"errored={errored} duration={total_duration_ms:.1f}ms",
        flush=True,
    )

    if args.json_report is not None:
        _write_json_report(
            args.json_report,
            {
                "status": "passed" if (failed == 0 and errored == 0) else "failed",
                "base_url": target_url,
                "tiers": selected_tiers,
                "filter": args.filter,
                "summary": {
                    "total": total,
                    "passed": passed,
                    "failed": failed,
                    "errored": errored,
                    "duration_ms": total_duration_ms,
                },
                "results": [asdict(r) for r in results],
            },
        )

    return 0 if (failed == 0 and errored == 0 and total > 0) else 1


if __name__ == "__main__":
    raise SystemExit(main())
