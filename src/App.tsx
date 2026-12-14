import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnnotatedConfigViewer } from './components/AnnotatedConfigViewer';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { LabVariablesBar } from './components/LabVariablesBar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OperationalChecklist } from './components/OperationalChecklist';
import { ParameterReferenceList } from './components/ParameterReferenceList';
import { SidebarNav } from './components/SidebarNav';
import { chapters } from './data/chapters';
import type { Chapter, SearchTarget } from './types/content';
import { buildChapterHash, parseHash } from './utils/router';

export interface AppProps {
  initialChapters?: Chapter[];
}

type ThemeMode = 'light' | 'dark';

interface PendingScrollTarget {
  paramId?: string;
  sectionAnchor?: SearchTarget['sectionAnchor'];
  fallbackToMain?: boolean;
}

interface ResolvedRoute {
  chapterSlug: string;
  subtopicId: string;
  scenarioId: string;
}

const THEME_STORAGE_KEY = 'almalinux-etc-theme';

function safeReadStorage(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage access errors in restricted/sandboxed origins
  }
}

function safeReadHash(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  try {
    return window.location.hash ?? '';
  } catch {
    return '';
  }
}

function safeReplaceHash(nextHash: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (typeof window.history?.replaceState === 'function') {
      window.history.replaceState(null, '', nextHash);
    }
  } catch {
    // Ignore History API SecurityError in opaque/srcdoc origins.
    // Do NOT fall back to location.hash = or location.replace() here.
  }
}

function safeWriteHash(nextHash: string): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    if (window.location?.protocol === 'data:') {
      safeReplaceHash(nextHash);
      return false;
    }
    const previousHash = window.location.hash ?? '';
    if (previousHash !== nextHash) {
      window.location.hash = nextHash;
      if ((window.location.hash ?? '') !== previousHash) {
        return true;
      }
    }
    if ((window.location.hash ?? '') !== nextHash) {
      safeReplaceHash(nextHash);
    }
  } catch {
    safeReplaceHash(nextHash);
  }
  return false;
}

function getInitialTheme(): ThemeMode {
  const saved = safeReadStorage(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }

  if (typeof document !== 'undefined') {
    const attrTheme = document.documentElement?.dataset.theme;
    if (attrTheme === 'light' || attrTheme === 'dark') {
      return attrTheme;
    }
  }

  if (typeof window !== 'undefined') {
    try {
      if (
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)')?.matches
      ) {
        return 'dark';
      }
    } catch {
      // Ignore matchMedia errors in restricted environments
    }
  }

  return 'light';
}

function getFallbackRoute(chapterList: Chapter[]): ResolvedRoute {
  if (chapterList.length === 0) {
    return { chapterSlug: '', subtopicId: '', scenarioId: '' };
  }
  const fallbackChapter =
    chapterList.find((item) => item.subtopics.length > 0) ?? chapterList[0];
  const fallbackSubtopic = fallbackChapter?.subtopics[0];
  return {
    chapterSlug: fallbackChapter?.slug ?? '',
    subtopicId: fallbackSubtopic?.id ?? '',
    scenarioId: fallbackSubtopic?.scenarios[0]?.id ?? '',
  };
}

function resolveInitialRoute(chapterList: Chapter[]): ResolvedRoute {
  if (chapterList.length === 0) {
    return { chapterSlug: '', subtopicId: '', scenarioId: '' };
  }
  const parsed = parseHash(safeReadHash(), chapterList);
  if (parsed) {
    return {
      chapterSlug: parsed.chapter.slug,
      subtopicId: parsed.subtopic.id,
      scenarioId: parsed.subtopic.scenarios[0]?.id ?? '',
    };
  }
  return getFallbackRoute(chapterList);
}

