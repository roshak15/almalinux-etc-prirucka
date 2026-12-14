import { describe, expect, it } from 'vitest';
import { chapters } from '../data/chapters';
import type { Chapter, ConfigLine, LabVariable } from '../types/content';
import {
  buildPlainConfigText,
  extractTemplateTokens,
  interpolateTemplate,
  normalizeCzech,
  validateVariable,
} from '../utils/interpolate';
import { buildChapterHash, parseHash } from '../utils/router';
import { buildSearchIndex, filterSearchEntries } from '../utils/searchIndex';

const SAMPLE_CHAPTERS: Chapter[] = [
  {
    id: 'ch-01',
    number: 1,
    slug: 'http-nginx',
    category: 'services',
    title: 'HTTP & Nginx',
    subtitle: 'Apache httpd a Nginx na AlmaLinux 9/10',
    summary: 'Konfigurace webových serverů v /etc/httpd a /etc/nginx.',
    keyPaths: ['/etc/httpd/conf/httpd.conf', '/etc/nginx/nginx.conf'],
    defaultPorts: ['80/tcp', '443/tcp'],
    subtopics: [
      {
        id: 'apache',
        title: 'Apache httpd',
        description: 'Virtuální hostitelé v /etc/httpd/conf.d/',
        variables: [
          {
            key: 'domain',
            label: 'Doména',
            defaultValue: 'app.example.cz',
            kind: 'domain',
          },
          {
            key: 'port',
            label: 'Port',
            defaultValue: '8080',
            kind: 'port',
          },
          {
            key: 'docRoot',
            label: 'Kořenový adresář',
            defaultValue: '/var/www/app',
            kind: 'path',
          },
        ],
        scenarios: [
          {
            id: 'vhost',
            title: 'Virtuální hostitel',
            description: 'Základní vhost pro statický web',
            filePath: '/etc/httpd/conf/httpd.conf',
            owner: 'root',
            mode: '0644',
            selinuxType: 'httpd_config_t',
            elVersion: 'both',
            lines: [
              { code: 'Listen {{port}}', kind: 'directive', paramId: 'listen' },
              {
                code: 'ServerName {{domain}}',
                kind: 'directive',
                paramId: 'servername',
              },
            ],
            parameters: [
              {
                id: 'listen',
                name: 'Listen',
                syntax: 'Listen [IP:]port',
                defaultValue: '80',
                recommendedValue: '{{port}}',
                summary: 'Určuje port pro naslouchání httpd.',
                explanation: 'Vyžaduje povolení v SELinux (http_port_t).',
                selinuxNote: 'Nestandardní port povolte přes semanage port.',
              },
              {
                id: 'servername',
                name: 'ServerName',
                syntax: 'ServerName fqdn',
                summary: 'Primární název virtuálního hostitele.',
                explanation: 'Nastavuje FQDN pro HTTP Host hlavičku.',
                el10Note: 'EL10 httpd.service zapíná ProtectHome=read-only.',
              },
            ],
          },
        ],
        operations: {
          dnfInstall: {
            packagesEl9: ['httpd'],
            packagesEl10: ['httpd'],
            commands: [{ label: 'Instalace', command: 'dnf install -y httpd' }],
          },
          etcFiles: [
            {
              path: '/etc/httpd/conf/httpd.conf',
              owner: 'root',
              mode: '0644',
              purpose: 'Hlavní konfigurace Apache',
            },
            {
              path: '/etc/httpd/conf.modules.d/00-mpm.conf',
              owner: 'root',
              mode: '0644',
              purpose: 'Výběr MPM modelu',
            },
          ],
          syntaxValidation: [
            { label: 'Test syntaxe', command: 'apachectl configtest' },
          ],
          selinux: {
            contexts: [
              {
                path: '{{docRoot}}(/.*)?',
                type: 'httpd_sys_content_t',
                description: 'Soubory webu jen ke čtení',
              },
            ],
            booleans: [
              {
                name: 'httpd_can_network_connect',
                defaultState: 'off',
                recommendedState: 'on',
                purpose: 'Odchozí proxy spojení',
              },
            ],
            ports: [
              {
                type: 'http_port_t',
                proto: 'tcp',
                port: '{{port}}',
                note: 'Vlastní HTTP port',
              },
            ],
            commands: [
              {
                label: 'SELinux port',
                command: 'semanage port -a -t http_port_t -p tcp {{port}}',
              },
            ],
          },
          firewalld: {
            applicable: true,
            services: ['http'],
            ports: ['{{port}}/tcp'],
            commands: [
              {
                label: 'Firewall',
                command:
                  'firewall-cmd --permanent --add-port={{port}}/tcp && firewall-cmd --reload',
              },
            ],
          },
          serviceAndDiagnostics: [
            { label: 'Start služby', command: 'systemctl enable --now httpd' },
          ],
        },
        el10Notes: [
          {
            title: 'httpd.service sandbox v EL10',
            el9Behavior: 'Bez systemd sandboxing direktiv',
            el10Behavior: 'ProtectHome=read-only a ProtectSystem=yes',
            impact: 'security',
          },
        ],
        officialLinks: [
          {
            title: 'AlmaLinux Nginx Series',
            url: 'https://wiki.almalinux.org/series/nginx/NginxSeriesA04P1.html',
            source: 'AlmaLinux Wiki',
          },
        ],
      },
      {
        id: 'nginx',
        title: 'Nginx server',
        description: 'Reverzní proxy v /etc/nginx/conf.d/',
        variables: [],
        scenarios: [],
        operations: {
          dnfInstall: {
            packagesEl9: ['nginx'],
            commands: [{ label: 'Instalace', command: 'dnf install -y nginx' }],
          },
          etcFiles: [],
          syntaxValidation: [{ label: 'Test', command: 'nginx -t' }],
          selinux: { contexts: [], booleans: [], ports: [], commands: [] },
          firewalld: {
            applicable: true,
            services: ['http'],
            ports: [],
            commands: [],
          },
          serviceAndDiagnostics: [],
        },
        el10Notes: [],
        officialLinks: [],
      },
    ],
  },
  {
    id: 'ch-09',
    number: 9,
    slug: 'prava-uzivatele',
    category: 'system',
    title: 'Práva a uživatelé',
    subtitle: 'Účty, sudoers, umask a ACL',
    summary: 'Správa lokálních uživatelů, YESCRYPT v EL10 a /etc/sudoers.d/.',
    keyPaths: ['/etc/login.defs'],
    defaultPorts: [],
    subtopics: [
      {
        id: 'ucty',
        title: 'Lokální účty',
        description: 'Hesla SHA512 vs YESCRYPT',
        variables: [],
        scenarios: [],
        operations: {
          dnfInstall: { packagesEl9: [], commands: [] },
          etcFiles: [],
          syntaxValidation: [],
          selinux: { contexts: [], booleans: [], ports: [], commands: [] },
          firewalld: {
            applicable: false,
            notApplicableReason: 'Lokální správa účtů neotevírá síťové porty.',
            services: [],
            ports: [],
            commands: [],
          },
          serviceAndDiagnostics: [],
        },
        el10Notes: [],
        officialLinks: [],
      },
    ],
  },
];

