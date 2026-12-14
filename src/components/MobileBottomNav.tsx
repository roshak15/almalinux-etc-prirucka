import type { RefObject } from 'react';

export interface MobileBottomNavProps {
  isDrawerOpen: boolean;
  theme: 'light' | 'dark';
  onToggleDrawer: () => void;
  onOpenSearch: () => void;
  onToggleTheme: () => void;
  chaptersButtonRef?: RefObject<HTMLButtonElement | null>;
}

export function MobileBottomNav({
  isDrawerOpen,
  theme,
  onToggleDrawer,
  onOpenSearch,
  onToggleTheme,
  chaptersButtonRef,
}: MobileBottomNavProps) {
  return (
    <nav
      className="mobile-bottom-nav"
      data-testid="mobile-bottom-nav"
      aria-label="Rychlá mobilní navigace"
    >
      <button
        ref={chaptersButtonRef}
        type="button"
        className={isDrawerOpen ? 'mobile-nav-btn is-active' : 'mobile-nav-btn'}
        data-testid="mobile-chapters-btn"
        aria-expanded={isDrawerOpen}
        aria-controls="sidebar-drawer-nav"
        onClick={onToggleDrawer}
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
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="18" x2="20" y2="18" />
        </svg>
        <span>Kapitoly</span>
      </button>

      <button
        type="button"
        className="mobile-nav-btn"
        data-testid="open-search-btn"
        aria-label="Hledat v /etc"
        onClick={onOpenSearch}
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
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <span>Hledat v /etc</span>
      </button>

      <button
        type="button"
        className="mobile-nav-btn"
        data-testid="theme-toggle"
        aria-pressed={theme === 'dark'}
        aria-label="Přepnout motiv"
        title="Přepnout motiv"
        onClick={onToggleTheme}
      >
        {theme === 'dark' ? (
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
            <circle cx="12" cy="12" r="4" />
            <line x1="12" y1="2" x2="12" y2="4" />
            <line x1="12" y1="20" x2="12" y2="22" />
            <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
            <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
            <line x1="2" y1="12" x2="4" y2="12" />
            <line x1="20" y1="12" x2="22" y2="12" />
            <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
            <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
          </svg>
        ) : (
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
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        )}
        <span>Téma</span>
      </button>
    </nav>
  );
}
