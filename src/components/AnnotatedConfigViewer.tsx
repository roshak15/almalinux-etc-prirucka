import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type {
  ConfigLine,
  ConfigLineKind,
  ConfigScenario,
  LineBadge,
  ParameterDoc,
} from '../types/content';
import {
  buildPlainConfigText,
  interpolateTemplate,
} from '../utils/interpolate';
import { DirectiveInspector } from './DirectiveInspector';

export interface AnnotatedConfigViewerProps {
  scenarios: ConfigScenario[];
  activeScenarioId: string;
  onSelectScenario: (scenarioId: string) => void;
  labValues: Record<string, string>;
  selectedParamId: string | null;
  onSelectParam: (paramId: string | null) => void;
}

const LINE_BADGE_META: Record<
  LineBadge,
  { label: string; className: string }
> = {
  selinux: { label: 'SELinux', className: 'badge--selinux' },
  security: { label: 'Bezpečnost', className: 'badge--warning' },
  el10: { label: 'EL10', className: 'badge--el10' },
  critical: { label: 'Kritické', className: 'badge--critical' },
};

function resolveLineKind(line: ConfigLine): ConfigLineKind {
  if (line.kind) {
    return line.kind;
  }
  const trimmed = line.code.trim();
  if (trimmed === '') {
    return 'blank';
  }
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith(';') ||
    trimmed.startsWith('//')
  ) {
    return 'comment';
  }
  if (/^\[.+\]$/.test(trimmed) || /^<[^>]+>$/.test(trimmed)) {
    return 'section';
  }
  return 'directive';
}

interface FeaturePolicyLike {
  allowsFeature?: (feature: string) => boolean;
}

interface DocumentWithPolicy extends Document {
  permissionsPolicy?: FeaturePolicyLike;
  featurePolicy?: FeaturePolicyLike;
}

