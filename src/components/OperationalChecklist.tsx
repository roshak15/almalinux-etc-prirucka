import { useEffect, useId, useRef, useState } from 'react';
import type {
  CommandItem,
  El10Delta,
  OfficialLink,
  OperationalBlock,
} from '../types/content';
import { interpolateTemplate } from '../utils/interpolate';

export interface OperationalChecklistProps {
  operations: OperationalBlock;
  el10Notes: El10Delta[];
  officialLinks: OfficialLink[];
  labValues: Record<string, string>;
}

const EL10_IMPACT_CLASS: Record<El10Delta['impact'], string> = {
  breaking: 'badge--critical',
  security: 'badge--warning',
  enhancement: 'badge--verify',
  info: 'badge--el10',
};

const EL10_IMPACT_LABEL: Record<El10Delta['impact'], string> = {
  breaking: 'Zásadní změna',
  security: 'Bezpečnost',
  enhancement: 'Vylepšení',
  info: 'Info',
};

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

interface OpsCommandListProps {
  prefix: string;
  commands: CommandItem[];
  labValues: Record<string, string>;
  copiedCommandId: string | null;
  onCopy: (commandId: string, resolvedCommand: string) => void;
}

function OpsCommandList({
  prefix,
  commands,
  labValues,
  copiedCommandId,
  onCopy,
}: OpsCommandListProps) {
  if (commands.length === 0) {
    return null;
  }

  return (
    <div className="ops-command-list">
      {commands.map((cmd, idx) => {
        const commandId = `${prefix}-${idx}`;
        const resolvedCommand = interpolateTemplate(cmd.command, labValues);
        const resolvedNote = cmd.note
          ? interpolateTemplate(cmd.note, labValues)
          : undefined;
        const isCopied = copiedCommandId === commandId;
        const preModifier =
          cmd.severity === 'verify'
            ? ' is-verify'
            : cmd.severity === 'warning'
              ? ' is-warning'
              : '';

        return (
          <div key={commandId} className="ops-command-item">
            <div className="ops-command-head">
              <div className="chapter-meta-strip">
                <span className="ops-command-label">{cmd.label}</span>
                {cmd.elVersion && cmd.elVersion !== 'both' && (
                  <span
                    className={
                      cmd.elVersion === 'el10'
                        ? 'badge badge--el10'
                        : 'badge badge--neutral'
                    }
                  >
                    {cmd.elVersion === 'el10' ? 'EL10' : 'EL9'}
                  </span>
                )}
              </div>
              <button
                type="button"
                className={`btn ops-copy-btn${isCopied ? ' is-copied' : ''}`}
                data-testid="ops-copy-btn"
                aria-label={`Kopírovat příkaz: ${cmd.label}`}
                onClick={() => onCopy(commandId, resolvedCommand)}
              >
                {isCopied ? 'Zkopírováno' : 'Kopírovat'}
              </button>
            </div>

            <pre className={`ops-command-pre${preModifier}`}>
              <code
                className="ops-command-code"
                data-testid="ops-command-code"
              >
                {resolvedCommand}
              </code>
            </pre>

            {resolvedNote && (
              <p className="ops-command-note">{resolvedNote}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function OperationalChecklist({
  operations,
  el10Notes,
  officialLinks,
  labValues,
}: OperationalChecklistProps) {
  const headingId = useId();
  const [copiedCommandId, setCopiedCommandId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyCommand = (commandId: string, resolvedCommand: string) => {
    void copyTextToClipboard(resolvedCommand)
      .then((ok) => {
        if (!ok) {
          return;
        }
        setCopiedCommandId(commandId);
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedCommandId(null);
          copyTimerRef.current = null;
        }, 1800);
      })
      .catch(() => {});
  };

  const {
    dnfInstall,
    etcFiles,
    syntaxValidation,
    selinux,
    firewalld,
    serviceAndDiagnostics,
  } = operations;

  const hasSelinuxContent =
    selinux.contexts.length > 0 ||
    selinux.booleans.length > 0 ||
    selinux.ports.length > 0 ||
    selinux.commands.length > 0 ||
    (selinux.troubleshooting?.length ?? 0) > 0;

  return (
    <section
      id="section-ops"
      className="ops-section"
      data-testid="ops-checklist"
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="section-heading">
        AlmaLinux provozní postup
      </h2>

      {/* 1. DNF Install */}
      <article className="ops-card">
        <div className="ops-card-header">
          <span className="ops-step-num" aria-hidden="true">
            1
          </span>
          <h3 className="ops-card-title">Instalace balíčků (DNF EL9/EL10)</h3>
        </div>

        {(dnfInstall.packagesEl9.length > 0 ||
          (dnfInstall.packagesEl10?.length ?? 0) > 0) && (
          <div className="chapter-meta-strip">
            {dnfInstall.packagesEl9.length > 0 && (
              <>
                <span className="ops-command-label">EL9:</span>
                {dnfInstall.packagesEl9.map((pkg) => (
                  <span key={`el9-${pkg}`} className="badge badge--neutral">
                    {pkg}
                  </span>
                ))}
              </>
            )}
            {dnfInstall.packagesEl10 && dnfInstall.packagesEl10.length > 0 && (
              <>
                <span className="ops-command-label">EL10:</span>
                {dnfInstall.packagesEl10.map((pkg) => (
                  <span key={`el10-${pkg}`} className="badge badge--el10">
                    {pkg}
                  </span>
                ))}
              </>
            )}
          </div>
        )}

        {dnfInstall.notes && (
          <p className="ops-command-note">
            {interpolateTemplate(dnfInstall.notes, labValues)}
          </p>
        )}

        {dnfInstall.commands.length > 0 ? (
          <OpsCommandList
            prefix="dnf"
            commands={dnfInstall.commands}
            labValues={labValues}
            copiedCommandId={copiedCommandId}
            onCopy={handleCopyCommand}
          />
        ) : (
          dnfInstall.packagesEl9.length === 0 &&
          (dnfInstall.packagesEl10?.length ?? 0) === 0 && (
            <p className="ops-command-note">
              Potřebné nástroje jsou součástí základní instalace AlmaLinux.
            </p>
          )
        )}
      </article>

      {/* 2. /etc Files & Permissions */}
      <article className="ops-card">
        <div className="ops-card-header">
          <span className="ops-step-num" aria-hidden="true">
            2
          </span>
          <h3 className="ops-card-title">Soubory v /etc &amp; oprávnění</h3>
        </div>

        {etcFiles.length === 0 ? (
          <p className="ops-command-note">
            Pro toto podtéma nejsou vyžadovány další konfigurační soubory.
          </p>
        ) : (
          <div className="ops-command-list">
            {etcFiles.map((file, idx) => (
              <div
                key={`${file.path}-${idx}`}
                className="inspector-kv"
              >
                <div className="chapter-meta-strip">
                  <code className="etc-file-path">
                    {interpolateTemplate(file.path, labValues)}
                  </code>
                  <span className="badge badge--neutral">
                    {file.owner}:{file.mode}
                  </span>
                  {file.selinuxContext && (
                    <span className="badge badge--selinux">
                      {interpolateTemplate(file.selinuxContext, labValues)}
                    </span>
                  )}
                </div>
                <p className="ops-command-note">
                  {interpolateTemplate(file.purpose, labValues)}
                </p>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* 3. Syntax Validation */}
      <article className="ops-card">
        <div className="ops-card-header">
          <span className="ops-step-num" aria-hidden="true">
            3
          </span>
          <h3 className="ops-card-title">Kontrola syntaxe</h3>
        </div>

        {syntaxValidation.length > 0 ? (
          <OpsCommandList
            prefix="syntax"
            commands={syntaxValidation}
            labValues={labValues}
            copiedCommandId={copiedCommandId}
            onCopy={handleCopyCommand}
          />
        ) : (
          <p className="ops-command-note">
            Pro toto podtéma není definován samostatný příkaz kontroly syntaxe.
          </p>
        )}
      </article>

      {/* 4. SELinux */}
      <article className="ops-card">
        <div className="ops-card-header">
          <span className="ops-step-num" aria-hidden="true">
            4
          </span>
          <h3 className="ops-card-title">
            SELinux (kontexty, booleany, porty)
          </h3>
        </div>

        {!hasSelinuxContent ? (
          <p className="ops-command-note">
            Pro toto podtéma nejsou vyžadována žádná dodatečná SELinux pravidla.
          </p>
        ) : (
          <div className="ops-command-list">
            {selinux.contexts.length > 0 && (
              <div className="ops-command-item">
                <span className="ops-command-label">Kontexty souborů</span>
                {selinux.contexts.map((ctx, idx) => (
                  <div
                    key={`${ctx.type}-${idx}`}
                    className="inspector-kv"
                  >
                    <div className="chapter-meta-strip">
                      <code className="etc-file-path">
                        {interpolateTemplate(ctx.path, labValues)}
                      </code>
                      <span className="badge badge--selinux">{ctx.type}</span>
                    </div>
                    <p className="ops-command-note">
                      {interpolateTemplate(ctx.description, labValues)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {selinux.booleans.length > 0 && (
              <div className="ops-command-item">
                <span className="ops-command-label">SELinux booleany</span>
                {selinux.booleans.map((boolSpec) => (
                  <div key={boolSpec.name} className="inspector-kv">
                    <div className="chapter-meta-strip">
                      <code className="etc-file-path">{boolSpec.name}</code>
                      <span className="badge badge--neutral">
                        výchozí: {boolSpec.defaultState}
                      </span>
                      <span
                        className={
                          boolSpec.recommendedState === 'on'
                            ? 'badge badge--verify'
                            : 'badge badge--neutral'
                        }
                      >
                        doporučeno: {boolSpec.recommendedState}
                      </span>
                    </div>
                    <p className="ops-command-note">{boolSpec.purpose}</p>
                  </div>
                ))}
              </div>
            )}

            {selinux.ports.length > 0 && (
              <div className="ops-command-item">
                <span className="ops-command-label">SELinux porty</span>
                {selinux.ports.map((sp, idx) => {
                  const resolvedPort = interpolateTemplate(sp.port, labValues);
                  const resolvedNote = sp.note
                    ? interpolateTemplate(sp.note, labValues)
                    : undefined;
                  return (
                    <div
                      key={`${sp.type}-${sp.proto}-${idx}`}
                      className="inspector-kv"
                    >
                      <div className="chapter-meta-strip">
                        <span className="badge badge--verify">
                          {resolvedPort}/{sp.proto}
                        </span>
                        <span className="badge badge--selinux">{sp.type}</span>
                      </div>
                      {resolvedNote && (
                        <p className="ops-command-note">{resolvedNote}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {selinux.commands.length > 0 && (
              <div className="ops-command-item">
                <span className="ops-command-label">Příkazy SELinux</span>
                <OpsCommandList
                  prefix="selinux"
                  commands={selinux.commands}
                  labValues={labValues}
                  copiedCommandId={copiedCommandId}
                  onCopy={handleCopyCommand}
                />
              </div>
            )}

            {selinux.troubleshooting && selinux.troubleshooting.length > 0 && (
              <div className="ops-command-item">
                <span className="ops-command-label">Diagnostika SELinux</span>
                <OpsCommandList
                  prefix="selinux-diag"
                  commands={selinux.troubleshooting}
                  labValues={labValues}
                  copiedCommandId={copiedCommandId}
                  onCopy={handleCopyCommand}
                />
              </div>
            )}
          </div>
        )}
      </article>

      {/* 5. Firewall (firewalld) */}
      <article className="ops-card">
        <div className="ops-card-header">
          <span className="ops-step-num" aria-hidden="true">
            5
          </span>
          <h3 className="ops-card-title">Firewall (firewalld)</h3>
        </div>

        {!firewalld.applicable ? (
          <div className="callout">
            <span className="callout-title">
              Lokální operace bez síťového portu
            </span>
            <span>
              {interpolateTemplate(
                firewalld.notApplicableReason ??
                  'Tato konfigurace neotevírá žádné porty ve firewalld.',
                labValues,
              )}
            </span>
          </div>
        ) : (
          <>
            {(firewalld.services.length > 0 || firewalld.ports.length > 0) && (
              <div className="chapter-meta-strip">
                {firewalld.services.length > 0 && (
                  <>
                    <span className="ops-command-label">Služby:</span>
                    {firewalld.services.map((service) => (
                      <span
                        key={`fw-svc-${service}`}
                        className="badge badge--verify"
                      >
                        {service}
                      </span>
                    ))}
                  </>
                )}
                {firewalld.ports.length > 0 && (
                  <>
                    <span className="ops-command-label">Porty:</span>
                    {firewalld.ports.map((portSpec, idx) => (
                      <span
                        key={`fw-port-${idx}`}
                        className="badge badge--verify"
                      >
                        {interpolateTemplate(portSpec, labValues)}
                      </span>
                    ))}
                  </>
                )}
              </div>
            )}

            <OpsCommandList
              prefix="firewalld"
              commands={firewalld.commands}
              labValues={labValues}
              copiedCommandId={copiedCommandId}
              onCopy={handleCopyCommand}
            />
          </>
        )}
      </article>

      {/* 6. Service & Diagnostics */}
      <article className="ops-card">
        <div className="ops-card-header">
          <span className="ops-step-num" aria-hidden="true">
            6
          </span>
          <h3 className="ops-card-title">
            Služba (systemctl) &amp; diagnostika
          </h3>
        </div>

        {serviceAndDiagnostics.length > 0 ? (
          <OpsCommandList
            prefix="svc"
            commands={serviceAndDiagnostics}
            labValues={labValues}
            copiedCommandId={copiedCommandId}
            onCopy={handleCopyCommand}
          />
        ) : (
          <p className="ops-command-note">
            Pro toto podtéma nejsou definovány žádné další diagnostické příkazy.
          </p>
        )}
      </article>

      {/* 7. EL10 Deltas */}
      <article id="section-el10" className="ops-card">
        <div className="ops-card-header">
          <span className="ops-step-num" aria-hidden="true">
            7
          </span>
          <h3 className="ops-card-title">Rozdíly AlmaLinux 10 (EL10)</h3>
        </div>

        {el10Notes.length === 0 ? (
          <div className="callout callout--el10">
            <span className="callout-title">Shoda mezi EL9 a EL10</span>
            <span>
              Konfigurace a provozní chování v AlmaLinux 10 odpovídají
              výchozímu postupu pro AlmaLinux 9.
            </span>
          </div>
        ) : (
          <div className="el10-delta-list">
            {el10Notes.map((delta, idx) => (
              <div
                key={`${delta.title}-${idx}`}
                className="el10-delta-card"
                data-testid="el10-delta-card"
              >
                <div className="ops-command-head">
                  <strong>{delta.title}</strong>
                  <span className={`badge ${EL10_IMPACT_CLASS[delta.impact]}`}>
                    {EL10_IMPACT_LABEL[delta.impact]}
                  </span>
                </div>
                <div className="el10-compare-grid">
                  <div className="el10-compare-box">
                    <span className="inspector-kv-label">AlmaLinux 9 (EL9)</span>
                    <div>
                      {interpolateTemplate(delta.el9Behavior, labValues)}
                    </div>
                  </div>
                  <div className="el10-compare-box">
                    <span className="inspector-kv-label">
                      AlmaLinux 10 (EL10)
                    </span>
                    <div>
                      {interpolateTemplate(delta.el10Behavior, labValues)}
                    </div>
                  </div>
                </div>
                {delta.actionHint && (
                  <div
                    className="callout callout--el10"
                    style={{ marginTop: 'var(--space-2-5)' }}
                  >
                    <span className="callout-title">Doporučený postup</span>
                    <span>
                      {interpolateTemplate(delta.actionHint, labValues)}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </article>

      {/* 8. Official Documentation Links */}
      <div className="ops-card" data-testid="official-links">
        <h3 className="ops-card-title">Oficiální dokumentace</h3>
        {officialLinks.length === 0 ? (
          <p className="ops-command-note">
            Pro toto podtéma nejsou evidovány žádné externí odkazy.
          </p>
        ) : (
          <ul className="official-links-list">
            {officialLinks.map((link, idx) => (
              <li key={`${link.url}-${idx}`}>
                <a
                  className="official-link-card"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="badge badge--neutral">{link.source}</span>
                  <span className="official-link-title">{link.title}</span>
                  <span className="official-link-url">{link.url}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
