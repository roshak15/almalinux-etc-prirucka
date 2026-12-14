import { useId } from 'react';
import type { LabVariable } from '../types/content';
import { validateVariable } from '../utils/interpolate';

export interface LabVariablesBarProps {
  variables: LabVariable[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onReset: () => void;
}

export function LabVariablesBar({
  variables,
  values,
  onChange,
  onReset,
}: LabVariablesBarProps) {
  const headingId = useId();

  if (variables.length === 0) {
    return null;
  }

  return (
    <section
      className="lab-vars-bar"
      aria-labelledby={headingId}
      data-testid="lab-vars-bar"
    >
      <div className="lab-vars-header">
        <div>
          <h2 id={headingId} className="lab-vars-title">
            Živé proměnné scénáře
          </h2>
          <p className="lab-vars-subtitle">
            Úprava hodnot se okamžitě promítne do konfigurace v{' '}
            <code>/etc</code> i do navazujících příkazů.
          </p>
        </div>
        <button
          type="button"
          className="btn"
          data-testid="lab-vars-reset"
          onClick={onReset}
        >
          Obnovit výchozí
        </button>
      </div>

      <div className="lab-vars-grid">
        {variables.map((variable) => {
          const value = Object.hasOwn(values, variable.key)
            ? (values[variable.key] ?? '')
            : variable.defaultValue;
          const error = validateVariable(variable, value);
          const inputId = `lab-var-input-${variable.key}`;
          const errorId = `lab-var-error-${variable.key}`;
          const hintId = `lab-var-hint-${variable.key}`;
          const describedBy =
            [error ? errorId : null, variable.hint ? hintId : null]
              .filter(Boolean)
              .join(' ') || undefined;

          return (
            <div key={variable.key} className="lab-var-field">
              <label className="lab-var-label" htmlFor={inputId}>
                <span>{variable.label}</span>
                <code className="lab-var-token">{`{{${variable.key}}}`}</code>
              </label>
              <input
                id={inputId}
                type="text"
                inputMode={variable.kind === 'port' ? 'numeric' : undefined}
                className="lab-var-input"
                value={value}
                placeholder={variable.placeholder ?? variable.defaultValue}
                aria-invalid={error !== null}
                aria-describedby={describedBy}
                data-testid={`lab-var-input-${variable.key}`}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => onChange(variable.key, event.target.value)}
              />
              {error && (
                <p id={errorId} className="lab-var-error" role="status">
                  {error}
                </p>
              )}
              {variable.hint && (
                <p id={hintId} className="lab-var-hint">
                  {variable.hint}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
