"""Opaque-box UI selector, route, theme, viewport, and typography contracts.

Derived strictly from PROJECT.md § Interface Contracts 4, ORIGINAL_REQUEST.md,
and SCOPE.md. Zero imports from src/.
"""

from __future__ import annotations

from collections.abc import Iterator, Mapping
import re
import urllib.parse

CHAPTER_SLUGS: tuple[str, ...] = (
    "http-nginx",
    "ftp-sftp",
    "https-ftps-ca",
    "dnsmasq",
    "smb",
    "ssh",
    "cockpit",
    "systemd",
    "prava-uzivatele",
    "disky-raid-lvm",
    "firewall-selinux",
)

PART1_SLUGS: tuple[str, ...] = CHAPTER_SLUGS[:6]
PART2_SLUGS: tuple[str, ...] = CHAPTER_SLUGS[6:]

THEME_STORAGE_KEY = "almalinux-etc-theme"
THEME_ATTR = "data-theme"
VALID_THEMES: tuple[str, str] = ("light", "dark")

FONT_SANS = "IBM Plex Sans"
FONT_MONO = "IBM Plex Mono"
MIN_TAP_HEIGHT_PX = 36

BREAKPOINT_PARAM_TABLE_PX = 640
BREAKPOINT_DESKTOP_PX = 1024


class _ViewportMap(Mapping[str, tuple[int, int]]):
    """Named viewport presets supporting both attribute and dict-style access."""

    DESKTOP: tuple[int, int] = (1440, 900)
    MOBILE: tuple[int, int] = (375, 812)
    MOBILE_NARROW: tuple[int, int] = (360, 800)
    TABLET: tuple[int, int] = (768, 1024)

    _ENTRIES: dict[str, tuple[int, int]] = {
        "DESKTOP": DESKTOP,
        "MOBILE": MOBILE,
        "MOBILE_NARROW": MOBILE_NARROW,
        "TABLET": TABLET,
    }

    def __getitem__(self, key: str) -> tuple[int, int]:
        return self._ENTRIES[key.upper()]

    def __iter__(self) -> Iterator[str]:
        return iter(self._ENTRIES)

    def __len__(self) -> int:
        return len(self._ENTRIES)

    def __repr__(self) -> str:
        return f"VIEWPORTS({self._ENTRIES!r})"


VIEWPORTS = _ViewportMap()

# ---------------------------------------------------------------------------
# All 27 data-testid selectors from PROJECT.md § Interface Contracts 4
# ---------------------------------------------------------------------------

# Theme & global search
THEME_TOGGLE = '[data-testid="theme-toggle"]'
THEME_TOGGLE_ARIA = '[aria-label^="Přepnout motiv"]'
OPEN_SEARCH_BTN = '[data-testid="open-search-btn"]'
GLOBAL_SEARCH_DIALOG = 'dialog[data-testid="global-search-dialog"]'
GLOBAL_SEARCH_INPUT = '[data-testid="global-search-input"]'
SEARCH_RESULT_ITEM = '[data-testid="search-result-item"]'

# Navigation (desktop sidebar + mobile drawer / bottom bar)
SIDEBAR_NAV = 'nav[data-testid="sidebar-nav"]'
CHAPTER_NAV_ITEM = '[data-testid="chapter-nav-item"]'
MOBILE_BOTTOM_NAV = '[data-testid="mobile-bottom-nav"]'
MOBILE_CHAPTERS_BTN = '[data-testid="mobile-chapters-btn"]'

# Subtopic & live lab variables
SUBTOPIC_TAB = '[data-testid="subtopic-tab"]'
LAB_VAR_INPUT_PREFIX = '[data-testid^="lab-var-input-"]'
LAB_VAR_TOKEN = ".lab-var-token"
LAB_VARS_RESET = '[data-testid="lab-vars-reset"]'

# Interactive annotated /etc viewer & directive inspector
SCENARIO_TAB = '[data-testid="scenario-tab"]'
ETC_FILE_BADGE = '[data-testid="etc-file-badge"]'
WRAP_TOGGLE_BTN = '[data-testid="wrap-toggle-btn"]'
COPY_CONFIG_BTN = '[data-testid="copy-config-btn"]'
CONFIG_LINE_BTN = '[data-testid="config-line-btn"]'
DIRECTIVE_INSPECTOR_STICKY = '[data-testid="directive-inspector-sticky"]'
DIRECTIVE_INSPECTOR_INLINE = '[data-testid="directive-inspector-inline"]'

# Parameter reference list
PARAM_FILTER_INPUT = '[data-testid="param-filter-input"]'
PARAM_TABLE = '[data-testid="param-table"]'
PARAM_CARDS = '[data-testid="param-cards"]'
PARAM_REF_ITEM = '[data-testid="param-ref-item"]'

# AlmaLinux operational checklist, EL10 deltas & official links
OPS_CHECKLIST = '[data-testid="ops-checklist"]'
OPS_COMMAND_CODE = '[data-testid="ops-command-code"]'
EL10_DELTA_CARD = '[data-testid="el10-delta-card"]'
OFFICIAL_LINKS = '[data-testid="official-links"]'
OFFICIAL_LINK_ANCHORS = f"{OFFICIAL_LINKS} a[href]"

# Scoped convenience selectors for duplicated desktop/mobile controls
THEME_TOGGLE_DESKTOP = f"{SIDEBAR_NAV} {THEME_TOGGLE}"
THEME_TOGGLE_MOBILE = f"{MOBILE_BOTTOM_NAV} {THEME_TOGGLE}"
OPEN_SEARCH_DESKTOP = f"{SIDEBAR_NAV} {OPEN_SEARCH_BTN}"
OPEN_SEARCH_MOBILE = f"{MOBILE_BOTTOM_NAV} {OPEN_SEARCH_BTN}"

_VAR_KEY_RE = re.compile(r"^[a-zA-Z0-9_-]+$")


def visible(sel: str) -> str:
    """Append Playwright's `:visible` pseudo-class safely to a selector or comma list."""
    parts: list[str] = []
    for raw_part in sel.split(","):
        part = raw_part.strip()
        if not part:
            continue
        if part.endswith(":visible"):
            parts.append(part)
        else:
            parts.append(f"{part}:visible")
    if not parts:
        raise ValueError(f"Empty selector passed to visible(): {sel!r}")
    return ", ".join(parts)


def lab_var_input(key: str) -> str:
    """Return the `data-testid` selector for a live lab variable input."""
    if not _VAR_KEY_RE.fullmatch(key):
        raise ValueError(
            f"Invalid lab variable key {key!r}; expected ^[a-zA-Z0-9_-]+$"
        )
    return f'[data-testid="lab-var-input-{key}"]'


def annotated_config_lines() -> str:
    """Return selector for interactive annotated config lines (>= 36px tap height)."""
    return f"{CONFIG_LINE_BTN}[data-param-id]"


def build_chapter_hash(slug: str, subtopic: str | None = None) -> str:
    """Build hash route `#kapitola/<slug>/<subtopic>` (or `#kapitola/<slug>`)."""
    if not slug:
        raise ValueError("Chapter slug must not be empty")
    encoded_slug = urllib.parse.quote(slug, safe="")
    if subtopic:
        encoded_sub = urllib.parse.quote(subtopic, safe="")
        return f"#kapitola/{encoded_slug}/{encoded_sub}"
    return f"#kapitola/{encoded_slug}"
