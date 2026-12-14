import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import type { Chapter, SearchEntryKind, SearchTarget } from '../types/content';
import { buildSearchIndex, filterSearchEntries } from '../utils/searchIndex';

export interface GlobalSearchModalProps {
  chapters: Chapter[];
  isOpen: boolean;
  onClose: () => void;
  onSelectTarget: (target: SearchTarget) => void;
}

type FilterChip = SearchEntryKind | 'all';

const FILTER_CHIPS: ReadonlyArray<{ kind: FilterChip; label: string }> = [
  { kind: 'all', label: 'Vše' },
  { kind: 'etc-path', label: 'Cesty /etc' },
  { kind: 'directive', label: 'Direktivy' },
  { kind: 'port', label: 'Porty' },
  { kind: 'selinux', label: 'SELinux' },
  { kind: 'el10', label: 'EL10' },
  { kind: 'chapter', label: 'Kapitoly' },
];

const MAX_VISIBLE_RESULTS = 80;

function getBadgeClass(kind: SearchEntryKind): string {
  switch (kind) {
    case 'el10':
      return 'badge--el10';
    case 'selinux':
      return 'badge--selinux';
    case 'port':
      return 'badge--verify';
    case 'directive':
      return 'badge--primary';
    case 'etc-path':
    case 'chapter':
    case 'subtopic':
      return 'badge--neutral';
  }
}

export function GlobalSearchModal({
  chapters,
  isOpen,
  onClose,
  onSelectTarget,
}: GlobalSearchModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingProgrammaticClosesRef = useRef(0);
  const [query, setQuery] = useState('');
  const [activeKind, setActiveKind] = useState<FilterChip>('all');
  const [activeIndex, setActiveIndex] = useState(0);

  const resetSearchState = () => {
    setQuery('');
    setActiveKind('all');
    setActiveIndex(0);
  };

  const handleClose = () => {
    resetSearchState();
    onClose();
  };

  const handleSelect = (target: SearchTarget) => {
    resetSearchState();
    onSelectTarget(target);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpen) {
      if (!dialog.open) {
        if (dialog.isConnected && typeof dialog.showModal === 'function') {
          try {
            dialog.showModal();
          } catch {
            dialog.setAttribute('open', '');
          }
        } else {
          dialog.setAttribute('open', '');
        }
      }
      inputRef.current?.focus();
    } else if (dialog.open) {
      pendingProgrammaticClosesRef.current += 1;
      try {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          pendingProgrammaticClosesRef.current = Math.max(
            0,
            pendingProgrammaticClosesRef.current - 1,
          );
          dialog.removeAttribute('open');
        }
      } catch {
        pendingProgrammaticClosesRef.current = Math.max(
          0,
          pendingProgrammaticClosesRef.current - 1,
        );
        dialog.removeAttribute('open');
      }
    }
  }, [isOpen]);

  const allEntries = useMemo(() => buildSearchIndex(chapters), [chapters]);
  const filteredEntries = useMemo(
    () => filterSearchEntries(allEntries, query, activeKind),
    [allEntries, query, activeKind],
  );
  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, MAX_VISIBLE_RESULTS),
    [filteredEntries],
  );

  const safeActiveIndex =
    visibleEntries.length > 0
      ? Math.min(activeIndex, visibleEntries.length - 1)
      : -1;

  useEffect(() => {
    if (!isOpen || safeActiveIndex < 0) {
      return;
    }
    document
      .getElementById(`search-option-${safeActiveIndex}`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, safeActiveIndex]);

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) {
      return;
    }
    const rect = dialog.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      handleClose();
      return;
    }
    const outsideBox =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;
    if (outsideBox) {
      handleClose();
    }
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (visibleEntries.length > 0) {
        setActiveIndex((safeActiveIndex + 1) % visibleEntries.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (visibleEntries.length > 0) {
        setActiveIndex(
          (safeActiveIndex - 1 + visibleEntries.length) %
            visibleEntries.length,
        );
      }
      return;
    }

    if (event.key === 'Enter' && safeActiveIndex >= 0) {
      const selected = visibleEntries[safeActiveIndex];
      if (selected) {
        event.preventDefault();
        handleSelect(selected.target);
      }
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="search-dialog"
      data-testid="global-search-dialog"
      aria-labelledby="global-search-title"
      onClick={handleDialogClick}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClose={() => {
        if (pendingProgrammaticClosesRef.current > 0) {
          pendingProgrammaticClosesRef.current -= 1;
          return;
        }
        if (isOpen && !dialogRef.current?.open) {
          handleClose();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          handleClose();
        }
      }}
    >
      <h2 id="global-search-title" className="sr-only">
        Globální vyhledávání v příručce
      </h2>

      <div className="search-dialog-header">
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={isOpen && visibleEntries.length > 0}
          aria-controls={
            visibleEntries.length > 0 ? 'global-search-results' : undefined
          }
          aria-autocomplete="list"
          aria-activedescendant={
            safeActiveIndex >= 0 ? `search-option-${safeActiveIndex}` : undefined
          }
          aria-label="Hledat cesty v /etc, direktivy, porty nebo SELinux"
          className="search-input"
          data-testid="global-search-input"
          placeholder="Hledat např. /etc/nginx, Listen, 9090, samba_share_t, YESCRYPT…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
        />
        <button
          type="button"
          className="btn"
          aria-label="Zavřít vyhledávání"
          onClick={handleClose}
        >
          Zavřít
        </button>
      </div>

      <div
        className="search-filter-chips"
        role="group"
        aria-label="Filtr kategorie vyhledávání"
      >
        {FILTER_CHIPS.map((chip) => {
          const isActive = activeKind === chip.kind;
          return (
            <button
              key={chip.kind}
              type="button"
              className={isActive ? 'btn is-active' : 'btn'}
              aria-pressed={isActive}
              data-testid={`search-filter-${chip.kind}`}
              onClick={() => {
                setActiveKind(chip.kind);
                setActiveIndex(0);
              }}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {visibleEntries.length === 0 ? (
        <div className="search-empty" role="status">
          {chapters.length === 0
            ? 'Zatím nejsou načteny žádné kapitoly k vyhledávání.'
            : 'Žádná položka neodpovídá zadanému dotazu.'}
        </div>
      ) : (
        <ul
          id="global-search-results"
          className="search-results-list"
          role="listbox"
          aria-label="Výsledky vyhledávání"
        >
          {visibleEntries.map((entry, index) => {
            const isSelected = index === safeActiveIndex;
            return (
              <li key={entry.id} role="none">
                <button
                  id={`search-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="search-result-item"
                  data-testid="search-result-item"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => handleSelect(entry.target)}
                >
                  <span className="search-result-top">
                    <span className="search-result-title">{entry.title}</span>
                    <span className={`badge ${getBadgeClass(entry.kind)}`}>
                      {entry.badge}
                    </span>
                  </span>
                  <span className="search-result-subtitle">
                    {entry.subtitle}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </dialog>
  );
}
