import { useId, useMemo, useState } from 'react';
import type { ParameterDoc, SecurityImpact } from '../types/content';
import { interpolateTemplate, normalizeCzech } from '../utils/interpolate';

export interface ParameterReferenceListProps {
  parameters: ParameterDoc[];
  labValues: Record<string, string>;
  selectedParamId: string | null;
  onSelectParam: (paramId: string) => void;
}

type ImpactFilter = 'all' | SecurityImpact;

const IMPACT_FILTER_CHIPS: ReadonlyArray<{ key: ImpactFilter; label: string }> =
  [
    { key: 'all', label: 'Vše' },
    { key: 'critical', label: 'Kritické' },
    { key: 'warning', label: 'Varování' },
    { key: 'info', label: 'Info' },
  ];

const IMPACT_META: Record<
  SecurityImpact,
  { label: string; badgeClass: string }
> = {
  critical: { label: 'Kritické', badgeClass: 'badge--critical' },
  warning: { label: 'Varování', badgeClass: 'badge--warning' },
  info: { label: 'Info', badgeClass: 'badge--primary' },
};

export function ParameterReferenceList({
  parameters,
  labValues,
  selectedParamId,
  onSelectParam,
}: ParameterReferenceListProps) {
  const headingId = useId();
  const filterInputId = useId();
  const [query, setQuery] = useState('');
  const [impactFilter, setImpactFilter] = useState<ImpactFilter>('all');

  const filteredParameters = useMemo(() => {
    const normalized = normalizeCzech(query).trim();
    const tokens = normalized ? normalized.split(/\s+/).filter(Boolean) : [];

    return parameters.filter((param) => {
      const impact = param.securityImpact ?? 'info';
      if (impactFilter !== 'all' && impact !== impactFilter) {
        return false;
      }
      if (tokens.length === 0) {
        return true;
      }

      const resolvedRec = param.recommendedValue
        ? interpolateTemplate(param.recommendedValue, labValues)
        : '';

      const haystack = normalizeCzech(
        [
          param.name,
          param.syntax,
          param.summary,
          param.explanation,
          param.defaultValue,
          resolvedRec,
          param.category,
          param.selinuxNote,
          param.el10Note,
          param.manRef,
        ]
          .filter(Boolean)
          .join(' '),
      );

      return tokens.every((token) => haystack.includes(token));
    });
  }, [parameters, labValues, query, impactFilter]);

  return (
    <section
      id="section-params"
      className="param-section"
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="section-heading">
        Přehled parametrů souboru
      </h2>

      <div className="param-toolbar">
        <label className="sr-only" htmlFor={filterInputId}>
          Filtrovat parametry souboru
        </label>
        <input
          id={filterInputId}
          type="search"
          className="param-filter-input"
          data-testid="param-filter-input"
          placeholder="Filtrovat parametry (název, syntaxe, SELinux, EL10)…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <div
          className="param-impact-filters"
          role="group"
          aria-label="Filtr podle závažnosti"
        >
          {IMPACT_FILTER_CHIPS.map((chip) => {
            const isActive = impactFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                className={`btn${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                data-testid={`param-impact-${chip.key}`}
                onClick={() => setImpactFilter(chip.key)}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {parameters.length === 0 ? (
        <div className="callout">
          Tento konfigurační scénář neobsahuje dokumentované parametry.
        </div>
      ) : filteredParameters.length === 0 ? (
        <div className="callout">
          <p className="inspector-explanation">
            Žádný parametr neodpovídá zadanému filtru.
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setQuery('');
              setImpactFilter('all');
            }}
          >
            Vymazat filtry
          </button>
        </div>
      ) : (
        <>
          <div className="param-table-wrap">
            <table className="param-table" data-testid="param-table">
              <thead>
                <tr>
                  <th scope="col">Parametr</th>
                  <th scope="col">Závažnost</th>
                  <th scope="col">Výchozí / Doporučená</th>
                  <th scope="col">Popis</th>
                </tr>
              </thead>
              <tbody>
                {filteredParameters.map((param) => {
                  const isSelected = selectedParamId === param.id;
                  const impact = param.securityImpact ?? 'info';
                  const impactMeta = IMPACT_META[impact];
                  const resolvedRec =
                    param.recommendedValue !== undefined
                      ? interpolateTemplate(param.recommendedValue, labValues)
                      : undefined;

                  return (
                    <tr
                      key={param.id}
                      className={isSelected ? 'is-selected' : undefined}
                    >
                      <td>
                        <button
                          type="button"
                          className="param-ref-btn"
                          data-testid="param-ref-item"
                          aria-pressed={isSelected}
                          onClick={() => onSelectParam(param.id)}
                        >
                          {param.name}
                        </button>
                        <div className="param-syntax-code">
                          <code>{param.syntax}</code>
                        </div>
                      </td>
                      <td>
                        <div className="chapter-meta-strip">
                          <span className={`badge ${impactMeta.badgeClass}`}>
                            {impactMeta.label}
                          </span>
                          {param.el10Note && (
                            <span className="badge badge--el10">EL10</span>
                          )}
                        </div>
                      </td>
                      <td>
                        {param.defaultValue !== undefined && (
                          <div>
                            <span className="inspector-kv-label">Výchozí</span>
                            <code className="param-syntax-code">
                              {param.defaultValue}
                            </code>
                          </div>
                        )}
                        {resolvedRec !== undefined && (
                          <div>
                            <span className="inspector-kv-label">
                              Doporučená
                            </span>
                            <code className="param-syntax-code">
                              {resolvedRec}
                            </code>
                          </div>
                        )}
                      </td>
                      <td>{param.summary}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="param-cards" data-testid="param-cards">
            {filteredParameters.map((param) => {
              const isSelected = selectedParamId === param.id;
              const impact = param.securityImpact ?? 'info';
              const impactMeta = IMPACT_META[impact];
              const resolvedRec =
                param.recommendedValue !== undefined
                  ? interpolateTemplate(param.recommendedValue, labValues)
                  : undefined;

              return (
                <article
                  key={param.id}
                  className={`param-card${isSelected ? ' is-selected' : ''}`}
                >
                  <div className="param-card-head">
                    <button
                      type="button"
                      className="param-ref-btn"
                      data-testid="param-ref-item"
                      aria-pressed={isSelected}
                      onClick={() => onSelectParam(param.id)}
                    >
                      {param.name}
                    </button>
                    <div className="chapter-meta-strip">
                      <span className={`badge ${impactMeta.badgeClass}`}>
                        {impactMeta.label}
                      </span>
                      {param.el10Note && (
                        <span className="badge badge--el10">EL10</span>
                      )}
                    </div>
                  </div>

                  <code className="param-syntax-code">{param.syntax}</code>

                  {(param.defaultValue !== undefined ||
                    resolvedRec !== undefined) && (
                    <div className="inspector-values">
                      {param.defaultValue !== undefined && (
                        <div className="inspector-kv">
                          <span className="inspector-kv-label">Výchozí</span>
                          <code className="inspector-kv-val">
                            {param.defaultValue}
                          </code>
                        </div>
                      )}
                      {resolvedRec !== undefined && (
                        <div className="inspector-kv">
                          <span className="inspector-kv-label">Doporučená</span>
                          <code className="inspector-kv-val">
                            {resolvedRec}
                          </code>
                        </div>
                      )}
                    </div>
                  )}

                  <p className="inspector-explanation">{param.summary}</p>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
