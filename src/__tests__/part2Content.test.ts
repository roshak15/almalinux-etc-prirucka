import { describe, expect, it } from 'vitest';
import { chapters } from '../data/chapters';
import { ch07 } from '../data/chapters/07-cockpit';
import { ch08 } from '../data/chapters/08-systemd';
import { ch09 } from '../data/chapters/09-users-permissions';
import { disksRaidLvmChapter } from '../data/chapters/10-disks-raid-lvm';
import { firewallSelinuxChapter } from '../data/chapters/11-firewall-selinux';
import { part2Chapters } from '../data/chapters/part2';
import type {
  Chapter,
  CommandItem,
  ConfigLineKind,
  El10Delta,
  ElVersionTag,
  LineBadge,
  OfficialLink,
  SearchEntryKind,
  SecurityImpact,
  SubTopic,
} from '../types/content';
import {
  buildPlainConfigText,
  extractTemplateTokens,
  interpolateTemplate,
  validateVariable,
} from '../utils/interpolate';
import { buildChapterHash, parseHash } from '../utils/router';
import { buildSearchIndex, filterSearchEntries } from '../utils/searchIndex';

const EXPECTED_PART2_METADATA = [
  { number: 7, id: 'ch-07', slug: 'cockpit' },
  { number: 8, id: 'ch-08', slug: 'systemd' },
  { number: 9, id: 'ch-09', slug: 'prava-uzivatele' },
  { number: 10, id: 'ch-10', slug: 'disky-raid-lvm' },
  { number: 11, id: 'ch-11', slug: 'firewall-selinux' },
] as const;

const VALID_SEARCH_KINDS: ReadonlyArray<SearchEntryKind> = [
  'chapter',
  'subtopic',
  'etc-path',
  'directive',
  'port',
  'selinux',
  'el10',
];

const VALID_SECURITY_IMPACTS = new Set<SecurityImpact>([
  'info',
  'warning',
  'critical',
]);
const VALID_LINE_KINDS = new Set<ConfigLineKind>([
  'directive',
  'comment',
  'section',
  'blank',
]);
const VALID_LINE_BADGES = new Set<LineBadge>([
  'selinux',
  'security',
  'el10',
  'critical',
]);
const VALID_EL_VERSIONS = new Set<ElVersionTag>(['el9', 'el10', 'both']);
const VALID_COMMAND_SEVERITIES = new Set<'normal' | 'warning' | 'verify'>([
  'normal',
  'warning',
  'verify',
]);
const VALID_EL10_IMPACTS = new Set<El10Delta['impact']>([
  'breaking',
  'enhancement',
  'security',
  'info',
]);
const VALID_LINK_SOURCES = new Set<OfficialLink['source']>([
  'AlmaLinux Wiki',
  'RHEL 9 Docs',
  'RHEL 10 Docs',
  'Upstream Docs',
  'Man Page',
]);

const AUTHORITATIVE_DOC_HOSTS = new Set([
  'wiki.almalinux.org',
  'almalinux.org',
  'docs.redhat.com',
  'docs.cockpit-project.org',
  'cockpit-project.org',
  'www.freedesktop.org',
  'firewalld.org',
]);

const BANNED_DEBIAN_UBUNTU_PATTERNS: ReadonlyArray<{
  name: string;
  regex: RegExp;
}> = [
  { name: '/etc/apache2', regex: /\/etc\/apache2/ },
  { name: '/etc/mdadm/mdadm.conf', regex: /\/etc\/mdadm\/mdadm\.conf/ },
  { name: 'update-initramfs', regex: /\bupdate-initramfs\b/ },
  { name: 'update-ca-certificates', regex: /\bupdate-ca-certificates\b/ },
  {
    name: '/usr/local/share/ca-certificates',
    regex: /\/usr\/local\/share\/ca-certificates\b/,
  },
  { name: 'ufw', regex: /\bufw\b/i },
  { name: 'apparmor', regex: /\bapparmor\b/i },
  { name: 'aa-status', regex: /\baa-status\b/ },
  { name: 'apt-get', regex: /\bapt-get\b/i },
  {
    name: 'apt subcommand',
    regex:
      /\bapt\s+(?:-[a-zA-Z0-9-]+(?:=\S+)?\s+)*(?:install|reinstall|update|upgrade|full-upgrade|dist-upgrade|remove|purge|autoremove)\b/i,
  },
  { name: 'apt-cache', regex: /\bapt-cache\b/i },
  { name: '/etc/apt', regex: /\/etc\/apt\b/ },
  { name: 'dpkg', regex: /\bdpkg\b/i },
  { name: 'www-data', regex: /\bwww-data\b/ },
  { name: 'sites-available', regex: /\bsites-available\b/ },
  { name: 'sites-enabled', regex: /\bsites-enabled\b/ },
  {
    name: 'Debian Apache/network helpers',
    regex: /\b(?:a2ensite|a2enmod|a2dissite|a2dismod|netplan)\b/,
  },
  { name: '/etc/network/interfaces', regex: /\/etc\/network\/interfaces\b/ },
  {
    name: 'Debian sudo group',
    regex:
      /(?:%sudo\b|sudo:x:|\b(?:useradd|usermod)\b[^\n;|&]*(?:-[a-zA-Z]*G\s*|--groups(?:=|\s+))[^\n;|&]*\bsudo\b|\bgpasswd\b[^\n;|&]*(?:-a\b|-M\b|--add\b|--members\b)[^\n;|&]*\bsudo\b|\badduser\b[^\n;|&]*\bsudo\b|\b(?:sudo\s+(?:group|skupin[aeyěu])|skupin[aeyěu]\s+sudo|group\s+sudo)\b)/i,
  },
];

const BANNED_BAD_URL_SUBSTRINGS = [
  'NginxSeriesA04.html',
  'certbot.eff.org/instructions?',
  'docs.redhat.com/fr/',
  'docs.redhat.com/ja/',
] as const;

const TEMPLATE_KEY_REGEX = /^[a-zA-Z0-9_-]+$/;
const ANY_BRACE_TOKEN_REGEX = /\{\{([^}]*)\}\}/g;
const MARKDOWN_BOLD_REGEX = /\*\*[^*\n]+\*\*/;
const MARKDOWN_LINK_REGEX = /\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)/;
const MODE_REGEX = /^[0-7]{4}$/;
const FIREWALLD_PORT_SPEC_REGEX =
  /^(?:\d+|\{\{[a-zA-Z0-9_-]+\}\})(?:-\d+)?\/(tcp|udp)$/;
const RESOLVED_FIREWALLD_PORT_REGEX = /^(\d+)(?:-(\d+))?\/(tcp|udp)$/;
const SELINUX_PORT_SPEC_REGEX = /^(?:\d+|\{\{[a-zA-Z0-9_-]+\}\})(?:-\d+)?$/;
const RESOLVED_SELINUX_PORT_REGEX = /^(\d+)(?:-(\d+))?$/;
const VALID_BOOLEAN_STATES = new Set<'on' | 'off'>(['on', 'off']);
const VALID_PORT_PROTOS = new Set<'tcp' | 'udp'>(['tcp', 'udp']);

const CRITICAL_FILE_MODE_RULES: ReadonlyArray<{
  label: string;
  matches: (filePath: string) => boolean;
  expectedMode: string;
}> = [
  {
    label: '/etc/shadow',
    matches: (filePath) => filePath === '/etc/shadow',
    expectedMode: '0000',
  },
  {
    label: '/etc/sudoers',
    matches: (filePath) => filePath === '/etc/sudoers',
    expectedMode: '0440',
  },
  {
    label: '/etc/sudoers.d/*',
    matches: (filePath) => filePath.startsWith('/etc/sudoers.d/'),
    expectedMode: '0440',
  },
  {
    label: '*.key (Cockpit TLS private key)',
    matches: (filePath) =>
      filePath === '/etc/cockpit/ws-certs.d/50-custom.key' ||
      filePath.endsWith('.key'),
    expectedMode: '0600',
  },
  {
    label: '/etc/firewalld/services/custom-app.xml',
    matches: (filePath) =>
      filePath === '/etc/firewalld/services/custom-app.xml',
    expectedMode: '0640',
  },
];

