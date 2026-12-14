"""Playwright browser, theme, search, navigation, clipboard, and DOM extraction helpers."""

from __future__ import annotations

from dataclasses import dataclass, field
import time
from typing import Literal
import unicodedata

from playwright.sync_api import (
    Browser,
    ConsoleMessage,
    Error as PlaywrightError,
    Locator,
    Page,
    Playwright,
    Request,
    Response,
)

from e2e.selectors import (
    GLOBAL_SEARCH_DIALOG,
    GLOBAL_SEARCH_INPUT,
    OFFICIAL_LINK_ANCHORS,
    OPEN_SEARCH_BTN,
    SEARCH_RESULT_ITEM,
    THEME_ATTR,
    THEME_STORAGE_KEY,
    THEME_TOGGLE,
    VALID_THEMES,
    visible,
)


def launch_chromium(pw: Playwright, *, headless: bool = True) -> Browser:
    """Launch headless or headed Chromium with container-safe flags."""
    return pw.chromium.launch(
        headless=headless,
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )


@dataclass(slots=True)
class ConsoleAndNetworkRecorder:
    """Collects runtime pageerrors, console errors, failed requests, and HTTP >= 400 responses."""

    ignore_aborted_navigation: bool = False
    page_errors: list[str] = field(default_factory=list)
    console_errors: list[str] = field(default_factory=list)
    request_failures: list[str] = field(default_factory=list)
    bad_responses: list[str] = field(default_factory=list)
    _page: Page | None = field(default=None, init=False, repr=False)
    _listeners: dict[str, object] = field(default_factory=dict, init=False, repr=False)

    def _record_pageerror(self, err: PlaywrightError) -> None:
        self.page_errors.append(str(err))

    def _record_console(self, msg: ConsoleMessage) -> None:
        if msg.type != "error":
            return
        loc = msg.location or {}
        url = loc.get("url", "")
        line = loc.get("lineNumber", "")
        suffix = f" ({url}:{line})" if url else ""
        self.console_errors.append(f"{msg.text}{suffix}")

    def _record_requestfailed(self, req: Request) -> None:
        failure = req.failure or "unknown failure"
        if (
            self.ignore_aborted_navigation
            and failure == "net::ERR_ABORTED"
            and req.is_navigation_request()
        ):
            return
        self.request_failures.append(f"{req.resource_type} {req.url} -> {failure}")

    def _record_response(self, resp: Response) -> None:
        if resp.status >= 400:
            self.bad_responses.append(
                f"{resp.status} {resp.request.resource_type} {resp.url}"
            )

    def attach(self, page: Page) -> None:
        """Attach event listeners to `page` (detaching any prior page first)."""
        if self._page is not None:
            self.detach()
        self._page = page

        def on_pageerror(err: PlaywrightError) -> None:
            self._record_pageerror(err)

        def on_console(msg: ConsoleMessage) -> None:
            self._record_console(msg)

        def on_requestfailed(req: Request) -> None:
            self._record_requestfailed(req)

        def on_response(resp: Response) -> None:
            self._record_response(resp)

        listeners: dict[str, object] = {
            "pageerror": on_pageerror,
            "console": on_console,
            "requestfailed": on_requestfailed,
            "response": on_response,
        }
        self._listeners = listeners
        for event, handler in listeners.items():
            page.on(event, handler)  # type: ignore[arg-type]

    def detach(self) -> None:
        """Remove attached listeners from the current page."""
        if self._page is None:
            return
        for event, handler in self._listeners.items():
            try:
                self._page.remove_listener(event, handler)  # type: ignore[arg-type]
            except Exception:
                pass
        self._listeners = {}
        self._page = None

    def clear(self) -> None:
        """Clear all recorded error lists."""
        self.page_errors.clear()
        self.console_errors.clear()
        self.request_failures.clear()
        self.bad_responses.clear()

    def has_errors(self) -> bool:
        """Return True if any pageerror, console.error, request failure, or HTTP >= 400 occurred."""
        return bool(
            self.page_errors
            or self.console_errors
            or self.request_failures
            or self.bad_responses
        )

    def format_summary(self) -> str:
        """Format a multi-line human-readable summary of all recorded runtime errors."""
        sections: list[str] = []
        if self.page_errors:
            items = "\n  - ".join(self.page_errors)
            sections.append(f"pageerror ({len(self.page_errors)}):\n  - {items}")
        if self.console_errors:
            items = "\n  - ".join(self.console_errors)
            sections.append(f"console.error ({len(self.console_errors)}):\n  - {items}")
        if self.request_failures:
            items = "\n  - ".join(self.request_failures)
            sections.append(
                f"requestfailed ({len(self.request_failures)}):\n  - {items}"
            )
        if self.bad_responses:
            items = "\n  - ".join(self.bad_responses)
            sections.append(f"HTTP >= 400 ({len(self.bad_responses)}):\n  - {items}")
        return "\n".join(sections) if sections else "No runtime errors."


