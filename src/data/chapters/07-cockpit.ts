import type { Chapter } from '../../types/content';

export const ch07: Chapter = {
  id: 'ch-07',
  number: 7,
  slug: 'cockpit',
  category: 'system',
  title: 'Cockpit (Web Console)',
  subtitle: 'Webová konzole, TLS certifikáty, reverzní proxy a socket activation',
  summary:
    'Kompletní konfigurace webové konzole Cockpit v AlmaLinuxu 9 a 10: /etc/cockpit/cockpit.conf (Origins, AllowMultiHost v EL10), /etc/cockpit/disallowed-users, správa TLS certifikátů v /etc/cockpit/ws-certs.d/ (.cert a .key, ověření přes cockpit-certificate-ensure) a změna portu v cockpit.socket.d/listen.conf se SELinux typem websm_port_t.',
  keyPaths: [
    '/etc/cockpit/cockpit.conf',
    '/etc/cockpit/disallowed-users',
    '/etc/cockpit/ws-certs.d/50-custom.cert',
    '/etc/systemd/system/cockpit.socket.d/listen.conf',
  ],
  defaultPorts: ['9090/tcp'],
  subtopics: [
    {
      id: 'cockpit-webservice',
      title: 'cockpit.conf a disallowed-users',
      description:
        'Hlavní konfigurace chování webové služby v /etc/cockpit/cockpit.conf (reverzní proxy Origins, časový limit neaktivity, AllowMultiHost v EL10) a omezení přihlášení v /etc/cockpit/disallowed-users.',
      variables: [
        {
          key: 'domain',
          label: 'Veřejné FQDN Cockpitu',
          defaultValue: 'cockpit.example.cz',
          kind: 'domain',
          placeholder: 'cockpit.example.cz',
          hint: 'Doména bez protokolu https:// a bez čísla portu',
        },
        {
          key: 'urlRoot',
          label: 'Podcesta UrlRoot',
          defaultValue: '/webconsole',
          kind: 'path',
          placeholder: '/webconsole',
          hint: 'Cesta s úvodním lomítkem bez mezer (např. /webconsole nebo /; prefixy /cockpit/ a /cockpit+ jsou vyhrazené)',
        },
        {
          key: 'cockpitPort',
          label: 'Port soketu Cockpitu',
          defaultValue: '9090',
          kind: 'port',
          placeholder: '9090',
          hint: 'Výchozí port Cockpit je 9090',
        },
        {
          key: 'blockedUser',
          label: 'Blokovaný lokální účet',
          defaultValue: 'svc_backup',
          kind: 'identifier',
          placeholder: 'svc_backup',
          hint: 'Účet přidaný do /etc/cockpit/disallowed-users',
        },
      ],
      scenarios: [
        {
          id: 'cockpit-conf-proxy',
          title: 'Reverzní proxy a multi-host (/etc/cockpit/cockpit.conf)',
          description:
            'Produkční nastavení pro provoz za HTTPS reverzní proxy (Nginx/HAProxy), časové odhlášení relace a povolení multi-host přepínání v EL10.',
          filePath: '/etc/cockpit/cockpit.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Hlavní konfigurace služby cockpit-ws (AlmaLinux 9 / 10)',
              kind: 'comment',
            },
            { code: '[WebService]', kind: 'section' },
            {
              code: 'Origins = https://{{domain}} wss://{{domain}} https://127.0.0.1:{{cockpitPort}}',
              kind: 'directive',
              paramId: 'origins',
              badge: 'security',
            },
            {
              code: 'ProtocolHeader = X-Forwarded-Proto',
              kind: 'directive',
              paramId: 'protocol-header',
            },
            {
              code: 'ForwardedForHeader = X-Forwarded-For',
              kind: 'directive',
              paramId: 'forwarded-for',
            },
            {
              code: 'AllowUnencrypted = false',
              kind: 'directive',
              paramId: 'allow-unencrypted',
              badge: 'security',
            },
            {
              code: 'UrlRoot = {{urlRoot}}',
              kind: 'directive',
              paramId: 'url-root',
            },
            {
              code: 'LoginTitle = AlmaLinux Správa serveru',
              kind: 'directive',
              paramId: 'login-title',
            },
            {
              code: 'MaxConcurrentConnections = 500',
              kind: 'directive',
              paramId: 'max-concurrent-connections',
              badge: 'el10',
            },
            {
              code: 'AllowMultiHost = yes',
              kind: 'directive',
              paramId: 'allow-multi-host',
              badge: 'el10',
            },
            { code: '', kind: 'blank' },
            { code: '[Session]', kind: 'section' },
            {
              code: 'IdleTimeout = 15',
              kind: 'directive',
              paramId: 'idle-timeout',
              badge: 'security',
            },
            {
              code: 'Banner = /etc/cockpit/issue.cockpit',
              kind: 'directive',
              paramId: 'banner',
            },
          ],
          parameters: [
            {
              id: 'origins',
              name: 'Origins',
              syntax: 'Origins = <url1> <url2> ...',
              defaultValue: 'https://<hostname>:9090',
              recommendedValue:
                'https://{{domain}} wss://{{domain}} https://127.0.0.1:{{cockpitPort}}',
              summary:
                'Seznam povolených HTTP a WebSocket původů (Origin) pro připojení k rozhraní Cockpit.',
              explanation:
                'Cockpit striktně kontroluje hlavičku Origin při otevírání WebSocket spojení. Za reverzní proxy bez tohoto nastavení spojení selže chybou „received request from bad Origin“. Uveďte jak https://, tak wss:// variantu veřejného jména.',
              category: 'Síť a proxy',
              securityImpact: 'critical',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'protocol-header',
              name: 'ProtocolHeader',
              syntax: 'ProtocolHeader = <hlavicka>',
              defaultValue: 'nenastaveno',
              recommendedValue: 'X-Forwarded-Proto',
              summary:
                'Určuje HTTP hlavičku od reverzní proxy nesoucí původní protokol (https/http).',
              explanation:
                'Pokud TLS ukončuje Nginx nebo HAProxy před Cockpitem, cockpit-ws potřebuje vědět, že klient přišel přes HTTPS, aby nevynucoval přesměrování a správně generoval zabezpečené cookie.',
              category: 'Síť a proxy',
              securityImpact: 'info',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'forwarded-for',
              name: 'ForwardedForHeader',
              syntax: 'ForwardedForHeader = <hlavicka>',
              defaultValue: 'nenastaveno',
              recommendedValue: 'X-Forwarded-For',
              summary:
                'Předává skutečnou IP adresu klienta do auditních záznamů a PAM autentizace služby cockpit.',
              explanation:
                'Bez této direktivy vidí Cockpit i PAM logy pouze adresu reverzní proxy (typicky 127.0.0.1). Nastavte pouze tehdy, když před Cockpitem stojí důvěryhodná proxy.',
              category: 'Audit a proxy',
              securityImpact: 'warning',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'allow-unencrypted',
              name: 'AllowUnencrypted',
              syntax: 'AllowUnencrypted = true | false',
              defaultValue: 'false',
              recommendedValue: 'false',
              summary:
                'Povoluje nebo zakazuje nešifrovaný HTTP přístup mimo localhost.',
              explanation:
                'Výchozí hodnota false přesměruje HTTP požadavky na HTTPS (výjimkou je loopback 127.0.0.0/8 a /ping). Hodnotu true zvažte jen tehdy, naslouchá-li cockpit.socket výhradně na 127.0.0.1 za TLS reverzní proxy.',
              category: 'Zabezpečení',
              securityImpact: 'critical',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'url-root',
              name: 'UrlRoot',
              syntax: 'UrlRoot = /cesta',
              defaultValue: '/',
              recommendedValue: '{{urlRoot}}',
              summary:
                'Kořenová cesta URL při publikování Cockpitu pod podadresářem za reverzní proxy.',
              explanation:
                'Umožňuje namapovat Cockpit například na https://domena/webconsole bez přepisování absolutních cest v proxy. Stejnou cestu pak použijte v location bloku Nginxu nebo ProxyPass v Apache. Pozor: v cockpit.conf(5) jsou prefixy /cockpit/ a /cockpit+ vyhrazené a nesmí se jako UrlRoot použít.',
              category: 'Síť a proxy',
              securityImpact: 'info',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'login-title',
              name: 'LoginTitle',
              syntax: 'LoginTitle = <text>',
              defaultValue: 'hostname systému',
              recommendedValue: 'AlmaLinux Správa serveru',
              summary:
                'Přepisuje nadpis zobrazený na přihlašovací obrazovce webové konzole.',
              explanation:
                'Pomáhá administrátorům okamžitě rozlišit produkční, testovací a záložní prostředí ještě před zadáním přihlašovacích údajů.',
              category: 'Rozhraní',
              securityImpact: 'info',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'max-concurrent-connections',
              name: 'MaxConcurrentConnections',
              syntax: 'MaxConcurrentConnections = <pocet>',
              defaultValue: '500 (EL9.9+ / EL10)',
              recommendedValue: '500',
              summary:
                'Omezuje maximální počet souběžných TLS a HTTP spojení k cockpit-ws.',
              explanation:
                'Chrání proces cockpit-ws před vyčerpáním deskriptorů souborů při zahlcení požadavky nebo DoS útoku na veřejně vystavené webové rozhraní.',
              category: 'Odolnost',
              securityImpact: 'warning',
              el10Note:
                'V RHEL/AlmaLinux 9.9+ a AlmaLinuxu 10 je výchozí limit 500 souběžných spojení.',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'allow-multi-host',
              name: 'AllowMultiHost',
              syntax: 'AllowMultiHost = yes | no',
              defaultValue: 'yes (EL9) / no (EL10)',
              recommendedValue: 'yes',
              summary:
                'Řídí možnost připojovat z jednoho rozhraní Cockpit další vzdálené servery přes SSH.',
              explanation:
                'V režimu multi-host umí lokální cockpit-ws otevírat SSH tunely na další uzly ze stejného přihlašovacího formuláře. Na samostatných uzlech bez role centrálního bastionu je bezpečnější hodnotu ponechat vypnutou.',
              category: 'Multi-host',
              securityImpact: 'warning',
              el10Note:
                'AlmaLinux 10 (Cockpit 322+) přepínání více hostitelů ve výchozím stavu zakazuje; pro bastion konzoli musíte AllowMultiHost = yes výslovně doplnit.',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'idle-timeout',
              name: 'IdleTimeout',
              syntax: 'IdleTimeout = <minuty>',
              defaultValue: '0 (vypnuto)',
              recommendedValue: '15',
              summary:
                'Počet minut nečinnosti uživatele, po jejichž uplynutí Cockpit relaci automaticky odhlásí.',
              explanation:
                'Snižuje riziko zneužití otevřené administrátorské relace v prohlížeči. Hodnota 0 automatické odhlašování zcela vypíná, což se na produkčních serverech nedoporučuje.',
              category: 'Relace',
              securityImpact: 'warning',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'banner',
              name: 'Banner',
              syntax: 'Banner = /cesta/k/souboru',
              defaultValue: 'nenastaveno',
              recommendedValue: '/etc/cockpit/issue.cockpit',
              summary:
                'Cesta k textovému souboru s bezpečnostním upozorněním před přihlášením.',
              explanation:
                'Obsah souboru se zobrazí na přihlašovací stránce (obdoba /etc/issue.net pro SSH). Nastavte práva 0644 (root:root), aby byl soubor čitelný i pro webovou službu cockpit-ws spouštěnou pod dynamickým uživatelem (DynamicUser=yes).',
              category: 'Relace',
              securityImpact: 'info',
              selinuxNote:
                'Soubor v /etc/cockpit/ musí nést výchozí kontext etc_t (ověřte příkazem restorecon).',
              manRef: 'cockpit.conf(5)',
            },
          ],
        },
        {
          id: 'cockpit-disallowed-users',
          title: 'Zákaz přihlášení (/etc/cockpit/disallowed-users)',
          description:
            'Seznam lokálních účtů odmítnutých na přihlašovací obrazovce Cockpitu. Od AlmaLinuxu 9.2+ je zde výchozím záznamem účet root.',
          filePath: '/etc/cockpit/disallowed-users',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Jeden uživatelský účet na řádek; účty zde uvedené se nemohou přihlásit',
              kind: 'comment',
            },
            {
              code: 'root',
              kind: 'directive',
              paramId: 'disallow-root',
              badge: 'security',
            },
            {
              code: '{{blockedUser}}',
              kind: 'directive',
              paramId: 'disallow-service-user',
            },
          ],
          parameters: [
            {
              id: 'disallow-root',
              name: 'root (výchozí zákaz)',
              syntax: 'root',
              defaultValue: 'přítomen od EL9.2+',
              recommendedValue: 'root',
              summary:
                'Blokuje přímé přihlášení uživatele root přes webovou konzoli Cockpit.',
              explanation:
                'Od RHEL/AlmaLinuxu 9.2 je root uveden v /etc/cockpit/disallowed-users již po instalaci. Administrátor se má přihlásit běžným účtem ze skupiny wheel a práva eskalovat až uvnitř rozhraní (tlačítko Administrative access přes sudo).',
              category: 'Řízení přístupu',
              securityImpact: 'critical',
              el10Note:
                'AlmaLinux 10 toto chování zachovává; pro nouzové povolení root přístupu stačí řádek root smazat a není nutný restart démona.',
              manRef: 'cockpit-ws(8)',
            },
            {
              id: 'disallow-service-user',
              name: 'Blokovaný uživatelský účet',
              syntax: '<username>',
              defaultValue: 'není uveden',
              recommendedValue: '{{blockedUser}}',
              summary:
                'Odmítne přihlášení konkrétního lokálního účtu bez ohledu na platnost hesla.',
              explanation:
                'Kromě tohoto seznamu Cockpit automaticky odmítá všechny účty, které nemají v /etc/passwd platný přihlašovací shell ze souboru /etc/shells (např. /sbin/nologin).',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'cockpit-ws(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: [
            'cockpit',
            'cockpit-storaged',
            'cockpit-podman',
            'cockpit-machines',
            'cockpit-files',
          ],
          packagesEl10: [
            'cockpit',
            'cockpit-storaged',
            'cockpit-podman',
            'cockpit-machines',
            'cockpit-files',
          ],
          commands: [
            {
              label: 'Instalace základního rozhraní Cockpit',
              command: 'dnf install -y cockpit',
              elVersion: 'both',
              note: 'Nainstaluje cockpit-ws, cockpit-bridge a cockpit-system (včetně síťového a SELinux modulu).',
            },
            {
              label: 'Volitelné moduly pro disky, kontejnery, VM a soubory',
              command:
                'dnf install -y cockpit-storaged cockpit-podman cockpit-machines cockpit-files',
              elVersion: 'both',
              note: 'Balíček cockpit-files byl zaveden v EL10 a backportován i do AlmaLinuxu 9 AppStream.',
            },
            {
              label: 'Kontrola virtuálních Provides balíčku cockpit-system',
              command: 'rpm -q --provides cockpit-system | grep cockpit-',
              elVersion: 'both',
              severity: 'verify',
              note: 'Ověřuje, že cockpit-networkmanager, cockpit-selinux, cockpit-kdump, cockpit-users a cockpit-systemd jsou součástí cockpit-system.',
            },
          ],
          notes:
            'Pozor na balíčkování: cockpit-networkmanager, cockpit-selinux, cockpit-kdump, cockpit-users a cockpit-systemd nejsou samostatné RPM balíčky, ale virtuální Provides balíčku cockpit-system. Na AlmaLinuxu 10 zůstává správce balíčků DNF 4 (4.20) bez DNF modularity.',
        },
        etcFiles: [
          {
            path: '/etc/cockpit/cockpit.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Hlavní INI konfigurace webové služby cockpit-ws a relací',
          },
          {
            path: '/etc/cockpit/disallowed-users',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose:
              'Seznam uživatelů se zákazem přihlášení do Cockpitu (root od EL9.2+)',
          },
          {
            path: '/etc/cockpit/issue.cockpit',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Text bezpečnostního banneru před přihlášením (volitelné)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola obsahu disallowed-users a oprávnění',
            command:
              'ls -l /etc/cockpit/cockpit.conf /etc/cockpit/disallowed-users && grep -Ev "^(#|$)" /etc/cockpit/disallowed-users',
            severity: 'verify',
          },
          {
            label: 'Lokální test HTTPS odpovědi přes nastavený UrlRoot',
            command: 'curl -kI https://127.0.0.1:{{cockpitPort}}{{urlRoot}}',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/cockpit(/.*)?',
              type: 'etc_t',
              description: 'Konfigurační soubory webové konzole Cockpit',
            },
          ],
          booleans: [],
          ports: [
            {
              type: 'websm_port_t',
              proto: 'tcp',
              port: '{{cockpitPort}}',
              note: 'Výchozí port služby cockpit-ws (9090/tcp)',
            },
          ],
          commands: [
            {
              label: 'Obnova výchozích SELinux kontextů v /etc/cockpit',
              command: 'restorecon -Rv /etc/cockpit',
            },
            {
              label: 'Ověření SELinux definice portu websm_port_t',
              command: 'semanage port -l | grep websm_port_t',
              severity: 'verify',
            },
          ],
          troubleshooting: [
            {
              label: 'Vyhledání případných SELinux zamítnutí pro cockpit',
              command: 'ausearch -m AVC,USER_AVC -ts recent',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['cockpit'],
          ports: ['{{cockpitPort}}/tcp'],
          commands: [
            {
              label: 'Povolení předdefinované služby cockpit (port 9090/tcp)',
              command:
                'firewall-cmd --permanent --add-service=cockpit && firewall-cmd --reload',
            },
            {
              label: 'Povolení vlastního TCP portu ve firewalld',
              command:
                'firewall-cmd --permanent --add-port={{cockpitPort}}/tcp && firewall-cmd --reload',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Povolení a spuštění aktivace soketem',
            command: 'systemctl enable --now cockpit.socket',
          },
          {
            label: 'Bezpečný restart běžící instance po úpravě cockpit.conf',
            command: 'systemctl try-restart cockpit',
            note: 'Pokud právě nikdo není přihlášen, cockpit.service neběží a příkaz try-restart zbytečně nespouští démona.',
          },
          {
            label: 'Logy webové služby a PAM autentizace',
            command:
              'journalctl -u cockpit -u "cockpit-wsinstance-https*" -n 50 --no-pager',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Multi-host přepínání v EL10 výchozně vypnuto',
          el9Behavior:
            'Připojování ke vzdáleným serverům přes SSH ze stejného webového rozhraní je v EL9 dostupné bez úpravy konfigurace.',
          el10Behavior:
            'AlmaLinux 10 výchozím nastavením multi-host přepínání vypíná a skrývá přepínač vzdálených uzlů.',
          impact: 'breaking',
          actionHint:
            'Pokud používáte centrální Cockpit pro správu více serverů, nastavte v /etc/cockpit/cockpit.conf pod [WebService] direktivu AllowMultiHost = yes.',
        },
        {
          title: 'Správce souborů cockpit-files a limit spojení 500',
          el9Behavior:
            'Správce souborů byl dostupný až po pozdějším backportu cockpit-files do AppStream a MaxConcurrentConnections přibylo až v 9.9.',
          el10Behavior:
            'AlmaLinux 10 standardně nabízí balíček cockpit-files a výchozí limit MaxConcurrentConnections = 500.',
          impact: 'enhancement',
        },
        {
          title: 'Odstranění pam_cockpit_cert v EL9.8+ a EL10',
          el9Behavior:
            'Starší verze EL9 obsahovaly samostatný PAM modul pam_cockpit_cert pro autentizaci klientským TLS certifikátem.',
          el10Behavior:
            'Modul pam_cockpit_cert byl odstraněn v EL9.8+ i EL10; certifikátová autentizace využívá moderní integraci SSSD/PAM.',
          impact: 'security',
          actionHint:
            'Zkontrolujte vlastní soubory v /etc/pam.d/cockpit, zda po migraci neobsahují zastaralý odkaz na pam_cockpit_cert.so.',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Managing systems using the web console',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_systems_using_the_rhel_9_web_console/index',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 9: Considerations in adopting RHEL 9 — The web console',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/considerations_in_adopting_rhel_9/assembly_the-web-console_considerations-in-adopting-rhel-9',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Planning the web console (AllowMultiHost)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/plan-the_web_console',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'Upstream Cockpit Guide: Multi-host a cockpit.conf',
          url: 'https://docs.cockpit-project.org/cockpit-guide/latest/guide/multi-host.html',
          source: 'Upstream Docs',
        },
      ],
    },
    {
      id: 'cockpit-ws-certs',
      title: 'TLS certifikáty v ws-certs.d a cockpit-certificate-ensure',
      description:
        'Nasazení vlastního TLS certifikátu v /etc/cockpit/ws-certs.d/ jako párových souborů .cert (0644 root:root) a .key (0600 root:root) a jejich ověření nástrojem /usr/libexec/cockpit-certificate-ensure --check (náhrada za odstraněný remotectl).',
      variables: [
        {
          key: 'domain',
          label: 'FQDN na certifikátu',
          defaultValue: 'cockpit.example.cz',
          kind: 'domain',
          placeholder: 'cockpit.example.cz',
          hint: 'Doména uvedená v SAN certifikátu',
        },
        {
          key: 'certSlug',
          label: 'Základ názvu .cert/.key',
          defaultValue: 'prod_portal',
          kind: 'identifier',
          placeholder: 'prod_portal',
          hint: 'Abecedně vyšší prefix než 0-self-signed.cert (např. 50-prod_portal.cert a 50-prod_portal.key)',
        },
        {
          key: 'certSource',
          label: 'Zdrojový PEM certifikát a řetězec',
          defaultValue: '/etc/pki/tls/certs/cockpit.pem',
          kind: 'path',
          placeholder: '/etc/pki/tls/certs/cockpit.pem',
          hint: 'Absolutní cesta k PEM souboru s certifikátem serveru a CA řetězcem',
        },
        {
          key: 'keySource',
          label: 'Zdrojový nezašifrovaný klíč',
          defaultValue: '/etc/pki/tls/private/cockpit.key',
          kind: 'path',
          placeholder: '/etc/pki/tls/private/cockpit.key',
          hint: 'Privátní klíč v PEM bez hesla (cockpit-tls nepodporuje heslo klíče)',
        },
      ],
      scenarios: [
        {
          id: 'ws-certs-bundle',
          title: 'Veřejný TLS certifikát (/etc/cockpit/ws-certs.d/50-custom.cert)',
          description:
            'Veřejná část páru pro cockpit-tls (0644 root:root): nejprve serverový certifikát a následně mezilehlé CA certifikáty. Párový privátní klíč patří do samostatného souboru 50-custom.key (0600 root:root).',
          filePath: '/etc/cockpit/ws-certs.d/50-custom.cert',
          owner: 'root',
          mode: '0644',
          selinuxType: 'cert_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Pořadí výběru: cockpit-tls načte abecedně nejvyšší *.cert nebo *.crt soubor a jeho párový *.key',
              kind: 'comment',
            },
            {
              code: '# Cíl instalace z {{certSource}}: /etc/cockpit/ws-certs.d/50-{{certSlug}}.cert (0644 root:root)',
              kind: 'comment',
              paramId: 'cert-precedence',
            },
            {
              code: '-----BEGIN CERTIFICATE-----',
              kind: 'directive',
              paramId: 'server-cert-pem',
            },
            {
              code: '# Serverový certifikát se SAN DNS:{{domain}} (list řetězce)',
              kind: 'comment',
            },
            { code: '-----END CERTIFICATE-----', kind: 'directive' },
            {
              code: '-----BEGIN CERTIFICATE-----',
              kind: 'directive',
              paramId: 'intermediate-ca-pem',
            },
            {
              code: '# Mezilehlý CA certifikát (Intermediate CA chain)',
              kind: 'comment',
            },
            { code: '-----END CERTIFICATE-----', kind: 'directive' },
          ],
          parameters: [
            {
              id: 'cert-precedence',
              name: 'Abecední priorita párových *.cert / *.key souborů',
              syntax: '/etc/cockpit/ws-certs.d/<nazev>.cert + <nazev>.key',
              defaultValue: '0-self-signed.cert + 0-self-signed.key',
              recommendedValue: '/etc/cockpit/ws-certs.d/50-{{certSlug}}.cert',
              summary:
                'Démon cockpit-tls vybere abecedně poslední soubor .cert nebo .crt a spáruje jej se souborem .key téhož jména.',
              explanation:
                'Cockpit načítá abecedně poslední soubor s příponou .cert nebo .crt spárovaný se souborem .key téhož jména; soubory s příponou .pem a soubory s jinou příponou jsou ignorovány. V /etc/cockpit/ws-certs.d/ proto nenechávejte staré zálohy .crt (např. 99-old.crt, které by přepsaly 50-custom.cert nebo bez odpovídajícího 99-old.key způsobily pád služby). Výchozí samopodepsaný certifikát se jmenuje 0-self-signed.cert (FreeIPA používá 10-ipa.cert), proto v AlmaLinuxu držte konvenci 50-custom.cert (0644 root:root) + 50-custom.key (0600 root:root). Poznámka: nástroj remotectl byl z Cockpitu odstraněn již ve verzi 252 (před EL9) a nahrazen příkazem /usr/libexec/cockpit-certificate-ensure --check, který sloučené soubory (.cert s klíčem v jednom souboru) odmítá.',
              category: 'Certifikáty',
              securityImpact: 'info',
              selinuxNote:
                'Pokud soubor zkopírujete z /tmp nebo /root, vždy spusťte restorecon -Rv /etc/cockpit/ws-certs.d pro nastavení kontextu cert_t.',
              manRef: 'cockpit-tls(8)',
            },
            {
              id: 'server-cert-pem',
              name: 'Serverový certifikát (PEM)',
              syntax: '-----BEGIN CERTIFICATE----- ...',
              recommendedValue: '{{domain}}',
              summary:
                'První PEM blok v .cert souboru musí být koncový certifikát serveru se správným SAN.',
              explanation:
                'Moderní prohlížeče i vnitropodnikové stanice vyžadují v certifikátu rozšíření Subject Alternative Name (SAN) odpovídající veřejnému FQDN serveru. Do souboru .cert vložte koncový certifikát jako první.',
              category: 'TLS řetězec',
              securityImpact: 'warning',
              el10Note:
                'V AlmaLinuxu 10 jsou podpisy SHA-1 v certifikátech systémem odmítnuty v rámci kryptografické politiky DEFAULT (SECLEVEL=2).',
              manRef: 'cockpit-ws(8)',
            },
            {
              id: 'intermediate-ca-pem',
              name: 'Mezilehlý CA řetězec (Chain)',
              syntax: '-----BEGIN CERTIFICATE----- ...',
              recommendedValue: 'Řetězec mezilehlých CA certifikátů (volitelné)',
              summary:
                'Volitelné, avšak v produkci nutné bloky mezilehlých certifikačních autorit.',
              explanation:
                'Pokud váš certifikát vydala podřízená CA (např. Let’s Encrypt nebo interní firemní CA), připojte její veřejný certifikát bezprostředně za serverový certifikát do stejného .cert souboru.',
              category: 'TLS řetězec',
              securityImpact: 'info',
              manRef: 'cockpit-tls(8)',
            },
          ],
        },
        {
          id: 'ws-certs-key',
          title: 'Párový privátní klíč (/etc/cockpit/ws-certs.d/50-custom.key)',
          description:
            'Oddělený nezašifrovaný privátní klíč (0600 root:root) spárovaný názvem s 50-custom.cert. Čte jej přímo cockpit-tls jako root.',
          filePath: '/etc/cockpit/ws-certs.d/50-custom.key',
          owner: 'root',
          mode: '0600',
          selinuxType: 'cert_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Párový privátní klíč k /etc/cockpit/ws-certs.d/50-{{certSlug}}.cert',
              kind: 'comment',
            },
            {
              code: '# Zdroj {{keySource}} nainstalujte jako root:root s právy 0600 (skupina cockpit-ws v EL9/EL10 neexistuje)',
              kind: 'comment',
              paramId: 'key-pairing-perms',
            },
            {
              code: '-----BEGIN PRIVATE KEY-----',
              kind: 'directive',
              paramId: 'private-key-pem',
              badge: 'critical',
            },
            {
              code: '# Nezašifrovaný PKCS#8/RSA privátní klíč bez hesla',
              kind: 'comment',
            },
            { code: '-----END PRIVATE KEY-----', kind: 'directive' },
          ],
          parameters: [
            {
              id: 'key-pairing-perms',
              name: 'Párové pojmenování a práva 0600 root:root',
              syntax: 'install -o root -g root -m 0600 <klic> /etc/cockpit/ws-certs.d/50-<nazev>.key',
              defaultValue: '0600 root:root (0-self-signed.key)',
              recommendedValue: '/etc/cockpit/ws-certs.d/50-{{certSlug}}.key',
              summary:
                'Klíč musí mít stejný základ jména jako .cert soubor a práva 0600 pro root:root.',
              explanation:
                'Webová služba cockpit-ws běží pod systemd DynamicUser=yes, takže v moderním AlmaLinuxu 9 a 10 neexistuje statický uživatel ani skupina cockpit-ws. Soubory certifikátu i klíče otevírá démon cockpit-tls s právy root ještě před shozením privilegií — proto nastavte vlastníka root:root (nikoliv neexistující skupinu cockpit-ws) a mód 0600 na .key.',
              category: 'Oprávnění a párování',
              securityImpact: 'warning',
              selinuxNote:
                'Stejně jako soubor .cert musí i .key nést SELinux typ cert_t (ověřte přes ls -lZ a opravte pomocí restorecon -Rv).',
              manRef: 'cockpit-tls(8)',
            },
            {
              id: 'private-key-pem',
              name: 'Nezašifrovaný privátní klíč',
              syntax: '-----BEGIN PRIVATE KEY----- ...',
              recommendedValue: 'Nezašifrovaný PEM klíč bez hesla (0600 root:root)',
              summary:
                'Privátní klíč v PEM formátu bez hesla uložený v samostatném párovém souboru .key.',
              explanation:
                'Služba cockpit-tls neumí interaktivně zadat heslo k šifrovanému klíči. V moderním Cockpitu (EL9 a EL10) neukládejte klíč do sloučeného .cert souboru ani nehledejte zrušený příkaz remotectl (odstraněn v Cockpitu 252) — platnost a spárování .cert + .key ověřuje /usr/libexec/cockpit-certificate-ensure --check.',
              category: 'Kryptografie',
              securityImpact: 'critical',
              manRef: 'cockpit-tls(8)',
            },
          ],
        },
        {
          id: 'cockpit-client-cert-auth',
          title: 'Klientská certifikátová autentizace (/etc/cockpit/cockpit.conf)',
          description:
            'Povolení přihlášení pomocí čipové karty nebo klientského TLS certifikátu a nastavení cesty webového rámce v cockpit-ws.',
          filePath: '/etc/cockpit/cockpit.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            { code: '[WebService]', kind: 'section' },
            {
              code: 'ClientCertAuthentication = yes',
              kind: 'directive',
              paramId: 'client-cert-auth',
              badge: 'security',
            },
            {
              code: 'Shell = /shell/index.html',
              kind: 'directive',
              paramId: 'shell-setting',
            },
          ],
          parameters: [
            {
              id: 'client-cert-auth',
              name: 'ClientCertAuthentication',
              syntax: 'ClientCertAuthentication = yes | no',
              defaultValue: 'no',
              recommendedValue: 'yes',
              summary:
                'Zapíná vyžadování nebo akceptaci klientského TLS certifikátu při navazování spojení.',
              explanation:
                'Po zapnutí si cockpit-tls vyžádá od prohlížeče klientský certifikát a předá jej PAM/SSSD ke zmapování na lokální nebo doménový účet (např. ve FreeIPA/IdM).',
              category: 'Autentizace',
              securityImpact: 'warning',
              el10Note:
                'Samostatný modul pam_cockpit_cert byl z EL9.8+ a EL10 odstraněn; mapování klientských certifikátů zajišťuje SSSD a standardní PAM.',
              manRef: 'cockpit.conf(5)',
            },
            {
              id: 'shell-setting',
              name: 'Shell',
              syntax: 'Shell = /relativni/url/shellu',
              defaultValue: '/shell/index.html',
              recommendedValue: '/shell/index.html',
              summary:
                'Určuje relativní URL cestu hlavní HTML kostry webového rozhraní (UI shell frame) po přihlášení.',
              explanation:
                'Podle manuálu cockpit.conf(5) představuje Shell v sekci [WebService] relativní URL webové komponenty rozhraní (výchozí /shell/index.html), nikoliv systémový terminálový shell z /etc/passwd! Nikdy sem neuvádějte /bin/bash ani /bin/sh — taková hodnota rozbije načtení webového rozhraní Cockpitu po přihlášení.',
              category: 'Webové rozhraní',
              securityImpact: 'warning',
              manRef: 'cockpit.conf(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['cockpit', 'cockpit-ws', 'openssl'],
          packagesEl10: ['cockpit', 'cockpit-ws', 'openssl'],
          commands: [
            {
              label: 'Ověření nainstalovaných balíčků cockpit-ws a openssl',
              command: 'dnf install -y cockpit-ws openssl',
            },
          ],
          notes:
            'Nástroj /usr/libexec/cockpit-certificate-ensure je součástí balíčku cockpit-ws a nahrazuje starší utilitu remotectl (odstraněnou v Cockpitu 252 před vydáním EL9). Služba cockpit-ws běží pod DynamicUser=yes a certifikáty čte cockpit-tls jako root (žádná statická skupina cockpit-ws v EL9/EL10 neexistuje).',
        },
        etcFiles: [
          {
            path: '/etc/cockpit/ws-certs.d/50-custom.cert',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'cert_t',
            purpose:
              'Vlastní veřejný TLS certifikát a CA řetězec (PEM, vlastník root:root) s vyšší abecední prioritou než 0-self-signed.cert',
          },
          {
            path: '/etc/cockpit/ws-certs.d/50-custom.key',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'cert_t',
            purpose:
              'Párový nezašifrovaný privátní klíč v PEM (vlastník root:root) čtený procesem cockpit-tls jako root',
          },
          {
            path: '/etc/cockpit/ws-certs.d/0-self-signed.cert',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'cert_t',
            purpose:
              'Automaticky generovaný samopodepsaný certifikát při prvním spuštění (vlastník root:root, spolu s 0-self-signed.key v módu 0600)',
          },
          {
            path: '/etc/cockpit/cockpit.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose:
              'Konfigurace klientské certifikátové autentizace (ClientCertAuthentication) a relativní cesty UI rámce (Shell)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Validace spárovaných TLS souborů (.cert + .key) přes cockpit-certificate-ensure',
            command: '/usr/libexec/cockpit-certificate-ensure --check',
            severity: 'verify',
            note: 'Ověří čitelnost, oprávnění a spárování .cert a .key v /etc/cockpit/ws-certs.d/ (sloučený .cert s klíčem příkaz --check odmítne).',
          },
          {
            label: 'Kontrola obsahu zdrojového certifikátu a privátního klíče',
            command:
              'openssl x509 -in {{certSource}} -noout -text | grep -E "Subject:|DNS:|Not After" && openssl pkey -in {{keySource}} -check -noout',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/cockpit/ws-certs.d(/.*)?',
              type: 'cert_t',
              description: 'Certifikáty (.cert) a privátní klíče (.key) pro TLS démon cockpit-tls',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Instalace párového TLS certifikátu (.cert 0644) a klíče (.key 0600) s obnovou SELinuxu',
              command:
                'install -o root -g root -m 0644 {{certSource}} /etc/cockpit/ws-certs.d/50-{{certSlug}}.cert \\\n  && install -o root -g root -m 0600 {{keySource}} /etc/cockpit/ws-certs.d/50-{{certSlug}}.key \\\n  && restorecon -Rv /etc/cockpit/ws-certs.d',
              note: 'Vlastník je vždy root:root (cockpit-tls čte klíče jako root a skupina cockpit-ws neexistuje).',
            },
            {
              label: 'Ověření aktivního páru certifikát + klíč nástrojem Cockpitu',
              command: '/usr/libexec/cockpit-certificate-ensure --check',
              severity: 'verify',
              note: 'Nulový návratový kód potvrzuje správné párování 50-{{certSlug}}.cert a 50-{{certSlug}}.key.',
            },
            {
              label: 'Kontrola oprávnění a SELinux kontextu certifikátů',
              command: 'ls -lZ /etc/cockpit/ws-certs.d/',
              severity: 'verify',
            },
          ],
          troubleshooting: [
            {
              label: 'Diagnostika odmítnutého klíče v logu Cockpitu',
              command:
                'journalctl -u cockpit -u "cockpit-wsinstance-https*" -n 40 --no-pager',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Výměna TLS certifikátu v /etc/cockpit/ws-certs.d/ neotevírá nové síťové porty; provoz dál využívá stávající socket na portu 9090/tcp (nebo upravený port v listen.conf).',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Načtení nového certifikátu službou cockpit',
            command: 'systemctl try-restart cockpit',
          },
          {
            label: 'Vzdálené ověření prezentovaného certifikátu přes OpenSSL',
            command:
              'openssl s_client -connect {{domain}}:9090 -servername {{domain}} </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Zákaz SHA-1 podpisů v certifikátech (EL10 crypto-policies)',
          el9Behavior:
            'Systémová politika DEFAULT v EL9 již omezuje SHA-1, ale starší certifikáty mohly projít v režimu LEGACY nebo se specifickým nastavením.',
          el10Behavior:
            'AlmaLinux 10 zcela odstraňuje SHA1.pmod a politika DEFAULT (SECLEVEL=2) striktně odmítá jakýkoliv TLS certifikát podepsaný pomocí SHA-1.',
          impact: 'security',
          actionHint:
            'Pro certifikáty v /etc/cockpit/ws-certs.d/ používejte výhradně SHA-256/SHA-384 (RSA >= 2048 bitů nebo ECDSA P-256).',
        },
      ],
      officialLinks: [
        {
          title: 'Upstream Cockpit Manual (HTTPS, ws-certs.d a konfigurace)',
          url: 'https://docs.cockpit-project.org/cockpit-guide/latest/guide/cockpit-manual.html',
          source: 'Upstream Docs',
        },
        {
          title: 'RHEL 9: Getting started with the RHEL 9 web console',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_systems_using_the_rhel_9_web_console/getting-started-with-the-rhel-9-web-console_system-management-using-the-rhel-9-web-console',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Administer — Getting started with the web console',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/administer-getting_started_with_the_rhel_web_console',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'cockpit-socket-selinux',
      title: 'Změna portu, cockpit.socket a SELinux',
      description:
        'Úprava naslouchajícího portu a IP adresy pomocí systemd drop-in souboru /etc/systemd/system/cockpit.socket.d/listen.conf, registrace portu v SELinux (websm_port_t) a otevření ve firewalld.',
      variables: [
        {
          key: 'bindIp',
          label: 'IP adresa rozhraní správy',
          defaultValue: '192.168.10.20',
          kind: 'ip',
          placeholder: '192.168.10.20',
          hint: 'IPv4 adresa interní management sítě (případně 0.0.0.0 pro všechna rozhraní)',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$',
        },
        {
          key: 'cockpitPort',
          label: 'Nový TCP port Cockpitu',
          defaultValue: '9091',
          kind: 'port',
          placeholder: '9091',
          hint: 'Nezařazený TCP port 1–65535 (např. 9091 pro semanage port -a; pro 443 nebo 8443 nutné -m)',
        },
      ],
      scenarios: [
        {
          id: 'cockpit-socket-listen',
          title: 'Drop-in soketu (/etc/systemd/system/cockpit.socket.d/listen.conf)',
          description:
            'Přepis výchozího portu 9090 a vazba na konkrétní management IP adresu bez modifikace vendor souboru v /usr/lib/systemd/system/.',
          filePath: '/etc/systemd/system/cockpit.socket.d/listen.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'systemd_unit_file_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Drop-in přepis pro cockpit.socket (vytvořte přes systemctl edit cockpit.socket)',
              kind: 'comment',
            },
            { code: '[Socket]', kind: 'section' },
            {
              code: 'ListenStream=',
              kind: 'directive',
              paramId: 'listen-stream-reset',
              badge: 'critical',
            },
            {
              code: 'ListenStream={{bindIp}}:{{cockpitPort}}',
              kind: 'directive',
              paramId: 'listen-stream-custom',
              badge: 'selinux',
            },
            {
              code: 'FreeBind=yes',
              kind: 'directive',
              paramId: 'free-bind',
            },
          ],
          parameters: [
            {
              id: 'listen-stream-reset',
              name: 'ListenStream= (reset výchozího portu)',
              syntax: 'ListenStream=',
              defaultValue: '9090 (v /usr/lib/systemd/system/cockpit.socket)',
              recommendedValue: 'ListenStream= (prázdný reset)',
              summary:
                'Prázdné přiřazení ListenStream= vynuluje seznam portů zděděný z původní jednotky.',
              explanation:
                'Direktiva ListenStream= je v systemd aditivní (seznam hodnot). Pokud prázdný řádek ListenStream= vynecháte, Cockpit bude i nadále naslouchat na výchozím portu 9090 současně s novým portem!',
              category: 'Socket systemd',
              securityImpact: 'critical',
              manRef: 'systemd.socket(5)',
            },
            {
              id: 'listen-stream-custom',
              name: 'ListenStream= (vlastní IP a port)',
              syntax: 'ListenStream=[IP:]port',
              defaultValue: '9090',
              recommendedValue: '{{bindIp}}:{{cockpitPort}}',
              summary:
                'Definuje novou IP adresu a TCP port, na kterém systemd přijímá spojení pro Cockpit.',
              explanation:
                'Vázání na vyhrazenou management IPv4 adresu omezí plochu útoku jen na správní VLAN. Pokud používáte IPv6 adresu, systemd vyžaduje zápis s hranatými závorkami (např. ListenStream=[2001:db8::1]:9090). Nezapomeňte před restartem cockpit.socket povolit port v SELinuxu jako websm_port_t, jinak bind selže chybou Permission denied.',
              category: 'Socket systemd',
              securityImpact: 'warning',
              selinuxNote:
                'Pro dosud nezařazený port (např. 9091) použijte semanage port -a -t websm_port_t -p tcp <port>. Pokud ale přepínáte Cockpit na již definovaný port (např. 443 nebo 8443 patřící pod http_port_t), použijte -m (semanage port -m -t websm_port_t -p tcp 443), jinak -a skončí chybou ValueError: Port already defined.',
              manRef: 'systemd.socket(5)',
            },
            {
              id: 'free-bind',
              name: 'FreeBind',
              syntax: 'FreeBind = yes | no',
              defaultValue: 'no',
              recommendedValue: 'yes',
              summary:
                'Umožňuje navázat socket na konkrétní IP adresu dříve, než se při startu OS plně inicializuje síťové rozhraní.',
              explanation:
                'Velmi důležité při vázání konkrétní IPv4/IPv6 adresy místo 0.0.0.0: pokud NetworkManager zvedne adresu až po startu sockets.target, bez FreeBind=yes může cockpit.socket přejít do stavu failed.',
              category: 'Spolehlivost startu',
              securityImpact: 'info',
              manRef: 'systemd.socket(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['cockpit', 'policycoreutils-python-utils', 'firewalld'],
          packagesEl10: ['cockpit', 'policycoreutils-python-utils', 'firewalld'],
          commands: [
            {
              label: 'Instalace SELinux a firewalld nástrojů pro změnu portu',
              command: 'dnf install -y cockpit policycoreutils-python-utils firewalld',
            },
          ],
          notes:
            'Balíček policycoreutils-python-utils dodává příkaz semanage (není součástí minimální instalace AlmaLinuxu).',
        },
        etcFiles: [
          {
            path: '/etc/systemd/system/cockpit.socket.d/listen.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'systemd_unit_file_t',
            purpose: 'Drop-in přepis adresy a portu pro cockpit.socket',
          },
          {
            path: '/usr/lib/systemd/system/cockpit.socket',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'systemd_unit_file_t',
            purpose: 'Výchozí jednotka z RPM balíčku (nikdy neupravujte přímo)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Validace syntaxe a závislostí socket jednotky',
            command: 'systemd-analyze verify cockpit.socket',
            severity: 'verify',
          },
          {
            label: 'Výpis výsledné sloučené konfigurace cockpit.socket',
            command: 'systemd-analyze cat-config systemd/system/cockpit.socket',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/systemd/system/cockpit.socket.d(/.*)?',
              type: 'systemd_unit_file_t',
              description: 'Drop-in soubory systemd jednotek',
            },
          ],
          booleans: [],
          ports: [
            {
              type: 'websm_port_t',
              proto: 'tcp',
              port: '{{cockpitPort}}',
              note: 'Vlastní port pro webovou konzoli Cockpit (pro nezařazený port 9091 použijte -a; pro 443 nebo 8443 z http_port_t je nutné -m místo -a)',
            },
          ],
          commands: [
            {
              label: 'Přiřazení nového (dosud nedefinovaného) portu typu websm_port_t',
              command:
                'semanage port -a -t websm_port_t -p tcp {{cockpitPort}}',
              note: 'Pro nový dosud nezařazený port (např. 9091) použijte -a.',
            },
            {
              label: 'Úprava již existujícího portu (např. 443 nebo 8443 z http_port_t na websm_port_t)',
              command: 'semanage port -m -t websm_port_t -p tcp 443',
              severity: 'warning',
              note: 'Pokud port již patří jinému typu (např. 443 nebo 8443 = http_port_t), použijte přepínač -m (modify), jinak semanage -a selže s chybou ValueError: Port already defined.',
            },
            {
              label: 'Kontrola registrovaných portů websm_port_t',
              command: 'semanage port -l | grep websm_port_t',
              severity: 'verify',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola AVC zamítnutí při selhání bindu cockpit.socket',
              command: 'ausearch -m AVC -ts recent',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['cockpit'],
          ports: ['{{cockpitPort}}/tcp'],
          commands: [
            {
              label: 'Otevření nového portu Cockpitu ve firewalld',
              command:
                'firewall-cmd --permanent --add-port={{cockpitPort}}/tcp && firewall-cmd --reload',
            },
            {
              label: 'Volitelné odebrání výchozí služby cockpit (port 9090), není-li potřeba',
              command:
                'firewall-cmd --permanent --remove-service=cockpit && firewall-cmd --reload',
              severity: 'warning',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Znovunačtení systemd a restart socketu na novém portu',
            command: 'systemctl daemon-reload && systemctl restart cockpit.socket',
          },
          {
            label: 'Ověření aktivního naslouchajícího socketu přes ss',
            command: "ss -tulpn 'sport = :{{cockpitPort}}'",
            severity: 'verify',
          },
          {
            label: 'Kontrola stavu socket jednotky',
            command: 'systemctl status cockpit.socket --no-pager',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'systemd 257 a čistý nftables firewalld v EL10',
          el9Behavior:
            'Správa drop-inu běží pod systemd 252 a firewalld spolupracuje s nftables (legacy iptables balíčky jsou ještě volitelně dostupné).',
          el10Behavior:
            'AlmaLinux 10 nasazuje systemd 257 (čistě cgroups v2) a odstraňuje iptables; konfigurace přes firewalld a drop-iny cockpit.socket.d/listen.conf je beze změny plně podporována.',
          impact: 'info',
        },
      ],
      officialLinks: [
        {
          title: 'Upstream Cockpit Guide: TCP Port and Address (listen.conf)',
          url: 'https://docs.cockpit-project.org/cockpit-guide/latest/guide/listen.html',
          source: 'Upstream Docs',
        },
        {
          title: 'Upstream Cockpit Manual',
          url: 'https://docs.cockpit-project.org/cockpit-guide/latest/guide/cockpit-manual.html',
          source: 'Upstream Docs',
        },
        {
          title: 'RHEL 9: Managing systems using the web console',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_systems_using_the_rhel_9_web_console/index',
          source: 'RHEL 9 Docs',
        },
      ],
    },
  ],
};