function assertValidPortNumber(portStr: string, context: string): void {
  const num = Number(portStr);
  expect(
    Number.isInteger(num) && num >= 1 && num <= 65535,
    `${context}: invalid port number "${portStr}"`,
  ).toBe(true);
}

function getSubtopicDefaults(subtopic: SubTopic): Record<string, string> {
  const defaults: Record<string, string> = {};
  for (const variable of subtopic.variables) {
    defaults[variable.key] = variable.defaultValue;
  }
  return defaults;
}

function getAllCommands(subtopic: SubTopic): CommandItem[] {
  const { dnfInstall, syntaxValidation, selinux, firewalld, serviceAndDiagnostics } =
    subtopic.operations;
  return [
    ...dnfInstall.commands,
    ...syntaxValidation,
    ...selinux.commands,
    ...(selinux.troubleshooting ?? []),
    ...firewalld.commands,
    ...serviceAndDiagnostics,
  ];
}

function getInterpolatedFields(
  subtopic: SubTopic,
): Array<{ field: string; value: string }> {
  const entries: Array<{ field: string; value: string }> = [];
  const { operations, scenarios, el10Notes } = subtopic;

  scenarios.forEach((sc) => {
    sc.lines.forEach((line, lineIdx) => {
      entries.push({
        field: `scenarios[${sc.id}].lines[${lineIdx}].code`,
        value: line.code,
      });
    });
    sc.parameters.forEach((param) => {
      if (param.recommendedValue !== undefined) {
        entries.push({
          field: `scenarios[${sc.id}].parameters[${param.id}].recommendedValue`,
          value: param.recommendedValue,
        });
      }
    });
  });

  if (operations.dnfInstall.notes !== undefined) {
    entries.push({
      field: 'operations.dnfInstall.notes',
      value: operations.dnfInstall.notes,
    });
  }

  const pushCommandGroup = (groupName: string, cmds: CommandItem[]) => {
    cmds.forEach((cmd, idx) => {
      entries.push({
        field: `${groupName}[${idx}].command`,
        value: cmd.command,
      });
      if (cmd.note !== undefined) {
        entries.push({
          field: `${groupName}[${idx}].note`,
          value: cmd.note,
        });
      }
    });
  };

  pushCommandGroup('operations.dnfInstall.commands', operations.dnfInstall.commands);
  pushCommandGroup('operations.syntaxValidation', operations.syntaxValidation);
  pushCommandGroup('operations.selinux.commands', operations.selinux.commands);
  pushCommandGroup(
    'operations.selinux.troubleshooting',
    operations.selinux.troubleshooting ?? [],
  );
  pushCommandGroup('operations.firewalld.commands', operations.firewalld.commands);
  pushCommandGroup(
    'operations.serviceAndDiagnostics',
    operations.serviceAndDiagnostics,
  );

  operations.etcFiles.forEach((etcFile, idx) => {
    entries.push({
      field: `operations.etcFiles[${idx}].path`,
      value: etcFile.path,
    });
    if (etcFile.selinuxContext !== undefined) {
      entries.push({
        field: `operations.etcFiles[${idx}].selinuxContext`,
        value: etcFile.selinuxContext,
      });
    }
    entries.push({
      field: `operations.etcFiles[${idx}].purpose`,
      value: etcFile.purpose,
    });
  });

  operations.selinux.contexts.forEach((ctx, idx) => {
    entries.push({
      field: `operations.selinux.contexts[${idx}].path`,
      value: ctx.path,
    });
    entries.push({
      field: `operations.selinux.contexts[${idx}].description`,
      value: ctx.description,
    });
  });

  operations.selinux.ports.forEach((sp, idx) => {
    entries.push({
      field: `operations.selinux.ports[${idx}].port`,
      value: sp.port,
    });
    if (sp.note !== undefined) {
      entries.push({
        field: `operations.selinux.ports[${idx}].note`,
        value: sp.note,
      });
    }
  });

  operations.firewalld.ports.forEach((portSpec, idx) => {
    entries.push({
      field: `operations.firewalld.ports[${idx}]`,
      value: portSpec,
    });
  });
  if (operations.firewalld.notApplicableReason !== undefined) {
    entries.push({
      field: 'operations.firewalld.notApplicableReason',
      value: operations.firewalld.notApplicableReason,
    });
  }

  el10Notes.forEach((delta, idx) => {
    entries.push({
      field: `el10Notes[${idx}].el9Behavior`,
      value: delta.el9Behavior,
    });
    entries.push({
      field: `el10Notes[${idx}].el10Behavior`,
      value: delta.el10Behavior,
    });
    if (delta.actionHint !== undefined) {
      entries.push({
        field: `el10Notes[${idx}].actionHint`,
        value: delta.actionHint,
      });
    }
  });

  return entries;
}

function getNonInterpolatedChapterFields(
  chapter: Chapter,
): Array<{ field: string; value: string }> {
  const entries: Array<{ field: string; value: string }> = [
    { field: `${chapter.id}.id`, value: chapter.id },
    { field: `${chapter.id}.slug`, value: chapter.slug },
    { field: `${chapter.id}.title`, value: chapter.title },
    { field: `${chapter.id}.subtitle`, value: chapter.subtitle },
    { field: `${chapter.id}.summary`, value: chapter.summary },
  ];
  chapter.keyPaths.forEach((keyPath, idx) => {
    entries.push({ field: `${chapter.id}.keyPaths[${idx}]`, value: keyPath });
  });
  chapter.defaultPorts.forEach((port, idx) => {
    entries.push({ field: `${chapter.id}.defaultPorts[${idx}]`, value: port });
  });
  return entries;
}