function isClipboardWriteAllowedByPolicy(): boolean {
  if (typeof document === 'undefined') {
    return true;
  }
  try {
    const docWithPolicy = document as DocumentWithPolicy;
    if (
      docWithPolicy.permissionsPolicy?.allowsFeature?.('clipboard-write') ===
      false
    ) {
      return false;
    }
    if (
      docWithPolicy.featurePolicy?.allowsFeature?.('clipboard-write') === false
    ) {
      return false;
    }
  } catch {
    return false;
  }
  return true;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (
      isClipboardWriteAllowedByPolicy() &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  if (typeof document === 'undefined' || !document.body) {
    return false;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  try {
    textarea.select();
    return typeof document.execCommand === 'function'
      ? document.execCommand('copy')
      : false;
  } catch {
    return false;
  } finally {
    if (textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
}

export function AnnotatedConfigViewer({
  scenarios,
  activeScenarioId,
  onSelectScenario,
  labValues,
  selectedParamId,
  onSelectParam,
}: AnnotatedConfigViewerProps) {
  const headingId = useId();
  const [wrapLines, setWrapLines] = useState(false);
  const [copiedScenarioId, setCopiedScenarioId] = useState<string | null>(null);
  const [selectedLine, setSelectedLine] = useState<{
    scenarioId: string;
    index: number;
  } | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0],
    [scenarios, activeScenarioId],
  );

  const paramById = useMemo(() => {
    const map = new Map<string, ParameterDoc>();
    if (!activeScenario) {
      return map;
    }
    for (const param of activeScenario.parameters) {
      map.set(param.id, param);
    }
    return map;
  }, [activeScenario]);

  const selectedParam = selectedParamId
    ? (paramById.get(selectedParamId) ?? null)
    : null;

  const firstMatchingLineIndex = useMemo(() => {
    if (!activeScenario || !selectedParamId) {
      return null;
    }
    const idx = activeScenario.lines.findIndex(
      (line) => line.paramId === selectedParamId,
    );
    return idx >= 0 ? idx : null;
  }, [activeScenario, selectedParamId]);

  const effectiveLineIndex =
    selectedLine !== null &&
    activeScenario !== undefined &&
    selectedLine.scenarioId === activeScenario.id &&
    activeScenario.lines[selectedLine.index]?.paramId === selectedParamId
      ? selectedLine.index
      : firstMatchingLineIndex;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!activeScenario) {
    return (
      <section
        id="section-viewer"
        className="viewer-section"
        aria-labelledby={headingId}
      >
        <h2 id={headingId} className="section-heading">
          Konfigurace v /etc
        </h2>
        <div className="callout">
          Pro toto podtéma není k dispozici žádný konfigurační soubor.
        </div>
      </section>
    );
  }

  const isCopied = copiedScenarioId === activeScenario.id;

  const handleCopyConfig = () => {
    const scenarioId = activeScenario.id;
    const plainText = buildPlainConfigText(activeScenario.lines, labValues);
    void copyTextToClipboard(plainText)
      .then((ok) => {
        if (!ok) {
          return;
        }
        setCopiedScenarioId(scenarioId);
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedScenarioId(null);
          copyTimerRef.current = null;
        }, 1800);
      })
      .catch(() => {});
  };

  return (
    <section
      id="section-viewer"
      className="viewer-section"
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="section-heading">
        Konfigurace v /etc
      </h2>

      <div
        className="scenario-tabs"
        role="tablist"
        aria-label="Scénáře konfigurace"
      >
        {scenarios.map((scenario) => {
          const isActive = scenario.id === activeScenario.id;
          return (
            <button
              key={scenario.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid="scenario-tab"
              className={`scenario-tab${isActive ? ' is-active' : ''}`}
              onClick={() => onSelectScenario(scenario.id)}
            >
              {scenario.title}
            </button>
          );
        })}
      </div>

      <p className="scenario-description">{activeScenario.description}</p>

      <div className="viewer-split">
        <div className="code-pane">
          <div className="etc-header-bar">
            <div className="etc-file-meta" data-testid="etc-file-badge">
              <code className="etc-file-path">{activeScenario.filePath}</code>
              <span className="badge badge--neutral">
                {activeScenario.owner}:{activeScenario.mode}
              </span>
              {activeScenario.selinuxType && (
                <span className="badge badge--selinux">
                  {activeScenario.selinuxType}
                </span>
              )}
              {activeScenario.elVersion &&
                activeScenario.elVersion !== 'both' && (
                  <span
                    className={
                      activeScenario.elVersion === 'el10'
                        ? 'badge badge--el10'
                        : 'badge badge--neutral'
                    }
                  >
                    {activeScenario.elVersion === 'el10' ? 'EL10' : 'EL9'}
                  </span>
                )}
            </div>

            <div className="etc-toolbar">
              <button
                type="button"
                className="btn"
                data-testid="wrap-toggle-btn"
                aria-pressed={wrapLines}
                onClick={() => setWrapLines((prev) => !prev)}
              >
                Zalamovat řádky
              </button>
              <button
                type="button"
                className={`btn${isCopied ? ' is-copied' : ''}`}
                data-testid="copy-config-btn"
                onClick={handleCopyConfig}
              >
                {isCopied ? 'Zkopírováno' : 'Kopírovat soubor'}
              </button>
            </div>
          </div>

          <div
            className={`code-scroll ${
              wrapLines ? 'code-scroll--wrap' : 'code-scroll--nowrap'
            }`}
          >
            <div className="code-lines">
              {activeScenario.lines.map((line, index) => {
                const lineKind = resolveLineKind(line);
                const renderedText = interpolateTemplate(line.code, labValues);
                const param = line.paramId
                  ? paramById.get(line.paramId)
                  : undefined;
                const isInteractive = param !== undefined;
                const isSelected = Boolean(
                  param &&
                    selectedParamId === param.id &&
                    effectiveLineIndex === index,
                );
                const badgeMeta = line.badge
                  ? LINE_BADGE_META[line.badge]
                  : undefined;
                const kindClass = `${lineKind === 'comment' ? ' is-comment' : ''}${
                  lineKind === 'section' ? ' is-section' : ''
                }`;

                return (
                  <div
                    key={`${activeScenario.id}-${index}`}
                    className="config-line-row"
                  >
                    {isInteractive && param ? (
                      <button
                        type="button"
                        data-testid="config-line-btn"
                        data-param-id={param.id}
                        aria-expanded={isSelected}
                        className={`config-line-btn is-interactive${
                          isSelected ? ' is-selected' : ''
                        }${kindClass}`}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedLine(null);
                            onSelectParam(null);
                          } else {
                            setSelectedLine({
                              scenarioId: activeScenario.id,
                              index,
                            });
                            onSelectParam(param.id);
                          }
                        }}
                      >
                        <span className="config-line-num" aria-hidden="true">
                          {index + 1}
                        </span>
                        <span className="config-line-text">
                          {renderedText || '\u00A0'}
                        </span>
                        {badgeMeta && (
                          <span
                            className={`badge config-line-badge ${badgeMeta.className}`}
                          >
                            {badgeMeta.label}
                          </span>
                        )}
                      </button>
                    ) : (
                      <div
                        data-testid="config-line-static"
                        className={`config-line-static${kindClass}`}
                      >
                        <span className="config-line-num" aria-hidden="true">
                          {index + 1}
                        </span>
                        <span className="config-line-text">
                          {renderedText || '\u00A0'}
                        </span>
                        {badgeMeta && (
                          <span
                            className={`badge config-line-badge ${badgeMeta.className}`}
                          >
                            {badgeMeta.label}
                          </span>
                        )}
                      </div>
                    )}

                    {isSelected && param && (
                      <div
                        className="inspector-inline"
                        data-testid="directive-inspector-inline"
                      >
                        <DirectiveInspector
                          parameter={param}
                          labValues={labValues}
                          mode="inline"
                          onClose={() => {
                            setSelectedLine(null);
                            onSelectParam(null);
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="inspector-pane" aria-label="Inspektor direktivy">
          <div
            className="inspector-sticky"
            data-testid="directive-inspector-sticky"
          >
            <DirectiveInspector
              parameter={selectedParam}
              labValues={labValues}
              mode="sticky"
            />
          </div>
        </aside>
      </div>
    </section>
  );
}
