import type { ParameterDoc, SecurityImpact } from '../types/content';
import { interpolateTemplate } from '../utils/interpolate';

export interface DirectiveInspectorProps {
  parameter: ParameterDoc | null;
  labValues: Record<string, string>;
  mode: 'sticky' | 'inline';
  onClose?: () => void;
}

const IMPACT_META: Record<
  SecurityImpact,
  { label: string; badgeClass: string }
> = {
  critical: { label: 'Kritické', badgeClass: 'badge--critical' },
  warning: { label: 'Varování', badgeClass: 'badge--warning' },
  info: { label: 'Info', badgeClass: 'badge--primary' },
};

export function DirectiveInspector({
  parameter,
  labValues,
  mode,
  onClose,
}: DirectiveInspectorProps) {
  if (parameter === null) {
    return (
      <div className="inspector-empty">
        <p className="inspector-explanation">
          <strong>Inspektor direktivy</strong>
        </p>
        <p className="inspector-explanation">
          Vyberte zvýrazněný řádek v konfiguračním souboru vlevo (nebo klikněte
          na parametr v přehledu níže) pro zobrazení syntaxe, výchozí i živě
          dopočítané hodnoty, SELinux kontextu a rozdílů v AlmaLinux 10.
        </p>
      </div>
    );
  }

  const effectiveImpact: SecurityImpact = parameter.securityImpact ?? 'info';
  const impactMeta = IMPACT_META[effectiveImpact];
  const resolvedRecommended =
    parameter.recommendedValue !== undefined
      ? interpolateTemplate(parameter.recommendedValue, labValues)
      : undefined;

  return (
    <article className="inspector-card">
      <div className="inspector-header">
        <h3 className="inspector-title">{parameter.name}</h3>
        {mode === 'inline' && onClose && (
          <button
            type="button"
            className="btn inspector-close-btn"
            data-testid="inspector-close-btn"
            aria-label="Zavřít detail direktivy"
            onClick={onClose}
          >
            ✕
          </button>
        )}
      </div>

      <div className="chapter-meta-strip">
        <span className={`badge ${impactMeta.badgeClass}`}>
          {impactMeta.label}
        </span>
        {parameter.category && (
          <span className="badge badge--neutral">{parameter.category}</span>
        )}
        {parameter.el10Note && <span className="badge badge--el10">EL10</span>}
      </div>

      <code className="inspector-syntax">{parameter.syntax}</code>

      {(parameter.defaultValue !== undefined ||
        resolvedRecommended !== undefined) && (
        <div className="inspector-values">
          {parameter.defaultValue !== undefined && (
            <div className="inspector-kv">
              <span className="inspector-kv-label">Výchozí (AlmaLinux)</span>
              <code className="inspector-kv-val">{parameter.defaultValue}</code>
            </div>
          )}
          {resolvedRecommended !== undefined && (
            <div className="inspector-kv">
              <span className="inspector-kv-label">Doporučená hodnota</span>
              <code className="inspector-kv-val">{resolvedRecommended}</code>
            </div>
          )}
        </div>
      )}

      <p className="inspector-explanation">
        <strong>{parameter.summary}</strong>
      </p>
      <p className="inspector-explanation">{parameter.explanation}</p>

      {parameter.securityImpact === 'critical' && (
        <div className="callout callout--critical">
          <span className="callout-title">
            Kritické bezpečnostní upozornění
          </span>
          <span>
            Nesprávná konfigurace této direktivy může přímo ohrozit bezpečnost
            nebo dostupnost systému.
          </span>
        </div>
      )}

      {parameter.selinuxNote && (
        <div className="callout callout--selinux">
          <span className="callout-title">SELinux upozornění</span>
          <span>{parameter.selinuxNote}</span>
        </div>
      )}

      {parameter.el10Note && (
        <div className="callout callout--el10">
          <span className="callout-title">AlmaLinux 10 (EL10)</span>
          <span>{parameter.el10Note}</span>
        </div>
      )}

      {parameter.manRef && (
        <p className="ops-command-note">
          Manuálová stránka: <code>{parameter.manRef}</code>
        </p>
      )}
    </article>
  );
}