function getNonInterpolatedFields(
  subtopic: SubTopic,
): Array<{ field: string; value: string }> {
  const entries: Array<{ field: string; value: string }> = [
    { field: 'id', value: subtopic.id },
    { field: 'title', value: subtopic.title },
    { field: 'description', value: subtopic.description },
  ];

  subtopic.variables.forEach((variable, idx) => {
    entries.push(
      { field: `variables[${idx}].key`, value: variable.key },
      { field: `variables[${idx}].label`, value: variable.label },
      { field: `variables[${idx}].defaultValue`, value: variable.defaultValue },
    );
    if (variable.placeholder !== undefined) {
      entries.push({
        field: `variables[${idx}].placeholder`,
        value: variable.placeholder,
      });
    }
    if (variable.hint !== undefined) {
      entries.push({ field: `variables[${idx}].hint`, value: variable.hint });
    }
  });

  subtopic.scenarios.forEach((sc) => {
    entries.push(
      { field: `scenarios[${sc.id}].id`, value: sc.id },
      { field: `scenarios[${sc.id}].title`, value: sc.title },
      { field: `scenarios[${sc.id}].description`, value: sc.description },
      { field: `scenarios[${sc.id}].filePath`, value: sc.filePath },
      { field: `scenarios[${sc.id}].owner`, value: sc.owner },
      { field: `scenarios[${sc.id}].mode`, value: sc.mode },
    );
    if (sc.selinuxType !== undefined) {
      entries.push({
        field: `scenarios[${sc.id}].selinuxType`,
        value: sc.selinuxType,
      });
    }
    sc.parameters.forEach((param) => {
      entries.push(
        { field: `scenarios[${sc.id}].parameters[${param.id}].id`, value: param.id },
        {
          field: `scenarios[${sc.id}].parameters[${param.id}].name`,
          value: param.name,
        },
        {
          field: `scenarios[${sc.id}].parameters[${param.id}].syntax`,
          value: param.syntax,
        },
        {
          field: `scenarios[${sc.id}].parameters[${param.id}].summary`,
          value: param.summary,
        },
        {
          field: `scenarios[${sc.id}].parameters[${param.id}].explanation`,
          value: param.explanation,
        },
      );
      if (param.defaultValue !== undefined) {
        entries.push({
          field: `scenarios[${sc.id}].parameters[${param.id}].defaultValue`,
          value: param.defaultValue,
        });
      }
      if (param.category !== undefined) {
        entries.push({
          field: `scenarios[${sc.id}].parameters[${param.id}].category`,
          value: param.category,
        });
      }
      if (param.selinuxNote !== undefined) {
        entries.push({
          field: `scenarios[${sc.id}].parameters[${param.id}].selinuxNote`,
          value: param.selinuxNote,
        });
      }
      if (param.el10Note !== undefined) {
        entries.push({
          field: `scenarios[${sc.id}].parameters[${param.id}].el10Note`,
          value: param.el10Note,
        });
      }
      if (param.manRef !== undefined) {
        entries.push({
          field: `scenarios[${sc.id}].parameters[${param.id}].manRef`,
          value: param.manRef,
        });
      }
    });
  });

  getAllCommands(subtopic).forEach((cmd, idx) => {
    entries.push({ field: `commands[${idx}].label`, value: cmd.label });
  });

  subtopic.operations.dnfInstall.packagesEl9.forEach((pkg, idx) => {
    entries.push({ field: `dnfInstall.packagesEl9[${idx}]`, value: pkg });
  });
  (subtopic.operations.dnfInstall.packagesEl10 ?? []).forEach((pkg, idx) => {
    entries.push({ field: `dnfInstall.packagesEl10[${idx}]`, value: pkg });
  });

  subtopic.operations.etcFiles.forEach((etcFile, idx) => {
    entries.push(
      { field: `etcFiles[${idx}].owner`, value: etcFile.owner },
      { field: `etcFiles[${idx}].mode`, value: etcFile.mode },
    );
  });

  subtopic.operations.selinux.contexts.forEach((ctx, idx) => {
    entries.push({ field: `selinux.contexts[${idx}].type`, value: ctx.type });
  });
  subtopic.operations.selinux.booleans.forEach((boolSpec, idx) => {
    entries.push(
      { field: `selinux.booleans[${idx}].name`, value: boolSpec.name },
      { field: `selinux.booleans[${idx}].purpose`, value: boolSpec.purpose },
    );
  });
  subtopic.operations.selinux.ports.forEach((sp, idx) => {
    entries.push({ field: `selinux.ports[${idx}].type`, value: sp.type });
  });

  subtopic.operations.firewalld.services.forEach((svc, idx) => {
    entries.push({ field: `firewalld.services[${idx}]`, value: svc });
  });

  subtopic.el10Notes.forEach((delta, idx) => {
    entries.push({ field: `el10Notes[${idx}].title`, value: delta.title });
  });

  subtopic.officialLinks.forEach((link, idx) => {
    entries.push(
      { field: `officialLinks[${idx}].title`, value: link.title },
      { field: `officialLinks[${idx}].url`, value: link.url },
    );
  });

  return entries;
}

function getProseFields(
  chapter: Chapter,
): Array<{ field: string; value: string }> {
  const entries: Array<{ field: string; value: string }> = [
    { field: `${chapter.id}.title`, value: chapter.title },
    { field: `${chapter.id}.subtitle`, value: chapter.subtitle },
    { field: `${chapter.id}.summary`, value: chapter.summary },
  ];

  for (const st of chapter.subtopics) {
    entries.push(
      { field: `${st.id}.title`, value: st.title },
      { field: `${st.id}.description`, value: st.description },
    );
    st.variables.forEach((v) => {
      entries.push({ field: `${st.id}.variables[${v.key}].label`, value: v.label });
      if (v.hint !== undefined) {
        entries.push({ field: `${st.id}.variables[${v.key}].hint`, value: v.hint });
      }
    });
    for (const sc of st.scenarios) {
      entries.push(
        { field: `${st.id}/${sc.id}.title`, value: sc.title },
        { field: `${st.id}/${sc.id}.description`, value: sc.description },
      );
      for (const param of sc.parameters) {
        entries.push(
          { field: `${st.id}/${sc.id}/${param.id}.summary`, value: param.summary },
          {
            field: `${st.id}/${sc.id}/${param.id}.explanation`,
            value: param.explanation,
          },
        );
        if (param.selinuxNote !== undefined) {
          entries.push({
            field: `${st.id}/${sc.id}/${param.id}.selinuxNote`,
            value: param.selinuxNote,
          });
        }
        if (param.el10Note !== undefined) {
          entries.push({
            field: `${st.id}/${sc.id}/${param.id}.el10Note`,
            value: param.el10Note,
          });
        }
      }
    }
    if (st.operations.dnfInstall.notes !== undefined) {
      entries.push({
        field: `${st.id}.dnfInstall.notes`,
        value: st.operations.dnfInstall.notes,
      });
    }
    getAllCommands(st).forEach((cmd, idx) => {
      entries.push({ field: `${st.id}.commands[${idx}].label`, value: cmd.label });
      if (cmd.note !== undefined) {
        entries.push({ field: `${st.id}.commands[${idx}].note`, value: cmd.note });
      }
    });
    st.operations.etcFiles.forEach((f, idx) => {
      entries.push({ field: `${st.id}.etcFiles[${idx}].purpose`, value: f.purpose });
    });
    st.operations.selinux.contexts.forEach((c, idx) => {
      entries.push({
        field: `${st.id}.selinux.contexts[${idx}].description`,
        value: c.description,
      });
    });
    st.operations.selinux.booleans.forEach((b, idx) => {
      entries.push({
        field: `${st.id}.selinux.booleans[${idx}].purpose`,
        value: b.purpose,
      });
    });
    st.operations.selinux.ports.forEach((p, idx) => {
      if (p.note !== undefined) {
        entries.push({ field: `${st.id}.selinux.ports[${idx}].note`, value: p.note });
      }
    });
    if (st.operations.firewalld.notApplicableReason !== undefined) {
      entries.push({
        field: `${st.id}.firewalld.notApplicableReason`,
        value: st.operations.firewalld.notApplicableReason,
      });
    }
    st.el10Notes.forEach((d, idx) => {
      entries.push(
        { field: `${st.id}.el10Notes[${idx}].title`, value: d.title },
        { field: `${st.id}.el10Notes[${idx}].el9Behavior`, value: d.el9Behavior },
        { field: `${st.id}.el10Notes[${idx}].el10Behavior`, value: d.el10Behavior },
      );
      if (d.actionHint !== undefined) {
        entries.push({
          field: `${st.id}.el10Notes[${idx}].actionHint`,
          value: d.actionHint,
        });
      }
    });
    st.officialLinks.forEach((l, idx) => {
      entries.push({ field: `${st.id}.officialLinks[${idx}].title`, value: l.title });
    });
  }

  return entries;
}

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, out);
    }
  } else if (value !== null && typeof value === 'object') {
    for (const val of Object.values(value)) {
      collectStrings(val, out);
    }
  }
  return out;
}

function collectCodeAndCommands(chapter: Chapter): string[] {
  const items: string[] = [];
  for (const st of chapter.subtopics) {
    for (const sc of st.scenarios) {
      for (const line of sc.lines) {
        items.push(line.code);
      }
    }
    for (const cmd of getAllCommands(st)) {
      items.push(cmd.command);
    }
  }
  return items;
}

function collectRenderedConfigsAndCommands(chapter: Chapter): string {
  const parts: string[] = [];
  for (const st of chapter.subtopics) {
    const defaults = getSubtopicDefaults(st);
    for (const sc of st.scenarios) {
      parts.push(buildPlainConfigText(sc.lines, defaults));
    }
    for (const cmd of getAllCommands(st)) {
      parts.push(interpolateTemplate(cmd.command, defaults));
    }
  }
  return parts.join('\n');
}