def normalize_czech(text: str) -> str:
    """Normalize Czech text using NFD decomposition, removing combining diacritics + lowercasing."""
    decomposed = unicodedata.normalize("NFD", text)
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    return stripped.lower()


def _wait_for_app_render(page: Page) -> None:
    """Wait until React root has rendered and pending animation frames + fonts settle."""
    page.wait_for_load_state("domcontentloaded")
    page.wait_for_function(
        """() => {
            const root = document.getElementById('root');
            return !root || root.childElementCount > 0;
        }"""
    )
    page.evaluate(
        """async () => {
            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }
            await new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve))
            );
        }"""
    )


def navigate_hash(page: Page, base_url: str, hash_route: str = "") -> None:
    """Navigate cleanly to `base_url` + optional `hash_route` and wait for render."""
    normalized = hash_route
    if normalized and not normalized.startswith(("#", "/", "?")):
        normalized = f"#{normalized}"
    target_url = f"{base_url.rstrip('/')}/{normalized.lstrip('/')}"
    page.goto(target_url, wait_until="load")
    _wait_for_app_render(page)


def set_hash(page: Page, hash_route: str) -> None:
    """Update `window.location.hash` in-app (triggers `hashchange`) and wait for re-render."""
    if hash_route == "" or hash_route.startswith("#"):
        target_hash = hash_route
    else:
        target_hash = f"#{hash_route.lstrip('/')}"
    page.evaluate(
        """(newHash) => {
            window.location.hash = newHash;
        }""",
        target_hash,
    )
    page.evaluate(
        "() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))"
    )


def get_theme(page: Page) -> str | None:
    """Return active `document.documentElement.getAttribute('data-theme')`."""
    return page.evaluate(
        "(attr) => document.documentElement.getAttribute(attr)",
        THEME_ATTR,
    )


def get_stored_theme(page: Page) -> str | None:
    """Return persisted theme value from `localStorage['almalinux-etc-theme']`."""
    return page.evaluate(
        "(key) => window.localStorage.getItem(key)",
        THEME_STORAGE_KEY,
    )


def toggle_theme(page: Page) -> str:
    """Click the currently visible theme toggle button and return the updated theme."""
    before = get_theme(page)
    btn = page.locator(visible(THEME_TOGGLE)).first
    btn.wait_for(state="visible")
    btn.click()
    page.wait_for_function(
        """([attr, prev]) => {
            const cur = document.documentElement.getAttribute(attr);
            return cur === 'light' || cur === 'dark' ? cur !== prev : false;
        }""",
        arg=[THEME_ATTR, before],
    )
    after = get_theme(page)
    if after not in VALID_THEMES:
        raise AssertionError(f"Expected valid theme after toggle, got {after!r}")
    return after


def set_theme(page: Page, theme: str) -> str:
    """Switch to `theme` (`'light'` or `'dark'`) via the visible UI toggle if needed."""
    if theme not in VALID_THEMES:
        raise ValueError(f"Invalid theme {theme!r}; expected one of {VALID_THEMES}")
    current = get_theme(page)
    if current == theme:
        return current
    updated = toggle_theme(page)
    if updated != theme:
        raise AssertionError(f"Expected theme {theme!r} after toggle, got {updated!r}")
    return updated


def open_search_modal(
    page: Page,
    via: Literal["shortcut", "button"] = "button",
) -> Locator:
    """Open GlobalSearchModal via visible button click or `Ctrl+K` shortcut."""
    open_dialog = page.locator(f"{GLOBAL_SEARCH_DIALOG}[open]")
    if via == "button":
        btn = page.locator(visible(OPEN_SEARCH_BTN)).first
        btn.wait_for(state="visible")
        btn.click()
    elif via == "shortcut":
        page.keyboard.press("Control+k")
    else:
        raise ValueError(f"Unsupported search modal trigger mode: {via!r}")

    open_dialog.wait_for(state="visible")
    page.locator(GLOBAL_SEARCH_INPUT).wait_for(state="visible")
    return open_dialog