describe('chapters stub registry', () => {
  it('exports chapters array', () => {
    expect(Array.isArray(chapters)).toBe(true);
  });
});

describe('interpolateTemplate', () => {
  it('replaces multiple and repeated tokens', () => {
    expect(
      interpolateTemplate('https://{{domain}}:{{port}}/{{domain}}', {
        domain: 'web.alma.cz',
        port: '8443',
      }),
    ).toBe('https://web.alma.cz:8443/web.alma.cz');
  });

  it('preserves missing keys and prototype properties while allowing empty string values', () => {
    expect(
      interpolateTemplate('a={{empty}}|b={{missing}}|c={{toString}}', {
        empty: '',
      }),
    ).toBe('a=|b={{missing}}|c={{toString}}');
  });

  it('does not corrupt $ replacement patterns like $&, $1, $$, or $y$ hashes', () => {
    expect(
      interpolateTemplate('hash={{hash}} ref={{ref}}', {
        hash: '$y$j9T$abc$&1$$',
        ref: "$1$`$'",
      }),
    ).toBe("hash=$y$j9T$abc$&1$$ ref=$1$`$'");
  });

  it('does not recursively expand tokens inside replacement values and leaves Go templates intact', () => {
    expect(
      interpolateTemplate(
        '{{a}} --format "{{ .Names }}" --service={http,https} {{.Id}}',
        { a: '{{b}}', b: 'expanded' },
      ),
    ).toBe('{{b}} --format "{{ .Names }}" --service={http,https} {{.Id}}');
  });
});

