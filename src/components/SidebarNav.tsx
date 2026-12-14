import { useCallback, useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { Chapter } from '../types/content';
import { buildChapterHash } from '../utils/router';

export interface SidebarNavProps {
  chapters: Chapter[];
  activeChapterSlug: string;
  isOpen: boolean;
  theme: 'light' | 'dark';
  onSelectChapter: (chapterSlug: string) => void;
  onClose: () => void;
  onOpenSearch: () => void;
  onToggleTheme: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

export function SidebarNav({
  chapters,
  activeChapterSlug,
  isOpen,
  theme,
  onSelectChapter,
  onClose,
  onOpenSearch,
  onToggleTheme,
  returnFocusRef,
}: SidebarNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const handleDismiss = useCallback(() => {
    onClose();
    returnFocusRef?.current?.focus();
  }, [onClose, returnFocusRef]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleDismiss();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, handleDismiss]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }
    let mediaQuery: MediaQueryList | undefined;
    try {
      if (typeof window.matchMedia !== 'function') {
        return undefined;
      }
      mediaQuery = window.matchMedia('(min-width: 1024px)');
    } catch {
      return undefined;
    }
    if (!mediaQuery || typeof mediaQuery.addEventListener !== 'function') {
      return undefined;
    }
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        onClose();
      }
    };
    mediaQuery.addEventListener('change', onChange);
    return () => {
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', onChange);
      }
    };
  }, [onClose]);

  const serviceChapters = chapters.filter(
    (chapter) => chapter.category === 'services',
  );
  const systemChapters = chapters.filter(
    (chapter) => chapter.category === 'system',
  );

  const renderChapterGroup = (
    groupId: string,
    title: string,
    items: Chapter[],
  ) => {
    if (items.length === 0) {
      return null;
    }

    return (
      <section className="sidebar-group" aria-labelledby={groupId}>
        <h2 id={groupId} className="sidebar-group-title">
          {title}
        </h2>
        <ul className="chapter-nav-list" aria-labelledby={groupId}>
          {items.map((chapter) => {
            const isActive = chapter.slug === activeChapterSlug;
            const firstSubtopicId = chapter.subtopics[0]?.id;
            const href = firstSubtopicId
              ? buildChapterHash(chapter.slug, firstSubtopicId)
              : `#kapitola/${encodeURIComponent(chapter.slug)}`;

            return (
              <li key={chapter.id}>
                <a
                  href={href}
                  className={
                    isActive ? 'chapter-nav-item is-active' : 'chapter-nav-item'
                  }
                  aria-current={isActive ? 'page' : undefined}
                  data-testid="chapter-nav-item"
                  data-chapter-slug={chapter.slug}
                  onClick={(event) => {
                    event.preventDefault();
                    onSelectChapter(chapter.slug);
                  }}
                >
                  <span className="chapter-nav-num">
                    {String(chapter.number).padStart(2, '0')}
                  </span>
                  <span className="chapter-nav-title">{chapter.title}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  return (
    <>
      <div
        className={isOpen ? 'drawer-backdrop is-open' : 'drawer-backdrop'}
        aria-hidden="true"
        onClick={handleDismiss}
      />
      <aside aria-label="Postranní navigace příručky">
        <nav
          ref={navRef}
          id="sidebar-drawer-nav"
          className={isOpen ? 'sidebar-nav is-open' : 'sidebar-nav'}
          data-testid="sidebar-nav"
          aria-label="Navigace kapitolami"
          onTransitionEnd={(event) => {
            if (
              isOpen &&
              event.target === navRef.current &&
              !navRef.current.contains(document.activeElement)
            ) {
              closeBtnRef.current?.focus({ preventScroll: true });
            }
          }}
        >
          <div className="sidebar-header">
            <div className="sidebar-brand">
              <span className="sidebar-brand-title">AlmaLinux /etc</span>
              <span className="sidebar-brand-sub">EL9 &amp; EL10 · Příručka</span>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              className="sidebar-close-btn"
              aria-label="Zavřít seznam kapitol"
              onClick={handleDismiss}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="sidebar-actions">
            <button
              type="button"
              className="sidebar-search-btn"
              data-testid="open-search-btn"
              aria-label="Hledat v /etc (Ctrl+K)"
              onClick={onOpenSearch}
            >
              <span>Hledat v /etc…</span>
              <kbd className="kbd-hint">Ctrl+K</kbd>
            </button>
            <button
              type="button"
              className="btn sidebar-theme-btn"
              data-testid="theme-toggle"
              aria-pressed={theme === 'dark'}
              aria-label={`Přepnout motiv (aktuálně ${theme === 'dark' ? 'tmavý' : 'světlý'})`}
              onClick={onToggleTheme}
            >
              <span>Motiv</span>
              <span className="badge badge--neutral">
                {theme === 'dark' ? 'Tmavý' : 'Světlý'}
              </span>
            </button>
          </div>

          <div className="sidebar-scroll">
            {chapters.length === 0 ? (
              <p className="lab-var-hint">
                Zatím nejsou k dispozici žádné kapitoly.
              </p>
            ) : (
              <>
                {renderChapterGroup(
                  'sidebar-group-services',
                  'Síťové služby (/etc)',
                  serviceChapters,
                )}
                {renderChapterGroup(
                  'sidebar-group-system',
                  'Správa AlmaLinuxu',
                  systemChapters,
                )}
              </>
            )}
          </div>

          <div className="sidebar-footer">
            AlmaLinux 9 (EL9) · rozdíly EL10
          </div>
        </nav>
      </aside>
    </>
  );
}