def search_in_modal(page: Page, query: str) -> Locator:
    """Fill `query` into the open GlobalSearchModal input and return the results locator."""
    search_input = page.locator(GLOBAL_SEARCH_INPUT)
    search_input.wait_for(state="visible")
    search_input.fill(query)
    page.evaluate(
        "() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))"
    )
    return page.locator(SEARCH_RESULT_ITEM)


def close_search_modal(
    page: Page,
    via: Literal["escape", "backdrop"] = "escape",
) -> None:
    """Close GlobalSearchModal cleanly and wait until `[open]` is dismissed."""
    open_dialog = page.locator(f"{GLOBAL_SEARCH_DIALOG}[open]")
    if open_dialog.count() == 0:
        return
    if via == "escape":
        page.keyboard.press("Escape")
    elif via == "backdrop":
        box = open_dialog.bounding_box()
        if box is None:
            page.keyboard.press("Escape")
        else:
            # Click just outside the dialog box (top-left viewport corner)
            page.mouse.click(2, 2)
    else:
        raise ValueError(f"Unsupported search modal close mode: {via!r}")
    open_dialog.wait_for(state="hidden")


def click_copy_and_read_clipboard(page: Page, button_locator: Locator) -> str:
    """Click a copy button in a clipboard-granted secure context and return clipboard text."""
    is_secure = page.evaluate("() => Boolean(window.isSecureContext)")
    if not is_secure:
        raise RuntimeError(
            "Clipboard API requires a secure context (127.0.0.1 / localhost / https)"
        )

    try:
        page.evaluate("async () => await navigator.clipboard.writeText('')")
    except PlaywrightError as exc:
        raise RuntimeError(
            "Clipboard permission denied. Pass grant_clipboard=True to ctx.new_session()."
        ) from exc

    button_locator.wait_for(state="visible")
    button_locator.click()

    deadline = time.monotonic() + 1.0
    copied = ""
    while time.monotonic() < deadline:
        copied = page.evaluate("async () => await navigator.clipboard.readText()")
        if copied:
            break
        time.sleep(0.03)
    return copied


def get_rendered_content_text(page: Page) -> str:
    """Extract visible page text while excluding `.lab-var-token` labels and hidden UI."""
    return page.evaluate(
        """() => {
            const BLOCK_TAGS = new Set([
                'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'BR', 'DD', 'DETAILS',
                'DIALOG', 'DIV', 'DL', 'DT', 'FIELDSET', 'FIGCAPTION', 'FIGURE',
                'FOOTER', 'FORM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HEADER',
                'HGROUP', 'HR', 'LI', 'MAIN', 'NAV', 'OL', 'P', 'PRE', 'SECTION',
                'TABLE', 'TBODY', 'TD', 'TH', 'THEAD', 'TR', 'UL',
            ]);
            const out = [];
            let lastWasSpace = true;

            function walk(node) {
                if (node.nodeType === Node.TEXT_NODE) {
                    const value = node.nodeValue || '';
                    if (value) {
                        out.push(value);
                        lastWasSpace = /\\s$/.test(value);
                    }
                    return;
                }
                if (node.nodeType !== Node.ELEMENT_NODE) return;

                const el = node;
                const tag = (el.tagName || '').toUpperCase();
                if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG') {
                    return;
                }
                if (el.classList.contains('lab-var-token')) return;
                if (tag === 'DIALOG' && !el.hasAttribute('open')) return;

                const style = getComputedStyle(el);
                if (style.display === 'none' || style.visibility === 'hidden') return;

                const isBlock = BLOCK_TAGS.has(tag) || !style.display.startsWith('inline');
                if (isBlock && !lastWasSpace) {
                    out.push('\\n');
                    lastWasSpace = true;
                }
                for (const child of el.childNodes) {
                    walk(child);
                }
                if (isBlock && !lastWasSpace) {
                    out.push('\\n');
                    lastWasSpace = true;
                }
            }

            if (document.body) {
                walk(document.body);
            }
            return out.join('').trim();
        }"""
    )


def extract_official_links(
    page: Page,
    *,
    include_all_page_links: bool = False,
) -> list[tuple[str, str]]:
    """Return `(visible_text, href)` pairs from `[data-testid="official-links"] a` (or all links)."""
    selector = "a[href]" if include_all_page_links else OFFICIAL_LINK_ANCHORS
    raw_pairs = page.evaluate(
        """(sel) => Array.from(document.querySelectorAll(sel)).map((a) => [
            (a.innerText || a.textContent || '').trim(),
            a.getAttribute('href') || '',
        ])""",
        selector,
    )
    return [(str(text), str(href)) for text, href in raw_pairs]