describe('Part II registry & content integrity (Chapters 07–11)', () => {
  describe('1. Part II Registry & Metadata', () => {
    it('exports exactly 5 Part II chapters (numbers 7..11) with exact ids, slugs, and system category', () => {
      expect(part2Chapters).toHaveLength(5);
      expect(
        part2Chapters.map((ch) => ({
          number: ch.number,
          id: ch.id,
          slug: ch.slug,
        })),
      ).toEqual([...EXPECTED_PART2_METADATA]);

      for (const ch of part2Chapters) {
        expect(ch.category).toBe('system');
        expect(ch.title.trim().length).toBeGreaterThan(0);
        expect(ch.subtitle.trim().length).toBeGreaterThan(0);
        expect(ch.summary.trim().length).toBeGreaterThan(0);
        expect(ch.keyPaths.length).toBeGreaterThan(0);
        expect(Array.isArray(ch.defaultPorts)).toBe(true);
        expect(ch.subtopics.length).toBeGreaterThan(0);
      }
    });

    it('matches direct chapter module exports and chapters.slice(6) by exact reference', () => {
      const expectedRefs: Chapter[] = [
        ch07,
        ch08,
        ch09,
        disksRaidLvmChapter,
        firewallSelinuxChapter,
      ];
      expect(part2Chapters).toHaveLength(expectedRefs.length);
      expectedRefs.forEach((chapterRef, index) => {
        expect(part2Chapters[index]).toBe(chapterRef);
      });

      const slicePart2 = chapters.slice(6);
      expect(slicePart2).toHaveLength(part2Chapters.length);
      part2Chapters.forEach((chapterRef, index) => {
        expect(chapters[6 + index]).toBe(chapterRef);
      });
    });

    it('enforces unique subtopic IDs, scenario IDs, variable keys, and valid keyPaths', () => {
      const globalSubtopicIds = new Set<string>();

      for (const ch of part2Chapters) {
        const chapterSubtopicIds = new Set<string>();
        const chapterPaths = new Set<string>();

        for (const st of ch.subtopics) {
          expect(st.id.trim().length).toBeGreaterThan(0);
          expect(chapterSubtopicIds.has(st.id)).toBe(false);
          expect(globalSubtopicIds.has(st.id)).toBe(false);
          chapterSubtopicIds.add(st.id);
          globalSubtopicIds.add(st.id);

          const defaults = getSubtopicDefaults(st);
          const scenarioIds = new Set<string>();
          for (const sc of st.scenarios) {
            expect(sc.id.trim().length).toBeGreaterThan(0);
            expect(scenarioIds.has(sc.id)).toBe(false);
            scenarioIds.add(sc.id);
            chapterPaths.add(sc.filePath);
          }

          const varKeys = new Set<string>();
          for (const variable of st.variables) {
            expect(variable.key.trim().length).toBeGreaterThan(0);
            expect(varKeys.has(variable.key)).toBe(false);
            varKeys.add(variable.key);
          }

          for (const etcFile of st.operations.etcFiles) {
            chapterPaths.add(etcFile.path);
            chapterPaths.add(interpolateTemplate(etcFile.path, defaults));
          }
        }

        for (const keyPath of ch.keyPaths) {
          expect(
            chapterPaths.has(keyPath),
            `${ch.id} keyPath ${keyPath} must match at least one scenario.filePath or operations.etcFiles[].path`,
          ).toBe(true);
        }
      }
    });
  });

  describe('2. Schema, Referential & Template Integrity ({{varKey}} & validateVariable)', () => {
    for (const ch of part2Chapters) {
      describe(`${ch.id} (${ch.slug})`, () => {
        it('has non-empty scenarios, unique ParameterDoc IDs, resolves every ConfigLine.paramId, and has zero orphan parameters', () => {
          for (const st of ch.subtopics) {
            expect(st.title.trim().length).toBeGreaterThan(0);
            expect(st.description.trim().length).toBeGreaterThan(0);
            expect(
              st.scenarios.length,
              `${ch.id}/${st.id}: subtopic must have at least one scenario`,
            ).toBeGreaterThan(0);

            for (const sc of st.scenarios) {
              expect(sc.title.trim().length).toBeGreaterThan(0);
              expect(sc.description.trim().length).toBeGreaterThan(0);
              expect(sc.filePath.trim().length).toBeGreaterThan(0);
              expect(
                sc.lines.length,
                `${ch.id}/${st.id}/${sc.id}: scenario must have at least one line`,
              ).toBeGreaterThan(0);
              expect(
                sc.parameters.length,
                `${ch.id}/${st.id}/${sc.id}: scenario must have at least one parameter`,
              ).toBeGreaterThan(0);

              const paramIds = new Set<string>();
              for (const param of sc.parameters) {
                expect(param.id.trim().length).toBeGreaterThan(0);
                expect(
                  paramIds.has(param.id),
                  `${ch.id}/${st.id}/${sc.id}: duplicate param id ${param.id}`,
                ).toBe(false);
                paramIds.add(param.id);
              }

              const referencedIds = new Set<string>();
              for (const line of sc.lines) {
                if (line.paramId !== undefined) {
                  expect(line.paramId.trim().length).toBeGreaterThan(0);
                  expect(
                    paramIds.has(line.paramId),
                    `${ch.id}/${st.id}/${sc.id}: dangling paramId ${line.paramId}`,
                  ).toBe(true);
                  referencedIds.add(line.paramId);
                }
              }

              for (const paramId of paramIds) {
                expect(
                  referencedIds.has(paramId),
                  `${ch.id}/${st.id}/${sc.id}: orphan ParameterDoc ${paramId}`,
                ).toBe(true);
              }
            }
          }
        });

        it('validates all LabVariable defaultValues and uses every variable in interpolated fields', () => {
          for (const st of ch.subtopics) {
            const varKeys = new Set<string>();
            for (const variable of st.variables) {
              expect(TEMPLATE_KEY_REGEX.test(variable.key)).toBe(true);
              expect(variable.label.trim().length).toBeGreaterThan(0);
              if (variable.placeholder !== undefined) {
                expect(variable.placeholder.trim().length).toBeGreaterThan(0);
              }
              if (variable.hint !== undefined) {
                expect(variable.hint.trim().length).toBeGreaterThan(0);
              }
              const { pattern } = variable;
              if (pattern !== undefined) {
                expect(pattern.trim().length).toBeGreaterThan(0);
                expect(
                  () => new RegExp(pattern),
                  `${ch.id}/${st.id}: invalid regex pattern on variable ${variable.key}`,
                ).not.toThrow();
              }
              expect(
                validateVariable(variable, variable.defaultValue),
                `${ch.id}/${st.id}: variable ${variable.key} defaultValue "${variable.defaultValue}" failed validateVariable`,
              ).toBeNull();
              varKeys.add(variable.key);
            }

            const defaults = getSubtopicDefaults(st);
            const usedVarKeys = new Set<string>();
            const interpolatedFields = getInterpolatedFields(st);

            for (const { field, value } of interpolatedFields) {
              for (const token of extractTemplateTokens(value)) {
                expect(
                  varKeys.has(token),
                  `${ch.id}/${st.id}/${field}: undefined extractTemplateTokens key {{${token}}}`,
                ).toBe(true);
                usedVarKeys.add(token);
              }

              for (const match of value.matchAll(ANY_BRACE_TOKEN_REGEX)) {
                const rawKey = match[1] ?? '';
                expect(
                  TEMPLATE_KEY_REGEX.test(rawKey) && varKeys.has(rawKey),
                  `${ch.id}/${st.id}/${field}: invalid or undefined template token {{${rawKey}}}`,
                ).toBe(true);
                usedVarKeys.add(rawKey);
              }

              const resolved = interpolateTemplate(value, defaults);
              expect(
                resolved.includes('{{') || resolved.includes('}}'),
                `${ch.id}/${st.id}/${field}: unresolved braces after interpolation in "${resolved}"`,
              ).toBe(false);
            }

            for (const key of varKeys) {
              expect(
                usedVarKeys.has(key),
                `${ch.id}/${st.id}: unused LabVariable "${key}"`,
              ).toBe(true);
            }
          }
        });

        it('contains zero {{...}} template tokens in non-interpolated UI fields', () => {
          for (const { field, value } of getNonInterpolatedChapterFields(ch)) {
            const matches = [...value.matchAll(ANY_BRACE_TOKEN_REGEX)];
            expect(
              matches,
              `${field}: unexpected {{...}} in non-interpolated Chapter field`,
            ).toEqual([]);
            expect(
              value.includes('{{') || value.includes('}}'),
              `${field}: stray {{ or }} in non-interpolated Chapter field`,
            ).toBe(false);
          }

          for (const st of ch.subtopics) {
            for (const { field, value } of getNonInterpolatedFields(st)) {
              const matches = [...value.matchAll(ANY_BRACE_TOKEN_REGEX)];
              expect(
                matches,
                `${ch.id}/${st.id}/${field}: unexpected {{...}} in non-interpolated field`,
              ).toEqual([]);
              expect(
                value.includes('{{') || value.includes('}}'),
                `${ch.id}/${st.id}/${field}: stray {{ or }} in non-interpolated field`,
              ).toBe(false);
            }
          }
        });
      });
    }
  });

  describe('3. UI Rendering Hygiene & Operational Completeness', () => {
    for (const ch of part2Chapters) {
      describe(`${ch.id} (${ch.slug})`, () => {
        it('ensures complete ParameterDoc fields and valid scenario/etcFile owner & mode formatting', () => {
          for (const st of ch.subtopics) {
            for (const sc of st.scenarios) {
              expect(sc.owner.trim().length).toBeGreaterThan(0);
              expect(sc.owner).not.toContain(':');
              expect(MODE_REGEX.test(sc.mode)).toBe(true);
              if (sc.selinuxType !== undefined) {
                expect(sc.selinuxType.trim().length).toBeGreaterThan(0);
              }
              if (sc.elVersion !== undefined) {
                expect(VALID_EL_VERSIONS.has(sc.elVersion)).toBe(true);
              }

              for (const rule of CRITICAL_FILE_MODE_RULES) {
                if (rule.matches(sc.filePath)) {
                  expect(
                    sc.mode,
                    `${ch.id}/${st.id}/${sc.id}: expected mode ${rule.expectedMode} for ${rule.label}`,
                  ).toBe(rule.expectedMode);
                }
              }

              for (const line of sc.lines) {
                if (line.kind !== undefined) {
                  expect(VALID_LINE_KINDS.has(line.kind)).toBe(true);
                }
                if (line.kind !== 'blank') {
                  expect(line.code.trim().length).toBeGreaterThan(0);
                }
                if (line.badge !== undefined) {
                  expect(VALID_LINE_BADGES.has(line.badge)).toBe(true);
                }
              }

              for (const param of sc.parameters) {
                expect(param.name.trim().length).toBeGreaterThan(0);
                expect(param.syntax.trim().length).toBeGreaterThan(0);
                expect(param.summary.trim().length).toBeGreaterThan(0);
                expect(param.explanation.trim().length).toBeGreaterThan(0);
                expect(
                  (param.recommendedValue ?? '').trim().length,
                  `${ch.id}/${st.id}/${sc.id}/${param.id}: recommendedValue must be non-empty`,
                ).toBeGreaterThan(0);
                if (param.defaultValue !== undefined) {
                  expect(param.defaultValue.trim().length).toBeGreaterThan(0);
                }
                if (param.category !== undefined) {
                  expect(param.category.trim().length).toBeGreaterThan(0);
                }
                if (param.selinuxNote !== undefined) {
                  expect(param.selinuxNote.trim().length).toBeGreaterThan(0);
                }
                if (param.el10Note !== undefined) {
                  expect(param.el10Note.trim().length).toBeGreaterThan(0);
                }
                if (param.manRef !== undefined) {
                  expect(param.manRef.trim().length).toBeGreaterThan(0);
                }
                if (param.securityImpact !== undefined) {
                  expect(VALID_SECURITY_IMPACTS.has(param.securityImpact)).toBe(
                    true,
                  );
                }
              }
            }

            for (const etcFile of st.operations.etcFiles) {
              expect(etcFile.path.trim().length).toBeGreaterThan(0);
              expect(etcFile.owner.trim().length).toBeGreaterThan(0);
              expect(etcFile.owner).not.toContain(':');
              expect(MODE_REGEX.test(etcFile.mode)).toBe(true);
              if (etcFile.selinuxContext !== undefined) {
                expect(etcFile.selinuxContext.trim().length).toBeGreaterThan(0);
              }
              expect(etcFile.purpose.trim().length).toBeGreaterThan(0);

              for (const rule of CRITICAL_FILE_MODE_RULES) {
                if (rule.matches(etcFile.path)) {
                  expect(
                    etcFile.mode,
                    `${ch.id}/${st.id}/etcFiles/${etcFile.path}: expected mode ${rule.expectedMode} for ${rule.label}`,
                  ).toBe(rule.expectedMode);
                }
              }
            }
          }
        });

        it('has zero Markdown backticks, bold markers, or inline Markdown links in prose and commands', () => {
          for (const { field, value } of getProseFields(ch)) {
            expect(value, `${field} contains Markdown backtick`).not.toContain('`');
            expect(
              MARKDOWN_BOLD_REGEX.test(value),
              `${field} contains Markdown **bold**`,
            ).toBe(false);
            expect(
              MARKDOWN_LINK_REGEX.test(value),
              `${field} contains Markdown [label](url) link`,
            ).toBe(false);
          }

          for (const str of collectStrings(ch)) {
            expect(str).not.toContain('`');
            expect(
              MARKDOWN_BOLD_REGEX.test(str),
              `${ch.id}: string contains Markdown **bold**: "${str}"`,
            ).toBe(false);
            expect(
              MARKDOWN_LINK_REGEX.test(str),
              `${ch.id}: string contains Markdown [label](url) link: "${str}"`,
            ).toBe(false);
          }
        });

        it('has complete operational blocks, consistent firewalld specs, EL10 deltas, and verified officialLinks', () => {
          for (const st of ch.subtopics) {
            const defaults = getSubtopicDefaults(st);
            const { operations, el10Notes, officialLinks } = st;

            expect(operations.dnfInstall.packagesEl9.length).toBeGreaterThan(0);
            for (const pkg of operations.dnfInstall.packagesEl9) {
              expect(pkg.trim().length).toBeGreaterThan(0);
            }
            if (operations.dnfInstall.packagesEl10 !== undefined) {
              expect(operations.dnfInstall.packagesEl10.length).toBeGreaterThan(
                0,
              );
              for (const pkg of operations.dnfInstall.packagesEl10) {
                expect(pkg.trim().length).toBeGreaterThan(0);
              }
            }
            if (operations.dnfInstall.notes !== undefined) {
              expect(operations.dnfInstall.notes.trim().length).toBeGreaterThan(
                0,
              );
            }
            expect(operations.dnfInstall.commands.length).toBeGreaterThan(0);
            expect(operations.etcFiles.length).toBeGreaterThan(0);
            expect(operations.syntaxValidation.length).toBeGreaterThan(0);
            expect(operations.selinux.contexts.length).toBeGreaterThan(0);
            expect(operations.selinux.commands.length).toBeGreaterThan(0);
            expect(
              (operations.selinux.troubleshooting ?? []).length,
            ).toBeGreaterThan(0);
            expect(operations.serviceAndDiagnostics.length).toBeGreaterThan(0);

            for (const ctx of operations.selinux.contexts) {
              expect(ctx.path.trim().length).toBeGreaterThan(0);
              expect(ctx.type.trim().length).toBeGreaterThan(0);
              expect(ctx.description.trim().length).toBeGreaterThan(0);
            }

            for (const boolSpec of operations.selinux.booleans) {
              expect(boolSpec.name.trim().length).toBeGreaterThan(0);
              expect(boolSpec.purpose.trim().length).toBeGreaterThan(0);
              expect(VALID_BOOLEAN_STATES.has(boolSpec.defaultState)).toBe(
                true,
              );
              expect(VALID_BOOLEAN_STATES.has(boolSpec.recommendedState)).toBe(
                true,
              );
            }

            for (const sp of operations.selinux.ports) {
              expect(sp.type.trim().length).toBeGreaterThan(0);
              expect(VALID_PORT_PROTOS.has(sp.proto)).toBe(true);
              expect(sp.port.trim().length).toBeGreaterThan(0);
              expect(
                SELINUX_PORT_SPEC_REGEX.test(sp.port),
                `${ch.id}/${st.id}: invalid selinux port spec "${sp.port}"`,
              ).toBe(true);
              const resolvedSePort = interpolateTemplate(sp.port, defaults);
              const seMatch = RESOLVED_SELINUX_PORT_REGEX.exec(resolvedSePort);
              expect(
                seMatch,
                `${ch.id}/${st.id}: resolved selinux port "${resolvedSePort}" invalid`,
              ).not.toBeNull();
              if (seMatch) {
                assertValidPortNumber(
                  seMatch[1] ?? '',
                  `${ch.id}/${st.id}/selinux.ports`,
                );
                if (seMatch[2] !== undefined) {
                  assertValidPortNumber(
                    seMatch[2],
                    `${ch.id}/${st.id}/selinux.ports`,
                  );
                }
              }
              if (sp.note !== undefined) {
                expect(sp.note.trim().length).toBeGreaterThan(0);
              }
            }

            for (const cmd of getAllCommands(st)) {
              expect(cmd.label.trim().length).toBeGreaterThan(0);
              expect(cmd.command.trim().length).toBeGreaterThan(0);
              if (cmd.note !== undefined) {
                expect(cmd.note.trim().length).toBeGreaterThan(0);
              }
              if (cmd.elVersion !== undefined) {
                expect(VALID_EL_VERSIONS.has(cmd.elVersion)).toBe(true);
              }
              if (cmd.severity !== undefined) {
                expect(VALID_COMMAND_SEVERITIES.has(cmd.severity)).toBe(true);
              }
            }

            if (operations.firewalld.applicable) {
              expect(operations.firewalld.commands.length).toBeGreaterThan(0);
              expect(
                operations.firewalld.services.length +
                  operations.firewalld.ports.length,
              ).toBeGreaterThan(0);
              for (const fwPort of operations.firewalld.ports) {
                expect(
                  FIREWALLD_PORT_SPEC_REGEX.test(fwPort),
                  `${ch.id}/${st.id}: invalid firewalld port format "${fwPort}"`,
                ).toBe(true);
                const resolvedFwPort = interpolateTemplate(fwPort, defaults);
                const fwMatch =
                  RESOLVED_FIREWALLD_PORT_REGEX.exec(resolvedFwPort);
                expect(
                  fwMatch,
                  `${ch.id}/${st.id}: resolved firewalld port "${resolvedFwPort}" invalid`,
                ).not.toBeNull();
                if (fwMatch) {
                  assertValidPortNumber(
                    fwMatch[1] ?? '',
                    `${ch.id}/${st.id}/firewalld.ports`,
                  );
                  if (fwMatch[2] !== undefined) {
                    assertValidPortNumber(
                      fwMatch[2],
                      `${ch.id}/${st.id}/firewalld.ports`,
                    );
                  }
                }
              }

              if (operations.selinux.ports.length > 0) {
                const fwRawPorts = new Set(operations.firewalld.ports);
                const fwResolvedPorts = new Set(
                  operations.firewalld.ports.map((p) =>
                    interpolateTemplate(p, defaults),
                  ),
                );
                for (const sp of operations.selinux.ports) {
                  const rawSpec = `${sp.port}/${sp.proto}`;
                  const resolvedSpec = `${interpolateTemplate(sp.port, defaults)}/${sp.proto}`;
                  expect(
                    fwRawPorts.has(rawSpec),
                    `${ch.id}/${st.id}: selinux port ${rawSpec} missing in firewalld.ports`,
                  ).toBe(true);
                  expect(
                    fwResolvedPorts.has(resolvedSpec),
                    `${ch.id}/${st.id}: resolved selinux port ${resolvedSpec} missing in firewalld.ports`,
                  ).toBe(true);
                }
              }
            } else {
              expect(
                (operations.firewalld.notApplicableReason ?? '').trim().length,
              ).toBeGreaterThan(0);
              expect(operations.firewalld.services).toEqual([]);
              expect(operations.firewalld.ports).toEqual([]);
              expect(operations.firewalld.commands).toEqual([]);
            }

            expect(el10Notes.length).toBeGreaterThan(0);
            for (const delta of el10Notes) {
              expect(delta.title.trim().length).toBeGreaterThan(0);
              expect(delta.el9Behavior.trim().length).toBeGreaterThan(0);
              expect(delta.el10Behavior.trim().length).toBeGreaterThan(0);
              if (delta.actionHint !== undefined) {
                expect(delta.actionHint.trim().length).toBeGreaterThan(0);
              }
              expect(VALID_EL10_IMPACTS.has(delta.impact)).toBe(true);
            }

            expect(officialLinks.length).toBeGreaterThan(0);
            for (const link of officialLinks) {
              expect(link.title.trim().length).toBeGreaterThan(0);
              expect(link.url.trim().length).toBeGreaterThan(0);
              expect(VALID_LINK_SOURCES.has(link.source)).toBe(true);
              expect(link.url.startsWith('https://')).toBe(true);

              const parsedUrl = new URL(link.url);
              expect(
                AUTHORITATIVE_DOC_HOSTS.has(parsedUrl.hostname),
                `${ch.id}/${st.id}: unexpected doc host ${parsedUrl.hostname}`,
              ).toBe(true);

              for (const badSubstr of BANNED_BAD_URL_SUBSTRINGS) {
                expect(link.url).not.toContain(badSubstr);
              }
            }
          }
        });
      });
    }

    it('enforces presence and exact modes of critical AlmaLinux security files across scenarios and etcFiles', () => {
      const scenarioPaths = part2Chapters
        .flatMap((ch) => ch.subtopics)
        .flatMap((st) => st.scenarios);
      const etcFileSpecs = part2Chapters
        .flatMap((ch) => ch.subtopics)
        .flatMap((st) => st.operations.etcFiles);

      for (const rule of CRITICAL_FILE_MODE_RULES) {
        const matchedScenarios = scenarioPaths.filter((sc) =>
          rule.matches(sc.filePath),
        );
        expect(
          matchedScenarios.length,
          `Missing scenario for critical file rule: ${rule.label}`,
        ).toBeGreaterThan(0);
        for (const sc of matchedScenarios) {
          expect(sc.mode).toBe(rule.expectedMode);
        }

        const matchedEtcFiles = etcFileSpecs.filter((f) =>
          rule.matches(f.path),
        );
        expect(
          matchedEtcFiles.length,
          `Missing etcFiles entry for critical file rule: ${rule.label}`,
        ).toBeGreaterThan(0);
        for (const etcFile of matchedEtcFiles) {
          expect(etcFile.mode).toBe(rule.expectedMode);
        }
      }
    });
  });

  describe('4. Search Index & Router Round-Trips', () => {
    it('builds unique Part II search entries covering all 7 kinds, resolving every target, and containing zero brace leaks', () => {
      const part2Entries = buildSearchIndex(part2Chapters);
      const uniqueIds = new Set(part2Entries.map((entry) => entry.id));
      expect(uniqueIds.size).toBe(part2Entries.length);

      const observedKinds = new Set(part2Entries.map((entry) => entry.kind));
      for (const kind of VALID_SEARCH_KINDS) {
        expect(observedKinds.has(kind)).toBe(true);
      }

      const chapterBySlug = new Map(part2Chapters.map((ch) => [ch.slug, ch]));
      for (const entry of part2Entries) {
        expect(
          entry.id.includes('{{') || entry.id.includes('}}'),
          `SearchEntry ${entry.id}: unresolved braces in id`,
        ).toBe(false);
        expect(
          entry.title.includes('{{') || entry.title.includes('}}'),
          `SearchEntry ${entry.id}: unresolved braces in title "${entry.title}"`,
        ).toBe(false);
        expect(
          entry.subtitle.includes('{{') || entry.subtitle.includes('}}'),
          `SearchEntry ${entry.id}: unresolved braces in subtitle "${entry.subtitle}"`,
        ).toBe(false);
        expect(
          entry.badge.includes('{{') || entry.badge.includes('}}'),
          `SearchEntry ${entry.id}: unresolved braces in badge "${entry.badge}"`,
        ).toBe(false);
        expect(
          entry.searchText.includes('{{') || entry.searchText.includes('}}'),
          `SearchEntry ${entry.id}: unresolved braces in searchText`,
        ).toBe(false);

        const chapter = chapterBySlug.get(entry.target.chapterSlug);
        expect(chapter, `Missing chapter ${entry.target.chapterSlug}`).toBeDefined();
        if (!chapter) continue;

        const subtopic = chapter.subtopics.find(
          (st) => st.id === entry.target.subtopicId,
        );
        expect(
          subtopic,
          `Missing subtopic ${entry.target.chapterSlug}/${entry.target.subtopicId}`,
        ).toBeDefined();
        if (!subtopic) continue;

        if (entry.target.scenarioId !== undefined) {
          const scenario = subtopic.scenarios.find(
            (sc) => sc.id === entry.target.scenarioId,
          );
          expect(
            scenario,
            `Missing scenario ${entry.target.scenarioId}`,
          ).toBeDefined();

          if (entry.target.paramId !== undefined && scenario) {
            const param = scenario.parameters.find(
              (p) => p.id === entry.target.paramId,
            );
            expect(param, `Missing param ${entry.target.paramId}`).toBeDefined();
          }
        }
      }
    });

    it('builds globally unique search entry IDs across all 11 chapters', () => {
      const allEntries = buildSearchIndex(chapters);
      const uniqueIds = new Set(allEntries.map((entry) => entry.id));
      expect(uniqueIds.size).toBe(allEntries.length);
    });

    it('returns expected Part II results for representative search queries', () => {
      const part2Entries = buildSearchIndex(part2Chapters);
      const queryCases: Array<{ query: string; expectedSlug: string }> = [
        { query: 'cockpit', expectedSlug: 'cockpit' },
        { query: 'websm_port_t', expectedSlug: 'cockpit' },
        { query: 'AllowMultiHost', expectedSlug: 'cockpit' },
        { query: 'systemd-analyze', expectedSlug: 'systemd' },
        { query: 'Storage=persistent', expectedSlug: 'systemd' },
        { query: 'yescrypt', expectedSlug: 'prava-uzivatele' },
        { query: 'system.devices', expectedSlug: 'disky-raid-lvm' },
        { query: 'dracut', expectedSlug: 'disky-raid-lvm' },
        { query: 'nftables', expectedSlug: 'firewall-selinux' },
        { query: 'grubby', expectedSlug: 'firewall-selinux' },
      ];

      for (const { query, expectedSlug } of queryCases) {
        const hits = filterSearchEntries(part2Entries, query);
        expect(hits.length, `No search hits for "${query}"`).toBeGreaterThan(0);
        expect(
          hits.some((entry) => entry.target.chapterSlug === expectedSlug),
          `Query "${query}" did not hit chapter ${expectedSlug}`,
        ).toBe(true);
      }
    });

    it('round-trips all 16 Part II subtopic hashes and chapter-only hash fallbacks', () => {
      const totalSubtopics = part2Chapters.reduce(
        (sum, ch) => sum + ch.subtopics.length,
        0,
      );
      expect(totalSubtopics).toBe(16);

      for (const ch of part2Chapters) {
        for (const st of ch.subtopics) {
          const hash = buildChapterHash(ch.slug, st.id);
          const parsed = parseHash(hash, chapters);
          expect(parsed?.chapter.slug).toBe(ch.slug);
          expect(parsed?.subtopic.id).toBe(st.id);
        }

        const chapterOnly = parseHash(`#kapitola/${ch.slug}`, chapters);
        expect(chapterOnly?.chapter.slug).toBe(ch.slug);
        expect(chapterOnly?.subtopic.id).toBe(ch.subtopics[0]?.id);
      }
    });
  });

  describe('5. AlmaLinux 9 & 10 Authenticity & Anti-Leak Guardrails', () => {
    it('contains zero Debian/Ubuntu leaks, zero DNF5 claims, and zero run0 claims across Part II', () => {
      for (const ch of part2Chapters) {
        const fullText = collectStrings(ch).join('\n');
        for (const { name, regex } of BANNED_DEBIAN_UBUNTU_PATTERNS) {
          expect(regex.test(fullText), `${ch.id} leaked ${name}`).toBe(false);
        }
        expect(/\bdnf[\s-]*5\b/i.test(fullText), `${ch.id} mentioned dnf5`).toBe(
          false,
        );
        expect(/\brun0\b/i.test(fullText), `${ch.id} mentioned run0`).toBe(false);
      }
    });

    it('enforces Chapter 07 (Cockpit) AlmaLinux 9/10 guardrails', () => {
      const fullText = collectStrings(ch07).join('\n');
      const codeAndCommands = collectCodeAndCommands(ch07).join('\n');
      const renderedConfigsAndCommands = collectRenderedConfigsAndCommands(ch07);

      expect(fullText).toContain('/usr/libexec/cockpit-certificate-ensure');
      expect(renderedConfigsAndCommands).toMatch(/AllowMultiHost\s*=\s*yes/);
      expect(fullText).toContain('/etc/cockpit/disallowed-users');
      expect(fullText).toContain('root');
      expect(renderedConfigsAndCommands).toMatch(/UrlRoot\s*=\s*\/webconsole/);
      expect(renderedConfigsAndCommands).toMatch(
        /Shell\s*=\s*\/shell\/index\.html/,
      );
      expect(fullText).toContain('cockpit-system');
      expect(fullText).toMatch(/Provides/i);
      expect(fullText).toContain('cockpit-networkmanager');
      expect(fullText).toContain('cockpit-selinux');
      expect(fullText).toContain('websm_port_t');
      expect(fullText).toContain('9091');
      expect(fullText).toContain('443');
      expect(fullText).toContain('8443');
      expect(codeAndCommands).toMatch(
        /semanage\s+port\s+-m\s+-t\s+websm_port_t\s+-p\s+tcp\s+(?:443|8443)\b/,
      );

      const listenScenario = ch07.subtopics
        .flatMap((st) => st.scenarios)
        .find((sc) => sc.filePath.endsWith('cockpit.socket.d/listen.conf'));
      expect(listenScenario).toBeDefined();
      if (listenScenario) {
        const resetIdx = listenScenario.lines.findIndex(
          (line) =>
            line.kind === 'directive' && line.code.trim() === 'ListenStream=',
        );
        const valueIdx = listenScenario.lines.findIndex(
          (line) =>
            line.kind === 'directive' &&
            /^ListenStream=\S+/.test(line.code.trim()),
        );
        expect(resetIdx).toBeGreaterThanOrEqual(0);
        expect(valueIdx).toBeGreaterThan(resetIdx);
        const resetAfterValue = listenScenario.lines.some(
          (line, idx) =>
            idx > valueIdx &&
            line.kind === 'directive' &&
            line.code.trim() === 'ListenStream=',
        );
        expect(resetAfterValue).toBe(false);
      }

      expect(codeAndCommands).not.toMatch(/\bremotectl\b/);

      for (const st of ch07.subtopics) {
        const pkgs = [
          ...st.operations.dnfInstall.packagesEl9,
          ...(st.operations.dnfInstall.packagesEl10 ?? []),
        ];
        expect(pkgs).not.toContain('cockpit-networkmanager');
        expect(pkgs).not.toContain('cockpit-selinux');
        for (const cmd of getAllCommands(st)) {
          if (/\bdnf\b[^\n;|&]*\binstall\b/.test(cmd.command)) {
            expect(cmd.command).not.toContain('cockpit-networkmanager');
            expect(cmd.command).not.toContain('cockpit-selinux');
          }
        }
      }
    });

    it('enforces Chapter 08 (systemd) AlmaLinux 9/10 guardrails', () => {
      const fullText = collectStrings(ch08).join('\n');

      expect(fullText).toContain('systemd 252');
      expect(fullText).toContain('systemd 257');
      expect(fullText).toMatch(/cgroups?\s*v1/i);
      expect(fullText).toContain('Storage=auto');
      expect(fullText).toContain('Storage=persistent');
      expect(fullText).toContain('EnvironmentFile=-');
      expect(fullText).toContain('ProtectSystem=strict');
      expect(fullText).toContain('PrivateTmp=yes');
      expect(fullText).toContain('NoNewPrivileges=yes');
      expect(fullText).toContain('httpd.service');
      expect(fullText).toContain('ProtectHome=read-only');

      const dropinScenario = ch08.subtopics
        .flatMap((st) => st.scenarios)
        .find((sc) => sc.filePath.endsWith('override.conf'));
      expect(dropinScenario).toBeDefined();
      if (dropinScenario) {
        const resetIdx = dropinScenario.lines.findIndex(
          (line) =>
            line.kind === 'directive' && line.code.trim() === 'ExecStart=',
        );
        const valueIdx = dropinScenario.lines.findIndex(
          (line) =>
            line.kind === 'directive' &&
            /^ExecStart=\S+/.test(line.code.trim()),
        );
        expect(resetIdx).toBeGreaterThanOrEqual(0);
        expect(valueIdx).toBeGreaterThan(resetIdx);
        const resetAfterValue = dropinScenario.lines.some(
          (line, idx) =>
            idx > valueIdx &&
            line.kind === 'directive' &&
            line.code.trim() === 'ExecStart=',
        );
        expect(resetAfterValue).toBe(false);
      }
    });

    it('enforces Chapter 09 (Práva a uživatelé) AlmaLinux 9/10 guardrails', () => {
      const fullText = collectStrings(ch09).join('\n');
      const codeAndCommands = collectCodeAndCommands(ch09).join('\n');

      const loginDefsScenario = ch09.subtopics
        .flatMap((st) => st.scenarios)
        .find((sc) => sc.filePath === '/etc/login.defs');
      expect(loginDefsScenario).toBeDefined();
      const loginDefsActiveLines = (loginDefsScenario?.lines ?? [])
        .filter((line) => line.kind === 'directive')
        .map((line) => line.code)
        .join('\n');
      expect(loginDefsActiveLines).toMatch(/ENCRYPT_METHOD\s+SHA512\b/);
      expect(loginDefsActiveLines).not.toMatch(/ENCRYPT_METHOD\s+YESCRYPT\b/);

      const shadowScenario = ch09.subtopics
        .flatMap((st) => st.scenarios)
        .find((sc) => sc.filePath === '/etc/shadow');
      expect(shadowScenario).toBeDefined();
      const shadowActiveLines = (shadowScenario?.lines ?? [])
        .filter((line) => line.kind === 'directive')
        .map((line) => line.code)
        .join('\n');
      expect(shadowActiveLines).toContain('$6$');
      expect(shadowActiveLines).toContain('$y$');
      expect(shadowActiveLines).toContain('!!');

      expect(fullText).toMatch(/ENCRYPT_METHOD\s+YESCRYPT\b/);

      const ch09Deltas = ch09.subtopics.flatMap((st) => st.el10Notes);
      const hashingDelta = ch09Deltas.find(
        (d) => /SHA-512/i.test(d.title) && /YESCRYPT/i.test(d.title),
      );
      expect(hashingDelta).toBeDefined();
      if (hashingDelta) {
        expect(hashingDelta.el9Behavior).toContain('SHA-512');
        expect(hashingDelta.el9Behavior).toContain('$6$');
        expect(hashingDelta.el9Behavior).toContain('!!');
        expect(hashingDelta.el9Behavior).not.toContain('YESCRYPT');
        expect(hashingDelta.el9Behavior).not.toContain('$y$');

        expect(hashingDelta.el10Behavior).toContain('YESCRYPT');
        expect(hashingDelta.el10Behavior).toContain('$y$');
        expect(hashingDelta.el10Behavior).toContain('!');
        expect(hashingDelta.el10Behavior).not.toContain('!!');
        expect(hashingDelta.el10Behavior).not.toContain('SHA-512');
        expect(hashingDelta.el10Behavior).not.toContain('$6$');
      }

      const loginDefsDelta = ch09Deltas.find((d) =>
        /ENCRYPT_METHOD/i.test(d.title),
      );
      expect(loginDefsDelta).toBeDefined();
      if (loginDefsDelta) {
        expect(loginDefsDelta.el9Behavior).toMatch(/ENCRYPT_METHOD\s+SHA512/);
        expect(loginDefsDelta.el9Behavior).not.toContain('YESCRYPT');
        expect(loginDefsDelta.el10Behavior).toMatch(/ENCRYPT_METHOD\s+YESCRYPT/);
        expect(loginDefsDelta.el10Behavior).not.toMatch(/SHA512|SHA-512/);
      }

      const authselectDelta = ch09Deltas.find((d) =>
        /authselect/i.test(d.title) && /\blocal\b/.test(d.title),
      );
      expect(authselectDelta).toBeDefined();
      if (authselectDelta) {
        expect(authselectDelta.el9Behavior).toMatch(/\bsssd\b/);
        expect(authselectDelta.el9Behavior).not.toMatch(/\blocal\b/);
        expect(authselectDelta.el10Behavior).toMatch(/\bauthselect\b/);
        expect(authselectDelta.el10Behavior).toMatch(/\blocal\b/);
      }

      expect(fullText).toContain('wheel');
      expect(fullText).toMatch(/HOME_MODE\s+0700/);
      expect(fullText).toMatch(/UMASK\s+022/);
      expect(fullText).toContain('/etc/sudoers.d/');
      expect(fullText).toContain('0440');
      expect(fullText).toContain('visudo -cf');
      expect(fullText).toMatch(/ACL\s+mask|mask/i);

      const umaskScenario = ch09.subtopics
        .flatMap((st) => st.scenarios)
        .find((sc) => sc.filePath === '/etc/profile.d/99-team-umask.sh');
      expect(umaskScenario).toBeDefined();
      const umaskLines = (umaskScenario?.lines ?? [])
        .map((line) => line.code)
        .join('\n');
      expect(umaskLines).toContain('grep -Fx --');
      expect(codeAndCommands).toContain('grep -Fx --');
      expect(codeAndCommands).not.toMatch(
        /\bgrep\b[^\n;|&]*(?:\s-[a-zA-Z]*w[a-zA-Z]*\b|--word-regexp\b)/,
      );
    });

    it('enforces Chapter 10 (Disky, RAID a LVM) AlmaLinux 9/10 guardrails', () => {
      const fullText = collectStrings(disksRaidLvmChapter).join('\n');

      expect(fullText).toContain('/etc/mdadm.conf');
      expect(fullText).toContain('dracut -f');
      expect(fullText).toMatch(/use_devicesfile\s*=\s*1/);
      expect(fullText).toContain('/etc/lvm/devices/system.devices');
      expect(fullText).toContain('lvmdevices');
      expect(fullText).toContain('vgimportdevices');
      expect(fullText).toContain('lvextend -r');
      expect(fullText).toContain('findmnt --verify');
      expect(fullText).toContain('nofail');
      expect(fullText).toContain('x-systemd.automount');
      expect(fullText).toContain('300 MB');
      expect(fullText).toContain('XFS V4');
      expect(fullText).toContain('xfs_growfs');
      expect(fullText).toContain('XFS nelze zmenšit');
      expect(fullText).not.toMatch(/\bXFS\s+(?:lze|je\s+možné)\s+zmenšit\b/i);
    });

    it('enforces Chapter 11 (Firewall a SELinux) AlmaLinux 9/10 guardrails', () => {
      const fullText = collectStrings(firewallSelinuxChapter).join('\n');

      expect(fullText).toContain('FirewallBackend=nftables');
      expect(fullText).toContain('AllowZoneDrifting');
      expect(fullText).toContain('iptables');
      expect(fullText).toContain('ip6tables');
      expect(fullText).toContain('ipset');
      expect(fullText).toContain('grubby --update-kernel ALL --args selinux=0');
      expect(fullText).toContain('SELINUX=disabled');
      expect(fullText).toContain('policycoreutils-python-utils');
      expect(fullText).toContain('ausearch');
      expect(fullText).toContain('audit2why');
      expect(fullText).toContain('sealert');
      expect(fullText).toContain('semanage fcontext');
      expect(fullText).toContain('semanage port');
      expect(fullText).toContain('setsebool -P');

      const activeDirectiveLines = firewallSelinuxChapter.subtopics
        .flatMap((st) => st.scenarios)
        .flatMap((sc) => sc.lines)
        .filter(
          (line) =>
            line.kind !== 'comment' &&
            line.kind !== 'blank' &&
            !line.code.trim().startsWith('#'),
        )
        .map((line) => line.code)
        .join('\n');

      expect(activeDirectiveLines).not.toContain('AllowZoneDrifting');
      expect(activeDirectiveLines).not.toContain('SELINUX=disabled');
    });
  });
});