export function App({ initialChapters = chapters }: AppProps) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [routeState, setRouteState] = useState<ResolvedRoute>(() =>
    resolveInitialRoute(initialChapters),
  );
  const [selectedParamId, setSelectedParamId] = useState<string | null>(null);
  const [labValuesBySubtopic, setLabValuesBySubtopic] = useState<
    Record<string, Record<string, string>>
  >({});
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [scrollTrigger, setScrollTrigger] = useState(0);

  const mobileChaptersBtnRef = useRef<HTMLButtonElement>(null);
  const routeRef = useRef({
    chapterSlug: routeState.chapterSlug,
    subtopicId: routeState.subtopicId,
  });
  const pendingScrollRef = useRef<PendingScrollTarget | null>(null);
  const pendingSelfHashCountRef = useRef(0);
  const lastSelfHashRef = useRef('');
  const lastSelfHashAtRef = useRef(0);

  const activeChapter = useMemo(() => {
    if (initialChapters.length === 0) {
      return null;
    }
    return (
      initialChapters.find((item) => item.slug === routeState.chapterSlug) ??
      initialChapters.find((item) => item.subtopics.length > 0) ??
      initialChapters[0] ??
      null
    );
  }, [initialChapters, routeState.chapterSlug]);

  const activeSubtopic = useMemo(() => {
    if (!activeChapter || activeChapter.subtopics.length === 0) {
      return null;
    }
    return (
      activeChapter.subtopics.find(
        (item) => item.id === routeState.subtopicId,
      ) ??
      activeChapter.subtopics[0] ??
      null
    );
  }, [activeChapter, routeState.subtopicId]);

  const activeScenario = useMemo(() => {
    if (!activeSubtopic || activeSubtopic.scenarios.length === 0) {
      return null;
    }
    return (
      activeSubtopic.scenarios.find(
        (item) => item.id === routeState.scenarioId,
      ) ??
      activeSubtopic.scenarios[0] ??
      null
    );
  }, [activeSubtopic, routeState.scenarioId]);

  const effectiveSelectedParamId = useMemo(() => {
    if (!selectedParamId || !activeScenario) {
      return null;
    }
    return activeScenario.parameters.some((p) => p.id === selectedParamId)
      ? selectedParamId
      : null;
  }, [activeScenario, selectedParamId]);

  const subtopicKey =
    activeChapter && activeSubtopic
      ? `${activeChapter.slug}::${activeSubtopic.id}`
      : '';

  const activeLabValues = useMemo<Record<string, string>>(() => {
    if (!activeSubtopic) {
      return {};
    }
    const overrides = subtopicKey
      ? (labValuesBySubtopic[subtopicKey] ?? {})
      : {};
    const merged: Record<string, string> = {};
    for (const variable of activeSubtopic.variables) {
      merged[variable.key] = Object.hasOwn(overrides, variable.key)
        ? (overrides[variable.key] ?? '')
        : variable.defaultValue;
    }
    return merged;
  }, [activeSubtopic, labValuesBySubtopic, subtopicKey]);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    }
    safeWriteStorage(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    routeRef.current = {
      chapterSlug: activeChapter?.slug ?? '',
      subtopicId: activeSubtopic?.id ?? '',
    };

    if (!activeChapter || !activeSubtopic) {
      return;
    }

    const currentHash = safeReadHash();
    if (
      !currentHash ||
      parseHash(currentHash, initialChapters) === null
    ) {
      const canonical = buildChapterHash(activeChapter.slug, activeSubtopic.id);
      if (currentHash !== canonical) {
        safeReplaceHash(canonical);
      }
    }
  }, [activeChapter, activeSubtopic, initialChapters]);

  useEffect(() => {
    const onHashChange = () => {
      if (initialChapters.length === 0) {
        return;
      }

      const currentHash = safeReadHash();
      if (pendingSelfHashCountRef.current > 0) {
        if (
          currentHash === lastSelfHashRef.current &&
          Date.now() - lastSelfHashAtRef.current < 1000
        ) {
          pendingSelfHashCountRef.current -= 1;
          return;
        }
        pendingSelfHashCountRef.current = 0;
      }

      const parsed = parseHash(currentHash, initialChapters);
      if (!parsed) {
        const fallback = getFallbackRoute(initialChapters);
        if (fallback.chapterSlug && fallback.subtopicId) {
          routeRef.current = {
            chapterSlug: fallback.chapterSlug,
            subtopicId: fallback.subtopicId,
          };
          setRouteState({
            chapterSlug: fallback.chapterSlug,
            subtopicId: fallback.subtopicId,
            scenarioId: fallback.scenarioId,
          });
          setSelectedParamId(null);
          setIsDrawerOpen(false);
          const fallbackHash = buildChapterHash(
            fallback.chapterSlug,
            fallback.subtopicId,
          );
          if (currentHash !== fallbackHash) {
            safeReplaceHash(fallbackHash);
          }
        }
        return;
      }

      if (
        parsed.chapter.slug === routeRef.current.chapterSlug &&
        parsed.subtopic.id === routeRef.current.subtopicId
      ) {
        return;
      }

      routeRef.current = {
        chapterSlug: parsed.chapter.slug,
        subtopicId: parsed.subtopic.id,
      };
      setRouteState({
        chapterSlug: parsed.chapter.slug,
        subtopicId: parsed.subtopic.id,
        scenarioId: parsed.subtopic.scenarios[0]?.id ?? '',
      });
      setSelectedParamId(null);
      setIsDrawerOpen(false);
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [initialChapters]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        setIsDrawerOpen(false);
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (scrollTrigger === 0 || isSearchOpen) {
      return;
    }
    const target = pendingScrollRef.current;
    if (!target) {
      return;
    }
    pendingScrollRef.current = null;

    let targetEl: Element | null = null;
    let matchedParamEl = false;
    if (target.paramId) {
      const escaped =
        typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(target.paramId)
          : target.paramId.replace(/["\\]/g, '\\$&');
      targetEl = document.querySelector(`[data-param-id="${escaped}"]`);
      matchedParamEl = targetEl !== null;
    }

    if (!targetEl && target.sectionAnchor) {
      const anchorIds: Record<
        NonNullable<SearchTarget['sectionAnchor']>,
        string
      > = {
        viewer: 'section-viewer',
        params: 'section-params',
        ops: 'section-ops',
        el10: 'section-el10',
      };
      targetEl = document.getElementById(anchorIds[target.sectionAnchor]);
    }

    if (targetEl) {
      targetEl.scrollIntoView({
        behavior: 'smooth',
        block: matchedParamEl && target.paramId ? 'center' : 'start',
      });
      if (targetEl instanceof HTMLButtonElement) {
        targetEl.focus({ preventScroll: true });
      }
    } else if (target.fallbackToMain) {
      document
        .getElementById('main-content')
        ?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, [scrollTrigger, isSearchOpen]);

  const navigateToRoute = useCallback(
    (
      chapterSlug: string,
      subtopicId: string,
      scenarioId: string,
      paramId: string | null,
    ) => {
      routeRef.current = { chapterSlug, subtopicId };
      setRouteState({ chapterSlug, subtopicId, scenarioId });
      setSelectedParamId(paramId);
      setIsDrawerOpen(false);

      if (chapterSlug && subtopicId) {
        const nextHash = buildChapterHash(chapterSlug, subtopicId);
        if (safeWriteHash(nextHash)) {
          lastSelfHashRef.current = safeReadHash();
          lastSelfHashAtRef.current = Date.now();
          pendingSelfHashCountRef.current += 1;
        }
      }
    },
    [],
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const handleOpenSearch = useCallback(() => {
    setIsDrawerOpen(false);
    setIsSearchOpen(true);
  }, []);

  const handleCloseSearch = useCallback(() => {
    setIsSearchOpen(false);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const handleToggleDrawer = useCallback(() => {
    setIsDrawerOpen((prev) => !prev);
  }, []);

  const handleSelectChapter = useCallback(
    (chapterSlug: string) => {
      const targetChapter = initialChapters.find(
        (item) => item.slug === chapterSlug,
      );
      if (!targetChapter) {
        setIsDrawerOpen(false);
        return;
      }
      const targetSubtopic = targetChapter.subtopics[0];
      if (!targetSubtopic) {
        routeRef.current = { chapterSlug: targetChapter.slug, subtopicId: '' };
        setRouteState({
          chapterSlug: targetChapter.slug,
          subtopicId: '',
          scenarioId: '',
        });
        setSelectedParamId(null);
        setIsDrawerOpen(false);
        return;
      }
      navigateToRoute(
        targetChapter.slug,
        targetSubtopic.id,
        targetSubtopic.scenarios[0]?.id ?? '',
        null,
      );
    },
    [initialChapters, navigateToRoute],
  );

  const handleSelectSubtopic = useCallback(
    (subtopicId: string) => {
      if (!activeChapter) {
        return;
      }
      const targetSubtopic = activeChapter.subtopics.find(
        (item) => item.id === subtopicId,
      );
      if (!targetSubtopic) {
        return;
      }
      navigateToRoute(
        activeChapter.slug,
        targetSubtopic.id,
        targetSubtopic.scenarios[0]?.id ?? '',
        null,
      );
    },
    [activeChapter, navigateToRoute],
  );

  const handleSelectScenario = useCallback((scenarioId: string) => {
    setRouteState((prev) => ({ ...prev, scenarioId }));
    setSelectedParamId(null);
  }, []);

  const handleSelectParamFromViewer = useCallback((paramId: string | null) => {
    setSelectedParamId(paramId);
  }, []);

  const handleSelectParamFromList = useCallback((paramId: string) => {
    pendingScrollRef.current = { paramId };
    setSelectedParamId(paramId);
    setScrollTrigger((count) => count + 1);
  }, []);

  const handleChangeLabVar = useCallback(
    (key: string, value: string) => {
      if (!subtopicKey) {
        return;
      }
      setLabValuesBySubtopic((prev) => ({
        ...prev,
        [subtopicKey]: {
          ...(prev[subtopicKey] ?? {}),
          [key]: value,
        },
      }));
    },
    [subtopicKey],
  );

  const handleResetLabVars = useCallback(() => {
    if (!subtopicKey) {
      return;
    }
    setLabValuesBySubtopic((prev) => {
      if (!Object.hasOwn(prev, subtopicKey)) {
        return prev;
      }
      const next = { ...prev };
      delete next[subtopicKey];
      return next;
    });
  }, [subtopicKey]);

  const handleSelectSearchTarget = useCallback(
    (target: SearchTarget) => {
      setIsSearchOpen(false);
      const targetChapter =
        initialChapters.find((item) => item.slug === target.chapterSlug) ??
        initialChapters[0];
      if (!targetChapter) {
        return;
      }
      const targetSubtopic =
        targetChapter.subtopics.find((item) => item.id === target.subtopicId) ??
        targetChapter.subtopics[0];
      if (!targetSubtopic) {
        setIsDrawerOpen(false);
        routeRef.current = { chapterSlug: targetChapter.slug, subtopicId: '' };
        setRouteState({
          chapterSlug: targetChapter.slug,
          subtopicId: '',
          scenarioId: '',
        });
        setSelectedParamId(null);
        pendingScrollRef.current = {
          sectionAnchor: target.sectionAnchor,
          fallbackToMain: true,
        };
        setScrollTrigger((count) => count + 1);
        return;
      }
      const targetScenario =
        (target.scenarioId
          ? targetSubtopic.scenarios.find(
              (item) => item.id === target.scenarioId,
            )
          : undefined) ?? targetSubtopic.scenarios[0];

      pendingScrollRef.current = {
        paramId: target.paramId,
        sectionAnchor: target.sectionAnchor,
        fallbackToMain: !target.paramId && !target.sectionAnchor,
      };
      navigateToRoute(
        targetChapter.slug,
        targetSubtopic.id,
        targetScenario?.id ?? '',
        target.paramId ?? null,
      );
      setScrollTrigger((count) => count + 1);
    },
    [initialChapters, navigateToRoute],
  );

  return (
    <>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          const mainEl = document.getElementById('main-content');
          if (mainEl) {
            mainEl.focus({ preventScroll: true });
            mainEl.scrollIntoView({ behavior: 'auto', block: 'start' });
          }
        }}
      >
        Přeskočit na obsah
      </a>

      <div className="app-shell">
        <SidebarNav
          chapters={initialChapters}
          activeChapterSlug={activeChapter?.slug ?? ''}
          isOpen={isDrawerOpen}
          theme={theme}
          onSelectChapter={handleSelectChapter}
          onClose={handleCloseDrawer}
          onOpenSearch={handleOpenSearch}
          onToggleTheme={handleToggleTheme}
          returnFocusRef={mobileChaptersBtnRef}
        />

        <main id="main-content" className="main-content" tabIndex={-1}>
          <div className="main-inner">
            {initialChapters.length === 0 || !activeChapter ? (
              <>
                <header className="chapter-header">
                  <p className="chapter-eyebrow">
                    AlmaLinux 9 / EL10 · Referenční příručka
                  </p>
                  <h1 className="chapter-title">
                    AlmaLinux /etc &amp; Správa systému — Interaktivní příručka
                  </h1>
                  <p className="chapter-summary">
                    Technický manuál konfigurace síťových služeb v{' '}
                    <code>/etc</code> a správy systému AlmaLinux 9 a 10.
                  </p>
                </header>
                <section
                  className="callout"
                  data-testid="empty-chapters-state"
                >
                  <span className="callout-title">
                    Obsah příručky zatím není načten
                  </span>
                  <p className="chapter-summary">
                    Aktuálně nejsou registrovány žádné datové kapitoly.
                    Přepínač motivu, mobilní navigace i globální vyhledávání
                    (<code>Ctrl+K</code>) jsou připraveny k použití.
                  </p>
                </section>
              </>
            ) : (
              <>
                <header className="chapter-header">
                  <p className="chapter-eyebrow">
                    <span>
                      {activeChapter.category === 'services'
                        ? 'Část I · Síťové služby (/etc)'
                        : 'Část II · Správa AlmaLinuxu'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Kapitola {String(activeChapter.number).padStart(2, '0')}
                    </span>
                  </p>
                  <h1 className="chapter-title">{activeChapter.title}</h1>
                  <p className="chapter-subtitle">{activeChapter.subtitle}</p>
                  <p className="chapter-summary">{activeChapter.summary}</p>
                  {(activeChapter.keyPaths.length > 0 ||
                    activeChapter.defaultPorts.length > 0) && (
                    <div className="chapter-meta-strip">
                      {activeChapter.keyPaths.map((keyPath, idx) => (
                        <code
                          key={`${keyPath}-${idx}`}
                          className="inspector-syntax"
                        >
                          {keyPath}
                        </code>
                      ))}
                      {activeChapter.defaultPorts.map((port, idx) => (
                        <span
                          key={`${port}-${idx}`}
                          className="badge badge--verify"
                        >
                          {port}
                        </span>
                      ))}
                    </div>
                  )}
                </header>

                {!activeSubtopic ? (
                  <section className="callout">
                    Tato kapitola zatím neobsahuje žádné podkapitoly.
                  </section>
                ) : (
                  <>
                    <div
                      className="subtopic-tabs"
                      role="tablist"
                      aria-label="Podkapitoly"
                    >
                      {activeChapter.subtopics.map((subtopic) => {
                        const isSelected = subtopic.id === activeSubtopic.id;
                        return (
                          <button
                            key={subtopic.id}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            data-testid="subtopic-tab"
                            className={
                              isSelected
                                ? 'subtopic-tab is-active'
                                : 'subtopic-tab'
                            }
                            onClick={() => handleSelectSubtopic(subtopic.id)}
                          >
                            {subtopic.title}
                          </button>
                        );
                      })}
                    </div>

                    <p className="subtopic-description">
                      {activeSubtopic.description}
                    </p>

                    <LabVariablesBar
                      variables={activeSubtopic.variables}
                      values={activeLabValues}
                      onChange={handleChangeLabVar}
                      onReset={handleResetLabVars}
                    />

                    <AnnotatedConfigViewer
                      key={`viewer::${activeChapter.slug}::${activeSubtopic.id}`}
                      scenarios={activeSubtopic.scenarios}
                      activeScenarioId={activeScenario?.id ?? ''}
                      onSelectScenario={handleSelectScenario}
                      labValues={activeLabValues}
                      selectedParamId={effectiveSelectedParamId}
                      onSelectParam={handleSelectParamFromViewer}
                    />

                    <ParameterReferenceList
                      key={`params::${activeChapter.slug}::${activeSubtopic.id}::${activeScenario?.id ?? 'none'}`}
                      parameters={activeScenario?.parameters ?? []}
                      labValues={activeLabValues}
                      selectedParamId={effectiveSelectedParamId}
                      onSelectParam={handleSelectParamFromList}
                    />

                    <OperationalChecklist
                      key={`ops::${activeChapter.slug}::${activeSubtopic.id}`}
                      operations={activeSubtopic.operations}
                      el10Notes={activeSubtopic.el10Notes}
                      officialLinks={activeSubtopic.officialLinks}
                      labValues={activeLabValues}
                    />
                  </>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      <MobileBottomNav
        isDrawerOpen={isDrawerOpen}
        theme={theme}
        onToggleDrawer={handleToggleDrawer}
        onOpenSearch={handleOpenSearch}
        onToggleTheme={handleToggleTheme}
        chaptersButtonRef={mobileChaptersBtnRef}
      />

      <GlobalSearchModal
        chapters={initialChapters}
        isOpen={isSearchOpen}
        onClose={handleCloseSearch}
        onSelectTarget={handleSelectSearchTarget}
      />
    </>
  );
}

export default App;