describe('extractTemplateTokens', () => {
  it('returns deduplicated ordered keys and ignores invalid/Go braces', () => {
    expect(
      extractTemplateTokens(
        '{{domain}}:{{port}} -> {{domain}} {{var_1}} {{app-name}} {{ .Names }} {{.Id}} {{}} {{open',
      ),
    ).toEqual(['domain', 'port', 'var_1', 'app-name']);
  });

  it('returns empty array for plain text or empty string', () => {
    expect(extractTemplateTokens('')).toEqual([]);
    expect(extractTemplateTokens('Listen 80')).toEqual([]);
  });
});

describe('buildPlainConfigText', () => {
  it('interpolates lines and preserves comments and blank lines without badges', () => {
    const lines: ConfigLine[] = [
      { code: '# Konfigurace {{domain}}', kind: 'comment' },
      {
        code: 'Listen {{port}}',
        kind: 'directive',
        paramId: 'listen',
        badge: 'selinux',
      },
      { code: '', kind: 'blank' },
      {
        code: 'ServerName {{domain}}',
        kind: 'directive',
        paramId: 'servername',
      },
    ];
    expect(
      buildPlainConfigText(lines, { domain: 'srv.example.cz', port: '8080' }),
    ).toBe(
      '# Konfigurace srv.example.cz\nListen 8080\n\nServerName srv.example.cz',
    );
  });

  it('returns empty string for empty line list', () => {
    expect(buildPlainConfigText([], { port: '80' })).toBe('');
  });
});

describe('normalizeCzech', () => {
  it('strips all lowercase and uppercase Czech diacritics and lowercases text', () => {
    expect(
      normalizeCzech(
        'Příliš žluťoučký kůň úpěl ďábelské ódy ĚŠČŘŽÝÁÍÉÚŮĎŤŇ ľĺóäöü',
      ),
    ).toBe('prilis zlutoucky kun upel dabelske ody escrzyaieuudtn lloaou');
  });
});

