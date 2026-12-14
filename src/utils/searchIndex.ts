import type {
  Chapter,
  SearchEntry,
  SearchEntryKind,
} from '../types/content';
import { interpolateTemplate, normalizeCzech } from './interpolate';

function buildSearchText(parts: readonly (string | undefined)[]): string {
  return normalizeCzech(
    parts.filter((part): part is string => Boolean(part)).join(' '),
  );
}

export function buildSearchIndex(chapters: Chapter[]): SearchEntry[] {
  const entries: SearchEntry[] = [];

  for (const chapter of chapters) {
    const firstSubtopicId = chapter.subtopics[0]?.id ?? '';
    const chapterNum = String(chapter.number).padStart(2, '0');
    const seenChapterPaths = new Set<string>();
    const seenChapterPorts = new Set<string>();

    const chapterTitle = chapter.title;
    const chapterSubtitle = chapter.subtitle;
    entries.push({
      id: `chapter:${chapter.slug}`,
      kind: 'chapter',
      title: chapterTitle,
      subtitle: chapterSubtitle,
      badge: `Kapitola ${chapterNum}`,
      searchText: buildSearchText([
        chapterTitle,
        chapterSubtitle,
        chapter.summary,
        chapter.slug,
        chapterNum,
        ...chapter.keyPaths,
        ...chapter.defaultPorts,
      ]),
      target: {
        chapterSlug: chapter.slug,
        subtopicId: firstSubtopicId,
      },
    });

    for (const subtopic of chapter.subtopics) {
      const defaults: Record<string, string> = {};
      for (const variable of subtopic.variables) {
        defaults[variable.key] = variable.defaultValue;
      }

      const seenSubtopicPaths = new Set<string>();
      const seenSubtopicDirectives = new Set<string>();
      const seenSubtopicEl10Params = new Set<string>();
      const seenSubtopicBooleans = new Set<string>();
      const seenSelinuxPorts = new Set<string>();
      const subtopicPorts = new Map<
        string,
        { subtitleParts: string[]; extraText: string[] }
      >();

      const subtopicTitle = subtopic.title;
      const subtopicSubtitle = `${chapter.title} — ${subtopic.description}`;
      entries.push({
        id: `subtopic:${chapter.slug}:${subtopic.id}`,
        kind: 'subtopic',
        title: subtopicTitle,
        subtitle: subtopicSubtitle,
        badge: 'Podkapitola',
        searchText: buildSearchText([
          subtopicTitle,
          subtopicSubtitle,
          ...subtopic.variables.flatMap((v) => [
            v.key,
            v.label,
            v.defaultValue,
          ]),
        ]),
        target: {
          chapterSlug: chapter.slug,
          subtopicId: subtopic.id,
        },
      });

      for (const scenario of subtopic.scenarios) {
        const path = scenario.filePath;
        seenChapterPaths.add(path);

        if (!seenSubtopicPaths.has(path)) {
          seenSubtopicPaths.add(path);
          const pathSubtitle = `${scenario.title} (${scenario.owner} ${scenario.mode})`;
          entries.push({
            id: `etc-path:${chapter.slug}:${subtopic.id}:${path}`,
            kind: 'etc-path',
            title: path,
            subtitle: pathSubtitle,
            badge: '/etc soubor',
            searchText: buildSearchText([
              path,
              pathSubtitle,
              scenario.description,
              scenario.selinuxType,
              subtopic.title,
              chapter.title,
            ]),
            target: {
              chapterSlug: chapter.slug,
              subtopicId: subtopic.id,
              scenarioId: scenario.id,
              sectionAnchor: 'viewer',
            },
          });
        }

        for (const param of scenario.parameters) {
          const directiveKey = `${path}::${param.name}`;
          if (!seenSubtopicDirectives.has(directiveKey)) {
            seenSubtopicDirectives.add(directiveKey);
            const resolvedRec = param.recommendedValue
              ? interpolateTemplate(param.recommendedValue, defaults)
              : undefined;
            const directiveSubtitle = `${path} — ${param.summary}`;
            entries.push({
              id: `directive:${chapter.slug}:${subtopic.id}:${scenario.id}:${param.id}`,
              kind: 'directive',
              title: param.name,
              subtitle: directiveSubtitle,
              badge: 'Direktiva',
              searchText: buildSearchText([
                param.name,
                directiveSubtitle,
                param.syntax,
                param.defaultValue,
                resolvedRec,
                param.explanation,
                param.selinuxNote,
                param.manRef,
                subtopic.title,
              ]),
              target: {
                chapterSlug: chapter.slug,
                subtopicId: subtopic.id,
                scenarioId: scenario.id,
                paramId: param.id,
                sectionAnchor: 'viewer',
              },
            });
          }

          if (param.el10Note) {
            const el10ParamKey = `${path}::${param.name}`;
            if (!seenSubtopicEl10Params.has(el10ParamKey)) {
              seenSubtopicEl10Params.add(el10ParamKey);
              const el10ParamTitle = `${param.name} (EL10)`;
              const el10ParamSubtitle = `${path} — ${param.el10Note}`;
              entries.push({
                id: `el10-param:${chapter.slug}:${subtopic.id}:${scenario.id}:${param.id}`,
                kind: 'el10',
                title: el10ParamTitle,
                subtitle: el10ParamSubtitle,
                badge: 'EL10',
                searchText: buildSearchText([
                  el10ParamTitle,
                  el10ParamSubtitle,
                  subtopic.title,
                  chapter.title,
                ]),
                target: {
                  chapterSlug: chapter.slug,
                  subtopicId: subtopic.id,
                  scenarioId: scenario.id,
                  paramId: param.id,
                  sectionAnchor: 'viewer',
                },
              });
            }
          }
        }
      }

      for (const etcFile of subtopic.operations.etcFiles) {
        seenChapterPaths.add(etcFile.path);
        if (seenSubtopicPaths.has(etcFile.path)) {
          continue;
        }
        seenSubtopicPaths.add(etcFile.path);
        const etcSubtitle = `${etcFile.purpose} (${etcFile.owner} ${etcFile.mode})`;
        entries.push({
          id: `etc-path:${chapter.slug}:${subtopic.id}:${etcFile.path}`,
          kind: 'etc-path',
          title: etcFile.path,
          subtitle: etcSubtitle,
          badge: '/etc soubor',
          searchText: buildSearchText([
            etcFile.path,
            etcSubtitle,
            etcFile.selinuxContext,
            subtopic.title,
            chapter.title,
          ]),
          target: {
            chapterSlug: chapter.slug,
            subtopicId: subtopic.id,
            sectionAnchor: 'ops',
          },
        });
      }

      const { firewalld, selinux } = subtopic.operations;
      const firewalldServiceText = firewalld.services.join(' ');

      for (const rawPort of firewalld.ports) {
        const resolvedPort = interpolateTemplate(rawPort, defaults);
        seenChapterPorts.add(resolvedPort);
        const existing = subtopicPorts.get(resolvedPort);
        if (existing) {
          existing.extraText.push('firewalld', firewalldServiceText);
        } else {
          subtopicPorts.set(resolvedPort, {
            subtitleParts: [`firewalld (${subtopic.title})`],
            extraText: ['firewalld', firewalldServiceText, chapter.title],
          });
        }
      }

      selinux.contexts.forEach((ctx, idx) => {
        const resolvedCtxPath = interpolateTemplate(ctx.path, defaults);
        const ctxSubtitle = `${resolvedCtxPath} — ${ctx.description}`;
        entries.push({
          id: `selinux-ctx:${chapter.slug}:${subtopic.id}:${idx}`,
          kind: 'selinux',
          title: ctx.type,
          subtitle: ctxSubtitle,
          badge: 'SELinux kontext',
          searchText: buildSearchText([
            ctx.type,
            ctxSubtitle,
            'selinux',
            subtopic.title,
            chapter.title,
          ]),
          target: {
            chapterSlug: chapter.slug,
            subtopicId: subtopic.id,
            sectionAnchor: 'ops',
          },
        });
      });

      for (const boolSpec of selinux.booleans) {
        if (seenSubtopicBooleans.has(boolSpec.name)) {
          continue;
        }
        seenSubtopicBooleans.add(boolSpec.name);
        const boolSubtitle = `výchozí ${boolSpec.defaultState}, doporučeno ${boolSpec.recommendedState} — ${boolSpec.purpose}`;
        entries.push({
          id: `selinux-bool:${chapter.slug}:${subtopic.id}:${boolSpec.name}`,
          kind: 'selinux',
          title: boolSpec.name,
          subtitle: boolSubtitle,
          badge: 'SELinux boolean',
          searchText: buildSearchText([
            boolSpec.name,
            boolSubtitle,
            'selinux',
            subtopic.title,
            chapter.title,
          ]),
          target: {
            chapterSlug: chapter.slug,
            subtopicId: subtopic.id,
            sectionAnchor: 'ops',
          },
        });
      }

      selinux.ports.forEach((sp, idx) => {
        const resolvedNumber = interpolateTemplate(sp.port, defaults);
        const portSpec = `${resolvedNumber}/${sp.proto}`;
        seenChapterPorts.add(portSpec);

        const selinuxPortDedupKey = `${sp.type}::${portSpec}`;
        if (!seenSelinuxPorts.has(selinuxPortDedupKey)) {
          seenSelinuxPorts.add(selinuxPortDedupKey);
          const spSubtitle = `Port ${portSpec}${sp.note ? ` — ${sp.note}` : ` (${subtopic.title})`}`;
          entries.push({
            id: `selinux-port:${chapter.slug}:${subtopic.id}:${idx}`,
            kind: 'selinux',
            title: sp.type,
            subtitle: spSubtitle,
            badge: 'SELinux port',
            searchText: buildSearchText([
              sp.type,
              spSubtitle,
              portSpec,
              'selinux',
              subtopic.title,
              chapter.title,
            ]),
            target: {
              chapterSlug: chapter.slug,
              subtopicId: subtopic.id,
              sectionAnchor: 'ops',
            },
          });
        }

        const existingPort = subtopicPorts.get(portSpec);
        if (existingPort) {
          existingPort.subtitleParts.push(sp.type);
          existingPort.extraText.push('selinux', sp.type, sp.note ?? '');
        } else {
          subtopicPorts.set(portSpec, {
            subtitleParts: [`${sp.type} (${subtopic.title})`],
            extraText: ['selinux', sp.type, sp.note ?? '', chapter.title],
          });
        }
      });

      for (const [portSpec, meta] of subtopicPorts.entries()) {
        const portSubtitle = `${meta.subtitleParts.join(' · ')} — ${chapter.title}`;
        entries.push({
          id: `port:${chapter.slug}:${subtopic.id}:${portSpec}`,
          kind: 'port',
          title: portSpec,
          subtitle: portSubtitle,
          badge: 'Port',
          searchText: buildSearchText([
            portSpec,
            portSubtitle,
            ...meta.extraText,
            subtopic.title,
          ]),
          target: {
            chapterSlug: chapter.slug,
            subtopicId: subtopic.id,
            sectionAnchor: 'ops',
          },
        });
      }

      subtopic.el10Notes.forEach((delta, idx) => {
        const el10Subtitle = `EL9: ${delta.el9Behavior} → EL10: ${delta.el10Behavior}`;
        entries.push({
          id: `el10-note:${chapter.slug}:${subtopic.id}:${idx}`,
          kind: 'el10',
          title: delta.title,
          subtitle: el10Subtitle,
          badge: 'EL10',
          searchText: buildSearchText([
            delta.title,
            el10Subtitle,
            delta.actionHint,
            subtopic.title,
            chapter.title,
          ]),
          target: {
            chapterSlug: chapter.slug,
            subtopicId: subtopic.id,
            sectionAnchor: 'el10',
          },
        });
      });
    }

    for (const keyPath of chapter.keyPaths) {
      if (seenChapterPaths.has(keyPath)) {
        continue;
      }
      seenChapterPaths.add(keyPath);
      const fallbackSubtitle = `${chapter.title} — klíčová konfigurační cesta`;
      entries.push({
        id: `etc-path:${chapter.slug}:chapter:${keyPath}`,
        kind: 'etc-path',
        title: keyPath,
        subtitle: fallbackSubtitle,
        badge: '/etc soubor',
        searchText: buildSearchText([keyPath, fallbackSubtitle, chapter.summary]),
        target: {
          chapterSlug: chapter.slug,
          subtopicId: firstSubtopicId,
        },
      });
    }

    for (const defaultPort of chapter.defaultPorts) {
      if (seenChapterPorts.has(defaultPort)) {
        continue;
      }
      seenChapterPorts.add(defaultPort);
      const portSubtitle = `${chapter.title} — výchozí port`;
      entries.push({
        id: `port:${chapter.slug}:chapter:${defaultPort}`,
        kind: 'port',
        title: defaultPort,
        subtitle: portSubtitle,
        badge: 'Port',
        searchText: buildSearchText([
          defaultPort,
          portSubtitle,
          chapter.subtitle,
        ]),
        target: {
          chapterSlug: chapter.slug,
          subtopicId: firstSubtopicId,
          sectionAnchor: 'ops',
        },
      });
    }
  }

  return entries;
}

