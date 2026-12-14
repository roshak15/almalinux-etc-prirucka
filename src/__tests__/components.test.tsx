import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { AnnotatedConfigViewer } from '../components/AnnotatedConfigViewer';
import { LabVariablesBar } from '../components/LabVariablesBar';
import type { Chapter, ConfigScenario } from '../types/content';

const FIXTURE_CHAPTERS: Chapter[] = [
  {
    id: 'ch-01',
    number: 1,
    slug: 'http-nginx',
    category: 'services',
    title: 'HTTP & Nginx',
    subtitle: 'Apache httpd a Nginx na AlmaLinux 9 a 10',
    summary: 'Konfigurace webových serverů v /etc/httpd a /etc/nginx.',
    keyPaths: [
      '/etc/httpd/conf/httpd.conf',
      '/etc/httpd/conf.d/vhost.conf',
      '/etc/nginx/nginx.conf',
    ],
    defaultPorts: ['80/tcp', '443/tcp'],
    subtopics: [
      {
        id: 'apache',
        title: 'Apache httpd',
        description: 'Základní konfigurace Apache httpd a virtuálních hostitelů.',
        variables: [
          {
            key: 'domain',
            label: 'Doména webu',
            defaultValue: 'app.example.cz',
            kind: 'domain',
            hint: 'Plně kvalifikovaný název (FQDN)',
          },
          {
            key: 'port',
            label: 'HTTP port',
            defaultValue: '8080',
            kind: 'port',
            placeholder: '8080',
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
            id: 'httpd-main',
            title: 'Hlavní httpd.conf',
            description: 'Hlavní direktivy Apache httpd v /etc/httpd/conf/httpd.conf.',
            filePath: '/etc/httpd/conf/httpd.conf',
            owner: 'root',
            mode: '0644',
            selinuxType: 'httpd_config_t',
            elVersion: 'both',
            lines: [
              { code: '# Hlavní konfigurace {{domain}}', kind: 'comment' },
              { code: '', kind: 'blank' },
              {
                code: 'Listen {{port}}',
                kind: 'directive',
                paramId: 'listen',
                badge: 'selinux',
              },
              {
                code: 'ServerName {{domain}}',
                kind: 'directive',
                paramId: 'servername',
                badge: 'el10',
              },
              {
                code: 'DocumentRoot "{{docRoot}}"',
                kind: 'directive',
                paramId: 'docroot',
                badge: 'critical',
              },
              {
                code: 'TraceEnable off',
                kind: 'directive',
                paramId: 'traceenable',
                badge: 'security',
              },
              {
                code: 'Timeout 60',
              },
            ],
            parameters: [
              {
                id: 'listen',
                name: 'Listen',
                syntax: 'Listen [IP-adresa:]port',
                defaultValue: '80',
                recommendedValue: '{{port}}',
                category: 'Síť',
                securityImpact: 'warning',
                summary: 'Definuje port, na kterém httpd naslouchá.',
                explanation:
                  'Nestandardní porty vyžadují explicitní povolení v SELinux (http_port_t) a ve firewalld.',
                selinuxNote:
                  'Přidejte vlastní port do typu http_port_t pomocí semanage port.',
              },
              {
                id: 'servername',
                name: 'ServerName',
                syntax: 'ServerName fqdn[:port]',
                defaultValue: '#ServerName www.example.com:80',
                recommendedValue: '{{domain}}',
                category: 'Identita',
                securityImpact: 'info',
                summary: 'Primární FQDN název webového serveru.',
                explanation:
                  'Zabraňuje varování AH00558 při startu a správně identifikuje virtuálního hostitele.',
                el10Note:
                  'V AlmaLinux 10 má jednotka httpd.service zapnutý systemd sandbox ProtectHome=read-only.',
                manRef: 'httpd.conf(5)',
              },
              {
                id: 'docroot',
                name: 'DocumentRoot',
                syntax: 'DocumentRoot "/cesta/k/webu"',
                defaultValue: '/var/www/html',
                recommendedValue: '{{docRoot}}',
                category: 'Souborový systém',
                securityImpact: 'critical',
                summary: 'Kořenový adresář servírovaných webových souborů.',
                explanation:
                  'Adresář mimo /var/www musí mít nastavený SELinux kontext httpd_sys_content_t.',
                selinuxNote:
                  'Nastavte semanage fcontext -a -t httpd_sys_content_t a spusťte restorecon.',
              },
              {
                id: 'traceenable',
                name: 'TraceEnable',
                syntax: 'TraceEnable on | off | extended',
                defaultValue: 'on',
                recommendedValue: 'off',
                category: 'Hardening',
                securityImpact: 'warning',
                summary: 'Vypíná HTTP TRACE metodu pro snížení rizika XST.',
                explanation:
                  'Vypnutí metody TRACE brání diagnostickému odrazu hlaviček požadavku.',
              },
            ],
          },
          {
            id: 'httpd-vhost',
            title: 'Virtuální hostitel',
            description: 'Konfigurace samostatného vhostu v conf.d/vhost.conf.',
            filePath: '/etc/httpd/conf.d/vhost.conf',
            owner: 'root',
            mode: '0644',
            selinuxType: 'httpd_config_t',
            elVersion: 'el10',
            lines: [
              { code: '<VirtualHost *:{{port}}>', kind: 'section' },
              {
                code: '  ServerAlias www.{{domain}}',
                kind: 'directive',
                paramId: 'serveralias',
              },
              { code: '</VirtualHost>', kind: 'section' },
            ],
            parameters: [
              {
                id: 'serveralias',
                name: 'ServerAlias',
                syntax: 'ServerAlias alias [alias2 ...]',
                recommendedValue: 'www.{{domain}}',
                securityImpact: 'info',
                summary: 'Další doménové názvy směrované do stejného vhostu.',
                explanation:
                  'Používá se typicky pro variantu s www vedle kanonického ServerName.',
              },
            ],
          },
        ],
        operations: {
          dnfInstall: {
            packagesEl9: ['httpd'],
            packagesEl10: ['httpd', 'mod_ssl'],
            commands: [{ label: 'Instalace balíčku', command: 'dnf install -y httpd' }],
            notes: 'Konfigurace připravena pro doménu {{domain}}.',
          },
          etcFiles: [
            {
              path: '/etc/httpd/conf/httpd.conf',
              owner: 'root',
              mode: '0644',
              selinuxContext: 'httpd_config_t',
              purpose: 'Hlavní konfigurace Apache pro {{domain}}',
            },
          ],
          syntaxValidation: [
            {
              label: 'Test syntaxe Apache',
              command: 'apachectl configtest',
              severity: 'verify',
            },
          ],
          selinux: {
            contexts: [
              {
                path: '{{docRoot}}(/.*)?',
                type: 'httpd_sys_content_t',
                description: 'Webový kořen {{docRoot}} pouze ke čtení',
              },
            ],
            booleans: [
              {
                name: 'httpd_can_network_connect',
                defaultState: 'off',
                recommendedState: 'on',
                purpose: 'Umožňuje odchozí proxy spojení z httpd',
              },
            ],
            ports: [
              {
                type: 'http_port_t',
                proto: 'tcp',
                port: '{{port}}',
                note: 'Vlastní port pro {{domain}}',
              },
            ],
            commands: [
              {
                label: 'Registrace SELinux portu',
                command: 'semanage port -a -t http_port_t -p tcp {{port}}',
                severity: 'warning',
              },
            ],
            troubleshooting: [
              {
                label: 'Kontrola AVC zamítnutí',
                command: 'ausearch -m AVC,USER_AVC -ts recent',
              },
            ],
          },
          firewalld: {
            applicable: true,
            services: ['http'],
            ports: ['{{port}}/tcp'],
            commands: [
              {
                label: 'Povolení portu ve firewalld',
                command:
                  'firewall-cmd --permanent --add-port={{port}}/tcp && firewall-cmd --reload',
              },
            ],
          },
          serviceAndDiagnostics: [
            {
              label: 'Povolení a kontrola služby',
              command:
                'systemctl enable --now httpd && ss -tlpn | grep :{{port}}',
              severity: 'verify',
            },
          ],
        },
        el10Notes: [
          {
            title: 'httpd.service sandboxing v EL10',
            el9Behavior: 'Bez ProtectHome pro {{docRoot}}',
            el10Behavior: 'ProtectHome=read-only aktivní pro {{docRoot}}',
            impact: 'security',
            actionHint: 'Umístěte obsah mimo /home do {{docRoot}}.',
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
        title: 'Nginx',
        description: 'Konfigurace reverzní proxy v /etc/nginx/conf.d/.',
        variables: [],
        scenarios: [],
        operations: {
          dnfInstall: {
            packagesEl9: ['nginx'],
            commands: [{ label: 'Instalace Nginx', command: 'dnf install -y nginx' }],
          },
          etcFiles: [],
          syntaxValidation: [{ label: 'Test Nginx', command: 'nginx -t' }],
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
    subtitle: 'Správa lokálních účtů, skupiny wheel a /etc/sudoers.d',
    summary: 'Bezpečná správa účtů a oprávnění v AlmaLinux 9 a 10.',
    keyPaths: ['/etc/shadow', '/etc/login.defs', '/etc/sudoers.d/10-admins'],
    defaultPorts: [],
    subtopics: [
      {
        id: 'ucty',
        title: 'Uživatelé a sudo',
        description: 'Nastavení skupiny wheel a hashování hesel.',
        variables: [],
        scenarios: [
          {
            id: 'login-defs',
            title: 'Výchozí /etc/login.defs',
            description: 'Politika hesel a domovských adresářů.',
            filePath: '/etc/login.defs',
            owner: 'root',
            mode: '0644',
            lines: [
              {
                code: 'ENCRYPT_METHOD SHA512',
                kind: 'directive',
                paramId: 'encrypt_method',
                badge: 'el10',
              },
            ],
            parameters: [
              {
                id: 'encrypt_method',
                name: 'ENCRYPT_METHOD',
                syntax: 'ENCRYPT_METHOD SHA512 | YESCRYPT',
                defaultValue: 'SHA512 (EL9) / YESCRYPT (EL10)',
                securityImpact: 'info',
                summary: 'Algoritmus pro ukládání hesel v /etc/shadow.',
                explanation:
                  'EL9 používá SHA512 ($6$), zatímco AlmaLinux 10 přechází na YESCRYPT ($y$).',
                el10Note: 'EL10 defaultně zapisuje YESCRYPT ($y$).',
              },
            ],
          },
        ],
        operations: {
          dnfInstall: {
            packagesEl9: ['shadow-utils', 'sudo'],
            commands: [],
          },
          etcFiles: [],
          syntaxValidation: [
            { label: 'Validace sudoers', command: 'visudo -cf /etc/sudoers' },
          ],
          selinux: { contexts: [], booleans: [], ports: [], commands: [] },
          firewalld: {
            applicable: false,
            notApplicableReason:
              'Správa lokálních uživatelů a práv nevyžaduje otevření síťových portů.',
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

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
  delete document.documentElement.dataset.theme;
  document.documentElement.style.colorScheme = '';
});

afterEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
  delete document.documentElement.dataset.theme;
  document.documentElement.style.colorScheme = '';
  vi.restoreAllMocks();
});

describe('AlmaLinux /etc UI Shell & Interactive Components', () => {
  it('renders graceful empty state when chapters list is empty while keeping theme and Ctrl+K search functional', () => {
    const showModalSpy = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    render(<App initialChapters={[]} />);

    expect(screen.getByTestId('empty-chapters-state')).toBeInTheDocument();
    expect(
      screen.getByText(/Obsah příručky zatím není načten/i),
    ).toBeInTheDocument();

    const sidebarThemeBtn = within(screen.getByTestId('sidebar-nav')).getByTestId(
      'theme-toggle',
    );
    fireEvent.click(sidebarThemeBtn);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('almalinux-etc-theme')).toBe('dark');

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(showModalSpy).toHaveBeenCalledTimes(1);
    const dialog = screen.getByTestId('global-search-dialog');
    expect(dialog).toHaveAttribute('open');
    expect(
      screen.getByText(/Zatím nejsou načteny žádné kapitoly k vyhledávání/i),
    ).toBeInTheDocument();
  });

  it('supports hash routing, invalid hash fallback, subtopic tab switching, and hashchange events', () => {
    window.location.hash = '#kapitola/prava-uzivatele/ucty';
    render(<App initialChapters={FIXTURE_CHAPTERS} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Práva a uživatelé' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Správa lokálních uživatelů a práv nevyžaduje otevření síťových portů/i,
      ),
    ).toBeInTheDocument();

    const navItems = screen.getAllByTestId('chapter-nav-item');
    const ch9Nav = navItems.find(
      (item) => item.getAttribute('data-chapter-slug') === 'prava-uzivatele',
    );
    expect(ch9Nav).toHaveAttribute('aria-current', 'page');

    // Switch back to Chapter 1 and click Nginx subtopic tab
    const ch1Nav = navItems.find(
      (item) => item.getAttribute('data-chapter-slug') === 'http-nginx',
    );
    expect(ch1Nav).toBeDefined();
    fireEvent.click(ch1Nav!);

    expect(window.location.hash).toBe('#kapitola/http-nginx/apache');

    const subtopicTabs = screen.getAllByTestId('subtopic-tab');
    fireEvent.click(subtopicTabs[1]!);
    expect(window.location.hash).toBe('#kapitola/http-nginx/nginx');
    expect(
      screen.getByText(/Pro toto podtéma není k dispozici žádný konfigurační soubor/i),
    ).toBeInTheDocument();

    // External hashchange back to Chapter 9
    window.location.hash = '#kapitola/prava-uzivatele/ucty';
    fireEvent(window, new HashChangeEvent('hashchange'));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Práva a uživatelé' }),
    ).toBeInTheDocument();
  });

  it('falls back cleanly to first chapter/subtopic when initial hash is invalid', () => {
    window.location.hash = '#kapitola/neexistujici-kapitola';
    render(<App initialChapters={FIXTURE_CHAPTERS} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#kapitola/http-nginx/apache');
  });

  it('persists theme in localStorage and supports prefers-color-scheme fallback', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { unmount } = render(<App initialChapters={FIXTURE_CHAPTERS} />);
    expect(document.documentElement.dataset.theme).toBe('dark');

    const mobileThemeBtn = within(
      screen.getByTestId('mobile-bottom-nav'),
    ).getByTestId('theme-toggle');
    fireEvent.click(mobileThemeBtn);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('almalinux-etc-theme')).toBe('light');
    unmount();

    // Re-mount should honor persisted light theme even if OS prefers dark
    render(<App initialChapters={FIXTURE_CHAPTERS} />);
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('renders grouped SidebarNav and controls mobile drawer open/Escape/backdrop/chapter dismissal', () => {
    render(<App initialChapters={FIXTURE_CHAPTERS} />);

    const sidebar = screen.getByTestId('sidebar-nav');
    expect(
      within(sidebar).getByText('Síťové služby (/etc)'),
    ).toBeInTheDocument();
    expect(within(sidebar).getByText('Správa AlmaLinuxu')).toBeInTheDocument();

    const chaptersBtn = screen.getByTestId('mobile-chapters-btn');
    expect(chaptersBtn).toHaveAttribute('aria-expanded', 'false');
    expect(sidebar).not.toHaveClass('is-open');

    fireEvent.click(chaptersBtn);
    expect(chaptersBtn).toHaveAttribute('aria-expanded', 'true');
    expect(sidebar).toHaveClass('is-open');

    // Escape closes drawer
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(chaptersBtn).toHaveAttribute('aria-expanded', 'false');
    expect(sidebar).not.toHaveClass('is-open');

    // Reopen and dismiss via backdrop click
    fireEvent.click(chaptersBtn);
    expect(sidebar).toHaveClass('is-open');
    const backdrop = document.querySelector('.drawer-backdrop');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop!);
    expect(sidebar).not.toHaveClass('is-open');

    // Reopen and dismiss via selecting a chapter
    fireEvent.click(chaptersBtn);
    expect(sidebar).toHaveClass('is-open');
    const ch9Item = within(sidebar)
      .getAllByTestId('chapter-nav-item')
      .find(
        (el) => el.getAttribute('data-chapter-slug') === 'prava-uzivatele',
      );
    fireEvent.click(ch9Item!);
    expect(sidebar).not.toHaveClass('is-open');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Práva a uživatelé' }),
    ).toBeInTheDocument();
  });

  it('opens GlobalSearchModal with Ctrl+K/Cmd+K, filters accent-insensitively and by chip, supports arrow keys + Enter jump and Escape/backdrop dismiss', () => {
    const showModalSpy = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    const closeSpy = vi.spyOn(HTMLDialogElement.prototype, 'close');

    render(<App initialChapters={FIXTURE_CHAPTERS} />);
    const dialog = screen.getByTestId('global-search-dialog');
    expect(dialog).not.toHaveAttribute('open');

    // Cmd+K opens modal
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(showModalSpy).toHaveBeenCalledTimes(1);
    expect(dialog).toHaveAttribute('open');

    // Accent-insensitive search
    const input = screen.getByTestId('global-search-input');
    fireEvent.change(input, { target: { value: 'prava uzivatele' } });
    const chapterMatches = screen.getAllByTestId('search-result-item');
    expect(
      chapterMatches.some((el) =>
        el.textContent?.includes('Práva a uživatelé'),
      ),
    ).toBe(true);

    // Dismiss via Escape
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(closeSpy).toHaveBeenCalled();
    expect(dialog).not.toHaveAttribute('open');

    // Reopen via mobile search button, filter by Direktivy chip, navigate arrows, jump on Enter
    const mobileSearchBtn = within(
      screen.getByTestId('mobile-bottom-nav'),
    ).getByTestId('open-search-btn');
    fireEvent.click(mobileSearchBtn);
    expect(dialog).toHaveAttribute('open');

    fireEvent.click(screen.getByTestId('search-filter-directive'));
    fireEvent.change(input, { target: { value: 'ServerAlias' } });

    const directiveItems = screen.getAllByTestId('search-result-item');
    expect(directiveItems.length).toBeGreaterThanOrEqual(1);
    expect(directiveItems[0]).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', 'search-option-0');

    // ArrowDown + ArrowUp round-trip
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(directiveItems[0]).toHaveAttribute('aria-selected', 'true');

    // Enter jumps to Scenario 2 (vhost.conf) and selects ServerAlias
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(dialog).not.toHaveAttribute('open');
    expect(screen.getByTestId('etc-file-badge')).toHaveTextContent(
      '/etc/httpd/conf.d/vhost.conf',
    );
    expect(
      within(screen.getByTestId('directive-inspector-sticky')).getByRole(
        'heading',
        { level: 3, name: 'ServerAlias' },
      ),
    ).toBeInTheDocument();

    // Reopen and close via backdrop click on <dialog>
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(dialog).toHaveAttribute('open');
    fireEvent.click(dialog);
    expect(dialog).not.toHaveAttribute('open');
  });

  it('supports AnnotatedConfigViewer scenario switch, line inspection, inline close, wrap toggle, and plain text copy', async () => {
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);

    render(<App initialChapters={FIXTURE_CHAPTERS} />);

    // Verify metadata badge and static vs interactive lines
    const fileBadge = screen.getByTestId('etc-file-badge');
    expect(fileBadge).toHaveTextContent('/etc/httpd/conf/httpd.conf');
    expect(fileBadge).toHaveTextContent('root:0644');
    expect(fileBadge).toHaveTextContent('httpd_config_t');

    const staticLines = screen.getAllByTestId('config-line-static');
    expect(staticLines.length).toBe(3); // comment, blank, unannotated Timeout 60

    const lineButtons = screen.getAllByTestId('config-line-btn');
    expect(lineButtons.length).toBe(4);

    // Security badge maps to .badge--warning
    const traceBtn = lineButtons.find(
      (btn) => btn.getAttribute('data-param-id') === 'traceenable',
    );
    expect(traceBtn?.querySelector('.badge--warning')).not.toBeNull();

    // Before selection: sticky shows empty hint, inline is absent
    expect(screen.getByTestId('directive-inspector-sticky')).toHaveTextContent(
      /Vyberte zvýrazněný řádek/i,
    );
    expect(screen.queryByTestId('directive-inspector-inline')).toBeNull();

    // Select DocumentRoot (critical + selinux)
    const docRootBtn = lineButtons.find(
      (btn) => btn.getAttribute('data-param-id') === 'docroot',
    )!;
    fireEvent.click(docRootBtn);
    expect(docRootBtn).toHaveAttribute('aria-expanded', 'true');

    const sticky = screen.getByTestId('directive-inspector-sticky');
    const inline = screen.getByTestId('directive-inspector-inline');
    expect(sticky).toHaveTextContent('DocumentRoot "/cesta/k/webu"');
    expect(sticky).toHaveTextContent('/var/www/html');
    expect(sticky).toHaveTextContent('/var/www/app');
    expect(sticky.querySelector('.callout--critical')).not.toBeNull();
    expect(sticky.querySelector('.callout--selinux')).not.toBeNull();
    expect(inline).toHaveTextContent('DocumentRoot');

    // Select ServerName (EL10 + manRef)
    const serverNameBtn = lineButtons.find(
      (btn) => btn.getAttribute('data-param-id') === 'servername',
    )!;
    fireEvent.click(serverNameBtn);
    expect(screen.getAllByTestId('directive-inspector-inline')).toHaveLength(1);
    expect(sticky.querySelector('.callout--el10')).not.toBeNull();
    expect(sticky).toHaveTextContent('httpd.conf(5)');

    // Close inline inspector
    fireEvent.click(
      within(screen.getByTestId('directive-inspector-inline')).getByTestId(
        'inspector-close-btn',
      ),
    );
    expect(screen.queryByTestId('directive-inspector-inline')).toBeNull();
    expect(serverNameBtn).toHaveAttribute('aria-expanded', 'false');

    // Wrap toggle
    const wrapBtn = screen.getByTestId('wrap-toggle-btn');
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(wrapBtn);
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('.code-scroll--wrap')).not.toBeNull();

    // Copy clean plain text without line numbers or badges
    const copyBtn = screen.getByTestId('copy-config-btn');
    fireEvent.click(copyBtn);
    await waitFor(() => {
      expect(copyBtn).toHaveTextContent('Zkopírováno');
    });
    expect(writeTextSpy).toHaveBeenCalledWith(
      [
        '# Hlavní konfigurace app.example.cz',
        '',
        'Listen 8080',
        'ServerName app.example.cz',
        'DocumentRoot "/var/www/app"',
        'TraceEnable off',
        'Timeout 60',
      ].join('\n'),
    );

    // Scenario switch resets selection and displays vhost.conf
    const scenarioTabs = screen.getAllByTestId('scenario-tab');
    fireEvent.click(scenarioTabs[1]!);
    expect(scenarioTabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('etc-file-badge')).toHaveTextContent(
      '/etc/httpd/conf.d/vhost.conf',
    );
  });

  it('filters ParameterReferenceList and synchronizes selection bidirectionally with AnnotatedConfigViewer', () => {
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView');
    render(<App initialChapters={FIXTURE_CHAPTERS} />);

    const paramFilterInput = screen.getByTestId('param-filter-input');
    const paramTable = screen.getByTestId('param-table');

    expect(within(paramTable).getAllByTestId('param-ref-item')).toHaveLength(
      4,
    );

    // Accent-insensitive Czech filter
    fireEvent.change(paramFilterInput, { target: { value: 'korenovy' } });
    const filteredBtns = within(paramTable).getAllByTestId('param-ref-item');
    expect(filteredBtns).toHaveLength(1);
    expect(filteredBtns[0]).toHaveTextContent('DocumentRoot');

    // Clear query and test impact filter
    fireEvent.change(paramFilterInput, { target: { value: '' } });
    fireEvent.click(screen.getByTestId('param-impact-critical'));
    expect(within(paramTable).getAllByTestId('param-ref-item')).toHaveLength(
      1,
    );

    fireEvent.click(screen.getByTestId('param-impact-all'));
    expect(within(paramTable).getAllByTestId('param-ref-item')).toHaveLength(
      4,
    );

    // Click ServerName in ParameterReferenceList -> scrolls and selects viewer line + inspector
    const serverNameRef = within(paramTable)
      .getAllByTestId('param-ref-item')
      .find((btn) => btn.textContent === 'ServerName')!;
    fireEvent.click(serverNameRef);

    expect(scrollSpy).toHaveBeenCalled();
    const serverNameLine = screen
      .getAllByTestId('config-line-btn')
      .find((btn) => btn.getAttribute('data-param-id') === 'servername')!;
    expect(serverNameLine).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(screen.getByTestId('directive-inspector-sticky')).getByRole(
        'heading',
        { level: 3, name: 'ServerName' },
      ),
    ).toBeInTheDocument();
  });

  it('propagates live LabVariablesBar edits into both config lines and OperationalChecklist, validates non-blockingly, and resets defaults', async () => {
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);

    render(<App initialChapters={FIXTURE_CHAPTERS} />);

    const portInput = screen.getByTestId('lab-var-input-port');
    const docRootInput = screen.getByTestId('lab-var-input-docRoot');
    expect(portInput).toHaveAttribute('inputMode', 'numeric');

    // Live edit port and docRoot
    fireEvent.change(portInput, { target: { value: '9443' } });
    fireEvent.change(docRootInput, { target: { value: '/srv/web/app' } });

    // Config lines update immediately
    const lineButtons = screen.getAllByTestId('config-line-btn');
    expect(
      lineButtons.some((el) => el.textContent?.includes('Listen 9443')),
    ).toBe(true);
    expect(
      lineButtons.some((el) =>
        el.textContent?.includes('DocumentRoot "/srv/web/app"'),
      ),
    ).toBe(true);

    // Operational checklist commands, SELinux contexts/ports, firewalld, and EL10 deltas update simultaneously
    const opsChecklist = screen.getByTestId('ops-checklist');
    const opsCommands = within(opsChecklist)
      .getAllByTestId('ops-command-code')
      .map((el) => el.textContent);
    expect(opsCommands).toContain('semanage port -a -t http_port_t -p tcp 9443');
    expect(opsCommands).toContain(
      'firewall-cmd --permanent --add-port=9443/tcp && firewall-cmd --reload',
    );
    expect(opsCommands).toContain(
      'systemctl enable --now httpd && ss -tlpn | grep :9443',
    );
    expect(opsChecklist).toHaveTextContent('/srv/web/app(/.*)?');
    expect(opsChecklist).toHaveTextContent('9443/tcp');

    const el10Card = screen.getByTestId('el10-delta-card');
    expect(el10Card).toHaveTextContent('/srv/web/app');

    // Operational command copy button copies live interpolated command
    const firstOpsCopyBtn = within(opsChecklist).getAllByTestId('ops-copy-btn')[0]!;
    fireEvent.click(firstOpsCopyBtn);
    await waitFor(() => {
      expect(firstOpsCopyBtn).toHaveTextContent('Zkopírováno');
    });
    expect(writeTextSpy).toHaveBeenCalledWith('dnf install -y httpd');

    // Official links have target="_blank" and rel="noopener noreferrer"
    const officialLinks = within(screen.getByTestId('official-links')).getAllByRole(
      'link',
    );
    expect(officialLinks).toHaveLength(1);
    expect(officialLinks[0]).toHaveAttribute('target', '_blank');
    expect(officialLinks[0]).toHaveAttribute('rel', 'noopener noreferrer');

    // Invalid port triggers non-blocking error while retaining input
    fireEvent.change(portInput, { target: { value: '99999' } });
    expect(portInput).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getByText(/Port musí být celé číslo v rozsahu 1–65535/i),
    ).toBeInTheDocument();

    // Reset restores defaults across viewer and operational commands
    fireEvent.click(screen.getByTestId('lab-vars-reset'));
    expect(portInput).toHaveValue('8080');
    expect(portInput).toHaveAttribute('aria-invalid', 'false');
    expect(docRootInput).toHaveValue('/var/www/app');
    expect(
      screen
        .getAllByTestId('config-line-btn')
        .some((el) => el.textContent?.includes('Listen 8080')),
    ).toBe(true);
    expect(
      within(opsChecklist)
        .getAllByTestId('ops-command-code')
        .map((el) => el.textContent),
    ).toContain('semanage port -a -t http_port_t -p tcp 8080');
  });

  it('handles shared paramId lines, LabVariablesBar empty return, search filter reset on reopen, and desktop resize auto-close', () => {
    const listeners = new Set<(e: MediaQueryListEvent) => void>();
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: (_type: string, cb: EventListenerOrEventListenerObject) => {
        if (typeof cb === 'function') {
          listeners.add(cb as (e: MediaQueryListEvent) => void);
        }
      },
      removeEventListener: (
        _type: string,
        cb: EventListenerOrEventListenerObject,
      ) => {
        if (typeof cb === 'function') {
          listeners.delete(cb as (e: MediaQueryListEvent) => void);
        }
      },
      dispatchEvent: vi.fn(),
    }));

    const { unmount } = render(<App initialChapters={FIXTURE_CHAPTERS} />);

    // Mobile drawer auto-closes when viewport crosses >= 1024px
    fireEvent.click(screen.getByTestId('mobile-chapters-btn'));
    expect(screen.getByTestId('sidebar-nav')).toHaveClass('is-open');
    act(() => {
      for (const listener of listeners) {
        listener({ matches: true } as MediaQueryListEvent);
      }
    });
    expect(screen.getByTestId('sidebar-nav')).not.toHaveClass('is-open');

    // GlobalSearchModal resets query & chip on close
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const searchInput = screen.getByTestId('global-search-input');
    fireEvent.change(searchInput, { target: { value: 'ServerName' } });
    fireEvent.click(screen.getByTestId('search-filter-directive'));
    expect(screen.getByTestId('search-filter-directive')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.keyDown(screen.getByTestId('global-search-dialog'), {
      key: 'Escape',
    });
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByTestId('global-search-input')).toHaveValue('');
    expect(screen.getByTestId('search-filter-all')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.keyDown(screen.getByTestId('global-search-dialog'), {
      key: 'Escape',
    });

    unmount();

    // LabVariablesBar returns null when variables === []
    const { container } = render(
      <LabVariablesBar
        variables={[]}
        values={{}}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();

    // AnnotatedConfigViewer renders only ONE inline inspector even when two lines share paramId
    const sharedScenario: ConfigScenario = {
      id: 'shared',
      title: 'Sdílené direktivy',
      description: 'Test duplicitních paramId',
      filePath: '/etc/httpd/conf.d/shared.conf',
      owner: 'root',
      mode: '0644',
      lines: [
        { code: 'Listen 80', paramId: 'listen' },
        { code: 'Listen 443', paramId: 'listen' },
      ],
      parameters: [
        {
          id: 'listen',
          name: 'Listen',
          syntax: 'Listen port',
          summary: 'Port naslouchání',
          explanation: 'Testovací vysvětlení',
        },
      ],
    };

    const { rerender } = render(
      <AnnotatedConfigViewer
        scenarios={[sharedScenario]}
        activeScenarioId="shared"
        onSelectScenario={vi.fn()}
        labValues={{}}
        selectedParamId="listen"
        onSelectParam={vi.fn()}
      />,
    );
    expect(screen.getAllByTestId('directive-inspector-inline')).toHaveLength(1);
    const buttons = screen.getAllByTestId('config-line-btn');
    fireEvent.click(buttons[1]!);
    rerender(
      <AnnotatedConfigViewer
        scenarios={[sharedScenario]}
        activeScenarioId="shared"
        onSelectScenario={vi.fn()}
        labValues={{}}
        selectedParamId="listen"
        onSelectParam={vi.fn()}
      />,
    );
    expect(screen.getAllByTestId('directive-inspector-inline')).toHaveLength(1);
    expect(buttons[1]).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps GlobalSearchModal open when a deferred native close event arrives after reopen and omits aria-controls on zero results', () => {
    render(<App initialChapters={FIXTURE_CHAPTERS} />);
    const dialog = screen.getByTestId('global-search-dialog');
    const input = screen.getByTestId('global-search-input');

    // Open modal and check ARIA when results exist vs when zero results match
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(dialog).toHaveAttribute('open');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-controls', 'global-search-results');

    fireEvent.change(input, { target: { value: 'neexistujici_dotaz_xyz_999' } });
    expect(screen.queryAllByTestId('search-result-item')).toHaveLength(0);
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).not.toHaveAttribute('aria-controls');

    // Simulate Chromium async <dialog>.close(): attribute clears immediately, 'close' event fires later
    const closeSpy = vi
      .spyOn(HTMLDialogElement.prototype, 'close')
      .mockImplementation(function (this: HTMLDialogElement) {
        this.removeAttribute('open');
      });

    // 1. Dismiss via backdrop click -> immediate Ctrl+K reopen -> stale 'close' event arrives
    fireEvent.click(dialog);
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(dialog).not.toHaveAttribute('open');

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(dialog).toHaveAttribute('open');

    fireEvent(dialog, new Event('close'));
    expect(dialog).toHaveAttribute('open');
    expect(closeSpy).toHaveBeenCalledTimes(1);

    // 2. Dismiss via Zavřít button -> immediate mobile search button reopen -> stale 'close' event arrives
    fireEvent.click(screen.getByRole('button', { name: 'Zavřít vyhledávání' }));
    expect(closeSpy).toHaveBeenCalledTimes(2);
    expect(dialog).not.toHaveAttribute('open');

    const mobileSearchBtn = within(
      screen.getByTestId('mobile-bottom-nav'),
    ).getByTestId('open-search-btn');
    fireEvent.click(mobileSearchBtn);
    expect(dialog).toHaveAttribute('open');

    fireEvent(dialog, new Event('close'));
    expect(dialog).toHaveAttribute('open');
    expect(closeSpy).toHaveBeenCalledTimes(2);

    // 3. Genuine external close (when pendingProgrammaticClosesRef === 0 and dialog.open === false) still syncs state
    dialog.removeAttribute('open');
    fireEvent(dialog, new Event('close'));
    expect(closeSpy).toHaveBeenCalledTimes(2);
    expect(dialog).not.toHaveAttribute('open');
  });

  it('handles synchronously throwing document.execCommand in AnnotatedConfigViewer and OperationalChecklist without unhandled rejections', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
      new Error('Clipboard API unavailable'),
    );

    const originalExecCommand =
      Object.getOwnPropertyDescriptor(Document.prototype, 'execCommand') ??
      Object.getOwnPropertyDescriptor(document, 'execCommand');

    const unhandledRejections: unknown[] = [];
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      unhandledRejections.push(event.reason);
    };
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      writable: true,
      value: vi.fn(() => {
        throw new Error('execCommand crashed');
      }),
    });

    try {
      render(<App initialChapters={FIXTURE_CHAPTERS} />);

      const copyConfigBtn = screen.getByTestId('copy-config-btn');
      fireEvent.click(copyConfigBtn);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(copyConfigBtn).toHaveTextContent('Kopírovat soubor');
      expect(copyConfigBtn).not.toHaveClass('is-copied');
      expect(document.querySelectorAll('textarea')).toHaveLength(0);

      const firstOpsCopyBtn = within(
        screen.getByTestId('ops-checklist'),
      ).getAllByTestId('ops-copy-btn')[0]!;
      fireEvent.click(firstOpsCopyBtn);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(firstOpsCopyBtn).toHaveTextContent('Kopírovat');
      expect(firstOpsCopyBtn).not.toHaveClass('is-copied');
      expect(document.querySelectorAll('textarea')).toHaveLength(0);

      expect(unhandledRejections).toHaveLength(0);

      const el10ActionCallout = screen
        .getByTestId('el10-delta-card')
        .querySelector('.callout--el10');
      expect(el10ActionCallout).not.toBeNull();
      expect(el10ActionCallout).toHaveAttribute(
        'style',
        expect.stringContaining('margin-top: var(--space-2-5)'),
      );
    } finally {
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      if (originalExecCommand) {
        Object.defineProperty(document, 'execCommand', originalExecCommand);
      } else {
        Reflect.deleteProperty(document, 'execCommand');
      }
    }
  });

  it('navigates to an indexed chapter with empty subtopics from GlobalSearchModal and focuses SidebarNav close button on transitionend', () => {
    const chaptersWithEmpty: Chapter[] = [
      ...FIXTURE_CHAPTERS,
      {
        id: 'ch-12',
        number: 12,
        slug: 'prazdna-kapitola',
        category: 'system',
        title: 'Prázdná Kapitola Search',
        subtitle: 'Kapitola bez podkapitol',
        summary: 'Testovací kapitola bez subtopics.',
        keyPaths: ['/etc/empty-test.conf'],
        defaultPorts: [],
        subtopics: [],
      },
    ];

    render(<App initialChapters={chaptersWithEmpty} />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const searchInput = screen.getByTestId('global-search-input');
    fireEvent.change(searchInput, {
      target: { value: 'Prázdná Kapitola Search' },
    });

    const matches = screen.getAllByTestId('search-result-item');
    const emptyChapterResult = matches.find((el) =>
      el.textContent?.includes('Prázdná Kapitola Search'),
    );
    expect(emptyChapterResult).toBeDefined();
    fireEvent.click(emptyChapterResult!);

    expect(screen.getByTestId('global-search-dialog')).not.toHaveAttribute(
      'open',
    );
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Prázdná Kapitola Search',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Tato kapitola zatím neobsahuje žádné podkapitoly\./i),
    ).toBeInTheDocument();

    const emptyNavItem = within(screen.getByTestId('sidebar-nav'))
      .getAllByTestId('chapter-nav-item')
      .find(
        (el) => el.getAttribute('data-chapter-slug') === 'prazdna-kapitola',
      );
    expect(emptyNavItem).toHaveAttribute('aria-current', 'page');

    // Verify SidebarNav onTransitionEnd focuses close button when drawer opens
    const chaptersBtn = screen.getByTestId('mobile-chapters-btn');
    chaptersBtn.focus();
    fireEvent.click(chaptersBtn);
    const sidebar = screen.getByTestId('sidebar-nav');
    expect(sidebar).toHaveClass('is-open');
    chaptersBtn.focus();
    fireEvent.transitionEnd(sidebar);
    expect(
      within(sidebar).getByRole('button', { name: 'Zavřít seznam kapitol' }),
    ).toHaveFocus();
  });

  it('operates cleanly when history.replaceState and window.localStorage getter throw SecurityError (opaque sandbox origin)', () => {
    const replaceStateSpy = vi
      .spyOn(window.history, 'replaceState')
      .mockImplementation(() => {
        throw new DOMException(
          'History.replaceState blocked in opaque origin',
          'SecurityError',
        );
      });

    const ownStorageDesc = Object.getOwnPropertyDescriptor(
      window,
      'localStorage',
    );
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException(
          'localStorage getter blocked in sandbox',
          'SecurityError',
        );
      },
    });

    const windowErrors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      windowErrors.push(event.error ?? event.message);
    };
    window.addEventListener('error', onError);

    try {
      render(<App initialChapters={FIXTURE_CHAPTERS} />);

      expect(replaceStateSpy).toHaveBeenCalled();
      expect(
        screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
      ).toBeInTheDocument();

      // Theme toggle works in-memory without throwing
      const sidebarThemeBtn = within(
        screen.getByTestId('sidebar-nav'),
      ).getByTestId('theme-toggle');
      fireEvent.click(sidebarThemeBtn);
      expect(document.documentElement.dataset.theme).toBe('dark');
      fireEvent.click(sidebarThemeBtn);
      expect(document.documentElement.dataset.theme).toBe('light');

      // Chapter and subtopic navigation work cleanly
      const navItems = screen.getAllByTestId('chapter-nav-item');
      const ch9Nav = navItems.find(
        (item) => item.getAttribute('data-chapter-slug') === 'prava-uzivatele',
      )!;
      fireEvent.click(ch9Nav);
      expect(
        screen.getByRole('heading', { level: 1, name: 'Práva a uživatelé' }),
      ).toBeInTheDocument();

      const ch1Nav = navItems.find(
        (item) => item.getAttribute('data-chapter-slug') === 'http-nginx',
      )!;
      fireEvent.click(ch1Nav);
      const subtopicTabs = screen.getAllByTestId('subtopic-tab');
      fireEvent.click(subtopicTabs[1]!);
      expect(
        screen.getByText(
          /Pro toto podtéma není k dispozici žádný konfigurační soubor/i,
        ),
      ).toBeInTheDocument();

      // Ctrl+K search jump succeeds cleanly
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      const searchInput = screen.getByTestId('global-search-input');
      fireEvent.change(searchInput, { target: { value: 'ServerAlias' } });
      fireEvent.keyDown(searchInput, { key: 'Enter' });
      expect(screen.getByTestId('etc-file-badge')).toHaveTextContent(
        '/etc/httpd/conf.d/vhost.conf',
      );
      expect(
        within(screen.getByTestId('directive-inspector-sticky')).getByRole(
          'heading',
          { level: 3, name: 'ServerAlias' },
        ),
      ).toBeInTheDocument();

      // HashChangeEvent invalid hash fallback handles throwing replaceState cleanly
      const replaceCallsBefore = replaceStateSpy.mock.calls.length;
      window.location.hash = '#kapitola/neexistujici-kapitola';
      fireEvent(window, new HashChangeEvent('hashchange'));
      expect(replaceStateSpy.mock.calls.length).toBeGreaterThan(
        replaceCallsBefore,
      );
      expect(
        screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
      ).toBeInTheDocument();
      expect(windowErrors).toHaveLength(0);
    } finally {
      window.removeEventListener('error', onError);
      if (ownStorageDesc) {
        Object.defineProperty(window, 'localStorage', ownStorageDesc);
      } else {
        Reflect.deleteProperty(window, 'localStorage');
      }
    }
  });

  it('survives localStorage getItem/setItem SecurityError and throwing window.location.hash assignments', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('getItem blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('setItem blocked', 'SecurityError');
    });

    const ownLocationDesc = Object.getOwnPropertyDescriptor(window, 'location');
    const mockLocation = Object.assign(Object.create(null) as Location, {
      href: 'about:srcdoc',
      origin: 'null',
      protocol: 'about:',
      host: '',
      hostname: '',
      port: '',
      pathname: 'srcdoc',
      search: '',
      get hash() {
        return '';
      },
      set hash(_value: string) {
        throw new DOMException('hash assignment blocked', 'SecurityError');
      },
      assign: vi.fn(),
      reload: vi.fn(),
      replace: vi.fn(),
      toString: () => 'about:srcdoc',
    });

    Object.defineProperty(window, 'location', {
      configurable: true,
      get() {
        return mockLocation;
      },
    });

    const windowErrors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      windowErrors.push(event.error ?? event.message);
    };
    window.addEventListener('error', onError);

    try {
      render(<App initialChapters={FIXTURE_CHAPTERS} />);
      expect(
        screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
      ).toBeInTheDocument();

      // Theme toggle updates DOM state even when setItem throws
      const themeBtn = within(screen.getByTestId('sidebar-nav')).getByTestId(
        'theme-toggle',
      );
      fireEvent.click(themeBtn);
      expect(document.documentElement.dataset.theme).toBe('dark');

      // Chapter and subtopic navigation survive throwing location.hash setter
      const navItems = screen.getAllByTestId('chapter-nav-item');
      fireEvent.click(
        navItems.find(
          (item) => item.getAttribute('data-chapter-slug') === 'prava-uzivatele',
        )!,
      );
      expect(
        screen.getByRole('heading', { level: 1, name: 'Práva a uživatelé' }),
      ).toBeInTheDocument();

      fireEvent.click(
        navItems.find(
          (item) => item.getAttribute('data-chapter-slug') === 'http-nginx',
        )!,
      );
      const subtopicTabs = screen.getAllByTestId('subtopic-tab');
      fireEvent.click(subtopicTabs[1]!);
      expect(
        screen.getByText(
          /Pro toto podtéma není k dispozici žádný konfigurační soubor/i,
        ),
      ).toBeInTheDocument();

      // Ctrl+K search jump succeeds cleanly even when hash setter throws
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      const searchInput = screen.getByTestId('global-search-input');
      fireEvent.change(searchInput, { target: { value: 'ServerAlias' } });
      fireEvent.keyDown(searchInput, { key: 'Enter' });
      expect(screen.getByTestId('etc-file-badge')).toHaveTextContent(
        '/etc/httpd/conf.d/vhost.conf',
      );
      expect(windowErrors).toHaveLength(0);
    } finally {
      window.removeEventListener('error', onError);
      if (ownLocationDesc) {
        Object.defineProperty(window, 'location', ownLocationDesc);
      } else {
        Reflect.deleteProperty(window, 'location');
      }
    }
  });

  it('survives anomalous matchMedia implementations (throwing SecurityError or returning undefined)', () => {
    const ownMatchMediaDesc = Object.getOwnPropertyDescriptor(
      window,
      'matchMedia',
    );

    try {
      // 1. matchMedia throws SecurityError
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: () => {
          throw new DOMException('matchMedia blocked', 'SecurityError');
        },
      });

      const firstRender = render(<App initialChapters={FIXTURE_CHAPTERS} />);
      expect(document.documentElement.dataset.theme).toBe('light');
      expect(
        screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
      ).toBeInTheDocument();
      fireEvent.click(
        within(screen.getByTestId('sidebar-nav')).getByTestId('theme-toggle'),
      );
      expect(document.documentElement.dataset.theme).toBe('dark');
      firstRender.unmount();

      window.localStorage.clear();
      delete document.documentElement.dataset.theme;
      document.documentElement.style.colorScheme = '';

      // 2. matchMedia returns undefined
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: () => undefined,
      });

      render(<App initialChapters={FIXTURE_CHAPTERS} />);
      expect(document.documentElement.dataset.theme).toBe('light');
      expect(
        screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
      ).toBeInTheDocument();

      fireEvent.click(
        within(screen.getByTestId('sidebar-nav')).getByTestId('theme-toggle'),
      );
      expect(document.documentElement.dataset.theme).toBe('dark');

      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      expect(screen.getByTestId('global-search-dialog')).toHaveAttribute(
        'open',
      );
    } finally {
      if (ownMatchMediaDesc) {
        Object.defineProperty(window, 'matchMedia', ownMatchMediaDesc);
      } else {
        Reflect.deleteProperty(window, 'matchMedia');
      }
    }
  });

  it('preserves active chapter and URL hash while focusing main-content when clicking skip-link on Chapter 9', () => {
    window.location.hash = '#kapitola/prava-uzivatele/ucty';
    render(<App initialChapters={FIXTURE_CHAPTERS} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Práva a uživatelé' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#kapitola/prava-uzivatele/ucty');

    const skipLink = screen.getByRole('link', { name: 'Přeskočit na obsah' });
    const notCanceled = fireEvent.click(skipLink);
    expect(notCanceled).toBe(false);

    // Explicitly verify hashchange was not triggered and Chapter 9 remains active
    expect(window.location.hash).toBe('#kapitola/prava-uzivatele/ucty');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Práva a uživatelé' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('falls back cleanly to execCommand when navigator.clipboard property getter throws in AnnotatedConfigViewer and OperationalChecklist', async () => {
    const ownClipboardDesc = Object.getOwnPropertyDescriptor(
      navigator,
      'clipboard',
    );
    const ownExecCommandDesc = Object.getOwnPropertyDescriptor(
      document,
      'execCommand',
    );
    const execCommandMock = vi.fn(() => true);
    const unhandledRejections: unknown[] = [];
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      unhandledRejections.push(event.reason);
    };
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      get() {
        throw new DOMException('Clipboard getter blocked', 'SecurityError');
      },
    });
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      writable: true,
      value: execCommandMock,
    });

    try {
      render(<App initialChapters={FIXTURE_CHAPTERS} />);

      const copyConfigBtn = screen.getByTestId('copy-config-btn');
      fireEvent.click(copyConfigBtn);
      await waitFor(() => {
        expect(copyConfigBtn).toHaveTextContent('Zkopírováno');
      });
      expect(execCommandMock).toHaveBeenCalledWith('copy');
      expect(document.querySelectorAll('textarea')).toHaveLength(0);

      const firstOpsCopyBtn = within(
        screen.getByTestId('ops-checklist'),
      ).getAllByTestId('ops-copy-btn')[0]!;
      fireEvent.click(firstOpsCopyBtn);
      await waitFor(() => {
        expect(firstOpsCopyBtn).toHaveTextContent('Zkopírováno');
      });
      expect(execCommandMock).toHaveBeenCalledTimes(2);
      expect(document.querySelectorAll('textarea')).toHaveLength(0);
      expect(unhandledRejections).toHaveLength(0);
    } finally {
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      if (ownClipboardDesc) {
        Object.defineProperty(navigator, 'clipboard', ownClipboardDesc);
      } else {
        Reflect.deleteProperty(navigator, 'clipboard');
      }
      if (ownExecCommandDesc) {
        Object.defineProperty(document, 'execCommand', ownExecCommandDesc);
      } else {
        Reflect.deleteProperty(document, 'execCommand');
      }
    }
  });

  it('uses block: "start" for search sectionAnchor jumps without paramId and block: "center" for paramId jumps', () => {
    const scrollCalls: Array<{
      id: string | null;
      paramId: string | null;
      options: ScrollIntoViewOptions | boolean | undefined;
    }> = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (
      this: Element,
      options?: ScrollIntoViewOptions | boolean,
    ) {
      scrollCalls.push({
        id: this.getAttribute('id'),
        paramId: this.getAttribute('data-param-id'),
        options,
      });
    });

    render(<App initialChapters={FIXTURE_CHAPTERS} />);

    // 1. Search jump to SELinux context (sectionAnchor: 'ops', paramId: undefined)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const searchInput = screen.getByTestId('global-search-input');
    fireEvent.change(searchInput, { target: { value: 'httpd_sys_content_t' } });
    const opsMatches = screen.getAllByTestId('search-result-item');
    const ctxMatch = opsMatches.find((el) =>
      el.textContent?.includes('httpd_sys_content_t'),
    );
    expect(ctxMatch).toBeDefined();
    fireEvent.click(ctxMatch!);

    const opsScrollCall = scrollCalls.find((call) => call.id === 'section-ops');
    expect(opsScrollCall).toBeDefined();
    expect(opsScrollCall?.options).toEqual({
      behavior: 'smooth',
      block: 'start',
    });

    // 2. Search jump to directive (paramId: 'serveralias')
    scrollCalls.length = 0;
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    fireEvent.change(searchInput, { target: { value: 'ServerAlias' } });
    fireEvent.keyDown(searchInput, { key: 'Enter' });

    const paramScrollCall = scrollCalls.find(
      (call) => call.paramId === 'serveralias',
    );
    expect(paramScrollCall).toBeDefined();
    expect(paramScrollCall?.options).toEqual({
      behavior: 'smooth',
      block: 'center',
    });
  });

  it('uses history.replaceState without assigning window.location.hash when protocol is data:', () => {
    const hashSetterCalls: string[] = [];
    const ownLocationDesc = Object.getOwnPropertyDescriptor(window, 'location');
    const replaceStateSpy = vi
      .spyOn(window.history, 'replaceState')
      .mockImplementation((_state, _title, url) => {
        if (typeof url === 'string') {
          currentHash = url;
        }
      });

    let currentHash = '';
    const mockDataLocation = Object.assign(Object.create(null) as Location, {
      href: 'data:text/html;base64,PGh0bWw+PC9odG1sPg==',
      origin: 'null',
      protocol: 'data:',
      host: '',
      hostname: '',
      port: '',
      pathname: '',
      search: '',
      get hash() {
        return currentHash;
      },
      set hash(value: string) {
        hashSetterCalls.push(value);
        throw new Error('data: URL top-frame hash navigation attempted');
      },
      assign: vi.fn(),
      reload: vi.fn(),
      replace: vi.fn(),
      toString: () => 'data:text/html;base64,PGh0bWw+PC9odG1sPg==',
    });

    Object.defineProperty(window, 'location', {
      configurable: true,
      get() {
        return mockDataLocation;
      },
    });

    try {
      render(<App initialChapters={FIXTURE_CHAPTERS} />);
      expect(
        screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
      ).toBeInTheDocument();

      const navItems = screen.getAllByTestId('chapter-nav-item');
      fireEvent.click(
        navItems.find(
          (item) => item.getAttribute('data-chapter-slug') === 'prava-uzivatele',
        )!,
      );
      expect(
        screen.getByRole('heading', { level: 1, name: 'Práva a uživatelé' }),
      ).toBeInTheDocument();
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        '',
        '#kapitola/prava-uzivatele/ucty',
      );

      fireEvent.click(
        navItems.find(
          (item) => item.getAttribute('data-chapter-slug') === 'http-nginx',
        )!,
      );
      const subtopicTabs = screen.getAllByTestId('subtopic-tab');
      fireEvent.click(subtopicTabs[1]!);
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        '',
        '#kapitola/http-nginx/nginx',
      );

      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      const searchInput = screen.getByTestId('global-search-input');
      fireEvent.change(searchInput, { target: { value: 'ServerAlias' } });
      fireEvent.keyDown(searchInput, { key: 'Enter' });
      expect(screen.getByTestId('etc-file-badge')).toHaveTextContent(
        '/etc/httpd/conf.d/vhost.conf',
      );
      expect(hashSetterCalls).toHaveLength(0);
    } finally {
      if (ownLocationDesc) {
        Object.defineProperty(window, 'location', ownLocationDesc);
      } else {
        Reflect.deleteProperty(window, 'location');
      }
    }
  });

  it('skips navigator.clipboard.writeText when featurePolicy or permissionsPolicy blocks clipboard-write and falls back to execCommand', async () => {
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);
    const execCommandMock = vi.fn(() => true);

    const ownFeaturePolicyDesc = Object.getOwnPropertyDescriptor(
      document,
      'featurePolicy',
    );
    const ownPermissionsPolicyDesc = Object.getOwnPropertyDescriptor(
      document,
      'permissionsPolicy',
    );
    const ownExecCommandDesc = Object.getOwnPropertyDescriptor(
      document,
      'execCommand',
    );

    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      writable: true,
      value: execCommandMock,
    });
    Object.defineProperty(document, 'featurePolicy', {
      configurable: true,
      writable: true,
      value: {
        allowsFeature: vi.fn((feature: string) => feature !== 'clipboard-write'),
      },
    });

    try {
      const firstRender = render(<App initialChapters={FIXTURE_CHAPTERS} />);

      const copyConfigBtn = screen.getByTestId('copy-config-btn');
      fireEvent.click(copyConfigBtn);
      await waitFor(() => {
        expect(copyConfigBtn).toHaveTextContent('Zkopírováno');
      });

      const firstOpsCopyBtn = within(
        screen.getByTestId('ops-checklist'),
      ).getAllByTestId('ops-copy-btn')[0]!;
      fireEvent.click(firstOpsCopyBtn);
      await waitFor(() => {
        expect(firstOpsCopyBtn).toHaveTextContent('Zkopírováno');
      });

      expect(writeTextSpy).not.toHaveBeenCalled();
      expect(execCommandMock).toHaveBeenCalledTimes(2);
      expect(execCommandMock).toHaveBeenCalledWith('copy');
      expect(document.querySelectorAll('textarea')).toHaveLength(0);
      firstRender.unmount();

      // Verify permissionsPolicy.allowsFeature('clipboard-write') === false as well
      Reflect.deleteProperty(document, 'featurePolicy');
      Object.defineProperty(document, 'permissionsPolicy', {
        configurable: true,
        writable: true,
        value: {
          allowsFeature: vi.fn(
            (feature: string) => feature !== 'clipboard-write',
          ),
        },
      });

      render(<App initialChapters={FIXTURE_CHAPTERS} />);
      const copyBtn2 = screen.getByTestId('copy-config-btn');
      fireEvent.click(copyBtn2);
      await waitFor(() => {
        expect(copyBtn2).toHaveTextContent('Zkopírováno');
      });
      expect(writeTextSpy).not.toHaveBeenCalled();
      expect(execCommandMock).toHaveBeenCalledTimes(3);
    } finally {
      if (ownFeaturePolicyDesc) {
        Object.defineProperty(document, 'featurePolicy', ownFeaturePolicyDesc);
      } else {
        Reflect.deleteProperty(document, 'featurePolicy');
      }
      if (ownPermissionsPolicyDesc) {
        Object.defineProperty(
          document,
          'permissionsPolicy',
          ownPermissionsPolicyDesc,
        );
      } else {
        Reflect.deleteProperty(document, 'permissionsPolicy');
      }
      if (ownExecCommandDesc) {
        Object.defineProperty(document, 'execCommand', ownExecCommandDesc);
      } else {
        Reflect.deleteProperty(document, 'execCommand');
      }
    }
  });

  it('keeps an empty-subtopics chapter active when a deferred hashchange arrives from an immediately preceding chapter click', () => {
    const chaptersWithEmpty: Chapter[] = [
      ...FIXTURE_CHAPTERS,
      {
        id: 'ch-12',
        number: 12,
        slug: 'prazdna-kapitola',
        category: 'system',
        title: 'Prázdná Kapitola Race',
        subtitle: 'Kapitola bez podkapitol',
        summary: 'Testovací kapitola bez subtopics pro ověření async hashchange race.',
        keyPaths: ['/etc/empty-race.conf'],
        defaultPorts: [],
        subtopics: [],
      },
    ];

    render(<App initialChapters={chaptersWithEmpty} />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
    ).toBeInTheDocument();

    const navItems = screen.getAllByTestId('chapter-nav-item');
    const ch9Nav = navItems.find(
      (item) => item.getAttribute('data-chapter-slug') === 'prava-uzivatele',
    )!;
    const emptyNav = navItems.find(
      (item) => item.getAttribute('data-chapter-slug') === 'prazdna-kapitola',
    )!;

    // Rapid synchronous click burst: populated chapter -> empty-subtopics chapter
    fireEvent.click(ch9Nav);
    expect(window.location.hash).toBe('#kapitola/prava-uzivatele/ucty');
    fireEvent.click(emptyNav);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Prázdná Kapitola Race' }),
    ).toBeInTheDocument();

    // Deferred native hashchange from the first click arrives asynchronously
    fireEvent(window, new HashChangeEvent('hashchange'));

    // Empty-subtopics chapter must NOT revert to Chapter 9
    expect(
      screen.getByRole('heading', { level: 1, name: 'Prázdná Kapitola Race' }),
    ).toBeInTheDocument();
    expect(emptyNav).toHaveAttribute('aria-current', 'page');

    // Subsequent external Back/Forward hashchange still works normally
    window.location.hash = '#kapitola/http-nginx/apache';
    fireEvent(window, new HashChangeEvent('hashchange'));
    expect(
      screen.getByRole('heading', { level: 1, name: 'HTTP & Nginx' }),
    ).toBeInTheDocument();
  });
});