describe('validateVariable', () => {
  const mkVar = (
    kind: LabVariable['kind'],
    extra: Partial<LabVariable> = {},
  ): LabVariable => ({
    key: 'test',
    label: 'Test',
    defaultValue: '',
    kind,
    ...extra,
  });

  it('rejects empty and whitespace-only values', () => {
    expect(validateVariable(mkVar('domain'), '')).not.toBeNull();
    expect(validateVariable(mkVar('port'), '   ')).not.toBeNull();
  });

  it('validates port numbers 1-65535', () => {
    const v = mkVar('port');
    expect(validateVariable(v, '1')).toBeNull();
    expect(validateVariable(v, '80')).toBeNull();
    expect(validateVariable(v, '65535')).toBeNull();
    expect(validateVariable(v, '0')).not.toBeNull();
    expect(validateVariable(v, '65536')).not.toBeNull();
    expect(validateVariable(v, '-80')).not.toBeNull();
    expect(validateVariable(v, '80.5')).not.toBeNull();
    expect(validateVariable(v, '080')).not.toBeNull();
    expect(validateVariable(v, 'abc')).not.toBeNull();
    expect(validateVariable(v, ' 80 ')).not.toBeNull();
  });

  it('validates IPv4 and IPv6 addresses', () => {
    const v = mkVar('ip');
    expect(validateVariable(v, '0.0.0.0')).toBeNull();
    expect(validateVariable(v, '192.168.10.25')).toBeNull();
    expect(validateVariable(v, '255.255.255.255')).toBeNull();
    expect(validateVariable(v, '::1')).toBeNull();
    expect(validateVariable(v, '::')).toBeNull();
    expect(validateVariable(v, '2001:db8::1')).toBeNull();
    expect(validateVariable(v, 'fe80::')).toBeNull();
    expect(validateVariable(v, '::ffff:192.0.2.128')).toBeNull();
    expect(
      validateVariable(v, '2001:0db8:85a3:0000:0000:8a2e:0370:7334'),
    ).toBeNull();

    expect(validateVariable(v, '256.1.1.1')).not.toBeNull();
    expect(validateVariable(v, '192.168.1')).not.toBeNull();
    expect(validateVariable(v, '192.168.01.1')).not.toBeNull();
    expect(validateVariable(v, '2001::db8::1')).not.toBeNull();
    expect(validateVariable(v, '1:2:3:4:5:6:7:8:9')).not.toBeNull();
    expect(validateVariable(v, '2001:db8::gggg')).not.toBeNull();
    expect(validateVariable(v, ':1')).not.toBeNull();
    expect(validateVariable(v, '192.168.1.1:80')).not.toBeNull();
  });

  it('validates CIDR notation', () => {
    const v = mkVar('cidr');
    expect(validateVariable(v, '0.0.0.0/0')).toBeNull();
    expect(validateVariable(v, '192.168.10.0/24')).toBeNull();
    expect(validateVariable(v, '10.0.0.1/32')).toBeNull();
    expect(validateVariable(v, 'fd00:10::/64')).toBeNull();

    expect(validateVariable(v, '192.168.10.0')).not.toBeNull();
    expect(validateVariable(v, '192.168.10.0/33')).not.toBeNull();
    expect(validateVariable(v, '192.168.10.0/-1')).not.toBeNull();
    expect(validateVariable(v, '192.168.10.0/024')).not.toBeNull();
    expect(validateVariable(v, '256.1.1.0/24')).not.toBeNull();
    expect(validateVariable(v, '192.168.10.0/')).not.toBeNull();
  });

  it('validates hostnames and FQDNs', () => {
    const v = mkVar('domain');
    expect(validateVariable(v, 'localhost')).toBeNull();
    expect(validateVariable(v, 'app.example.cz')).toBeNull();
    expect(validateVariable(v, 'web-01.internal.lan')).toBeNull();
    expect(validateVariable(v, 'xn--pklad-zsa.cz')).toBeNull();

    expect(validateVariable(v, 'https://app.example.cz')).not.toBeNull();
    expect(validateVariable(v, 'app.example.cz/path')).not.toBeNull();
    expect(validateVariable(v, '-bad.example.cz')).not.toBeNull();
    expect(validateVariable(v, 'bad-.example.cz')).not.toBeNull();
    expect(validateVariable(v, 'bad..example.cz')).not.toBeNull();
    expect(validateVariable(v, '.example.cz')).not.toBeNull();
    expect(validateVariable(v, 'example.cz.')).not.toBeNull();
    expect(validateVariable(v, 'bad_host.cz')).not.toBeNull();
    expect(validateVariable(v, '192.168.1.1')).not.toBeNull();
  });

  it('validates POSIX paths without whitespace or NUL', () => {
    const v = mkVar('path');
    expect(validateVariable(v, '/')).toBeNull();
    expect(validateVariable(v, '/var/www/app')).toBeNull();
    expect(validateVariable(v, '/srv/sftp/%u')).toBeNull();
    expect(validateVariable(v, '//srv/share')).toBeNull();

    expect(validateVariable(v, 'var/www/app')).not.toBeNull();
    expect(validateVariable(v, '/var/www/my app')).not.toBeNull();
    expect(validateVariable(v, '/var/www/\tapp')).not.toBeNull();
    expect(validateVariable(v, '/var/www/\u0000app')).not.toBeNull();
  });

  it('validates Unix identifiers safely', () => {
    const v = mkVar('identifier');
    expect(validateVariable(v, 'apache')).toBeNull();
    expect(validateVariable(v, 'sftpusers')).toBeNull();
    expect(validateVariable(v, 'my_app-01')).toBeNull();
    expect(validateVariable(v, 'WORKGROUP')).toBeNull();

    expect(validateVariable(v, '-rf')).not.toBeNull();
    expect(validateVariable(v, '123user')).not.toBeNull();
    expect(validateVariable(v, 'bad name')).not.toBeNull();
    expect(validateVariable(v, 'bad/name')).not.toBeNull();
    expect(validateVariable(v, 'user;id')).not.toBeNull();
  });

  it('checks custom variable.pattern and safely ignores invalid regex syntax', () => {
    const customVar = mkVar('identifier', {
      pattern: '^[a-z0-9_]+$',
      hint: 'jen malá písmena a číslice',
    });
    expect(validateVariable(customVar, 'app_01')).toBeNull();
    const patternErr = validateVariable(customVar, 'App_01');
    expect(patternErr).toContain('jen malá písmena a číslice');

    const brokenPatternVar = mkVar('port', { pattern: '[unclosed(' });
    expect(validateVariable(brokenPatternVar, '8080')).toBeNull();
  });
});

