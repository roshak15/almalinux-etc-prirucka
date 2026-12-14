import type { Chapter } from '../../types/content';

export const ch08: Chapter = {
  id: 'ch-08',
  number: 8,
  slug: 'systemd',
  category: 'system',
  title: 'systemd (Jednotky, Sandboxing, Timery & Journald)',
  subtitle:
    'Vlastní .service jednotky, drop-in přepisy, časovače .timer a trvalý žurnál',
  summary:
    'Správa jednotek systemd v AlmaLinuxu 9 a 10: tvorba zabezpečených služeb v /etc/systemd/system/app.service se sandbox direktivami (ProtectSystem=strict, PrivateTmp, SystemCallFilter), drop-in přepisy v override.conf s resetem ExecStart=, časovače .timer a přepnutí /etc/systemd/journald.conf na Storage=persistent.',
  keyPaths: [
    '/etc/systemd/system/app.service',
    '/etc/sysconfig/myapp',
    '/etc/systemd/system/httpd.service.d/override.conf',
    '/etc/systemd/system/backup.timer',
    '/etc/systemd/system/backup.service',
    '/etc/systemd/journald.conf',
  ],
  defaultPorts: [],
  subtopics: [
    {
      id: 'systemd-service-sandbox',
      title: 'Vlastní služba a sandboxing (app.service)',
      description:
        'Konfigurace vlastní systemd jednotky v /etc/systemd/system/app.service s volitelným souborem EnvironmentFile=-/etc/sysconfig/... a izolací procesu pomocí ProtectSystem=strict, ProtectHome, PrivateTmp, NoNewPrivileges a SystemCallFilter.',
      variables: [
        {
          key: 'serviceName',
          label: 'Název souboru v /etc/sysconfig/',
          defaultValue: 'myapp',
          kind: 'identifier',
          placeholder: 'myapp',
          hint: 'Alfanumerický identifikátor začínající písmenem nebo _ (bez přípony)',
        },
        {
          key: 'serviceUser',
          label: 'Systémový účet služby',
          defaultValue: 'svc_app',
          kind: 'identifier',
          placeholder: 'svc_app',
          hint: 'Neprivilegovaný účet bez interaktivního shellu',
        },
        {
          key: 'appBin',
          label: 'Cesta k binárce aplikace',
          defaultValue: '/usr/local/bin/myapp',
          kind: 'path',
          placeholder: '/usr/local/bin/myapp',
          hint: 'Absolutní cesta ke spustitelnému souboru bez mezer',
        },
        {
          key: 'dataDir',
          label: 'Zapisovatelný datový adresář',
          defaultValue: '/var/lib/myapp',
          kind: 'path',
          placeholder: '/var/lib/myapp',
          hint: 'Adresář povolený v ReadWritePaths= při ProtectSystem=strict',
        },
      ],
      scenarios: [
        {
          id: 'app-service-unit',
          title: 'Zabezpečená jednotka (/etc/systemd/system/app.service)',
          description:
            'Kompletní vlastní služba kombinující závislosti po síti, EnvironmentFile s pomlčkou a jaderný sandboxing ověřitelný nástrojem systemd-analyze security.',
          filePath: '/etc/systemd/system/app.service',
          owner: 'root',
          mode: '0644',
          selinuxType: 'systemd_unit_file_t',
          elVersion: 'both',
          lines: [
            { code: '[Unit]', kind: 'section' },
            {
              code: 'Description=Interní aplikační démon ({{serviceName}})',
              kind: 'directive',
              paramId: 'unit-description',
            },
            {
              code: 'After=network-online.target',
              kind: 'directive',
              paramId: 'unit-after',
            },
            {
              code: 'Wants=network-online.target',
              kind: 'directive',
              paramId: 'unit-wants',
            },
            { code: '', kind: 'blank' },
            { code: '[Service]', kind: 'section' },
            {
              code: 'Type=simple',
              kind: 'directive',
              paramId: 'service-type',
            },
            {
              code: 'User={{serviceUser}}',
              kind: 'directive',
              paramId: 'service-user',
              badge: 'security',
            },
            {
              code: 'Group={{serviceUser}}',
              kind: 'directive',
              paramId: 'service-group',
            },
            {
              code: 'EnvironmentFile=-/etc/sysconfig/{{serviceName}}',
              kind: 'directive',
              paramId: 'service-envfile',
              badge: 'critical',
            },
            {
              code: 'WorkingDirectory={{dataDir}}',
              kind: 'directive',
              paramId: 'service-workdir',
            },
            {
              code: 'ExecStart={{appBin}} --config /etc/myapp/app.conf',
              kind: 'directive',
              paramId: 'service-execstart',
            },
            {
              code: 'Restart=on-failure',
              kind: 'directive',
              paramId: 'service-restart',
            },
            {
              code: '# Sandboxing a omezení privilegií procesu',
              kind: 'comment',
            },
            {
              code: 'ProtectSystem=strict',
              kind: 'directive',
              paramId: 'protect-system',
              badge: 'security',
            },
            {
              code: 'ProtectHome=yes',
              kind: 'directive',
              paramId: 'protect-home',
              badge: 'security',
            },
            {
              code: 'PrivateTmp=yes',
              kind: 'directive',
              paramId: 'private-tmp',
              badge: 'security',
            },
            {
              code: 'NoNewPrivileges=yes',
              kind: 'directive',
              paramId: 'no-new-privileges',
              badge: 'security',
            },
            {
              code: 'ReadWritePaths={{dataDir}}',
              kind: 'directive',
              paramId: 'read-write-paths',
              badge: 'critical',
            },
            {
              code: 'RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX',
              kind: 'directive',
              paramId: 'restrict-address-families',
              badge: 'security',
            },
            {
              code: 'CapabilityBoundingSet=',
              kind: 'directive',
              paramId: 'capability-bounding-set',
              badge: 'security',
            },
            {
              code: 'SystemCallFilter=@system-service',
              kind: 'directive',
              paramId: 'syscall-filter',
              badge: 'security',
            },
            { code: '', kind: 'blank' },
            { code: '[Install]', kind: 'section' },
            {
              code: 'WantedBy=multi-user.target',
              kind: 'directive',
              paramId: 'install-wantedby',
            },
          ],
          parameters: [
            {
              id: 'unit-description',
              name: 'Description',
              syntax: 'Description=<popis>',
              recommendedValue: 'Interní aplikační démon ({{serviceName}})',
              summary:
                'Lidsky čitelný popis jednotky zobrazovaný v systemctl status a journalctl.',
              explanation:
                'Pomáhá rychle identifikovat účel vlastní služby při správě systému i v přehledech závislostí.',
              category: 'Metadata jednotky',
              securityImpact: 'info',
              manRef: 'systemd.unit(5)',
            },
            {
              id: 'unit-after',
              name: 'After',
              syntax: 'After=<jednotka>',
              recommendedValue: 'network-online.target',
              summary:
                'Určuje pořadí spuštění (služba startuje až po dokončení uvedeného cíle).',
              explanation:
                'Pozor: samotné After= nevytváří závislost spuštění, jen časové pořadí! Pokud démon vyžaduje již nakonfigurovanou síťovou IP adresu, kombinujte After=network-online.target s Wants=network-online.target.',
              category: 'Závislosti',
              securityImpact: 'info',
              manRef: 'systemd.unit(5)',
            },
            {
              id: 'unit-wants',
              name: 'Wants',
              syntax: 'Wants=<jednotka>',
              recommendedValue: 'network-online.target',
              summary:
                'Měkká závislost zajišťující aktivaci cíle network-online.target při startu služby.',
              explanation:
                'Na rozdíl od Requires= nezpůsobí Wants= okamžité selhání služby při krátkodobém problému cíle, ale zajistí, že NetworkManager-wait-online.service proběhne.',
              category: 'Závislosti',
              securityImpact: 'info',
              manRef: 'systemd.unit(5)',
            },
            {
              id: 'service-type',
              name: 'Type',
              syntax: 'Type=simple | exec | forking | oneshot | notify',
              defaultValue: 'simple',
              recommendedValue: 'simple',
              summary:
                'Definuje způsob, jakým systemd rozpozná dokončení startu procesu.',
              explanation:
                'Pro moderní démony běžící na popředí použijte simple nebo exec. Klasické démony provádějící fork() na pozadí vyžadují Type=forking a PIDFile=, zatímco dávkové úlohy používají Type=oneshot.',
              category: 'Životní cyklus',
              securityImpact: 'info',
              manRef: 'systemd.service(5)',
            },
            {
              id: 'service-user',
              name: 'User',
              syntax: 'User=<uzivatel>',
              defaultValue: 'root',
              recommendedValue: '{{serviceUser}}',
              summary:
                'Spouští proces služby pod vyhrazeným neprivilegovaným systémovým uživatelem.',
              explanation:
                'Nikdy nespouštějte vlastní aplikace jako root, pokud to nevyžaduje např. privilegovaná operace. Systémový účet vytvořte s login shellem /sbin/nologin.',
              category: 'Oprávnění',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'service-group',
              name: 'Group',
              syntax: 'Group=<skupina>',
              recommendedValue: '{{serviceUser}}',
              summary:
                'Nastavuje primární UNIX skupinu, pod kterou běží proces služby.',
              explanation:
                'Omezuje skupinová práva procesu při přístupu ke konfiguračním souborům nebo sdíleným adresářům.',
              category: 'Oprávnění',
              securityImpact: 'info',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'service-envfile',
              name: 'EnvironmentFile',
              syntax: 'EnvironmentFile=[-]/cesta/k/souboru',
              recommendedValue: '-/etc/sysconfig/{{serviceName}}',
              summary:
                'Načítá proměnné prostředí ze souboru; úvodní pomlčka (-) zabrání pádu při absenci souboru.',
              explanation:
                'Klasický RHEL/AlmaLinux vzor ukládá proměnné do /etc/sysconfig/<služba>. Prefix - (pomlčka) před cestou je klíčový: bez něj absence souboru způsobí okamžité selhání startu jednotky („Failed to load environment files“).',
              category: 'Konfigurace prostředí',
              securityImpact: 'critical',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'service-workdir',
              name: 'WorkingDirectory',
              syntax: 'WorkingDirectory=/cesta',
              recommendedValue: '{{dataDir}}',
              summary:
                'Nastavuje pracovní adresář procesu před spuštěním příkazu ExecStart=.',
              explanation:
                'Zabraňuje zápisu relativních souborů do kořenového adresáře / a udržuje pracovní data aplikace na jednom předvídatelném místě.',
              category: 'Prostředí procesu',
              securityImpact: 'info',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'service-execstart',
              name: 'ExecStart',
              syntax: 'ExecStart=/absolutni/cesta [argumenty]',
              recommendedValue: '{{appBin}} --config /etc/myapp/app.conf',
              summary:
                'Absolutní cesta ke spustitelnému souboru a argumentům hlavního procesu služby.',
              explanation:
                'systemd nevyužívá shell (nejde o bash): přesměrování nebo roury nefungují a cesta ke spustitelnému souboru musí být absolutní.',
              category: 'Spouštění',
              securityImpact: 'info',
              selinuxNote:
                'Binárka v /usr/local/bin/ musí mít SELinux typ bin_t (nebo specifický exec typ služby), jinak init_t selže při přechodu domény.',
              manRef: 'systemd.service(5)',
            },
            {
              id: 'service-restart',
              name: 'Restart',
              syntax: 'Restart=no | on-failure | always',
              defaultValue: 'no',
              recommendedValue: 'on-failure',
              summary:
                'Automaticky restartuje službu při nečekaném pádu s nenulovým návratovým kódem.',
              explanation:
                'Hodnota on-failure restartuje proces při havárii nebo signálu, ale respektuje čisté zastavení přes systemctl stop.',
              category: 'Odolnost',
              securityImpact: 'info',
              manRef: 'systemd.service(5)',
            },
            {
              id: 'protect-system',
              name: 'ProtectSystem',
              syntax: 'ProtectSystem=no | yes | full | strict',
              defaultValue: 'no',
              recommendedValue: 'strict',
              summary:
                'Připojuje celý souborový systém v režimu jen pro čtení (strict chrání i /var a /srv).',
              explanation:
                'V režimu strict je celá hierarchie OS včetně /etc, /usr a /var pouze pro čtení (kromě /dev, /proc a /sys). Veškeré zapisovatelné cesty musíte výslovně povolit přes ReadWritePaths=, StateDirectory= nebo LogsDirectory=.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              el10Note:
                'V AlmaLinuxu 10 využívá obdobný hardening již výchozí jednotka httpd.service (ProtectSystem=yes a ProtectHome=read-only).',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'protect-home',
              name: 'ProtectHome',
              syntax: 'ProtectHome=no | yes | read-only | tmpfs',
              defaultValue: 'no',
              recommendedValue: 'yes',
              summary:
                'Znepřístupní adresáře /home, /root a /run/user pro proces služby.',
              explanation:
                'V režimu yes se domovské adresáře uživatelů jeví procesu jako zcela prázdné a nepřístupné. Pokud služba čte veřejná data z domovských složek (např. ~/public_html), použijte read-only.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'private-tmp',
              name: 'PrivateTmp',
              syntax: 'PrivateTmp=yes | no',
              defaultValue: 'no',
              recommendedValue: 'yes',
              summary:
                'Vytváří pro službu izolovaný soukromý adresář /tmp a /var/tmp v novém mount namespace.',
              explanation:
                'Eliminuje zranitelnosti typu symlink race condition ve sdíleném /tmp a skrývá dočasné soubory ostatních služeb.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'no-new-privileges',
              name: 'NoNewPrivileges',
              syntax: 'NoNewPrivileges=yes | no',
              defaultValue: 'no',
              recommendedValue: 'yes',
              summary:
                'Zabraňuje procesu a jeho potomkům získat nová oprávnění přes SUID/SGID binárky nebo file capabilities.',
              explanation:
                'Zapíná jaderný bit PR_SET_NO_NEW_PRIVS, který je nutný i pro správné uplatnění filtrů seccomp (SystemCallFilter=) bez root práv.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'read-write-paths',
              name: 'ReadWritePaths',
              syntax: 'ReadWritePaths=/cesta1 [/cesta2 ...]',
              recommendedValue: '{{dataDir}}',
              summary:
                'Povoluje zápis do vybraných cest i při aktivní ochraně ProtectSystem=strict.',
              explanation:
                'Bez tohoto povolení skončí pokus aplikace o zápis do datového adresáře při zapnutém ProtectSystem=strict chybou jádra EROFS (Read-only file system), a to ještě před kontrolou UNIX práv a SELinuxu.',
              category: 'Sandboxing',
              securityImpact: 'critical',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'restrict-address-families',
              name: 'RestrictAddressFamilies',
              syntax: 'RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX ...',
              recommendedValue: 'AF_INET AF_INET6 AF_UNIX',
              summary:
                'Omezuje rodiny síťových socketů, které smí proces vytvořit (seccomp filtr).',
              explanation:
                'Zabraňuje zneužití raw socketů (AF_PACKET) nebo AF_NETLINK útočníkem po případném kompromitování aplikace.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'capability-bounding-set',
              name: 'CapabilityBoundingSet',
              syntax: 'CapabilityBoundingSet=[CAP_...]',
              recommendedValue: 'CapabilityBoundingSet= (prázdná množina)',
              summary:
                'Prázdná hodnota odebere procesu veškerá Linux capabilities.',
              explanation:
                'Pokud služba běží jako neprivilegovaný uživatel a nevytváří porty pod 1024, prázdný CapabilityBoundingSet= minimalizuje útočnou plochu jádra.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'syscall-filter',
              name: 'SystemCallFilter',
              syntax: 'SystemCallFilter=@skupina [~@zakazana]',
              recommendedValue: '@system-service',
              summary:
                'Filtruje povolená systémová volání jádra pomocí seccomp-bpf (předdefinovaná sada @system-service).',
              explanation:
                'Skupina @system-service obsahuje bezpečnou množinu syscallů potřebných pro běžné démony a blokuje např. načítání modulů jádra, mount nebo reboot. Neznámý povolený syscall ukončí proces signálem SIGSYS.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'install-wantedby',
              name: 'WantedBy',
              syntax: 'WantedBy=multi-user.target',
              recommendedValue: 'multi-user.target',
              summary:
                'Určuje cíl (target), do kterého systemctl enable vytvoří symbolický odkaz pro automatický start.',
              explanation:
                'Standardní bezhlavé serverové služby na AlmaLinuxu patří do multi-user.target.',
              category: 'Aktivace při startu',
              securityImpact: 'info',
              manRef: 'systemd.unit(5)',
            },
          ],
        },
        {
          id: 'app-sysconfig-env',
          title: 'Volitelný soubor prostředí (/etc/sysconfig/myapp)',
          description:
            'Soubor proměnných načítaný přes EnvironmentFile=-/etc/sysconfig/... bez rizika selhání jednotky při jeho nepřítomnosti.',
          filePath: '/etc/sysconfig/myapp',
          owner: 'root',
          mode: '0640',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Proměnné prostředí pro app.service (bez klíčového slova export)',
              kind: 'comment',
            },
            {
              code: 'APP_ENV=production',
              kind: 'directive',
              paramId: 'sysconfig-app-env',
            },
            {
              code: 'APP_DATA_DIR={{dataDir}}',
              kind: 'directive',
              paramId: 'sysconfig-data-dir',
            },
            {
              code: 'LOG_LEVEL=info',
              kind: 'directive',
              paramId: 'sysconfig-log-level',
            },
          ],
          parameters: [
            {
              id: 'sysconfig-app-env',
              name: 'APP_ENV',
              syntax: 'APP_ENV=<prostredi>',
              recommendedValue: 'production',
              summary:
                'Ukázková proměnná prostředí předávaná do procesu bez shellové syntaxe export.',
              explanation:
                'systemd parsuje soubory v /etc/sysconfig/ přímo jako klíč=hodnota; příkazy shellu ani expanze $(...) zde nefungují.',
              category: 'Sysconfig',
              securityImpact: 'info',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'sysconfig-data-dir',
              name: 'APP_DATA_DIR',
              syntax: 'APP_DATA_DIR=/cesta',
              recommendedValue: '{{dataDir}}',
              summary:
                'Předává aplikaci cestu k datovému adresáři sladěnou s ReadWritePaths=.',
              explanation:
                'Jakákoliv cesta, do níž aplikace zapisuje, musí být shodně uvedena v ReadWritePaths= v jednotce app.service.',
              category: 'Sysconfig',
              securityImpact: 'info',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'sysconfig-log-level',
              name: 'LOG_LEVEL',
              syntax: 'LOG_LEVEL=debug | info | warn | error',
              defaultValue: 'info',
              recommendedValue: 'info',
              summary:
                'Úroveň podrobnosti logování aplikace do stdout/stderr (zachycovaných journald).',
              explanation:
                'Standardní výstup i chybový výstup démonů pod systemd automaticky míří do journald.',
              category: 'Sysconfig',
              securityImpact: 'info',
              manRef: 'systemd.exec(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['systemd', 'policycoreutils-python-utils'],
          packagesEl10: ['systemd', 'policycoreutils-python-utils'],
          commands: [
            {
              label: 'Kontrola verze systemd (252 v EL9 vs 257 v EL10)',
              command: 'systemctl --version',
              elVersion: 'both',
              severity: 'verify',
            },
            {
              label: 'Založení neprivilegovaného systémového účtu a adresáře',
              command:
                'useradd -r -s /sbin/nologin -d {{dataDir}} {{serviceUser}} && install -d -o {{serviceUser}} -g {{serviceUser}} -m 0750 {{dataDir}}',
            },
          ],
          notes:
            'AlmaLinux 9 obsahuje systemd 252, zatímco AlmaLinux 10 přináší systemd 257 s kompletním odstraněním cgroups v1.',
        },
        etcFiles: [
          {
            path: '/etc/systemd/system/app.service',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'systemd_unit_file_t',
            purpose: 'Vlastní definice služby s aktivním sandboxem procesu',
          },
          {
            path: '/etc/sysconfig/myapp',
            owner: 'root',
            mode: '0640',
            selinuxContext: 'etc_t',
            purpose:
              'Volitelné proměnné prostředí pro app.service (načítané přes EnvironmentFile=-...)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Statická kontrola syntaxe, cest a závislostí jednotky',
            command: 'systemd-analyze verify /etc/systemd/system/app.service',
            severity: 'verify',
          },
          {
            label: 'Výpočet bezpečnostního skóre sandboxu (0.0 = nejbezpečnější)',
            command: 'systemd-analyze security app.service',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/systemd/system/app.service',
              type: 'systemd_unit_file_t',
              description: 'Soubor definice systemd jednotky',
            },
            {
              path: '{{appBin}}',
              type: 'bin_t',
              description:
                'Spustitelný soubor aplikace spouštěný procesem systemd (init_t)',
            },
            {
              path: '{{dataDir}}(/.*)?',
              type: 'var_lib_t',
              description: 'Datový adresář aplikace povolený v ReadWritePaths=',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Obnova SELinux kontextů jednotky, binárky a datového adresáře',
              command:
                'restorecon -Rv /etc/systemd/system/app.service {{appBin}} {{dataDir}}',
            },
          ],
          troubleshooting: [
            {
              label: 'Vyhledání SELinux zamítnutí (např. špatný typ binárky v /usr/local/bin)',
              command: 'ausearch -m AVC -ts recent',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Obecná šablona vlastní systemd jednotky a sandboxingu řeší lokální správu a izolaci procesu; otevírání portů ve firewalld je vázáno až na konkrétní síťový protokol služby.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Načtení nové jednotky, povolení po startu a spuštění',
            command: 'systemctl daemon-reload && systemctl enable --now app.service',
          },
          {
            label: 'Stav jednotky a využití cgroups v2',
            command: 'systemctl status app.service --no-pager',
            severity: 'verify',
          },
          {
            label: 'Kontrola výstupu služby v žurnálu',
            command: 'journalctl -u app.service -b --no-pager',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'systemd 257 a úplné odstranění cgroups v1 v EL10',
          el9Behavior:
            'AlmaLinux 9 běží na systemd 252 (výchozí cgroups v2, ale jádro ještě umožňovalo kompatibilitu či boot parametry pro cgroups v1).',
          el10Behavior:
            'AlmaLinux 10 nasazuje systemd 257 a podporu cgroups v1 v jádře i systemd zcela odstraňuje — podporována je výhradně jednotná hierarchie cgroups v2.',
          impact: 'breaking',
          actionHint:
            'Odstraňte z parametrů jádra případné systemd.unified_cgroup_hierarchy=0 a ověřte kompatibilitu starších JVM/kontejnerových runtime s cgroups v2.',
        },
        {
          title: 'Rychlý uživatelský restart systemctl soft-reboot (systemd 257)',
          el9Behavior:
            'Restart po aktualizaci knihoven či systémových démonů vyžadoval klasický restart jádra nebo selektivní restart služeb.',
          el10Behavior:
            'systemd 257 v EL10 podporuje systemctl soft-reboot, který restartuje celý userspace (PID 1 a všechny služby) bez resetu jádra a hardwaru.',
          impact: 'enhancement',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Working with systemd unit files',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_systemd_unit_files_to_customize_and_optimize_your_system/assembly_working-with-systemd-unit-files_working-with-systemd',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Starting and stopping a systemd unit',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/administer-starting_and_stopping_a_systemd_unit',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'Man Page: systemd.exec(5) — sandboxing a prostředí',
          url: 'https://www.freedesktop.org/software/systemd/man/systemd.exec.html',
          source: 'Man Page',
        },
        {
          title: 'Man Page: systemd-analyze(1) — verify a security',
          url: 'https://www.freedesktop.org/software/systemd/man/systemd-analyze.html',
          source: 'Man Page',
        },
      ],
    },
    {
      id: 'systemd-dropin-override',
      title: 'Drop-in přepisy (override.conf)',
      description:
        'Bezpečné přizpůsobení systémových jednotek v /etc/systemd/system/<jednotka>.service.d/override.conf pomocí systemctl edit, povinný reset ExecStart= a výchozí hardening httpd.service v EL10.',
      variables: [
        {
          key: 'unitName',
          label: 'Název systemd služby',
          defaultValue: 'httpd',
          kind: 'identifier',
          placeholder: 'httpd',
          hint: 'Název jednotky bez přípony .service (např. httpd)',
        },
        {
          key: 'binPath',
          label: 'Binární cesta v ExecStart=',
          defaultValue: '/usr/sbin/httpd',
          kind: 'path',
          placeholder: '/usr/sbin/httpd',
          hint: 'Absolutní cesta ke spustitelnému souboru služby',
        },
        {
          key: 'extraRWPath',
          label: 'Povolení zápisu (ReadWritePaths=)',
          defaultValue: '/srv/www-uploads',
          kind: 'path',
          placeholder: '/srv/www-uploads',
          hint: 'Doplňková cesta pro zápis dat při aktivním sandboxu',
        },
      ],
      scenarios: [
        {
          id: 'httpd-override-conf',
          title: 'Drop-in přepis (/etc/systemd/system/httpd.service.d/override.conf)',
          description:
            'Korektní přepsání příkazu ExecStart= pomocí prázdného resetovacího řádku a nastavení sandboxingu nad distribuční jednotkou /usr/lib/systemd/system/httpd.service.',
          filePath: '/etc/systemd/system/httpd.service.d/override.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'systemd_unit_file_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Vytvořeno bezpečně přes: systemctl edit httpd.service',
              kind: 'comment',
            },
            { code: '[Service]', kind: 'section' },
            {
              code: 'ExecStart=',
              kind: 'directive',
              paramId: 'execstart-reset',
              badge: 'critical',
            },
            {
              code: 'ExecStart={{binPath}} $OPTIONS -DFOREGROUND',
              kind: 'directive',
              paramId: 'execstart-new',
            },
            {
              code: 'ProtectHome=read-only',
              kind: 'directive',
              paramId: 'override-protect-home',
              badge: 'el10',
            },
            {
              code: 'ReadWritePaths={{extraRWPath}}',
              kind: 'directive',
              paramId: 'override-rw-paths',
              badge: 'security',
            },
            {
              code: 'LimitNOFILE=65536',
              kind: 'directive',
              paramId: 'limit-nofile',
            },
          ],
          parameters: [
            {
              id: 'execstart-reset',
              name: 'ExecStart= (reset příkazu)',
              syntax: 'ExecStart=',
              defaultValue: 'hodnota z /usr/lib/systemd/system/httpd.service',
              recommendedValue: 'ExecStart= (prázdný reset)',
              summary:
                'Prázdné přiřazení vymaže předchozí ExecStart= z distribuční jednotky před definicí nového.',
              explanation:
                'Pro všechny typy kromě Type=oneshot povoluje systemd pouze jeden příkaz ExecStart=. Pokud v override.conf uvedete nové ExecStart= bez předchozího prázdného řádku ExecStart=, načtení jednotky selže chybou „Service has more than one ExecStart= setting“.',
              category: 'Drop-in syntaxe',
              securityImpact: 'critical',
              manRef: 'systemd.service(5)',
            },
            {
              id: 'execstart-new',
              name: 'ExecStart= (nový příkaz)',
              syntax: 'ExecStart=/cesta [argumenty]',
              recommendedValue: '{{binPath}} $OPTIONS -DFOREGROUND',
              summary:
                'Definuje náhradní spouštěcí příkaz po vynulování původního ExecStart=.',
              explanation:
                'Zápis do drop-in souboru v /etc/systemd/system/ zachová původní soubor v /usr/lib/systemd/system/, takže aktualizace balíčku RPM vaše úpravy nepřepíše.',
              category: 'Drop-in syntaxe',
              securityImpact: 'info',
              manRef: 'systemd.service(5)',
            },
            {
              id: 'override-protect-home',
              name: 'ProtectHome (výchozí hardening v EL10)',
              syntax: 'ProtectHome=yes | read-only | no',
              defaultValue: 'no (EL9) / read-only (EL10 httpd)',
              recommendedValue: 'read-only',
              summary:
                'Omezuje přístup démona k adresářům /home a /root (v EL10 výchozí součást httpd.service).',
              explanation:
                'V AlmaLinuxu 10 přichází balíček httpd se zabudovaným sandboxem včetně ProtectHome=read-only, což brání zápisu webové aplikace do /home. Pokud potřebujete plný zákaz čtení z /home, nastavte v drop-inu ProtectHome=yes.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              el10Note:
                'AlmaLinux 10 zapíná u httpd.service ProtectHome=read-only a související sandbox direktivy již v distribuční jednotce (snižuje skóre systemd-analyze security zhruba o 3,2 bodu oproti EL9).',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'override-rw-paths',
              name: 'ReadWritePaths',
              syntax: 'ReadWritePaths=/cesta',
              recommendedValue: '{{extraRWPath}}',
              summary:
                'Uvolňuje zápis do dodatečného adresáře při zapnuté ochraně souborového systému.',
              explanation:
                'Pokud přecházíte na AlmaLinux 10 nebo aplikujete ProtectSystem=strict, povolte zápis uploadů nebo cache do vlastních adresářů mimo /var/www zde.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'limit-nofile',
              name: 'LimitNOFILE',
              syntax: 'LimitNOFILE=<pocet>',
              defaultValue: 'systémový limit (typicky 1024:524288)',
              recommendedValue: '65536',
              summary:
                'Zvyšuje limit otevřených souborových deskriptorů a síťových spojení pro službu.',
              explanation:
                'Drop-in override.conf je správné místo pro navyšování ulimit hodnot u jednotlivých služeb namísto globálních zásahů do /etc/security/limits.conf, které systemd démoni neaplikují.',
              category: 'Limity zdrojů',
              securityImpact: 'info',
              manRef: 'systemd.exec(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['systemd', 'httpd'],
          packagesEl10: ['systemd', 'httpd'],
          commands: [
            {
              label: 'Otevření drop-in editoru pro vybranou jednotku',
              command: 'systemctl edit {{unitName}}.service',
              note: 'Automaticky vytvoří adresář /etc/systemd/system/<služba>.service.d/override.conf a po uložení provede daemon-reload.',
            },
          ],
          notes:
            'Nikdy neupravujte soubory v /usr/lib/systemd/system/ — při aktualizaci RPM balíčku budou přepsány. Používejte výhradně drop-in soubory v /etc/systemd/system/*.d/.',
        },
        etcFiles: [
          {
            path: '/etc/systemd/system/httpd.service.d/override.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'systemd_unit_file_t',
            purpose: 'Lokální drop-in přepis nad distribuční jednotkou httpd.service',
          },
          {
            path: '/usr/lib/systemd/system/httpd.service',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'systemd_unit_file_t',
            purpose: 'Originální jednotka z RPM (slouží pouze ke čtení / referenci)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola výsledné syntaxe a zachycení duplicitního ExecStart=',
            command: 'systemd-analyze verify {{unitName}}.service',
            severity: 'verify',
          },
          {
            label: 'Výpis kompletní sloučené konfigurace včetně všech drop-inů',
            command: 'systemd-analyze cat-config systemd/system/{{unitName}}.service',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/systemd/system/httpd.service.d(/.*)?',
              type: 'systemd_unit_file_t',
              description: 'Drop-in konfigurační adresář jednotky',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Obnova SELinux kontextů po ručním vytvoření drop-in souboru',
              command:
                'restorecon -Rv /etc/systemd/system/{{unitName}}.service.d',
            },
            {
              label: 'Zobrazení sloučené definice přímo v systemctl',
              command: 'systemctl cat {{unitName}}.service',
              severity: 'verify',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola chyb parsování jednotky v žurnálu',
              command: 'journalctl -u {{unitName}}.service -n 30 --no-pager',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Drop-in přepis systemd jednotky upravuje pouze parametry spuštění démona; případná síťová pravidla firewalld pro konkrétní službu (např. http/https) řešte podle kapitoly 01 nebo 11.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Znovunačtení konfigurace systemd a restart služby',
            command: 'systemctl daemon-reload && systemctl restart {{unitName}}.service',
          },
          {
            label: 'Přehled všech aktivních drop-in přepisů v systému',
            command: 'systemd-delta --type=extended',
            severity: 'verify',
          },
          {
            label: 'Ověření reálných vlastností aplikovaných na jednotku',
            command:
              'systemctl show {{unitName}}.service -p ExecStart,ProtectHome,LimitNOFILE',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Výchozí sandboxing httpd.service v AlmaLinuxu 10',
          el9Behavior:
            'Jednotka httpd.service v AlmaLinuxu 9 nemá ve výchozí definici zapnuté sandboxové direktivy ProtectHome nebo ProtectSystem.',
          el10Behavior:
            'AlmaLinux 10 dodává httpd.service se zabudovaným hardeningem (např. ProtectHome=read-only), což snižuje bezpečnostní expozici přibližně o 3,2 bodu.',
          impact: 'security',
          actionHint:
            'Pokud webová aplikace zapisuje do /home/*/public_html, v EL10 narazí na read-only omezení již před SELinuxem — upravte chování čistě přes drop-in override.conf.',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Working with systemd unit files (drop-in soubory)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_systemd_unit_files_to_customize_and_optimize_your_system/assembly_working-with-systemd-unit-files_working-with-systemd',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Finding systemd service descriptions and dependencies',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/administer-finding_the_systemd_service_descriptions_and_dependencies',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'Man Page: systemd-analyze(1)',
          url: 'https://www.freedesktop.org/software/systemd/man/systemd-analyze.html',
          source: 'Man Page',
        },
      ],
    },
    {
      id: 'systemd-timers',
      title: 'Časovače (.timer a Type=oneshot)',
      description:
        'Spolehlivé plánování pravidelných úloh párem jednotek /etc/systemd/system/backup.timer a backup.service s podporou Persistent=true, náhodného rozptylu a kontrolou kalendářních výrazů.',
      variables: [
        {
          key: 'timerUnit',
          label: 'Název páru .timer / .service',
          defaultValue: 'backup',
          kind: 'identifier',
          placeholder: 'backup',
          hint: 'Společný základ názvu pro <název>.timer a <název>.service',
        },
        {
          key: 'scriptPath',
          label: 'Cesta k zálohovacímu skriptu',
          defaultValue: '/usr/local/sbin/run-backup.sh',
          kind: 'path',
          placeholder: '/usr/local/sbin/run-backup.sh',
          hint: 'Absolutní cesta ke spustitelnému skriptu',
        },
        {
          key: 'backupRoot',
          label: 'Cílový adresář záloh',
          defaultValue: '/var/backups/system',
          kind: 'path',
          placeholder: '/var/backups/system',
          hint: 'Adresář předaný skriptu a povolený v ReadWritePaths=',
        },
      ],
      scenarios: [
        {
          id: 'backup-timer-unit',
          title: 'Časovač (/etc/systemd/system/backup.timer)',
          description:
            'Definice plánu spouštění ve 02:00 s náhodným zpožděním a dohnáním zameškaného běhu po výpadku serveru (Persistent=true).',
          filePath: '/etc/systemd/system/backup.timer',
          owner: 'root',
          mode: '0644',
          selinuxType: 'systemd_unit_file_t',
          elVersion: 'both',
          lines: [
            { code: '[Unit]', kind: 'section' },
            {
              code: 'Description=Noční plánovač zálohy ({{timerUnit}})',
              kind: 'directive',
              paramId: 'timer-description',
            },
            { code: '', kind: 'blank' },
            { code: '[Timer]', kind: 'section' },
            {
              code: 'OnCalendar=*-*-* 02:00:00',
              kind: 'directive',
              paramId: 'on-calendar',
              badge: 'critical',
            },
            {
              code: 'Persistent=true',
              kind: 'directive',
              paramId: 'persistent',
            },
            {
              code: 'RandomizedDelaySec=15m',
              kind: 'directive',
              paramId: 'randomized-delay',
            },
            {
              code: 'AccuracySec=1min',
              kind: 'directive',
              paramId: 'accuracy-sec',
            },
            {
              code: 'Unit={{timerUnit}}.service',
              kind: 'directive',
              paramId: 'timer-unit-target',
            },
            { code: '', kind: 'blank' },
            { code: '[Install]', kind: 'section' },
            {
              code: 'WantedBy=timers.target',
              kind: 'directive',
              paramId: 'timer-wantedby',
            },
          ],
          parameters: [
            {
              id: 'timer-description',
              name: 'Description',
              syntax: 'Description=<popis>',
              recommendedValue: 'Noční plánovač zálohy ({{timerUnit}})',
              summary:
                'Popis časovače zobrazovaný ve výpisu systemctl list-timers.',
              explanation:
                'Usnadňuje orientaci mezi systémovými časovači (dnf-makecache, logrotate, certbot-renew) a vlastními úlohami.',
              category: 'Metadata',
              securityImpact: 'info',
              manRef: 'systemd.timer(5)',
            },
            {
              id: 'on-calendar',
              name: 'OnCalendar',
              syntax: 'OnCalendar=<kalendarni-vyraz>',
              recommendedValue: '*-*-* 02:00:00',
              summary:
                'Časový rozvrh spouštění úlohy podle reálných hodin (výchozí v lokálním časovém pásmu hostitele).',
              explanation:
                'Vždy výraz před nasazením otestujte přes systemd-analyze calendar "...". Formát podporuje i dny v týdnu (Mon..Fri *-*-* 02:00) nebo zkratky jako daily (půlnoc).',
              category: 'Plánování',
              securityImpact: 'warning',
              manRef: 'systemd.time(7)',
            },
            {
              id: 'persistent',
              name: 'Persistent',
              syntax: 'Persistent=true | false',
              defaultValue: 'false',
              recommendedValue: 'true',
              summary:
                'Při vypnutém serveru v době plánovaného běhu spustí úlohu ihned po příštím startu OS.',
              explanation:
                'Časové razítko posledního běhu se ukládá do /var/lib/systemd/timers/. Výborná náhrada za anacron u nočních záloh a údržby.',
              category: 'Spolehlivost',
              securityImpact: 'info',
              manRef: 'systemd.timer(5)',
            },
            {
              id: 'randomized-delay',
              name: 'RandomizedDelaySec',
              syntax: 'RandomizedDelaySec=<cas>',
              defaultValue: '0',
              recommendedValue: '15m',
              summary:
                'Přidává náhodné zpoždění (zde až 15 minut) proti souběžné špičce více VM najednou.',
              explanation:
                'Zabraňuje efektu „thundering herd“, kdy stovky virtuálních serverů začnou zálohovat nebo stahovat metadata ve stejnou vteřinu.',
              category: 'Rozložení zátěže',
              securityImpact: 'info',
              manRef: 'systemd.timer(5)',
            },
            {
              id: 'accuracy-sec',
              name: 'AccuracySec',
              syntax: 'AccuracySec=<cas>',
              defaultValue: '1min',
              recommendedValue: '1min',
              summary:
                'Maximální časové okno, v němž může systemd seskupit probuzení časovačů kvůli úspoře energie.',
              explanation:
                'Pokud úloha musí startovat s přesností na vteřiny, nastavte např. AccuracySec=1s.',
              category: 'Plánování',
              securityImpact: 'info',
              manRef: 'systemd.timer(5)',
            },
            {
              id: 'timer-unit-target',
              name: 'Unit',
              syntax: 'Unit=<jednotka>.service',
              defaultValue: 'shodný název jako .timer',
              recommendedValue: '{{timerUnit}}.service',
              summary:
                'Určuje cílovou .service jednotku aktivovanou při vypršení časovače.',
              explanation:
                'Implicitně se spouští služba se stejným jménem (backup.timer → backup.service). Explicitní uvedení zvyšuje čitelnost i při přejmenování.',
              category: 'Vazba',
              securityImpact: 'info',
              manRef: 'systemd.timer(5)',
            },
            {
              id: 'timer-wantedby',
              name: 'WantedBy (timers.target)',
              syntax: 'WantedBy=timers.target',
              recommendedValue: 'timers.target',
              summary:
                'Aktivuje časovač při startu systému (povoluje se výhradně .timer, nikoliv .service!).',
              explanation:
                'Častá chyba: administrátor povolí systemctl enable backup.service místo backup.timer, čímž se úloha spustí při každém bootu místo podle rozvrhu.',
              category: 'Aktivace',
              securityImpact: 'warning',
              manRef: 'systemd.timer(5)',
            },
          ],
        },
        {
          id: 'backup-service-unit',
          title: 'Dávková služba (/etc/systemd/system/backup.service)',
          description:
            'Spouštěná jednotka typu Type=oneshot (bez sekce [Install], protože životní cyklus řídí výhradně backup.timer).',
          filePath: '/etc/systemd/system/backup.service',
          owner: 'root',
          mode: '0644',
          selinuxType: 'systemd_unit_file_t',
          elVersion: 'both',
          lines: [
            { code: '[Unit]', kind: 'section' },
            {
              code: 'Description=Vykonání zálohy do {{backupRoot}}',
              kind: 'directive',
              paramId: 'svc-backup-desc',
            },
            { code: '', kind: 'blank' },
            { code: '[Service]', kind: 'section' },
            {
              code: 'Type=oneshot',
              kind: 'directive',
              paramId: 'type-oneshot',
              badge: 'critical',
            },
            {
              code: 'ExecStart={{scriptPath}} {{backupRoot}}',
              kind: 'directive',
              paramId: 'backup-execstart',
            },
            {
              code: 'ProtectSystem=strict',
              kind: 'directive',
              paramId: 'backup-protect-system',
            },
            {
              code: 'ReadWritePaths={{backupRoot}}',
              kind: 'directive',
              paramId: 'backup-rw-paths',
              badge: 'security',
            },
            {
              code: 'PrivateTmp=yes',
              kind: 'directive',
              paramId: 'backup-private-tmp',
            },
          ],
          parameters: [
            {
              id: 'svc-backup-desc',
              name: 'Description (jednotka úlohy)',
              syntax: 'Description=<popis>',
              recommendedValue: 'Vykonání zálohy do {{backupRoot}}',
              summary:
                'Popis spouštěné jednorázové zálohovací služby v záznamech journalctl.',
              explanation:
                'Spárovaná jednotka .service záměrně neobsahuje sekci [Install], protože ji aktivuje výhradně backup.timer.',
              category: 'Metadata',
              securityImpact: 'info',
              manRef: 'systemd.service(5)',
            },
            {
              id: 'type-oneshot',
              name: 'Type=oneshot',
              syntax: 'Type=oneshot',
              recommendedValue: 'oneshot',
              summary:
                'Jednorázová úloha, u níž systemd čeká na dokončení skriptu a kontroluje návratový kód.',
              explanation:
                'Na rozdíl od Type=simple nepovažuje systemd start za dokončený ihned po spuštění procesu. Další spuštění časovačem nemůže začít, dokud předchozí běh Type=oneshot neskončí.',
              category: 'Životní cyklus',
              securityImpact: 'warning',
              manRef: 'systemd.service(5)',
            },
            {
              id: 'backup-execstart',
              name: 'ExecStart (skript zálohy)',
              syntax: 'ExecStart=/cesta/ke/skriptu [argumenty]',
              recommendedValue: '{{scriptPath}} {{backupRoot}}',
              summary:
                'Absolutní cesta ke spustitelnému skriptu zálohy a cílovému adresáři.',
              explanation:
                'Skript musí mít platný shebang (#!/bin/bash) a nastavený příznak spuštění (chmod 0750).',
              category: 'Spouštění',
              securityImpact: 'info',
              selinuxNote:
                'Skript v /usr/local/sbin/ musí mít kontext bin_t (nebo usr_t/sbin_t), aby jej systemd dokázal spustit.',
              manRef: 'systemd.service(5)',
            },
            {
              id: 'backup-protect-system',
              name: 'ProtectSystem=strict',
              syntax: 'ProtectSystem=strict',
              recommendedValue: 'strict',
              summary:
                'Chrání systémové soubory před nechtěným zápisem nebo smazáním chybným zálohovacím skriptem.',
              explanation:
                'Zabraňuje katastrofám typu chybějící proměnná v příkazu rm -rf během automatizovaných skriptů.',
              category: 'Sandboxing',
              securityImpact: 'warning',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'backup-rw-paths',
              name: 'ReadWritePaths (cíl záloh)',
              syntax: 'ReadWritePaths=/cesta',
              recommendedValue: '{{backupRoot}}',
              summary:
                'Vyjímá cílový adresář záloh ze zákazu zápisu při ProtectSystem=strict.',
              explanation:
                'Bez tohoto řádku záloha selže při zápisu do cílového adresáře záloh s chybou Read-only file system.',
              category: 'Sandboxing',
              securityImpact: 'critical',
              manRef: 'systemd.exec(5)',
            },
            {
              id: 'backup-private-tmp',
              name: 'PrivateTmp',
              syntax: 'PrivateTmp=yes',
              recommendedValue: 'yes',
              summary:
                'Poskytuje skriptu soukromý dočasný adresář /tmp uvolněný ihned po skončení úlohy.',
              explanation:
                'Dočasné archivy nebo lock soubory v /tmp nezůstávají po skončení běhu na disku.',
              category: 'Sandboxing',
              securityImpact: 'info',
              manRef: 'systemd.exec(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['systemd'],
          packagesEl10: ['systemd'],
          commands: [
            {
              label: 'Kontrola stavu hlavního cíle časovačů',
              command: 'systemctl status timers.target --no-pager',
              severity: 'verify',
            },
          ],
        },
        etcFiles: [
          {
            path: '/etc/systemd/system/backup.timer',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'systemd_unit_file_t',
            purpose: 'Jednotka časovače definující kalendářní spouštění úlohy',
          },
          {
            path: '/etc/systemd/system/backup.service',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'systemd_unit_file_t',
            purpose: 'Spouštěná jednotka typu Type=oneshot bez sekce [Install]',
          },
        ],
        syntaxValidation: [
          {
            label: 'Ověření kalendářního výrazu a nejbližších budoucích běhů',
            command: 'systemd-analyze calendar "*-*-* 02:00:00"',
            severity: 'verify',
          },
          {
            label: 'Validace obou spárovaných jednotek',
            command:
              'systemd-analyze verify /etc/systemd/system/{{timerUnit}}.timer /etc/systemd/system/{{timerUnit}}.service',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/systemd/system/backup.timer',
              type: 'systemd_unit_file_t',
              description: 'Jednotka časovače',
            },
            {
              path: '{{scriptPath}}',
              type: 'bin_t',
              description: 'Spouštěný skript údržby/zálohy',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Obnova SELinux kontextů jednotek a skriptu',
              command:
                'restorecon -Rv /etc/systemd/system/{{timerUnit}}.* {{scriptPath}}',
            },
          ],
          troubleshooting: [
            {
              label: 'Společný výpis logů časovače i spouštěné služby',
              command:
                'journalctl -u {{timerUnit}}.timer -u {{timerUnit}}.service -n 50 --no-pager',
              severity: 'verify',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Lokální systemd časovače a jednorázové servisní úlohy neotvírají síťové porty.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Načtení a aktivace časovače (nikoliv .service!)',
            command:
              'systemctl daemon-reload && systemctl enable --now {{timerUnit}}.timer',
          },
          {
            label: 'Přehled naplánovaných časovačů a času příštího spuštění',
            command: 'systemctl list-timers --all',
            severity: 'verify',
          },
          {
            label: 'Okamžité ruční otestování zálohovací služby',
            command: 'systemctl start {{timerUnit}}.service',
          },
        ],
      },
      el10Notes: [
        {
          title: 'cgroups v2 limity zdrojů u časovačů v systemd 257 (EL10)',
          el9Behavior:
            'Časovačem spouštěné úlohy mohou omezovat CPU a paměť v cgroups v2 (systemd 252).',
          el10Behavior:
            'V EL10 (systemd 257) je k dispozici výhradně cgroups v2 (cgroups v1 bylo zcela odstraněno); direktivy jako CPUQuota= a MemoryMax= u zálohovacích Type=oneshot služeb pracují v jednotné hierarchii v2.',
          impact: 'info',
        },
      ],
      officialLinks: [
        {
          title: 'Man Page: systemd-analyze(1) — calendar a verify',
          url: 'https://www.freedesktop.org/software/systemd/man/systemd-analyze.html',
          source: 'Man Page',
        },
        {
          title: 'RHEL 9: Working with systemd unit files',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_systemd_unit_files_to_customize_and_optimize_your_system/assembly_working-with-systemd-unit-files_working-with-systemd',
          source: 'RHEL 9 Docs',
        },
      ],
    },
    {
      id: 'systemd-journald',
      title: 'Trvalé logy v journald.conf',
      description:
        'Konfigurace /etc/systemd/journald.conf pro uchování logů napříč restarty — vysvětlení těkavého chování výchozí volby Storage=auto na minimálním AlmaLinuxu 9 a 10.',
      variables: [
        {
          key: 'journalDir',
          label: 'Adresář trvalého žurnálu',
          defaultValue: '/var/log/journal',
          kind: 'path',
          placeholder: '/var/log/journal',
          hint: 'Výchozí adresář, jehož existence aktivuje trvalé logování',
        },
        {
          key: 'unitFilter',
          label: 'Služba pro ukázkový filtr logů',
          defaultValue: 'sshd',
          kind: 'identifier',
          placeholder: 'sshd',
          hint: 'Název systemd jednotky pro příkaz journalctl -u',
        },
      ],
      scenarios: [
        {
          id: 'journald-persistent',
          title: 'Trvalý žurnál (/etc/systemd/journald.conf)',
          description:
            'Přepnutí z výchozího těkavého ukládání v RAM (/run/log/journal/) na trvalé binární logy s limity kapacity disku.',
          filePath: '/etc/systemd/journald.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            { code: '[Journal]', kind: 'section' },
            {
              code: 'Storage=persistent',
              kind: 'directive',
              paramId: 'journal-storage',
              badge: 'critical',
            },
            {
              code: 'Compress=yes',
              kind: 'directive',
              paramId: 'journal-compress',
            },
            {
              code: 'SystemMaxUse=500M',
              kind: 'directive',
              paramId: 'system-max-use',
              badge: 'security',
            },
            {
              code: 'SystemKeepFree=1G',
              kind: 'directive',
              paramId: 'system-keep-free',
            },
            {
              code: 'MaxRetentionSec=1month',
              kind: 'directive',
              paramId: 'max-retention-sec',
            },
            {
              code: 'RateLimitIntervalSec=30s',
              kind: 'directive',
              paramId: 'rate-limit-interval',
            },
            {
              code: 'RateLimitBurst=10000',
              kind: 'directive',
              paramId: 'rate-limit-burst',
            },
          ],
          parameters: [
            {
              id: 'journal-storage',
              name: 'Storage',
              syntax: 'Storage=volatile | persistent | auto | none',
              defaultValue: 'auto',
              recommendedValue: 'persistent',
              summary:
                'Určuje, zda jsou binární logy ukládány do RAM (/run/log/journal) nebo trvale na disk (/var/log/journal).',
              explanation:
                'KRITICKÁ PAST na AlmaLinuxu 9 a 10: výchozí hodnota Storage=auto zapisuje na disk pouze tehdy, pokud adresář /var/log/journal/ již existuje. Na minimální instalaci AlmaLinuxu tento adresář chybí, takže logy končí jen v RAM (/run/log/journal/) a po restartu se smažou (journalctl -b -1 selže). Nastavení Storage=persistent adresář automaticky založí.',
              category: 'Úložiště logů',
              securityImpact: 'critical',
              selinuxNote:
                'Pokud vytváříte /var/log/journal ručně, vždy spusťte restorecon -Rv /var/log/journal (typ var_log_t).',
              el10Note:
                'Stejné chování platí i v AlmaLinuxu 10 (systemd 257): bez Storage=persistent nebo předem vytvořeného /var/log/journal zůstávají logy po minimální instalaci těkavé.',
              manRef: 'journald.conf(5)',
            },
            {
              id: 'journal-compress',
              name: 'Compress',
              syntax: 'Compress=yes | no',
              defaultValue: 'yes',
              recommendedValue: 'yes',
              summary:
                'Zapíná kompresi velkých datových objektů v binárních souborech žurnálu.',
              explanation:
                'Výrazně snižuje prostor na disku v /var/log/journal/ bez znatelného dopadu na výkon procesoru.',
              category: 'Optimalizace',
              securityImpact: 'info',
              manRef: 'journald.conf(5)',
            },
            {
              id: 'system-max-use',
              name: 'SystemMaxUse',
              syntax: 'SystemMaxUse=<velikost>',
              defaultValue: '10 % souborového systému (max 4 GiB)',
              recommendedValue: '500M',
              summary:
                'Horní limit diskového prostoru, který smějí zabrat trvalé logy v /var/log/journal/.',
              explanation:
                'Chrání oddíl /var před zaplněním při zapnutí trvalého žurnálu na menších root discích.',
              category: 'Limity kapacity',
              securityImpact: 'warning',
              manRef: 'journald.conf(5)',
            },
            {
              id: 'system-keep-free',
              name: 'SystemKeepFree',
              syntax: 'SystemKeepFree=<velikost>',
              defaultValue: '15 % souborového systému (max 4 GiB)',
              recommendedValue: '1G',
              summary:
                'Minimální volné místo na disku, které musí journald v /var/log/journal/ vždy ponechat.',
              explanation:
                'Při nedostatku místa automaticky rotuje a maže nejstarší archivní soubory žurnálu dříve, než dojde k pádu databází nebo OS.',
              category: 'Limity kapacity',
              securityImpact: 'warning',
              manRef: 'journald.conf(5)',
            },
            {
              id: 'max-retention-sec',
              name: 'MaxRetentionSec',
              syntax: 'MaxRetentionSec=<obdobi>',
              defaultValue: '0 (neomezeně časem)',
              recommendedValue: '1month',
              summary:
                'Maximální stáří záznamů v žurnálu před jejich automatickým vymazáním.',
              explanation:
                'Umožňuje dodržet interní politiku retence logů (např. 1month nebo 90d) nezávisle na velikostních limitech.',
              category: 'Retence',
              securityImpact: 'info',
              manRef: 'journald.conf(5)',
            },
            {
              id: 'rate-limit-interval',
              name: 'RateLimitIntervalSec',
              syntax: 'RateLimitIntervalSec=<cas>',
              defaultValue: '30s',
              recommendedValue: '30s',
              summary:
                'Časové okno pro vyhodnocování omezení záplavy logů od jedné služby.',
              explanation:
                'Brání zahlcení disku chybovou smyčkou jedné aplikace; po překročení limitu jsou nadbytečné řádky dočasně zahozeny se záznamem o potlačení.',
              category: 'Ochrana proti zahlcení',
              securityImpact: 'info',
              manRef: 'journald.conf(5)',
            },
            {
              id: 'rate-limit-burst',
              name: 'RateLimitBurst',
              syntax: 'RateLimitBurst=<pocet-zprav>',
              defaultValue: '10000',
              recommendedValue: '10000',
              summary:
                'Maximální počet zpráv jedné služby během intervalu RateLimitIntervalSec.',
              explanation:
                'Pro velmi podrobně logující laděné služby lze limit navýšit buď globálně zde, nebo přímo na konkrétní .service jednotce pomocí LogRateLimitBurst=.',
              category: 'Ochrana proti zahlcení',
              securityImpact: 'info',
              manRef: 'journald.conf(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['systemd'],
          packagesEl10: ['systemd'],
          commands: [
            {
              label: 'Kontrola balíčku systemd a adresáře žurnálu',
              command:
                'rpm -q systemd && ls -ld {{journalDir}} /run/log/journal 2>/dev/null || true',
              severity: 'verify',
              note: 'Na čerstvé minimální instalaci AlmaLinuxu adresář /var/log/journal ještě neexistuje a existuje jen /run/log/journal.',
            },
          ],
          notes:
            'Čistou alternativou k úpravě /etc/systemd/journald.conf je vložení drop-in souboru do /etc/systemd/journald.conf.d/10-persistent.conf.',
        },
        etcFiles: [
          {
            path: '/etc/systemd/journald.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Hlavní konfigurace žurnálu systemd-journald',
          },
          {
            path: '/etc/systemd/journald.conf.d/',
            owner: 'root',
            mode: '0755',
            selinuxContext: 'etc_t',
            purpose: 'Drop-in adresář pro modulární úpravy journald',
          },
        ],
        syntaxValidation: [
          {
            label: 'Výpis výsledné sloučené konfigurace journald',
            command: 'systemd-analyze cat-config systemd/journald.conf',
            severity: 'verify',
          },
          {
            label: 'Kontrola integrity binárních souborů žurnálu',
            command: 'journalctl --verify',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{journalDir}}(/.*)?',
              type: 'var_log_t',
              description: 'Trvalé úložiště binárních logů systemd-journald',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Obnova SELinux kontextu adresáře žurnálu',
              command: 'restorecon -Rv {{journalDir}}',
            },
          ],
          troubleshooting: [
            {
              label: 'Ověření přítomnosti úložiště na disku vs v RAM',
              command: 'ls -ldZ {{journalDir}} /run/log/journal 2>/dev/null || true',
              severity: 'verify',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Služba systemd-journald ukládá logy lokálně na disk a neotevírá síťové porty.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Restart služby a okamžité přelití logů z RAM na disk',
            command: 'systemctl restart systemd-journald && journalctl --flush',
          },
          {
            label: 'Výpis evidovaných startů OS (test trvalého žurnálu)',
            command: 'journalctl --list-boots',
            severity: 'verify',
          },
          {
            label: 'Aktuální velikost zabraného místa na disku',
            command: 'journalctl --disk-usage',
            severity: 'verify',
          },
          {
            label: 'Čtení logů vybrané služby z předchozího startu (-b -1)',
            command: 'journalctl -u {{unitFilter}} -b -1 --no-pager',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Výchozí Storage=auto a systemd 257 v EL10',
          el9Behavior:
            'Minimální instalace AlmaLinuxu 9 nemá adresář /var/log/journal/, proto Storage=auto ukládá logy těkavě do /run/log/journal/.',
          el10Behavior:
            'AlmaLinux 10 (systemd 257) zachovává Storage=auto a na minimální instalaci je žurnál nadále těkavý, dokud nezapnete Storage=persistent.',
          impact: 'info',
          actionHint:
            'V automatizaci (Kickstart/Ansible) nastavte Storage=persistent v /etc/systemd/journald.conf.d/10-persistent.conf a spusťte systemctl restart systemd-journald.',
        },
      ],
      officialLinks: [
        {
          title: 'Man Page: journald.conf(5)',
          url: 'https://www.freedesktop.org/software/systemd/man/journald.conf.html',
          source: 'Man Page',
        },
        {
          title: 'Man Page: systemd-analyze(1)',
          url: 'https://www.freedesktop.org/software/systemd/man/systemd-analyze.html',
          source: 'Man Page',
        },
        {
          title: 'RHEL 10: What’s New — Major Changes',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/whats_new-rhel_10_0_major_changes',
          source: 'RHEL 10 Docs',
        },
      ],
    },
  ],
};
