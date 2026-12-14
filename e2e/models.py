"""Core test case models, decorator registration, and isolated Playwright TestContext."""

from __future__ import annotations

from collections.abc import Callable, Iterable, Iterator, Mapping, Sequence
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal

from playwright.sync_api import Browser, BrowserContext, Page

from e2e.assertions import assert_no_runtime_errors
from e2e.helpers import ConsoleAndNetworkRecorder, navigate_hash
from e2e.server import DEFAULT_DIST_DIR, REPO_DIR

TierNumber = Literal[1, 2, 3, 4]
TestStatus = Literal["passed", "failed", "errored"]

_TEST_CASE_ATTR = "_e2e_test_case"
_VALID_TIERS: tuple[int, ...] = (1, 2, 3, 4)


@dataclass(frozen=True, slots=True)
class E2ETestCase:
    """Immutable metadata and test callable for a single opaque-box E2E test."""

    id: str
    tier: TierNumber
    feature: str
    name: str
    fn: Callable[["TestContext"], None]
    tags: tuple[str, ...] = ()


@dataclass(slots=True)
class TestResult:
    """Execution result for a single `E2ETestCase`."""

    id: str
    tier: TierNumber
    feature: str
    name: str
    status: TestStatus
    duration_ms: float
    error: str | None = None
    traceback: str | None = None


def _validate_test_case(case: E2ETestCase) -> E2ETestCase:
    if not isinstance(case, E2ETestCase):
        raise TypeError(f"Expected E2ETestCase instance, got {type(case).__name__}")
    if not case.id or not isinstance(case.id, str):
        raise ValueError(f"E2ETestCase.id must be a non-empty string, got {case.id!r}")
    if case.tier not in _VALID_TIERS:
        raise ValueError(f"E2ETestCase.tier must be in (1, 2, 3, 4), got {case.tier!r}")
    if not case.feature or not isinstance(case.feature, str):
        raise ValueError(
            f"E2ETestCase.feature must be a non-empty string, got {case.feature!r}"
        )
    if not case.name or not isinstance(case.name, str):
        raise ValueError(
            f"E2ETestCase.name must be a non-empty string, got {case.name!r}"
        )
    if not callable(case.fn):
        raise TypeError(f"E2ETestCase.fn for {case.id!r} must be callable")
    return case


def test_case(
    *,
    id: str,
    tier: TierNumber,
    feature: str,
    name: str,
    tags: Sequence[str] = (),
) -> Callable[[Callable[["TestContext"], None]], Callable[["TestContext"], None]]:
    """Decorator attaching `E2ETestCase` metadata directly onto a test function."""
    normalized_tags = tuple(tags)

    def decorator(
        fn: Callable[["TestContext"], None],
    ) -> Callable[["TestContext"], None]:
        case = _validate_test_case(
            E2ETestCase(
                id=id,
                tier=tier,
                feature=feature,
                name=name,
                fn=fn,
                tags=normalized_tags,
            )
        )
        setattr(fn, _TEST_CASE_ATTR, case)
        return fn

    return decorator


def collect_module_tests(module_globals: Mapping[str, Any]) -> list[E2ETestCase]:
    """Collect `@test_case`-decorated callables in module definition order."""
    collected: list[E2ETestCase] = []
    seen_fn_ptrs: set[int] = set()

    for obj in module_globals.values():
        case = getattr(obj, _TEST_CASE_ATTR, None)
        if not isinstance(case, E2ETestCase):
            continue
        obj_ptr = id(obj)
        if obj_ptr in seen_fn_ptrs:
            continue
        seen_fn_ptrs.add(obj_ptr)
        collected.append(_validate_test_case(case))

    return collected


def register_tier_tests(*args: Any) -> list[E2ETestCase]:
    """Build and validate a fresh `list[E2ETestCase]` for a tier module's `get_tests()`.

    Accepted forms:
      - `register_tier_tests(globals())`
      - `register_tier_tests(globals(), extra_tests)`
      - `register_tier_tests(tests_iterable)`
    """
    if not args:
        raise ValueError("register_tier_tests() requires at least one argument")

    registered: list[E2ETestCase] = []
    for arg in args:
        if isinstance(arg, Mapping):
            registered.extend(collect_module_tests(arg))
        elif isinstance(arg, E2ETestCase):
            registered.append(_validate_test_case(arg))
        elif isinstance(arg, Iterable) and not isinstance(arg, (str, bytes)):
            for item in arg:
                registered.append(_validate_test_case(item))
        else:
            raise TypeError(
                "register_tier_tests() arguments must be module globals mapping, "
                f"E2ETestCase, or iterable of E2ETestCase; got {type(arg).__name__}"
            )

    return list(registered)


@dataclass(slots=True)
class TestSession:
    """Isolated Playwright page, context, and console/network error recorder."""

    page: Page
    recorder: ConsoleAndNetworkRecorder
    context: BrowserContext
    base_url: str


@dataclass(slots=True)
class TestContext:
    """Execution context passed to every E2E test case."""

    base_url: str
    browser: Browser
    timeout_ms: int = 10_000
    repo_dir: Path = REPO_DIR
    dist_dir: Path = DEFAULT_DIST_DIR
    subpath_dist_dir: Path | None = None

    @contextmanager
    def new_session(
        self,
        viewport: tuple[int, int] = (1440, 900),
        *,
        hash_route: str = "",
        grant_clipboard: bool = False,
        color_scheme: Literal["light", "dark"] = "light",
        check_runtime_errors: bool = True,
        navigate: bool = True,
        ignore_aborted_navigation: bool = False,
    ) -> Iterator[TestSession]:
        """Open an isolated BrowserContext + Page, optionally navigate, and verify runtime health."""
        width, height = viewport
        context = self.browser.new_context(
            viewport={"width": width, "height": height},
            color_scheme=color_scheme,
        )
        context.set_default_timeout(self.timeout_ms)
        context.set_default_navigation_timeout(self.timeout_ms)

        if grant_clipboard:
            context.grant_permissions(["clipboard-read", "clipboard-write"])

        page = context.new_page()
        recorder = ConsoleAndNetworkRecorder(
            ignore_aborted_navigation=ignore_aborted_navigation
        )
        recorder.attach(page)

        try:
            if navigate:
                navigate_hash(page, self.base_url, hash_route)
            session = TestSession(
                page=page,
                recorder=recorder,
                context=context,
                base_url=self.base_url.rstrip("/"),
            )
            yield session
            if check_runtime_errors:
                assert_no_runtime_errors(recorder)
        finally:
            recorder.detach()
            context.close()