describe('router', () => {
  it('builds canonical chapter hashes', () => {
    expect(buildChapterHash('http-nginx', 'apache')).toBe(
      '#kapitola/http-nginx/apache',
    );
    expect(buildChapterHash('prava-uzivatele', 'a b')).toBe(
      '#kapitola/prava-uzivatele/a%20b',
    );
  });

  it('parses valid full, chapter-only, trailing-slash, query, and URI-encoded hashes', () => {
    const exact = parseHash('#kapitola/http-nginx/nginx', SAMPLE_CHAPTERS);
    expect(exact?.chapter.slug).toBe('http-nginx');
    expect(exact?.subtopic.id).toBe('nginx');

    const chapterOnly = parseHash('#kapitola/http-nginx', SAMPLE_CHAPTERS);
    expect(chapterOnly?.subtopic.id).toBe('apache');

    const withSlashAndQuery = parseHash(
      '#kapitola/http-nginx/nginx/?tab=1',
      SAMPLE_CHAPTERS,
    );
    expect(withSlashAndQuery?.subtopic.id).toBe('nginx');

    const encoded = parseHash('#kapitola/http%2Dnginx/nginx', SAMPLE_CHAPTERS);
    expect(encoded?.subtopic.id).toBe('nginx');
  });

  it('falls back to first subtopic for valid chapter with unknown subtopic', () => {
    const fallback = parseHash(
      '#kapitola/http-nginx/neexistuje',
      SAMPLE_CHAPTERS,
    );
    expect(fallback?.chapter.slug).toBe('http-nginx');
    expect(fallback?.subtopic.id).toBe('apache');
  });

  it('returns null for empty, missing #, unknown slug, malformed URI, or empty chapters', () => {
    expect(parseHash('', SAMPLE_CHAPTERS)).toBeNull();
    expect(parseHash('#', SAMPLE_CHAPTERS)).toBeNull();
    expect(parseHash('#/', SAMPLE_CHAPTERS)).toBeNull();
    expect(parseHash('kapitola/http-nginx/apache', SAMPLE_CHAPTERS)).toBeNull();
    expect(parseHash('#other/http-nginx/apache', SAMPLE_CHAPTERS)).toBeNull();
    expect(parseHash('#kapitola', SAMPLE_CHAPTERS)).toBeNull();
    expect(parseHash('#kapitola/neznama', SAMPLE_CHAPTERS)).toBeNull();
    expect(parseHash('#kapitola/%E0%A4%A', SAMPLE_CHAPTERS)).toBeNull();
    expect(parseHash('#kapitola/http-nginx/apache', [])).toBeNull();

    const firstSample = SAMPLE_CHAPTERS[0];
    expect(firstSample).toBeDefined();
    if (!firstSample) {
      return;
    }
    const emptySubtopicsChapter: Chapter[] = [
      { ...firstSample, subtopics: [] },
    ];
    expect(
      parseHash('#kapitola/http-nginx', emptySubtopicsChapter),
    ).toBeNull();
  });
});

