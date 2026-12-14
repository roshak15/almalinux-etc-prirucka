import type { Chapter } from '../../types/content';

export const httpNginxChapter: Chapter = {
  id: 'ch-01',
  number: 1,
  slug: 'http-nginx',
  category: 'services',
  title: 'HTTP & Nginx',
  subtitle: 'Apache httpd a Nginx na AlmaLinux 9 a 10',
  summary:
    'Kompletní konfigurace webových serverů Apache httpd (/etc/httpd/) a Nginx (/etc/nginx/) podle konvencí AlmaLinux OS: virtuální hostitelé, moduly MPM, reverzní proxy, SELinux kontexty a booleany (doména httpd_t), firewalld a klíčové změny v AlmaLinux 10 (sandbox httpd.service, návrat mod_security 2.9.14 v 10.3 a nemodulární nginx 1.26.3).',
  keyPaths: [
    '/etc/httpd/conf/httpd.conf',
    '/etc/httpd/conf.d/vhost.conf',
    '/etc/httpd/conf.modules.d/00-mpm.conf',
    '/etc/httpd/conf.modules.d/00-base.conf',
    '/etc/nginx/nginx.conf',
    '/etc/nginx/conf.d/app.conf',
    '/etc/nginx/default.d/',
  ],
  defaultPorts: ['80/tcp', '443/tcp'],
  subtopics: [
    {
      id: 'httpd',
      title: 'Apache HTTP Server (httpd)',
      description:
        'Konfigurace démona httpd v /etc/httpd/, definice virtuálních hostitelů v conf.d/, volba MPM modelu v conf.modules.d/00-mpm.conf, ověření syntaxe přes apachectl configtest / httpd -t a systemd sandboxing v AlmaLinux 10.',
      variables: [
        {
          key: 'domain',
          label: 'Doména webu (FQDN)',
          defaultValue: 'web.example.cz',
          kind: 'domain',
          placeholder: 'web.example.cz',
          hint: 'Platné FQDN bez protokolu a lomítek (např. web.example.cz).',
        },
        {
          key: 'httpPort',
          label: 'HTTP port',
          defaultValue: '80',
          kind: 'port',
          placeholder: '80',
          hint: 'Číslo TCP portu 1–65535 (mimo 80/443/8080 přidejte port do SELinux typu http_port_t).',
        },
        {
          key: 'docRoot',
          label: 'Kořenový adresář (DocumentRoot)',
          defaultValue: '/var/www/app',
          kind: 'path',
          placeholder: '/var/www/app',
          hint: 'Absolutní cesta začínající znakem / bez mezer (např. /var/www/app).',
        },
        {
          key: 'httpdUser',
          label: 'Systémový uživatel a skupina',
          defaultValue: 'apache',
          kind: 'identifier',
          placeholder: 'apache',
          hint: 'Výchozí systémový účet Apache na AlmaLinuxu je apache.',
        },
      ],
      scenarios: [
        {
          id: 'httpd-main',
          title: 'Hlavní konfigurace httpd.conf',
          description:
            'Základní globální nastavení Apache httpd v /etc/httpd/conf/httpd.conf (AlmaLinux 9 a 10): kořenový adresář konfigurace, naslouchající port, neprivilegovaný účet apache a načítání modulů i drop-in souborů.',
          filePath: '/etc/httpd/conf/httpd.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Hlavní konfigurační soubor Apache HTTP Serveru (AlmaLinux 9 / 10)',
              kind: 'comment',
            },
            {
              code: 'ServerRoot "/etc/httpd"',
              kind: 'directive',
              paramId: 'httpd-server-root',
            },
            {
              code: 'Listen {{httpPort}}',
              kind: 'directive',
              paramId: 'httpd-listen',
              badge: 'selinux',
            },
            {
              code: 'Include conf.modules.d/*.conf',
              kind: 'directive',
              paramId: 'httpd-include-modules',
            },
            {
              code: 'User {{httpdUser}}',
              kind: 'directive',
              paramId: 'httpd-user',
              badge: 'security',
            },
            {
              code: 'Group {{httpdUser}}',
              kind: 'directive',
              paramId: 'httpd-group',
              badge: 'security',
            },
            {
              code: 'ServerAdmin webmaster@{{domain}}',
              kind: 'directive',
              paramId: 'httpd-server-admin',
            },
            {
              code: 'ServerName {{domain}}:{{httpPort}}',
              kind: 'directive',
              paramId: 'httpd-server-name',
            },
            {
              code: 'DocumentRoot "{{docRoot}}"',
              kind: 'directive',
              paramId: 'httpd-document-root',
              badge: 'selinux',
            },
            {
              code: '<Directory "{{docRoot}}">',
              kind: 'section',
              paramId: 'httpd-directory-block',
            },
            {
              code: '    Options Indexes FollowSymLinks',
              kind: 'directive',
              paramId: 'httpd-options',
            },
            {
              code: '    AllowOverride None',
              kind: 'directive',
              paramId: 'httpd-allow-override',
              badge: 'security',
            },
            {
              code: '    Require all granted',
              kind: 'directive',
              paramId: 'httpd-require',
            },
            {
              code: '</Directory>',
              kind: 'section',
            },
            {
              code: 'LogFormat "%h %l %u %t \\"%r\\" %>s %b \\"%{Referer}i\\" \\"%{User-Agent}i\\"" combined',
              kind: 'directive',
              paramId: 'httpd-log-format',
            },
            {
              code: 'TypesConfig /etc/mime.types',
              kind: 'directive',
              paramId: 'httpd-types-config',
              badge: 'critical',
            },
            {
              code: 'IncludeOptional conf.d/*.conf',
              kind: 'directive',
              paramId: 'httpd-include-confd',
              badge: 'el10',
            },
          ],
          parameters: [
            {
              id: 'httpd-server-root',
              name: 'ServerRoot',
              syntax: 'ServerRoot "/etc/httpd"',
              defaultValue: '"/etc/httpd"',
              recommendedValue: '"/etc/httpd"',
              summary: 'Určuje základní adresář pro relativní cesty uvnitř konfigurace httpd.',
              explanation:
                'Všechny relativní cesty (například conf.modules.d/*.conf, conf.d/*.conf nebo logs/error_log) se vyhodnocují vůči ServerRoot. Na AlmaLinuxu směřují symlinkem logs/ a modules/ do /var/log/httpd a /usr/lib64/httpd/modules.',
              category: 'Základní cesta',
              securityImpact: 'info',
              manRef: 'httpd(8)',
            },
            {
              id: 'httpd-listen',
              name: 'Listen',
              syntax: 'Listen [IP-adresa:]port [protokol]',
              defaultValue: '80',
              recommendedValue: '{{httpPort}}',
              summary: 'Nastavuje TCP port (a případně konkrétní IP adresu), na kterém Apache naslouchá.',
              explanation:
                'Bez uvedení IP adresy naslouchá httpd na všech rozhraních IPv4 i IPv6. Při změně portu mimo výchozí sadu portů povolenou politikou musíte nový port povolit v SELinuxu i ve firewalld ještě před restartem služby.',
              category: 'Síť',
              securityImpact: 'warning',
              selinuxNote:
                'Porty 80, 443, 8008, 8009, 8443 a 9000 již mají typ http_port_t a port 8080 má typ http_cache_port_t. Vlastní nezařazený port (např. 8088) zaregistrujte pomocí semanage port -a -t http_port_t -p tcp <PORT>.',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-include-modules',
              name: 'Include conf.modules.d/*.conf',
              syntax: 'Include cesta',
              defaultValue: 'conf.modules.d/*.conf',
              recommendedValue: 'conf.modules.d/*.conf',
              summary: 'Načítá dynamické moduly Apache včetně MPM před zpracováním virtuálních hostitelů.',
              explanation:
                'Direktiva Include na rozdíl od IncludeOptional vyžaduje, aby cílový vzor našel alespoň jeden validní soubor. Pokud některý konfigurační soubor modulu obsahuje chybu, démon httpd odmítne nastartovat.',
              category: 'Moduly',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-user',
              name: 'User',
              syntax: 'User unix-uzivatel',
              defaultValue: 'apache',
              recommendedValue: '{{httpdUser}}',
              summary: 'Definuje neprivilegovaný systémový účet, pod kterým běží obslužné procesy httpd.',
              explanation:
                'Hlavní proces httpd startuje pod rootem jen kvůli otevření privilegovaného portu 80/443 a následně předá obsluhu požadavků pracovním procesům pod účtem apache. Spouštění workerů pod účtem root představuje kritické bezpečnostní riziko.',
              category: 'Oprávnění',
              securityImpact: 'critical',
              selinuxNote:
                'Pracovní procesy běží v SELinux doméně httpd_t a mají omezený přístup pouze ke zdrojům se správnými kontexty (httpd_sys_content_t apod.).',
              manRef: 'httpd(8)',
            },
            {
              id: 'httpd-group',
              name: 'Group',
              syntax: 'Group unix-skupina',
              defaultValue: 'apache',
              recommendedValue: '{{httpdUser}}',
              summary: 'Určuje primární skupinu pracovních procesů pro vyhodnocování DAC oprávnění souborů.',
              explanation:
                'Nastavení vlastníka souborů webu na root:apache s právy 0640/0750 dovolí serveru soubory číst bez možnosti je přepisovat. Zápis povolujte jen do vyhrazených složek.',
              category: 'Oprávnění',
              securityImpact: 'info',
              manRef: 'httpd(8)',
            },
            {
              id: 'httpd-server-admin',
              name: 'ServerAdmin',
              syntax: 'ServerAdmin e-mail',
              defaultValue: 'root@localhost',
              recommendedValue: 'webmaster@{{domain}}',
              summary: 'Kontaktní e-mailová adresa správce vkládaná do chybových stránek při zapnutém ServerSignature.',
              explanation:
                'Pokud je ServerSignature nastaveno na Off (doporučeno v produkci spolu se ServerTokens Prod), adresa se koncovým uživatelům na chybových stránkách nezobrazuje.',
              category: 'Identifikace',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-server-name',
              name: 'ServerName',
              syntax: 'ServerName [schema://]fqdn[:port]',
              defaultValue: 'zakomentováno',
              recommendedValue: '{{domain}}:{{httpPort}}',
              summary: 'Globální název hostitele zabraňující varování AH00558 při testu konfigurace.',
              explanation:
                'Bez nastaveného ServerName se httpd při spuštění pokouší reverzně přeložit hostname serveru a při selhání vypisuje varování AH00558. Direktivu lze přepsat uvnitř každého bloku VirtualHost.',
              category: 'Identifikace',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-document-root',
              name: 'DocumentRoot',
              syntax: 'DocumentRoot "/cesta/k/webu"',
              defaultValue: '"/var/www/html"',
              recommendedValue: '"{{docRoot}}"',
              summary: 'Výchozí kořenový adresář, ze kterého Apache servíruje webové soubory.',
              explanation:
                'Adresář mimo standardní /var/www/ vyžaduje nejen čitelnost pro účet apache, ale i přiřazení SELinux kontextu a dodržení omezení systemd jednotky.',
              category: 'Obsah webu',
              securityImpact: 'warning',
              selinuxNote:
                'Statický obsah musí mít typ httpd_sys_content_t, zapisovatelné adresáře (např. upload) typ httpd_sys_rw_content_t. Změny provádějte perzistentně přes semanage fcontext a restorecon.',
              el10Note:
                'V AlmaLinux 10 zapíná jednotka httpd.service direktivy ProtectHome=read-only a ProtectSystem=yes — zápis do /home selže i při správném DAC a SELinuxu.',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-directory-block',
              name: '<Directory>',
              syntax: '<Directory "/absolutni/cesta"> ... </Directory>',
              defaultValue: '<Directory "/var/www/html">',
              summary: 'Ohraničuje pravidla chování a řízení přístupu pro danou větev souborového systému.',
              explanation:
                'Ve výchozím souboru httpd.conf na AlmaLinuxu platí pro kořen "/" přísné pravidlo Require all denied, takže každý servírovaný adresář musí mít vlastní povolující blok <Directory>.',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-options',
              name: 'Options',
              syntax: 'Options [+|-]Volba ...',
              defaultValue: 'Indexes FollowSymLinks',
              recommendedValue: '-Indexes +FollowSymLinks',
              summary: 'Řídí funkce adresáře, například automatické generování výpisu souborů nebo sledování symlinků.',
              explanation:
                'Výchozí volba Indexes zobrazí seznam souborů, pokud v adresáři chybí index.html. Na produkčních serverech ji vypněte pomocí -Indexes.',
              category: 'Bezpečnost',
              securityImpact: 'warning',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-allow-override',
              name: 'AllowOverride',
              syntax: 'AllowOverride None | All | seznam-direktiv',
              defaultValue: 'None',
              recommendedValue: 'None',
              summary: 'Určuje, zda soubory .htaccess smí v daném adresáři přepisovat konfiguraci serveru.',
              explanation:
                'Ponechání hodnoty None zlepšuje výkon (httpd při každém požadavku nehledá .htaccess v nadřazených složkách) a zabraňuje obcházení bezpečnostní politiky ze strany webové aplikace.',
              category: 'Bezpečnost',
              securityImpact: 'warning',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-require',
              name: 'Require',
              syntax: 'Require all granted | all denied | ip <CIDR>',
              defaultValue: 'Require all granted',
              recommendedValue: 'Require all granted',
              summary: 'Moderní autorizační direktiva Apache 2.4 (mod_authz_core) určující přístup k adresáři.',
              explanation:
                'Pro interní administraci lze přístup omezit například na konkrétní síť zápisem Require ip 192.168.10.0/24. Nahrazuje zastaralou syntaxi Order allow,deny z Apache 2.2.',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-log-format',
              name: 'LogFormat combined',
              syntax:
                'LogFormat "%h %l %u %t \\"%r\\" %>s %b \\"%{Referer}i\\" \\"%{User-Agent}i\\"" combined',
              defaultValue: 'definováno ve výchozím httpd.conf',
              recommendedValue:
                '"%h %l %u %t \\"%r\\" %>s %b \\"%{Referer}i\\" \\"%{User-Agent}i\\"" combined',
              summary:
                'Registruje pojmenovaný formát přístupového logu combined pro direktivu CustomLog.',
              explanation:
                'Modul mod_log_config (načtený ze souboru 00-base.conf přes Include conf.modules.d/*.conf) nemá přezdívku combined předdefinovanou v binárce. Pokud v httpd.conf chybí tato definice před IncludeOptional conf.d/*.conf, vyhodnotí mod_log_config argument combined u CustomLog v conf.d/vhost.conf jako doslovný řetězec a do logu bude zapisovat jen slovo combined. Ve výchozím /etc/httpd/conf/httpd.conf bývá umístěna v bloku <IfModule log_config_module>.',
              category: 'Logování',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-types-config',
              name: 'TypesConfig',
              syntax: 'TypesConfig /etc/mime.types',
              defaultValue:
                'conf/mime.types (vestavěné v mod_mime); /etc/mime.types v AlmaLinux httpd.conf',
              recommendedValue: '/etc/mime.types',
              summary:
                'Směruje modul mod_mime na systémovou tabulku MIME typů /etc/mime.types z balíčku mailcap.',
              explanation:
                'Binárka mod_mime.so má zkompilovanou výchozí cestu conf/mime.types (/etc/httpd/conf/mime.types), ale balíček httpd na AlmaLinuxu 9 i 10 tento soubor nedodává a vyžaduje /etc/mime.types z balíčku mailcap (DNF jej při instalaci httpd automaticky stáhne jako závislost přes httpd-core). Bez direktivy TypesConfig /etc/mime.types selžou apachectl configtest i httpd -t chybou AH01597: could not open mime types config file /etc/httpd/conf/mime.types. Ve výchozím /etc/httpd/conf/httpd.conf leží v bloku <IfModule mime_module> před IncludeOptional conf.d/*.conf.',
              category: 'Obsah webu',
              securityImpact: 'warning',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'httpd-include-confd',
              name: 'IncludeOptional conf.d/*.conf',
              syntax: 'IncludeOptional cesta',
              defaultValue: 'conf.d/*.conf',
              recommendedValue: 'conf.d/*.conf',
              summary: 'Volitelně načítá všechny soubory virtuálních hostitelů a modulových nastavení z /etc/httpd/conf.d/.',
              explanation:
                'Díky této direktivě na konci httpd.conf nemusíte měnit hlavní konfigurační soubor při přidání nových webů. Každý vhost uložte do samostatného souboru .conf v /etc/httpd/conf.d/.',
              category: 'Struktura konfigurace',
              securityImpact: 'info',
              el10Note:
                'Od AlmaLinux 10.3 je po doinstalování balíčku mod_security automaticky načítána konfigurace WAF mod_security 2.9.14 + OWASP CRS 4.22.0 právě přes /etc/httpd/conf.d/mod_security.conf.',
              manRef: 'httpd.conf(5)',
            },
          ],
        },
        {
          id: 'httpd-vhost',
          title: 'Virtuální hostitel (vhost.conf)',
          description:
            'Doporučený samostatný drop-in pro virtuálního hostitele v /etc/httpd/conf.d/vhost.conf s bezpečným oddělením statického obsahu a zapisovatelného podadresáře uploads.',
          filePath: '/etc/httpd/conf.d/vhost.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Virtuální hostitel v /etc/httpd/conf.d/ (mimo hlavní httpd.conf)',
              kind: 'comment',
            },
            {
              code: '<VirtualHost *:{{httpPort}}>',
              kind: 'section',
              paramId: 'vhost-block',
            },
            {
              code: '    ServerName {{domain}}',
              kind: 'directive',
              paramId: 'vhost-server-name',
            },
            {
              code: '    ServerAlias www.{{domain}}',
              kind: 'directive',
              paramId: 'vhost-server-alias',
            },
            {
              code: '    DocumentRoot "{{docRoot}}"',
              kind: 'directive',
              paramId: 'vhost-docroot',
              badge: 'selinux',
            },
            {
              code: '    <Directory "{{docRoot}}">',
              kind: 'section',
              paramId: 'vhost-dir',
            },
            {
              code: '        Options -Indexes +FollowSymLinks',
              kind: 'directive',
              paramId: 'vhost-options',
              badge: 'security',
            },
            {
              code: '        AllowOverride None',
              kind: 'directive',
              paramId: 'vhost-allow-override',
            },
            {
              code: '        Require all granted',
              kind: 'directive',
              paramId: 'vhost-require',
            },
            {
              code: '    </Directory>',
              kind: 'section',
            },
            {
              code: '    <Directory "{{docRoot}}/uploads">',
              kind: 'section',
              paramId: 'vhost-uploads-dir',
              badge: 'selinux',
            },
            {
              code: '        Options -ExecCGI -Includes',
              kind: 'directive',
              paramId: 'vhost-uploads-hardening',
              badge: 'critical',
            },
            {
              code: '        Require all granted',
              kind: 'directive',
              paramId: 'vhost-uploads-require',
            },
            {
              code: '    </Directory>',
              kind: 'section',
            },
            {
              code: '    ErrorLog "logs/{{domain}}-error_log"',
              kind: 'directive',
              paramId: 'vhost-error-log',
            },
            {
              code: '    CustomLog "logs/{{domain}}-access_log" combined',
              kind: 'directive',
              paramId: 'vhost-custom-log',
            },
            {
              code: '</VirtualHost>',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'vhost-block',
              name: '<VirtualHost>',
              syntax: '<VirtualHost *:port>',
              recommendedValue: '<VirtualHost *:{{httpPort}}>',
              summary: 'Definuje samostatný name-based virtuální server naslouchající na zadaném portu.',
              explanation:
                'Port v hlavičce <VirtualHost> musí odpovídat aktivní direktivě Listen v httpd.conf nebo jiném souboru v conf.d/. Pořadí načtených souborů v conf.d/ určuje výchozí vhost při neznámé hlavičce Host (ověřte pomocí httpd -S).',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-server-name',
              name: 'ServerName',
              syntax: 'ServerName fqdn',
              recommendedValue: '{{domain}}',
              summary: 'Primární doménové jméno, podle kterého Apache páruje HTTP hlavičku Host.',
              explanation:
                'Každý virtuální hostitel by měl mít jednoznačný ServerName, aby se požadavky přesně směrovaly na správný DocumentRoot.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-server-alias',
              name: 'ServerAlias',
              syntax: 'ServerAlias alias1 [alias2 ...]',
              recommendedValue: 'www.{{domain}}',
              summary: 'Další alternativní doménová jména obsluhovaná stejným virtuálním hostitelem.',
              explanation:
                'Umožňuje obsloužit variantu s předponou www i bez ní jedním blokem VirtualHost bez nutnosti duplikovat konfiguraci.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-docroot',
              name: 'DocumentRoot',
              syntax: 'DocumentRoot "/cesta"',
              recommendedValue: '"{{docRoot}}"',
              summary: 'Kořenový adresář konkrétního virtuálního hostitele.',
              explanation:
                'Oddělení DocumentRoot pro každý web brání vzájemnému prolnutí souborů mezi projekty. Adresář by měl patřit účtu root:apache s právy 0755.',
              category: 'Obsah webu',
              securityImpact: 'warning',
              selinuxNote:
                'Přiřaďte kontext httpd_sys_content_t pro celý strom DocumentRoot pomocí semanage fcontext a restorecon -Rv.',
              el10Note:
                'V EL10 nepoužívejte cesty pod /home — systemd jednotka httpd.service má nastaveno ProtectHome=read-only.',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-dir',
              name: '<Directory>',
              syntax: '<Directory "/cesta">',
              recommendedValue: '<Directory "{{docRoot}}">',
              summary: 'Nastavuje politiku přístupu a bezpečnostní parametry pro kořen vhostu.',
              explanation:
                'Explicitní <Directory> blok uvnitř vhostu přepisuje obecnější pravidla z hlavního httpd.conf pro daný web.',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-options',
              name: 'Options -Indexes +FollowSymLinks',
              syntax: 'Options -Indexes +FollowSymLinks',
              recommendedValue: '-Indexes +FollowSymLinks',
              summary: 'Zakazuje automatický výpis souborů adresáře při zachování podpory symbolických odkazů.',
              explanation:
                'Zabraňuje úniku struktury adresářů a dočasných souborů v případě chybějícího index.html.',
              category: 'Bezpečnost',
              securityImpact: 'warning',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-allow-override',
              name: 'AllowOverride None',
              syntax: 'AllowOverride None',
              recommendedValue: 'None',
              summary: 'Vypíná načítání souborů .htaccess v adresářovém stromu virtuálního hostitele.',
              explanation:
                'Všechna pravidla přepisů a omezení držte centralizovaně v /etc/httpd/conf.d/, kde je lze validovat přes apachectl configtest.',
              category: 'Bezpečnost',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-require',
              name: 'Require all granted',
              syntax: 'Require all granted',
              recommendedValue: 'Require all granted',
              summary: 'Povoluje HTTP klientům přístup ke statickým souborům v adresáři webu.',
              explanation:
                'Bez této direktivy uvnitř <Directory> skončí každý požadavek stavovým kódem 403 Forbidden z důvodu výchozího zákazu na úrovni "/".',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-uploads-dir',
              name: '<Directory ".../uploads">',
              syntax: '<Directory "/cesta/uploads">',
              recommendedValue: '<Directory "{{docRoot}}/uploads">',
              summary: 'Vyčleňuje samostatný podadresář určený pro soubory nahrávané aplikací.',
              explanation:
                'Oddělení zapisovatelné složky umožňuje ponechat zbytek webu pro httpd pouze ke čtení, což zásadně snižuje dopad případné zranitelnosti aplikace.',
              category: 'SELinux & Zápis',
              securityImpact: 'warning',
              selinuxNote:
                'Podadresář uploads musí mít typ httpd_sys_rw_content_t (nikoli pouze httpd_sys_content_t), jinak SELinux zápis procesem httpd_t zablokuje.',
              manRef: 'httpd_selinux(8)',
            },
            {
              id: 'vhost-uploads-hardening',
              name: 'Options -ExecCGI -Includes',
              syntax: 'Options -ExecCGI -Includes',
              recommendedValue: '-ExecCGI -Includes',
              summary: 'Blokuje spouštění CGI skriptů a Server Side Includes v adresáři pro uživatelské uploady.',
              explanation:
                'I kdyby útočník nahrál spustitelný skript do složky uploads, tato direktiva spolu s vhodnou konfigurací handlerů zabrání jeho provedení na straně serveru.',
              category: 'Bezpečnost',
              securityImpact: 'critical',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-uploads-require',
              name: 'Require all granted (uploads)',
              syntax: 'Require all granted',
              recommendedValue: 'Require all granted',
              summary: 'Povoluje stažení nahraných statických příloh klienty při zachování zákazu spouštění.',
              explanation:
                'Pokud má složka sloužit jen pro interní ukládání bez přímého stahování přes HTTP, použijte místo toho Require all denied.',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-error-log',
              name: 'ErrorLog',
              syntax: 'ErrorLog "cesta"',
              recommendedValue: '"logs/{{domain}}-error_log"',
              summary: 'Ukládá chybové záznamy a diagnostiku tohoto virtuálního hostitele do samostatného logu.',
              explanation:
                'Relativní cesta logs/ se díky ServerRoot rozvine na /etc/httpd/logs/, což je symlink do /var/log/httpd/ se správným SELinux kontextem httpd_log_t.',
              category: 'Logování',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'vhost-custom-log',
              name: 'CustomLog',
              syntax: 'CustomLog "cesta" format',
              recommendedValue: '"logs/{{domain}}-access_log" combined',
              summary: 'Zapisuje přístupy HTTP klientů v kombinovaném formátu včetně User-Agent a Referer.',
              explanation:
                'Samostatný access log pro každou doménu usnadňuje analýzu provozu i rotaci přes výchozí pravidlo v /etc/logrotate.d/httpd.',
              category: 'Logování',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
          ],
        },
        {
          id: 'httpd-mpm',
          title: 'Výběr MPM (00-mpm.conf)',
          description:
            'Volba Multi-Processing Modulu v /etc/httpd/conf.modules.d/00-mpm.conf. AlmaLinux 9 i 10 standardně aktivují event MPM pro vysokou souběžnost a podporu HTTP/2.',
          filePath: '/etc/httpd/conf.modules.d/00-mpm.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Aktivujte vždy právě jeden MPM modul (event je výchozí na EL9 i EL10)',
              kind: 'comment',
            },
            {
              code: 'LoadModule mpm_event_module modules/mod_mpm_event.so',
              kind: 'directive',
              paramId: 'mpm-event',
              badge: 'el10',
            },
            {
              code: '#LoadModule mpm_prefork_module modules/mod_mpm_prefork.so',
              kind: 'comment',
              paramId: 'mpm-prefork',
              badge: 'selinux',
            },
            {
              code: '#LoadModule mpm_worker_module modules/mod_mpm_worker.so',
              kind: 'comment',
              paramId: 'mpm-worker',
            },
            {
              code: '<IfModule mpm_event_module>',
              kind: 'section',
              paramId: 'mpm-event-ifmodule',
            },
            {
              code: '    ThreadsPerChild 25',
              kind: 'directive',
              paramId: 'mpm-threads-per-child',
            },
            {
              code: '    MaxRequestWorkers 400',
              kind: 'directive',
              paramId: 'mpm-max-workers',
            },
            {
              code: '</IfModule>',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'mpm-event',
              name: 'LoadModule mpm_event_module',
              syntax: 'LoadModule mpm_event_module modules/mod_mpm_event.so',
              defaultValue: 'aktivní v EL9 i EL10',
              recommendedValue: 'LoadModule mpm_event_module modules/mod_mpm_event.so',
              summary: 'Výchozí hybridní MPM v AlmaLinux 9 a 10 s asynchronní správou keep-alive spojení.',
              explanation:
                'Model event odděluje vlákno pro obsluhu neaktivních keep-alive spojení od pracovních vláken, díky čemuž šetří paměť a bez problémů spolupracuje s mod_http2 a PHP-FPM přes mod_proxy_fcgi.',
              category: 'MPM model',
              securityImpact: 'info',
              el10Note:
                'AlmaLinux 10 navíc v souboru /etc/httpd/conf.modules.d/00-base.conf načítá v základu mod_authnz_fcgi pro autorizaci přes FastCGI.',
              manRef: 'mpm_common(5)',
            },
            {
              id: 'mpm-prefork',
              name: 'LoadModule mpm_prefork_module',
              syntax: 'LoadModule mpm_prefork_module modules/mod_mpm_prefork.so',
              defaultValue: 'zakomentováno',
              summary: 'Klasický nevláknový MPM model (1 proces na 1 požadavek), nekompatibilní s HTTP/2.',
              explanation:
                'Používejte jen v nutných případech pro starší moduly bez thread-safety. Při použití prefork je nutné mít zakomentované event i worker a nelze používat mod_http2.',
              category: 'MPM model',
              securityImpact: 'warning',
              selinuxNote:
                'Při graceful restartu prefork modelu může Apache potřebovat povolit SELinux boolean httpd_graceful_shutdown (výchozí stav off).',
              manRef: 'prefork(8)',
            },
            {
              id: 'mpm-worker',
              name: 'LoadModule mpm_worker_module',
              syntax: 'LoadModule mpm_worker_module modules/mod_mpm_worker.so',
              defaultValue: 'zakomentováno',
              summary: 'Starší vícevláknový MPM model předcházející modernímu event MPM.',
              explanation:
                'Na rozdíl od event MPM drží worker jedno pracovní vlákno po celou dobu trvání keep-alive spojení. Na EL9 a EL10 jej nemá smysl aktivovat místo výchozího event MPM.',
              category: 'MPM model',
              securityImpact: 'info',
              manRef: 'worker(8)',
            },
            {
              id: 'mpm-event-ifmodule',
              name: '<IfModule mpm_event_module>',
              syntax: '<IfModule mpm_event_module> ... </IfModule>',
              summary: 'Aplikuje parametry ladění vláken pouze tehdy, je-li načten modul mpm_event_module.',
              explanation:
                'Chrání konfiguraci před chybou syntaxe při případném dočasném přepnutí MPM v hlavním 00-mpm.conf.',
              category: 'Ladění výkonu',
              securityImpact: 'info',
              manRef: 'mpm_common(5)',
            },
            {
              id: 'mpm-threads-per-child',
              name: 'ThreadsPerChild',
              syntax: 'ThreadsPerChild počet',
              defaultValue: '25',
              recommendedValue: '25',
              summary: 'Počet pracovních vláken vytvářených každým potomkovským procesem httpd.',
              explanation:
                'Hodnota ThreadsPerChild musí přesně dělit MaxRequestWorkers beze zbytku (např. 25 a 400 znamená maximálně 16 procesů).',
              category: 'Ladění výkonu',
              securityImpact: 'info',
              manRef: 'mpm_common(5)',
            },
            {
              id: 'mpm-max-workers',
              name: 'MaxRequestWorkers',
              syntax: 'MaxRequestWorkers počet',
              defaultValue: '400',
              recommendedValue: '400',
              summary: 'Horní limit souběžně obsluhovaných HTTP požadavků napříč všemi procesy.',
              explanation:
                'Nastavte podle dostupné RAM a paměťové náročnosti aplikace (včetně případných FastCGI backendů). Při dosažení limitu čekají nová spojení ve frontě ListenBacklog.',
              category: 'Ladění výkonu',
              securityImpact: 'info',
              manRef: 'mpm_common(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['httpd', 'policycoreutils-python-utils'],
          packagesEl10: [
            'httpd',
            'policycoreutils-python-utils',
            'mod_security',
            'mod_security_crs',
          ],
          commands: [
            {
              label: 'Instalace Apache httpd a nástrojů SELinux (EL9 i EL10)',
              command: 'dnf install -y httpd policycoreutils-python-utils',
              elVersion: 'both',
            },
            {
              label: 'Volitelně WAF mod_security + OWASP CRS (AlmaLinux 10.3+)',
              command: 'dnf install -y mod_security mod_security_crs',
              elVersion: 'el10',
              note: 'V AlmaLinux 10.3 byly do AppStream vráceny balíčky mod_security 2.9.14 a mod_security_crs 4.22.0.',
            },
          ],
          notes:
            'AlmaLinux 9 (dnf 4.14) i AlmaLinux 10 (dnf 4.20) používají stejnou syntaxi DNF 4. Balíček httpd automaticky instaluje závislosti httpd-core, httpd-filesystem, httpd-tools i mailcap (/etc/mime.types).',
        },
        etcFiles: [
          {
            path: '/etc/httpd/conf/httpd.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'Hlavní globální konfigurace démona Apache httpd',
          },
          {
            path: '/etc/httpd/conf.d/vhost.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'Drop-in definice virtuálního hostitele',
          },
          {
            path: '/etc/httpd/conf.modules.d/00-mpm.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'Výběr MPM modelu (event / prefork / worker)',
          },
          {
            path: '/etc/httpd/conf.modules.d/00-base.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'Základní moduly; v EL10 načítá navíc mod_authnz_fcgi',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola syntaxe přes apachectl (wrapper pro httpd -t)',
            command: 'apachectl configtest',
            severity: 'verify',
          },
          {
            label: 'Přímý test binárkou httpd a výpis virtuálních hostitelů',
            command: 'httpd -t && httpd -S',
            severity: 'verify',
            note: 'Skript /usr/sbin/apachectl na AlmaLinuxu interně spouští /usr/sbin/httpd -t.',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{docRoot}}(/.*)?',
              type: 'httpd_sys_content_t',
              description: 'Statické webové soubory určené pouze ke čtení procesem httpd_t',
            },
            {
              path: '{{docRoot}}/uploads(/.*)?',
              type: 'httpd_sys_rw_content_t',
              description: 'Adresář, do kterého smí aplikace zapisovat a nahrávat soubory',
            },
          ],
          booleans: [
            {
              name: 'httpd_can_network_connect',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Povoluje odchozí TCP spojení z httpd_t (zapněte na on při použití ProxyPass / reverzní proxy)',
            },
            {
              name: 'httpd_graceful_shutdown',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Povoluje spojení na lokální port 80 při graceful restartu (vyžadováno hlavně u MPM prefork)',
            },
          ],
          ports: [
            {
              type: 'http_port_t',
              proto: 'tcp',
              port: '{{httpPort}}',
              note: 'Porty 80 a 443 již mají typ http_port_t a port 8080 má http_cache_port_t; nový vlastní port (např. 8088) zaregistrujte pomocí semanage port -a.',
            },
          ],
          commands: [
            {
              label: 'Příprava adresáře DocumentRoot a práv pro uživatele apache',
              command:
                'mkdir -p {{docRoot}}/uploads && chown -R root:{{httpdUser}} {{docRoot}} && chown -R {{httpdUser}}:{{httpdUser}} {{docRoot}}/uploads && chmod 0755 {{docRoot}} && chmod 0750 {{docRoot}}/uploads',
            },
            {
              label: 'Nastavení perzistentních SELinux kontextů a aplikace přes restorecon',
              command:
                "semanage fcontext -a -t httpd_sys_content_t '{{docRoot}}(/.*)?' && semanage fcontext -a -t httpd_sys_rw_content_t '{{docRoot}}/uploads(/.*)?' && restorecon -Rv {{docRoot}}",
            },
            {
              label: 'Registrace nestandardního HTTP portu v SELinuxu (mimo 80/443/8080)',
              command: 'semanage port -a -t http_port_t -p tcp {{httpPort}}',
              note: 'Pro již definované porty 80/443/8080 příkaz nespouštějte (nebo při přetypování použijte -m místo -a).',
            },
            {
              label: 'Volitelné povolení odchozích spojení pro ProxyPass',
              command: 'setsebool -P httpd_can_network_connect 1',
              severity: 'warning',
              note: 'Zapněte pouze v případě, že Apache přeposílá požadavky na aplikační backend přes TCP.',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola nedávných SELinux AVC zamítnutí',
              command: 'ausearch -m AVC,USER_AVC -ts recent',
            },
            {
              label: 'Ověření skutečných kontextů složek webu',
              command: 'ls -Zd {{docRoot}} {{docRoot}}/uploads',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['http', 'https'],
          ports: ['{{httpPort}}/tcp'],
          commands: [
            {
              label: 'Povolení standardních služeb HTTP a HTTPS ve firewalld',
              command:
                'firewall-cmd --permanent --add-service=http --add-service=https && firewall-cmd --reload',
            },
            {
              label: 'Otevření zvoleného HTTP portu ve firewalld',
              command:
                'firewall-cmd --permanent --add-port={{httpPort}}/tcp && firewall-cmd --reload',
              note: 'Nutné zejména tehdy, pokud používáte jiný než výchozí port 80.',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Povolení a spuštění služby httpd',
            command: 'systemctl enable --now httpd',
          },
          {
            label: 'Bezvýpadkové znovunačtení konfigurace po změně vhostu',
            command: 'apachectl configtest && systemctl reload httpd',
            severity: 'verify',
          },
          {
            label: 'Ověření otevřeného TCP socketu',
            command: "ss -tulpn | grep -E 'httpd|:{{httpPort}}'",
            severity: 'verify',
          },
          {
            label: 'Lokální HTTP test s hlavičkou Host',
            command: 'curl -I -H "Host: {{domain}}" http://127.0.0.1:{{httpPort}}/',
            severity: 'verify',
          },
          {
            label: 'Poslední záznamy služby httpd v žurnálu',
            command: 'journalctl -u httpd -n 40 --no-pager',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Systemd sandboxing jednotky httpd.service v EL10',
          el9Behavior:
            'Jednotka httpd.service v EL9 neaktivuje ochranné direktivy ProtectHome ani ProtectSystem.',
          el10Behavior:
            'Jednotka httpd.service v EL10 zapíná ProtectHome=read-only, ProtectSystem=yes, PrivateDevices=yes, MemoryDenyWriteExecute=yes a RestrictNamespaces=yes.',
          impact: 'security',
          actionHint:
            'Webové aplikace a zapisovatelné složky umisťujte pod /var/www/ nebo /srv/, nikdy pod /home; v nouzi upravte jednotku přes systemctl edit httpd.',
        },
        {
          title: 'mod_authnz_fcgi a odstranění Berkeley DB v EL10',
          el9Behavior:
            'Soubor 00-base.conf neobsahuje mod_authnz_fcgi; v systému je dostupná Berkeley DB (libdb) pro htdbm.',
          el10Behavior:
            'Soubor 00-base.conf automaticky načítá mod_authnz_fcgi a balíčky httpd v EL10 odstraňují podporu Berkeley DB.',
          impact: 'breaking',
          actionHint:
            'Autentizační databáze pro mod_authn_dbm převádějte na formáty LMDB nebo SDBM.',
        },
        {
          title: 'Návrat WAF mod_security 2.9.14 v AlmaLinux 10.3',
          el9Behavior:
            'AppStream v EL9 poskytuje mod_security 2.9.6 a pravidla CRS 3.3.5.',
          el10Behavior:
            'Ve verzích 10.0–10.2 mod_security v AppStream chyběl; od AlmaLinux 10.3 je opět dostupný mod_security 2.9.14 a mod_security_crs 4.22.0.',
          impact: 'info',
          actionHint:
            'Na AlmaLinux 10.3+ instalujte WAF přímo přes dnf install -y mod_security mod_security_crs.',
        },
      ],
      officialLinks: [
        {
          title: 'Deploy a LAMP server | AlmaLinux Wiki',
          url: 'https://wiki.almalinux.org/series/LAMP-server.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'AlmaLinux 10.3 Release Notes (návrat mod_security 2.9.14)',
          url: 'https://wiki.almalinux.org/release-notes/10.3.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'Apache HTTP Server 2.4 — Virtual Hosts',
          url: 'https://httpd.apache.org/docs/2.4/vhosts/',
          source: 'Upstream Docs',
        },
        {
          title: 'Apache HTTP Server 2.4 — Multi-Processing Modules (MPM)',
          url: 'https://httpd.apache.org/docs/2.4/mpm.html',
          source: 'Upstream Docs',
        },
        {
          title: 'RHEL 9 — Setting Apache HTTP Server',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/deploying_web_servers_and_reverse_proxies/setting-apache-http-server_deploying-web-servers-and-reverse-proxies',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10 — Setting up the Apache HTTP web server',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/administer-setting_up_the_apache_http_web_server',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'nginx',
      title: 'Nginx (statický web a reverzní proxy)',
      description:
        'Konfigurace Nginx v /etc/nginx/nginx.conf a /etc/nginx/conf.d/app.conf pro statický hosting i reverzní proxy (proxy_pass), ověření přes nginx -t, SELinux boolean httpd_can_network_connect a přechod z EL9 (nginx 1.20.1 / modulární stream nginx:1.26) na EL10 (nemodulární nginx 1.26.3 přes DNF 4.20).',
      variables: [
        {
          key: 'domain',
          label: 'Doména serveru (server_name)',
          defaultValue: 'app.example.cz',
          kind: 'domain',
          placeholder: 'app.example.cz',
          hint: 'Platné FQDN pro direktivu server_name (např. app.example.cz).',
        },
        {
          key: 'httpPort',
          label: 'Veřejný HTTP port',
          defaultValue: '80',
          kind: 'port',
          placeholder: '80',
          hint: 'Veřejný TCP port 1–65535 pro direktivu listen.',
        },
        {
          key: 'docRoot',
          label: 'Kořenový adresář statických souborů',
          defaultValue: '/var/www/app',
          kind: 'path',
          placeholder: '/var/www/app',
          hint: 'Absolutní cesta pro root nebo alias bez mezer.',
        },
        {
          key: 'backendIp',
          label: 'IP adresa aplikačního backendu',
          defaultValue: '127.0.0.1',
          kind: 'ip',
          placeholder: '127.0.0.1',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$',
          hint: 'Cílová IPv4 adresa pro proxy_pass (pro IPv6 zadejte v proxy_pass ručně hranaté závorky http://[IPv6]:port).',
        },
        {
          key: 'backendPort',
          label: 'Port aplikačního backendu',
          defaultValue: '8080',
          kind: 'port',
          placeholder: '8080',
          hint: 'Interní TCP port upstream aplikace (1–65535).',
        },
        {
          key: 'nginxUser',
          label: 'Systémový uživatel Nginx',
          defaultValue: 'nginx',
          kind: 'identifier',
          placeholder: 'nginx',
          hint: 'Výchozí systémový účet Nginx na AlmaLinuxu je nginx.',
        },
      ],
      scenarios: [
        {
          id: 'nginx-main',
          title: 'Hlavní konfigurace nginx.conf',
          description:
            'Globální nastavení v /etc/nginx/nginx.conf na AlmaLinuxu: uživatel nginx, automatický počet workerů, dynamické moduly z /usr/share/nginx/modules/ a načítání bloků server z /etc/nginx/conf.d/*.conf.',
          filePath: '/etc/nginx/nginx.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Hlavní konfigurace Nginx na AlmaLinux 9 / 10',
              kind: 'comment',
            },
            {
              code: 'user {{nginxUser}};',
              kind: 'directive',
              paramId: 'nginx-user',
              badge: 'security',
            },
            {
              code: 'worker_processes auto;',
              kind: 'directive',
              paramId: 'nginx-worker-processes',
            },
            {
              code: 'error_log /var/log/nginx/error.log notice;',
              kind: 'directive',
              paramId: 'nginx-error-log',
            },
            {
              code: 'pid /run/nginx.pid;',
              kind: 'directive',
              paramId: 'nginx-pid',
            },
            {
              code: 'include /usr/share/nginx/modules/*.conf;',
              kind: 'directive',
              paramId: 'nginx-include-modules',
            },
            {
              code: 'events {',
              kind: 'section',
              paramId: 'nginx-events',
            },
            {
              code: '    worker_connections 1024;',
              kind: 'directive',
              paramId: 'nginx-worker-connections',
            },
            {
              code: '}',
              kind: 'section',
            },
            {
              code: 'http {',
              kind: 'section',
              paramId: 'nginx-http',
            },
            {
              code: '    include /etc/nginx/mime.types;',
              kind: 'directive',
              paramId: 'nginx-mime-types',
            },
            {
              code: '    default_type application/octet-stream;',
              kind: 'directive',
              paramId: 'nginx-default-type',
            },
            {
              code: '    log_format main \'$remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent" "$http_x_forwarded_for"\';',
              kind: 'directive',
              paramId: 'nginx-log-format',
            },
            {
              code: '    sendfile on;',
              kind: 'directive',
              paramId: 'nginx-sendfile',
            },
            {
              code: '    keepalive_timeout 65;',
              kind: 'directive',
              paramId: 'nginx-keepalive',
            },
            {
              code: '    include /etc/nginx/conf.d/*.conf;',
              kind: 'directive',
              paramId: 'nginx-include-confd',
              badge: 'el10',
            },
            {
              code: '}',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'nginx-user',
              name: 'user',
              syntax: 'user uzivatel [skupina];',
              defaultValue: 'nginx',
              recommendedValue: '{{nginxUser}};',
              summary: 'Nastavuje neprivilegovaný systémový účet pro pracovní procesy Nginx.',
              explanation:
                'Hlavní (master) proces běží pod rootem kvůli navázání portů 80/443 a čtení privátních klíčů, zatímco obsluha klientů probíhá výhradně pod účtem nginx v SELinux doméně httpd_t.',
              category: 'Oprávnění',
              securityImpact: 'critical',
              selinuxNote:
                'Nginx sdílí s Apache stejnou SELinux doménu httpd_t a kontext konfigurací httpd_config_t.',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-worker-processes',
              name: 'worker_processes',
              syntax: 'worker_processes auto | číslo;',
              defaultValue: 'auto',
              recommendedValue: 'auto;',
              summary: 'Počet pracovních procesů Nginx automaticky přizpůsobený počtu jader CPU.',
              explanation:
                'Hodnota auto spustí právě jeden jednovláknový event-driven worker na každé dostupné CPU jádro, což minimalizuje přepínání kontextu.',
              category: 'Výkon',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-error-log',
              name: 'error_log',
              syntax: 'error_log cesta [úroveň];',
              defaultValue: '/var/log/nginx/error.log notice',
              recommendedValue: '/var/log/nginx/error.log notice;',
              summary: 'Cesta k chybovému protokolu a minimální úroveň zaznamenávaných událostí.',
              explanation:
                'Při ladění SELinuxu nebo reverzní proxy zde okamžitě uvidíte chyby typu connect() failed (13: Permission denied) při blokovaném booleanu httpd_can_network_connect.',
              category: 'Logování',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-pid',
              name: 'pid',
              syntax: 'pid /run/nginx.pid;',
              defaultValue: '/run/nginx.pid',
              recommendedValue: '/run/nginx.pid;',
              summary: 'Soubor s ID hlavního procesu, který využívá systemd a logrotate.',
              explanation:
                'Cesta v /run/ odpovídá definici PIDFile v systemd jednotce nginx.service na AlmaLinuxu.',
              category: 'Systém',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-include-modules',
              name: 'include /usr/share/nginx/modules/*.conf',
              syntax: 'include vzor;',
              defaultValue: '/usr/share/nginx/modules/*.conf',
              summary: 'Načítá dynamické moduly Nginx nainstalované přes DNF balíčky (nginx-mod-*).',
              explanation:
                'Doplňkové moduly jako nginx-mod-stream nebo nginx-mod-http-image-filter ukládají své load_module direktivy právě do tohoto adresáře.',
              category: 'Moduly',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-events',
              name: 'events { ... }',
              syntax: 'events { direktivy; }',
              summary: 'Konfigurační blok řídící způsob zpracování síťových spojení na úrovni jádra.',
              explanation:
                'Na Linuxu Nginx automaticky volí efektivní mechanismus epoll. Blok events musí být v hlavním nginx.conf přítomen i při výchozích hodnotách.',
              category: 'Síť',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-worker-connections',
              name: 'worker_connections',
              syntax: 'worker_connections počet;',
              defaultValue: '1024',
              recommendedValue: '1024;',
              summary: 'Maximální počet souběžných spojení obsluhovaných jedním worker procesem.',
              explanation:
                'Zahrnuje jak příchozí klientská spojení, tak odchozí spojení na upstream backendy u reverzní proxy. Celková kapacita je dána součinem worker_processes * worker_connections.',
              category: 'Výkon',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-http',
              name: 'http { ... }',
              syntax: 'http { direktivy; }',
              summary: 'Hlavní blok pro veškerou HTTP/HTTPS konfiguraci a virtuální servery.',
              explanation:
                'Globální nastavení uvnitř http {} dědí všechny soubory načtené v /etc/nginx/conf.d/*.conf.',
              category: 'Struktura konfigurace',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-mime-types',
              name: 'include /etc/nginx/mime.types',
              syntax: 'include /etc/nginx/mime.types;',
              defaultValue: '/etc/nginx/mime.types',
              summary: 'Mapuje přípony souborů na hlavičky Content-Type v HTTP odpovědích.',
              explanation:
                'Bez této tabulky by prohlížeče nerozpoznaly CSS, JavaScript nebo SVG soubory jako odpovídající typy médií.',
              category: 'Obsah webu',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-default-type',
              name: 'default_type',
              syntax: 'default_type mime-typ;',
              defaultValue: 'application/octet-stream',
              recommendedValue: 'application/octet-stream;',
              summary: 'Záložní Content-Type pro soubory bez shody v tabulce mime.types.',
              explanation:
                'Hodnota application/octet-stream bezpečně nabízí neznámé soubory ke stažení místo pokusu o jejich interpretaci v prohlížeči.',
              category: 'Obsah webu',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-log-format',
              name: 'log_format main',
              syntax:
                'log_format main \'$remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent" "$http_x_forwarded_for"\';',
              defaultValue: 'combined (vestavěný); main je definován ve výchozím nginx.conf',
              recommendedValue:
                '\'$remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent" "$http_x_forwarded_for"\';',
              summary:
                'Definuje formát přístupového logu main v bloku http před načtením virtuálních serverů z conf.d/*.conf.',
              explanation:
                'V Nginx je vestavěný pouze formát combined. Výchozí /etc/nginx/nginx.conf na AlmaLinuxu proto uvnitř bloku http {} ještě před direktivou include /etc/nginx/conf.d/*.conf definuje vlastní formát main (rozšířený o $http_x_forwarded_for). Bez této definice selže jakékoli access_log ... main; v souborech pod conf.d/ při testu nginx -t chybou unknown log format "main".',
              category: 'Logování',
              securityImpact: 'info',
              manRef: 'ngx_http_log_module(3)',
            },
            {
              id: 'nginx-sendfile',
              name: 'sendfile',
              syntax: 'sendfile on | off;',
              defaultValue: 'on',
              recommendedValue: 'on;',
              summary: 'Povoluje přenos statických souborů přímo v jádru (zero-copy) bez kopírování do user space.',
              explanation:
                'Výrazně snižuje zatížení CPU a paměti při servírování větších souborů z disku.',
              category: 'Výkon',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-keepalive',
              name: 'keepalive_timeout',
              syntax: 'keepalive_timeout sekundy;',
              defaultValue: '65',
              recommendedValue: '65;',
              summary: 'Doba, po kterou Nginx drží neaktivní TCP spojení otevřené pro další požadavky.',
              explanation:
                'Šetří režii opakovaného navazování TCP a TLS handshake při načítání více zdrojů jedním klientem.',
              category: 'Výkon',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-include-confd',
              name: 'include /etc/nginx/conf.d/*.conf',
              syntax: 'include /etc/nginx/conf.d/*.conf;',
              defaultValue: '/etc/nginx/conf.d/*.conf',
              recommendedValue: '/etc/nginx/conf.d/*.conf;',
              summary: 'Standardní cesta AlmaLinuxu pro samostatné virtuální hostitele a reverzní proxy.',
              explanation:
                'Na AlmaLinuxu se veškeré vlastní bloky server {} ukládají do /etc/nginx/conf.d/*.conf (nikoli do samostatných podadresářů pro zapínání a vypínání); výchozí serverový blok využívá drop-iny v /etc/nginx/default.d/*.conf.',
              category: 'Struktura konfigurace',
              securityImpact: 'info',
              el10Note:
                'V AlmaLinux 10 je Nginx 1.26.3 dodáván přímo jako nemodulární RPM; struktura /etc/nginx/conf.d/*.conf zůstává beze změny.',
              manRef: 'nginx(8)',
            },
          ],
        },
        {
          id: 'nginx-app-static',
          title: 'Statický web (app.conf)',
          description:
            'Konfigurace virtuálního serveru v /etc/nginx/conf.d/app.conf pro rychlé servírování statických souborů s podporou IPv4 i IPv6.',
          filePath: '/etc/nginx/conf.d/app.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Statický virtuální hostitel v /etc/nginx/conf.d/',
              kind: 'comment',
            },
            {
              code: 'server {',
              kind: 'section',
              paramId: 'nginx-server-static',
            },
            {
              code: '    listen {{httpPort}};',
              kind: 'directive',
              paramId: 'nginx-listen-static',
              badge: 'selinux',
            },
            {
              code: '    listen [::]:{{httpPort}};',
              kind: 'directive',
              paramId: 'nginx-listen-v6-static',
            },
            {
              code: '    server_name {{domain}} www.{{domain}};',
              kind: 'directive',
              paramId: 'nginx-server-name-static',
            },
            {
              code: '    root {{docRoot}};',
              kind: 'directive',
              paramId: 'nginx-root',
              badge: 'selinux',
            },
            {
              code: '    index index.html;',
              kind: 'directive',
              paramId: 'nginx-index',
            },
            {
              code: '    access_log /var/log/nginx/{{domain}}.access.log main;',
              kind: 'directive',
              paramId: 'nginx-access-log',
            },
            {
              code: '    location / {',
              kind: 'section',
              paramId: 'nginx-location-static',
            },
            {
              code: '        try_files $uri $uri/ =404;',
              kind: 'directive',
              paramId: 'nginx-try-files',
            },
            {
              code: '    }',
              kind: 'section',
            },
            {
              code: '}',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'nginx-server-static',
              name: 'server { ... }',
              syntax: 'server { ... }',
              summary: 'Definuje virtuálního hostitele v Nginx na základě portu a hlavičky Host.',
              explanation:
                'Jeden konfigurační soubor v /etc/nginx/conf.d/ může obsahovat jeden nebo více server bloků (např. HTTP přesměrování a HTTPS server).',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-listen-static',
              name: 'listen (IPv4)',
              syntax: 'listen [adresa:]port [default_server];',
              defaultValue: '80',
              recommendedValue: '{{httpPort}};',
              summary: 'Nastavuje IPv4 TCP port, na kterém tento server blok přijímá spojení.',
              explanation:
                'Při použití jiného portu než 80/443/8080 nezapomeňte port zaregistrovat jak v SELinuxu (http_port_t), tak ve firewalld.',
              category: 'Síť',
              securityImpact: 'warning',
              selinuxNote:
                'Proces nginx běží v doméně httpd_t a smí otevřít pouze porty označené v SELinuxu (např. http_port_t nebo http_cache_port_t pro 8080).',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-listen-v6-static',
              name: 'listen [::]:port (IPv6)',
              syntax: 'listen [::]:port;',
              defaultValue: '[::]:80',
              recommendedValue: '[::]:{{httpPort}};',
              summary: 'Aktivuje naslouchání na stejném portu také na všech IPv6 adresách serveru.',
              explanation:
                'Na AlmaLinuxu je výchozí chování IPv6 dual-stack oddělené v konfiguračním bloku výslovným uvedením [::]:port. Pokud IPv6 na serveru nepoužíváte nebo má být oddělené, dejte pozor na konzistenci s výchozím blokem v nginx.conf.',
              category: 'Síť',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-server-name-static',
              name: 'server_name',
              syntax: 'server_name domena1 domena2 ...;',
              recommendedValue: '{{domain}} www.{{domain}};',
              summary: 'Určuje doménová jména pro výběr tohoto server bloku podle hlavičky Host.',
              explanation:
                'Nginx nejprve porovnává přesnou shodu jména, poté zástupné znaky a nakonec regulární výrazy.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-root',
              name: 'root',
              syntax: 'root /absolutni/cesta;',
              recommendedValue: '{{docRoot}};',
              summary: 'Kořenový adresář, ke kterému Nginx připojuje URI požadavku.',
              explanation:
                'Požadavek na /assets/logo.png bude při root /var/www/app hledán v cestě /var/www/app/assets/logo.png. Všechny adresáře po cestě musí mít právo průchodu (x) pro uživatele nginx.',
              category: 'Obsah webu',
              securityImpact: 'warning',
              selinuxNote:
                'Soubory musí nést kontext httpd_sys_content_t nastavený pomocí semanage fcontext a restorecon -Rv.',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-index',
              name: 'index',
              syntax: 'index soubor1 [soubor2 ...];',
              defaultValue: 'index.html',
              recommendedValue: 'index.html;',
              summary: 'Určuje výchozí soubor vrácený při požadavku končícím lomítkem.',
              explanation:
                'Automatický výpis adresáře (autoindex) je v Nginx ve výchozím stavu vypnutý (autoindex off), což brání nechtěnému zobrazení obsahu složky.',
              category: 'Obsah webu',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-access-log',
              name: 'access_log',
              syntax: 'access_log cesta [formát];',
              recommendedValue: '/var/log/nginx/{{domain}}.access.log main;',
              summary: 'Zapisuje přístupy daného webu do odděleného souboru v /var/log/nginx/.',
              explanation:
                'Formát main je předdefinovaný v hlavním /etc/nginx/nginx.conf a zaznamenává klientskou IP, čas, požadavek, stavový kód i User-Agent.',
              category: 'Logování',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-location-static',
              name: 'location /',
              syntax: 'location prefix { ... }',
              summary: 'Směruje zpracování příchozích URI cest na pravidla uvnitř bloku.',
              explanation:
                'Prefixové umístění "/" zachycuje všechny požadavky, které neodpovídají konkrétnějšímu bloku location.',
              category: 'Směrování',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-try-files',
              name: 'try_files',
              syntax: 'try_files cesta1 cesta2 ... =kod;',
              recommendedValue: '$uri $uri/ =404;',
              summary: 'Ověří existenci souboru nebo adresáře na disku a při neúspěchu vrátí 404.',
              explanation:
                'U jednostránkových aplikací (SPA) se poslední parametr často nahrazuje za /index.html, aby směrování převzal klientský router.',
              category: 'Směrování',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
          ],
        },
        {
          id: 'nginx-app-proxy',
          title: 'Reverzní proxy (app.conf)',
          description:
            'Produkční konfigurace reverzní proxy v /etc/nginx/conf.d/app.conf, kde Nginx obsluhuje statiku přímo a dynamický provoz předává aplikačnímu backendu.',
          filePath: '/etc/nginx/conf.d/app.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Reverzní proxy předávající provoz lokálnímu aplikačnímu serveru',
              kind: 'comment',
            },
            {
              code: 'server {',
              kind: 'section',
              paramId: 'nginx-server-proxy',
            },
            {
              code: '    listen {{httpPort}};',
              kind: 'directive',
              paramId: 'nginx-listen-proxy',
              badge: 'selinux',
            },
            {
              code: '    server_name {{domain}};',
              kind: 'directive',
              paramId: 'nginx-server-name-proxy',
            },
            {
              code: '    location /static/ {',
              kind: 'section',
              paramId: 'nginx-location-alias',
            },
            {
              code: '        alias {{docRoot}}/;',
              kind: 'directive',
              paramId: 'nginx-alias',
              badge: 'selinux',
            },
            {
              code: '    }',
              kind: 'section',
            },
            {
              code: '    location / {',
              kind: 'section',
              paramId: 'nginx-location-proxy',
            },
            {
              code: '        proxy_pass http://{{backendIp}}:{{backendPort}};',
              kind: 'directive',
              paramId: 'nginx-proxy-pass',
              badge: 'critical',
            },
            {
              code: '        proxy_http_version 1.1;',
              kind: 'directive',
              paramId: 'nginx-proxy-http',
            },
            {
              code: '        proxy_set_header Host $host;',
              kind: 'directive',
              paramId: 'nginx-proxy-host',
              badge: 'security',
            },
            {
              code: '        proxy_set_header X-Real-IP $remote_addr;',
              kind: 'directive',
              paramId: 'nginx-proxy-realip',
            },
            {
              code: '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;',
              kind: 'directive',
              paramId: 'nginx-proxy-xff',
            },
            {
              code: '        proxy_set_header X-Forwarded-Proto $scheme;',
              kind: 'directive',
              paramId: 'nginx-proxy-proto',
              badge: 'security',
            },
            {
              code: '    }',
              kind: 'section',
            },
            {
              code: '}',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'nginx-server-proxy',
              name: 'server (proxy)',
              syntax: 'server { ... }',
              summary: 'Serverový blok kombinující přímé doručování statiky a reverzní proxy.',
              explanation:
                'Odlehčí aplikačnímu procesu (Node.js, Gunicorn, Java, Go) tím, že statická aktiva čte přímo jádro přes Nginx.',
              category: 'Reverzní proxy',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-listen-proxy',
              name: 'listen',
              syntax: 'listen port;',
              recommendedValue: '{{httpPort}};',
              summary: 'Veřejný port reverzní proxy naslouchající příchozím klientům.',
              explanation:
                'Aplikační backend naslouchá jen na loopbacku nebo privátní síti a veřejně komunikuje pouze Nginx.',
              category: 'Síť',
              securityImpact: 'info',
              selinuxNote:
                'Pro porty mimo 80/443/8080 přidejte mapování pomocí semanage port -a -t http_port_t -p tcp <PORT>.',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-server-name-proxy',
              name: 'server_name',
              syntax: 'server_name fqdn;',
              recommendedValue: '{{domain}};',
              summary: 'Doména, pro kterou se aktivuje tato reverzní proxy.',
              explanation:
                'Odpovídá veřejnému DNS záznamu nasměrovanému na Nginx.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-location-alias',
              name: 'location /static/',
              syntax: 'location /static/ { ... }',
              summary: 'Zachytí požadavky na statické soubory dříve než obecná proxy cesta /.',
              explanation:
                'Delší prefix /static/ má v Nginx vyšší prioritu než /, takže obrázky a styly neprocházejí přes backend.',
              category: 'Směrování',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-alias',
              name: 'alias',
              syntax: 'alias /cesta/;',
              recommendedValue: '{{docRoot}}/;',
              summary: 'Nahrazuje prefix z location zadanou cestou na disku (vyžaduje koncové lomítko).',
              explanation:
                'Pokud location končí lomítkem (/static/), musí lomítkem končit i alias (/var/www/app/), jinak dojde k chybnému spojení cest nebo riziku directory traversal.',
              category: 'Obsah webu',
              securityImpact: 'warning',
              selinuxNote:
                'Adresář za direktivou alias vyžaduje SELinux kontext httpd_sys_content_t.',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-location-proxy',
              name: 'location / (proxy)',
              syntax: 'location / { ... }',
              summary: 'Veškeré ostatní dynamické požadavky předává do aplikačního backendu.',
              explanation:
                'Udržuje čisté oddělení aplikační logiky od síťové vrstvy.',
              category: 'Reverzní proxy',
              securityImpact: 'info',
              manRef: 'nginx(8)',
            },
            {
              id: 'nginx-proxy-pass',
              name: 'proxy_pass',
              syntax: 'proxy_pass http://adresa:port;',
              recommendedValue: 'http://{{backendIp}}:{{backendPort}};',
              summary: 'Cílová adresa a port aplikačního upstream serveru.',
              explanation:
                'Nejčastější příčinou chyby 502 Bad Gateway na nově nainstalovaném AlmaLinuxu není samotná aplikace, ale výchozí blokace odchozích TCP spojení z domény httpd_t v SELinuxu.',
              category: 'Reverzní proxy',
              securityImpact: 'critical',
              selinuxNote:
                'V režimu Enforcing je boolean httpd_can_network_connect ve výchozím stavu off! Nutno povolit příkazem setsebool -P httpd_can_network_connect 1.',
              manRef: 'ngx_http_proxy_module(3)',
            },
            {
              id: 'nginx-proxy-http',
              name: 'proxy_http_version',
              syntax: 'proxy_http_version 1.0 | 1.1;',
              defaultValue: '1.0',
              recommendedValue: '1.1;',
              summary: 'Přepíná komunikaci směrem k backendu z HTTP/1.0 na HTTP/1.1.',
              explanation:
                'HTTP/1.1 umožňuje udržovat perzistentní keep-alive spojení k upstreamu a je nutné pro WebSocket přepnutí (Upgrade/Connection).',
              category: 'Reverzní proxy',
              securityImpact: 'info',
              manRef: 'ngx_http_proxy_module(3)',
            },
            {
              id: 'nginx-proxy-host',
              name: 'proxy_set_header Host',
              syntax: 'proxy_set_header Host $host;',
              recommendedValue: '$host;',
              summary: 'Předává původní hlavičku Host z prohlížeče až do aplikačního serveru.',
              explanation:
                'Bez této hlavičky vidí backend pouze název upstreamu a může generovat nefunkční absolutní odkazy nebo přesměrování.',
              category: 'Reverzní proxy',
              securityImpact: 'warning',
              manRef: 'ngx_http_proxy_module(3)',
            },
            {
              id: 'nginx-proxy-realip',
              name: 'proxy_set_header X-Real-IP',
              syntax: 'proxy_set_header X-Real-IP $remote_addr;',
              recommendedValue: '$remote_addr;',
              summary: 'Předává skutečnou IP adresu klienta aplikačnímu serveru.',
              explanation:
                'Backend by jinak v záznamech viděl pouze IP adresu proxy (např. 127.0.0.1).',
              category: 'Reverzní proxy',
              securityImpact: 'info',
              manRef: 'ngx_http_proxy_module(3)',
            },
            {
              id: 'nginx-proxy-xff',
              name: 'proxy_set_header X-Forwarded-For',
              syntax: 'proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;',
              recommendedValue: '$proxy_add_x_forwarded_for;',
              summary: 'Rozšiřuje řetězec předchozích proxy uzlů o IP adresu připojeného klienta.',
              explanation:
                'Standardní hlavička pro audit a omezení požadavků na straně backendové aplikace.',
              category: 'Reverzní proxy',
              securityImpact: 'info',
              manRef: 'ngx_http_proxy_module(3)',
            },
            {
              id: 'nginx-proxy-proto',
              name: 'proxy_set_header X-Forwarded-Proto',
              syntax: 'proxy_set_header X-Forwarded-Proto $scheme;',
              recommendedValue: '$scheme;',
              summary: 'Informuje backend o původním protokolu spojení (http nebo https).',
              explanation:
                'Při ukončení TLS na Nginxu zabraňuje nekonečné smyčce přesměrování na HTTPS a zajišťuje nastavení atributu Secure u cookies.',
              category: 'Reverzní proxy',
              securityImpact: 'warning',
              manRef: 'ngx_http_proxy_module(3)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['nginx', 'policycoreutils-python-utils'],
          packagesEl10: ['nginx', 'policycoreutils-python-utils'],
          commands: [
            {
              label: 'EL9: Přepnutí na novější modulární stream nginx:1.26 (volitelné)',
              command:
                'dnf module reset -y nginx && dnf module enable -y nginx:1.26 && dnf install -y nginx policycoreutils-python-utils',
              elVersion: 'el9',
              note: 'Výchozí nemodulární Nginx v EL9 je 1.20.1; stream nginx:1.26 dodává verzi 1.26.3 se shodnou syntaxí http2 on; jako EL10.',
            },
            {
              label: 'EL10: Přímá instalace nemodulárního Nginx 1.26.3 (DNF 4.20)',
              command: 'dnf install -y nginx policycoreutils-python-utils',
              elVersion: 'el10',
              note: 'AlmaLinux 10 používá DNF 4 (4.20.0) a odstraňuje AppStream modularitu — příkaz dnf module enable již není potřeba.',
            },
          ],
          notes:
            'Na EL9 získáte bez zapnutí modulu verzi 1.20.1; na EL10 je nginx 1.26.3 přítomen přímo jako standardní RPM balíček.',
        },
        etcFiles: [
          {
            path: '/etc/nginx/nginx.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'Hlavní globální konfigurace Nginx (user nginx, bloky events a http)',
          },
          {
            path: '/etc/nginx/conf.d/app.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'Konfigurace virtuálního hostitele nebo reverzní proxy',
          },
          {
            path: '/etc/nginx/default.d/',
            owner: 'root',
            mode: '0755',
            selinuxContext: 'httpd_config_t',
            purpose: 'Drop-in adresář načítaný do výchozího bloku server v nginx.conf',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola syntaxe všech konfiguračních souborů Nginx',
            command: 'nginx -t',
            severity: 'verify',
          },
          {
            label: 'Výpis kompletní sloučené konfigurace Nginx',
            command: 'nginx -T',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{docRoot}}(/.*)?',
              type: 'httpd_sys_content_t',
              description: 'Statické soubory webu čtené procesem nginx (doména httpd_t)',
            },
            {
              path: '{{docRoot}}/uploads(/.*)?',
              type: 'httpd_sys_rw_content_t',
              description: 'Zapisovatelný adresář pro webové aplikace (pokud se používá)',
            },
          ],
          booleans: [
            {
              name: 'httpd_can_network_connect',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Nutné zapnout na on, aby Nginx (httpd_t) směl navazovat TCP spojení na upstream backend v proxy_pass',
            },
            {
              name: 'httpd_graceful_shutdown',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Sdílený boolean v doméně httpd_t; pro samotný reload Nginx není běžně potřeba měnit',
            },
          ],
          ports: [
            {
              type: 'http_port_t',
              proto: 'tcp',
              port: '{{httpPort}}',
              note: 'Porty 80 a 443 jsou již v http_port_t (port 8080 v http_cache_port_t); nový vlastní port registrujte pomocí semanage port -a.',
            },
          ],
          commands: [
            {
              label: 'Přiřazení SELinux kontextu statickým souborům',
              command:
                "semanage fcontext -a -t httpd_sys_content_t '{{docRoot}}(/.*)?' && restorecon -Rv {{docRoot}}",
            },
            {
              label: 'Povolení síťového připojení k aplikačnímu backendu (reverzní proxy)',
              command: 'setsebool -P httpd_can_network_connect 1',
              severity: 'warning',
              note: 'Bez tohoto nastavení končí proxy_pass chybou 502 Bad Gateway a AVC denied na name_connect.',
            },
            {
              label: 'Přidání vlastního veřejného HTTP portu v SELinuxu',
              command: 'semanage port -a -t http_port_t -p tcp {{httpPort}}',
              note: 'Spouštějte pouze pro porty mimo předdefinované 80/443/8080.',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola chybového logu Nginx při chybě 502 nebo 403',
              command: 'tail -n 30 /var/log/nginx/error.log',
            },
            {
              label: 'Vyhledání nedávných SELinux zamítnutí pro httpd_t',
              command: 'ausearch -m AVC,USER_AVC -ts recent',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['http', 'https'],
          ports: ['{{httpPort}}/tcp'],
          commands: [
            {
              label: 'Povolení služeb HTTP a HTTPS ve firewalld',
              command:
                'firewall-cmd --permanent --add-service=http --add-service=https && firewall-cmd --reload',
            },
            {
              label: 'Povolení zvoleného HTTP portu ve firewalld',
              command:
                'firewall-cmd --permanent --add-port={{httpPort}}/tcp && firewall-cmd --reload',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Test syntaxe a spuštění služby nginx',
            command: 'nginx -t && systemctl enable --now nginx',
            severity: 'verify',
          },
          {
            label: 'Reload konfigurace bez přerušení aktivních spojení',
            command: 'nginx -t && systemctl reload nginx',
            severity: 'verify',
          },
          {
            label: 'Kontrola naslouchajícího Nginx a backendového portu',
            command: "ss -tulpn | grep -E 'nginx|:{{httpPort}}|:{{backendPort}}'",
            severity: 'verify',
          },
          {
            label: 'Test HTTP odpovědi včetně hlavičky Host',
            command: 'curl -i -H "Host: {{domain}}" http://127.0.0.1:{{httpPort}}/',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'DNF 4.20 a odstranění AppStream modularity (nginx 1.26.3 přímo)',
          el9Behavior:
            'Výchozí RPM v EL9 je nginx 1.20.1; novější 1.26.3 se aktivuje modulárním příkazem dnf module enable nginx:1.26.',
          el10Behavior:
            'AlmaLinux 10 nadále používá DNF 4 (4.20.0), ale odstraňuje AppStream modularitu — příkaz dnf install nginx nainstaluje přímo nginx 1.26.3.',
          impact: 'breaking',
          actionHint:
            'Z automatizačních skriptů pro EL10 odstraňte volání dnf module enable/reset pro Nginx.',
        },
        {
          title: 'Změna syntaxe HTTP/2 mezi nginx 1.20 a 1.26',
          el9Behavior:
            'Výchozí EL9 nginx 1.20.1 vyžaduje listen 443 ssl http2; (direktiva http2 on; neexistuje a způsobí chybu nginx -t).',
          el10Behavior:
            'EL10 nginx 1.26.3 (a stream nginx:1.26 v EL9) zavádí samostatnou direktivu http2 on; a parametr http2 v listen označuje jako zastaralý.',
          impact: 'breaking',
          actionHint:
            'Při migraci TLS konfigurací na EL10 přesuňte http2 na samostatný řádek http2 on; uvnitř bloku server.',
        },
      ],
      officialLinks: [
        {
          title: 'AlmaLinux Nginx Series — Přehled',
          url: 'https://wiki.almalinux.org/series/nginx/',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'Nginx Series A03 — Výchozí konfigurace na AlmaLinuxu',
          url: 'https://wiki.almalinux.org/series/nginx/NginxSeriesA03.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'Nginx Series A04P1 — Bezpečné nasazení Nginx',
          url: 'https://wiki.almalinux.org/series/nginx/NginxSeriesA04P1.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'Nginx Upstream Docs — ngx_http_proxy_module',
          url: 'https://nginx.org/en/docs/http/ngx_http_proxy_module.html',
          source: 'Upstream Docs',
        },
        {
          title: 'RHEL 9 — Setting up and configuring Nginx',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/deploying_web_servers_and_reverse_proxies/setting-up-and-configuring-nginx_deploying-web-servers-and-reverse-proxies',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10 — Setting up and configuring Nginx',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/administer-setting_up_and_configuring_nginx',
          source: 'RHEL 10 Docs',
        },
      ],
    },
  ],
};