function scoreEntry(
  entry: SearchEntry,
  normalizedQuery: string,
  tokens: string[],
): number {
  const normTitle = normalizeCzech(entry.title);
  if (normTitle === normalizedQuery) {
    return 0;
  }
  if (normTitle.startsWith(normalizedQuery)) {
    return 1;
  }

  const titleWords = normTitle.split(/[\s/_.:-]+/).filter(Boolean);
  if (titleWords.some((word) => word.startsWith(normalizedQuery))) {
    return 2;
  }
  if (tokens.every((token) => normTitle.includes(token))) {
    return 3;
  }
  if (tokens.some((token) => titleWords.some((word) => word.startsWith(token)))) {
    return 4;
  }
  if (tokens.some((token) => normTitle.includes(token))) {
    return 5;
  }
  return 6;
}

export function filterSearchEntries(
  entries: SearchEntry[],
  query: string,
  kind?: SearchEntryKind | 'all',
): SearchEntry[] {
  const byKind =
    kind && kind !== 'all'
      ? entries.filter((entry) => entry.kind === kind)
      : entries;

  const normalizedQuery = normalizeCzech(query).trim();
  if (!normalizedQuery) {
    return byKind;
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const matched: Array<{ entry: SearchEntry; score: number; index: number }> =
    [];

  byKind.forEach((entry, index) => {
    if (tokens.every((token) => entry.searchText.includes(token))) {
      matched.push({
        entry,
        score: scoreEntry(entry, normalizedQuery, tokens),
        index,
      });
    }
  });

  matched.sort((a, b) => a.score - b.score || a.index - b.index);
  return matched.map((item) => item.entry);
}