describe('searchIndex', () => {
  it('returns empty array for empty chapters', () => {
    expect(buildSearchIndex([])).toEqual([]);
  });

  it('indexes all 7 entry kinds with deterministic unique IDs, deduplication, and interpolated defaults', () => {
    const entries = buildSearchIndex(SAMPLE_CHAPTERS);
    const kinds = new Set(entries.map((entry) => entry.kind));
    expect(kinds).toEqual(
      new Set([
        'chapter',
        'subtopic',
        'etc-path',
        'directive',
        'port',
        'selinux',
        'el10',
      ]),
    );

    const ids = entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);

    // /etc/httpd/conf/httpd.conf appears in keyPaths, scenario.filePath, and etcFiles -> only 1 entry
    const httpdConfEntries = entries.filter(
      (entry) =>
        entry.kind === 'etc-path' &&
        entry.title === '/etc/httpd/conf/httpd.conf',
    );
    expect(httpdConfEntries).toHaveLength(1);
    expect(httpdConfEntries[0]?.target.sectionAnchor).toBe('viewer');

    // Parameterized port {{port}} resolved via defaultValue '8080'
    const port8080 = entries.filter(
      (entry) => entry.kind === 'port' && entry.title === '8080/tcp',
    );
    expect(port8080).toHaveLength(1);

    // Parameterized context {{docRoot}} resolved via defaultValue '/var/www/app'
    const ctxEntry = entries.find(
      (entry) =>
        entry.kind === 'selinux' && entry.title === 'httpd_sys_content_t',
    );
    expect(ctxEntry?.subtitle).toContain('/var/www/app(/.*)?');
  });

  it('deduplicates directive and el10-param entries by (path, param.name) within a subtopic', () => {
    const firstChapter = SAMPLE_CHAPTERS[0];
    expect(firstChapter).toBeDefined();
    if (!firstChapter) {
      return;
    }
    const baseSubtopic = firstChapter.subtopics[0];
    const baseScenario = baseSubtopic?.scenarios[0];
    if (!baseSubtopic || !baseScenario) {
      return;
    }

    const dedupChapters: Chapter[] = [
      {
        ...firstChapter,
        subtopics: [
          {
            ...baseSubtopic,
            scenarios: [
              baseScenario,
              {
                ...baseScenario,
                id: 'vhost-dup-same-path',
                title: 'Druhý scénář stejného souboru',
              },
              {
                ...baseScenario,
                id: 'vhost-other-path',
                filePath: '/etc/httpd/conf.d/vhost.conf',
              },
            ],
          },
        ],
      },
    ];

    const entries = buildSearchIndex(dedupChapters);
    const serverNameDirectives = entries.filter(
      (entry) => entry.kind === 'directive' && entry.title === 'ServerName',
    );
    expect(serverNameDirectives).toHaveLength(2);

    const serverNameEl10Params = entries.filter(
      (entry) =>
        entry.kind === 'el10' && entry.title === 'ServerName (EL10)',
    );
    expect(serverNameEl10Params).toHaveLength(2);
  });

  it('filters accent-insensitively with multi-token AND, kind filter, and title-first ranking', () => {
    const entries = buildSearchIndex(SAMPLE_CHAPTERS);

    expect(filterSearchEntries(entries, '   ')).toHaveLength(entries.length);

    const czechMatch = filterSearchEntries(entries, 'prava uzivatele');
    expect(czechMatch[0]?.target.chapterSlug).toBe('prava-uzivatele');

    const selinuxOnly = filterSearchEntries(entries, 'httpd', 'selinux');
    expect(selinuxOnly.length).toBeGreaterThan(0);
    expect(selinuxOnly.every((entry) => entry.kind === 'selinux')).toBe(true);

    const listenMatches = filterSearchEntries(entries, 'listen');
    expect(listenMatches[0]?.kind).toBe('directive');
    expect(listenMatches[0]?.title).toBe('Listen');

    const multiToken = filterSearchEntries(entries, 'selinux 8080');
    expect(multiToken.length).toBeGreaterThan(0);
    expect(
      multiToken.every(
        (entry) =>
          entry.searchText.includes('selinux') &&
          entry.searchText.includes('8080'),
      ),
    ).toBe(true);

    expect(filterSearchEntries(entries, 'neexistujici_token_xyz')).toEqual([]);
  });
});
