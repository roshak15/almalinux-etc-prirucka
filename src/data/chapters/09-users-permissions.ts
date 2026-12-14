import type { Chapter } from '../../types/content';

export const ch09: Chapter = {
  id: 'ch-09',
  number: 9,
  slug: 'prava-uzivatele',
  category: 'system',
  title: 'Práva, účty a sudo',
  subtitle:
    'Uživatelé (/etc/passwd, /etc/shadow, wheel), šablony, sudoers, umask a POSIX ACL',
  summary:
    'Správa lokálních účtů a oprávnění v AlmaLinuxu 9 a 10: struktura /etc/passwd, /etc/shadow (SHA512 $6$ v EL9 vs YESCRYPT $y$ v EL10) a /etc/group (wheel GID 10), šablony /etc/login.defs (HOME_MODE 0700) a /etc/default/useradd, delegace přes /etc/sudoers.d/ (0440, visudo -cf), authselect, SUID/SGID/Sticky a POSIX ACL mask.',
  keyPaths: [
    '/etc/passwd',
    '/etc/shadow',
    '/etc/group',
    '/etc/login.defs',
    '/etc/default/useradd',
    '/etc/sudoers',
    '/etc/sudoers.d/10-admins',
    '/etc/profile.d/99-team-umask.sh',
    '/etc/tmpfiles.d/team-shared.conf',
  ],
  defaultPorts: [],
  subtopics: [
    {
      id: 'ucty-passwd-shadow',
      title: 'Účty: /etc/passwd, /etc/shadow, /etc/group a authselect',
      description:
        'Lokální databáze účtů a skupin, hašování hesel SHA512 ($6$) v EL9 vs YESCRYPT ($y$) v EL10, administrátorská skupina wheel (GID 10), správa exspirace pomocí chage, profily authselect a mapování SELinux uživatelů.',
      variables: [
        {
          key: 'userName',
          label: 'Uživatelské jméno',
          defaultValue: 'jan_novak',
          kind: 'identifier',
          placeholder: 'jan_novak',
          hint: 'Platný UNIX login (písmena, číslice, _ nebo -)',
        },
        {
          key: 'teamGroup',
          label: 'Vedlejší skupina uživatele',
          defaultValue: 'ops_team',
          kind: 'identifier',
          placeholder: 'ops_team',
          hint: 'Skupina přidávaná příkazem usermod -aG',
        },
        {
          key: 'selinuxUser',
          label: 'SELinux uživatel (semanage login)',
          defaultValue: 'staff_u',
          kind: 'identifier',
          placeholder: 'staff_u',
          hint: 'Konfinovaný SELinux uživatel (např. user_u, staff_u, unconfined_u)',
        },
      ],
      scenarios: [
        {
          id: 'etc-passwd-sample',
          title: 'Databáze účtů (/etc/passwd)',
          description:
            'Veřejně čitelný registr účtů mapující přihlašovací jména na číselná UID/GID, domovský adresář a přihlašovací shell.',
          filePath: '/etc/passwd',
          owner: 'root',
          mode: '0644',
          selinuxType: 'passwd_file_t',
          elVersion: 'both',
          lines: [
            {
              code: 'root:x:0:0:root:/root:/bin/bash',
              kind: 'directive',
              paramId: 'passwd-root-entry',
            },
            {
              code: '{{userName}}:x:1000:1000:Jan Novak:/home/{{userName}}:/bin/bash',
              kind: 'directive',
              paramId: 'passwd-regular-user',
            },
            {
              code: 'svc_backup:x:990:990:Backup service:/var/lib/backup:/sbin/nologin',
              kind: 'directive',
              paramId: 'passwd-nologin-shell',
              badge: 'security',
            },
          ],
          parameters: [
            {
              id: 'passwd-root-entry',
              name: 'Záznam UID 0 (root)',
              syntax: 'jmeno:heslo:UID:GID:GECOS:HOME:SHELL',
              recommendedValue: 'root:x:0:0:root:/root:/bin/bash',
              summary:
                'Sedm polí oddělených dvojtečkou pro superuživatele s UID 0 a zástupným znakem x (heslo v /etc/shadow).',
              explanation:
                'Znak x ve druhém poli znamená, že skutečný hash hesla je bezpečně uložen v /etc/shadow. Žádný jiný účet kromě root nesmí mít UID 0.',
              category: 'Účty',
              securityImpact: 'critical',
              manRef: 'passwd(5)',
            },
            {
              id: 'passwd-regular-user',
              name: 'Běžný lidský účet (UID >= 1000)',
              syntax: '<user>:x:<UID>=1000+:<GID>:/home/<user>:/bin/bash',
              recommendedValue:
                '{{userName}}:x:1000:1000:Jan Novak:/home/{{userName}}:/bin/bash',
              summary:
                'Lidské účty v AlmaLinuxu začínají od UID_MIN 1000 a používají vlastní primární skupinu (UPG).',
              explanation:
                'AlmaLinux vytváří každému uživateli soukromou primární skupinu se stejným jménem i GID (User Private Group), což bezpečně umožňuje výchozí umask 002 pro týmovou spolupráci.',
              category: 'Účty',
              securityImpact: 'info',
              manRef: 'passwd(5)',
            },
            {
              id: 'passwd-nologin-shell',
              name: 'Systémový účet (/sbin/nologin)',
              syntax: '<svc>:x:201..999:201..999:<popis>:<home>:/sbin/nologin',
              recommendedValue: '/sbin/nologin',
              summary:
                'Systémové účty (UID 201–999) zakazují interaktivní přihlášení shellem /sbin/nologin.',
              explanation:
                'Účet s /sbin/nologin nemůže otevřít interaktivní SSH relaci ani se přihlásit do Cockpitu, protože /sbin/nologin není uveden v /etc/shells a odmítne relaci.',
              category: 'Systémové účty',
              securityImpact: 'warning',
              manRef: 'nologin(8)',
            },
          ],
        },
        {
          id: 'etc-shadow-sample',
          title: 'Hašovaná hesla a exspirace (/etc/shadow)',
          description:
            'Přísně chráněný soubor hesel (root:root 0000) porovnávající EL9 SHA512 ($6$, !!) a EL10 YESCRYPT ($y$, !).',
          filePath: '/etc/shadow',
          owner: 'root',
          mode: '0000',
          selinuxType: 'shadow_t',
          elVersion: 'both',
          lines: [
            {
              code: 'root:$6$exampleSaltEL9$9pQxT...hashedEL9...:20070:0:99999:7:::',
              kind: 'directive',
              paramId: 'shadow-sha512-el9',
              badge: 'security',
            },
            {
              code: '{{userName}}:$y$j9T$exampleSaltEL10$7kLmP...hashedEL10...:20070:0:90:7:14::',
              kind: 'directive',
              paramId: 'shadow-yescrypt-el10',
              badge: 'el10',
            },
            {
              code: 'svc_backup:!!:20070::::::',
              kind: 'directive',
              paramId: 'shadow-locked-account',
              badge: 'el10',
            },
          ],
          parameters: [
            {
              id: 'shadow-sha512-el9',
              name: 'Hash $6$ (SHA-512 v EL9) a oprávnění 0000',
              syntax: 'user:$6$salt$hash:lastchg:min:max:warn:inactive:expire:reserved',
              defaultValue: 'SHA-512 ($6$) v AlmaLinux 9',
              recommendedValue: '$6$ (EL9) / $y$ (EL10)',
              summary:
                'AlmaLinux 9 ukládá hesla standardně algoritmem SHA-512 ($6$); soubor má oprávnění 0000 (root:root).',
              explanation:
                'Na AlmaLinuxu a RHEL má /etc/shadow výchozí oprávnění 0000 pro vlastníka root:root (nikoliv skupinové čtení). Čtení při ověření hesla zajišťuje PAM pomocník unix_chkpwd. Devět polí oddělených dvojtečkou spravujte příkazem chage, nikoliv ručním přepisováním.',
              category: 'Kryptografie hesel',
              securityImpact: 'critical',
              selinuxNote:
                'Soubor nese přísný kontext shadow_t; při ruční úpravě mimo passwd/vipw vždy zkontrolujte restorecon -v /etc/shadow.',
              el10Note:
                'AlmaLinux 9 používá výchozí SHA-512 ($6$), zatímco AlmaLinux 10 přechází na YESCRYPT ($y$).',
              manRef: 'shadow(5)',
            },
            {
              id: 'shadow-yescrypt-el10',
              name: 'Hash $y$ (YESCRYPT v EL10) a pole chage',
              syntax: 'user:$y$j9T$salt$hash:last:min:max:warn:inactive:expire:',
              defaultValue: 'YESCRYPT ($y$) v AlmaLinux 10',
              recommendedValue: '$y$j9T$... (EL10 výchozí)',
              summary:
                'AlmaLinux 10 zavádí jako výchozí moderní paměťově náročný algoritmus YESCRYPT ($y$).',
              explanation:
                'YESCRYPT výrazně zvyšuje odolnost proti GPU/ASIC útokům hrubou silou oproti SHA-512. Čísla 20070:0:90:7:14 za hashem určují poslední změnu (dny od 1970), min. stáří (0), max. platnost (90 dní), varování předem (7 dní) a zablokování po expiraci (14 dní) — nastavujte přes chage -M 90 -W 7 -I 14.',
              category: 'Kryptografie hesel',
              securityImpact: 'warning',
              el10Note:
                'Výchozí algoritmus v AlmaLinuxu 10 (/etc/login.defs ENCRYPT_METHOD YESCRYPT a PAM pam_unix).',
              manRef: 'crypt(5)',
            },
            {
              id: 'shadow-locked-account',
              name: 'Zamknutý účet bez hesla (!! vs !)',
              syntax: 'user:!!:20070::::::',
              defaultValue: '!! (EL9) / ! (EL10)',
              recommendedValue: '!! (nebo usermod -L)',
              summary:
                'Znaky !! nebo ! v poli hashe zablokují přihlášení heslem (SSH klíče ale mohou dál fungovat).',
              explanation:
                'Nový účet po useradd bez spuštěného passwd má v EL9 řetězec !! a v EL10 jediný vykřičník !. Heslo zamknete příkazem passwd -l (nebo usermod -L) a účet úplně zneplatníte expiračním datem chage -E 0 nebo usermod -L -e 1.',
              category: 'Uzamčení účtu',
              securityImpact: 'warning',
              el10Note:
                'AlmaLinux 10 používá pro nově vytvořené účty bez nastaveného hesla jediný znak ! místo dřívějšího !!.',
              manRef: 'shadow(5)',
            },
          ],
        },
        {
          id: 'etc-group-wheel',
          title: 'Skupiny a administrátorská skupina wheel (/etc/group)',
          description:
            'Definice sekundárních skupin včetně povinné skupiny wheel (GID 10) pro správu přes sudo na AlmaLinuxu.',
          filePath: '/etc/group',
          owner: 'root',
          mode: '0644',
          selinuxType: 'passwd_file_t',
          elVersion: 'both',
          lines: [
            {
              code: 'wheel:x:10:{{userName}}',
              kind: 'directive',
              paramId: 'group-wheel-entry',
              badge: 'security',
            },
            {
              code: '{{teamGroup}}:x:1005:{{userName}}',
              kind: 'directive',
              paramId: 'group-custom-entry',
            },
          ],
          parameters: [
            {
              id: 'group-wheel-entry',
              name: 'Skupina wheel (GID 10)',
              syntax: 'wheel:x:10:<uzivatel1>,<uzivatel2>',
              recommendedValue: 'wheel:x:10:{{userName}}',
              summary:
                'Standardní administrátorská skupina v AlmaLinuxu a RHEL pro eskalaci oprávnění pomocí sudo.',
              explanation:
                'V AlmaLinuxu je výchozím pravidlem v /etc/sudoers skupina %wheel ALL=(ALL) ALL. Při přidávání uživatele do skupiny vždy použijte usermod -aG wheel <uživatel> — vynechání přepínače -a (-G bez -a) odebere uživatele ze všech jeho dosavadních vedlejších skupin!',
              category: 'Administrátorské skupiny',
              securityImpact: 'critical',
              manRef: 'group(5)',
            },
            {
              id: 'group-custom-entry',
              name: 'Projektová / týmová skupina',
              syntax: '<skupina>:x:<GID>:<clenove>',
              recommendedValue: '{{teamGroup}}:x:1005:{{userName}}',
              summary:
                'Sekundární skupina sdílející přístup k projektovým adresářům nebo zdrojům.',
              explanation:
                'Po přidání běžícího uživatele do nové skupiny se změna projeví až při novém přihlášení (nebo okamžitě v novém subshellu příkazem newgrp).',
              category: 'Skupiny',
              securityImpact: 'info',
              el10Note:
                'Od AlmaLinuxu 9.9 a 10.3 je funkce slučování skupin v authselect (with-group-merging) ve výchozím nastavení vypnutá; pokud kombinujete lokální a SSSD/LDAP skupiny se stejným jménem, explicitně ji povolte.',
              manRef: 'usermod(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['shadow-utils', 'authselect', 'policycoreutils-python-utils'],
          packagesEl10: [
            'shadow-utils',
            'authselect',
            'policycoreutils-python-utils',
          ],
          commands: [
            {
              label: 'Kontrola aktivního PAM/NSS profilu authselect',
              command: 'authselect current',
              elVersion: 'both',
              severity: 'verify',
              note: 'V EL9 je výchozí profil sssd; v EL10 byl odstraněn SSSD files provider a novým výchozím profilem je local.',
            },
            {
              label: 'Bezpečné přidání uživatele do skupiny wheel a týmu (-aG)',
              command: 'usermod -aG wheel,{{teamGroup}} {{userName}}',
              note: 'Přepínač -a (append) je kritický, aby nedošlo ke ztrátě stávajících skupin.',
            },
          ],
          notes:
            'Balíček authselect je vyžadován PAM vrstvou a nelze jej odinstalovat. V AlmaLinuxu 9.9 a 10.3 bylo sloučení skupin (with-group-merging) ve výchozím profilu vypnuto.',
        },
        etcFiles: [
          {
            path: '/etc/passwd',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'passwd_file_t',
            purpose: 'Základní databáze účtů (UID, GID, domovský adresář, shell)',
          },
          {
            path: '/etc/shadow',
            owner: 'root',
            mode: '0000',
            selinuxContext: 'shadow_t',
            purpose:
              'Hašovaná hesla a politika expirace (SHA512 $6$ v EL9, YESCRYPT $y$ v EL10)',
          },
          {
            path: '/etc/group',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'passwd_file_t',
            purpose: 'Seznam lokálních skupin včetně administrátorské wheel (GID 10)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Ověření konzistence /etc/passwd, /etc/shadow a /etc/group (jen čtení)',
            command: 'pwck -r && grpck -r',
            severity: 'verify',
          },
          {
            label: 'Kontrola stáří hesla a expirace účtu přes chage',
            command: 'chage -l {{userName}}',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/shadow',
              type: 'shadow_t',
              description: 'Chráněný soubor hesel přístupný pouze vybraným doménám',
            },
            {
              path: '/home/{{userName}}(/.*)?',
              type: 'user_home_t',
              description: 'Uživatelské soubory v domovském adresáři',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Výpis mapování Linux účtů na SELinux uživatele',
              command: 'semanage login -l',
              severity: 'verify',
            },
            {
              label: 'Přiřazení omezeného SELinux uživatele (např. staff_u nebo user_u)',
              command: 'semanage login -a -s {{selinuxUser}} {{userName}}',
              note: 'Pro změnu již existujícího záznamu použijte -m místo -a.',
            },
            {
              label: 'Obnova SELinux kontextů v domovském adresáři (např. po mv z /tmp)',
              command: 'restorecon -Rv /home/{{userName}}',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola aktuálního SELinux kontextu uživatele a zamítnutí',
              command: 'id -Z && ausearch -m USER_AVC,AVC -ts recent',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Správa lokálních účtů v /etc/passwd, /etc/shadow, /etc/group a profilů authselect neotvírá síťové porty.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Ověření UID, GID a všech skupin uživatele',
            command: 'id {{userName}} && getent passwd {{userName}}',
            severity: 'verify',
          },
          {
            label: 'Rychlý přehled stavu hesla a použitého algoritmu',
            command: 'passwd -S {{userName}}',
            severity: 'verify',
          },
          {
            label: 'Integritní kontrola konfigurace PAM/NSS přes authselect',
            command: 'authselect check',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Přechod hašování hesel z SHA-512 ($6$) na YESCRYPT ($y$)',
          el9Behavior:
            'AlmaLinux 9 používá jako výchozí algoritmus SHA-512 (prefix $6$ v /etc/shadow) a pro nový účet bez hesla znak !!.',
          el10Behavior:
            'AlmaLinux 10 nastavuje výchozí algoritmus YESCRYPT (prefix $y$) s výrazně vyšší odolností proti lámání hesel a pro neinicializovaný účet používá !.',
          impact: 'security',
          actionHint:
            'Existující hashe $6$ po upgradu dál fungují, ale nové či změněné heslo přes passwd se uloží jako $y$. Ověřte kompatibilitu externích skriptů parsujících /etc/shadow.',
        },
        {
          title: 'Nový výchozí profil authselect local místo sssd',
          el9Behavior:
            'Výchozím authselect profilem v AlmaLinuxu 9 je sssd (s podporou files provideru).',
          el10Behavior:
            'V EL10 byl SSSD files provider odstraněn a výchozím profilem pro lokální účty se stal local (authselect select local).',
          impact: 'breaking',
        },
        {
          title: 'Vypnuté slučování skupin (with-group-merging) v 9.9 a 10.3',
          el9Behavior:
            'Starší EL9 (před 9.9) slučoval členství skupin mezi lokálními a vzdálenými zdroji automaticky.',
          el10Behavior:
            'AlmaLinux 9.9 i 10.3 mají slučování skupin v authselect výchozně vypnuté; v případě potřeby jej zapněte funkcí with-group-merging.',
          impact: 'info',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Managing users and groups',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_basic_system_settings/managing-users-and-groups_configuring-basic-system-settings',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 9: Configuring user authentication using authselect',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_authentication_and_authorization_in_rhel/configuring-user-authentication-using-authselect_configuring-authentication-and-authorization-in-rhel',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'Red Hat Certification Policy Guide: SHA512 (EL9) vs YESCRYPT (EL10)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_certified_cloud_and_service_provider_certification/2025/html/red_hat_certified_cloud_and_service_provider_certification_policy_guide/assembly-security-practices-overview_cloud-image-pol-image-config-overview',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'AlmaLinux 10.3 & 9.9 Release Notes (authselect group merging)',
          url: 'https://almalinux.org/sk/blog/2026-11-16-almalinux_103_and_99_stable/',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'RHEL 9: Managing confined and unconfined SELinux users',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/managing-confined-and-unconfined-users_using-selinux',
          source: 'RHEL 9 Docs',
        },
      ],
    },
    {
      id: 'vychozi-sablony-login-defs',
      title: 'Šablony účtů: login.defs, useradd a /etc/skel/',
      description:
        'Konfigurace výchozích hodnot pro nově vytvářené účty v /etc/login.defs (HOME_MODE 0700 vs UMASK 022, rozsahy UID, politika hesel), /etc/default/useradd a kostra souborů /etc/skel/.',
      variables: [
        {
          key: 'newUser',
          label: 'Testovací nový uživatel',
          defaultValue: 'petr_svoboda',
          kind: 'identifier',
          placeholder: 'petr_svoboda',
          hint: 'Jméno uživatele pro příkazy useradd a chage',
        },
        {
          key: 'defaultShell',
          label: 'Výchozí přihlašovací shell',
          defaultValue: '/bin/bash',
          kind: 'path',
          placeholder: '/bin/bash',
          hint: 'Absolutní cesta ke shellu uvedenému v /etc/shells',
        },
        {
          key: 'homeBase',
          label: 'Základní adresář pro /home',
          defaultValue: '/home',
          kind: 'path',
          placeholder: '/home',
          hint: 'Nadřazený adresář domovských složek v /etc/default/useradd',
        },
      ],
      scenarios: [
        {
          id: 'login-defs-policy',
          title: 'Výchozí limity a práva účtů (/etc/login.defs)',
          description:
            'Parametry nástrojů shadow-utils při zakládání nových účtů včetně kritického rozdílu mezi UMASK 022 a HOME_MODE 0700.',
          filePath: '/etc/login.defs',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Ovlivňuje NOVĚ vytvářené účty (stávající účty upravujte přes chage)',
              kind: 'comment',
            },
            {
              code: 'UID_MIN                  1000',
              kind: 'directive',
              paramId: 'uid-min',
            },
            {
              code: 'SYS_UID_MIN               201',
              kind: 'directive',
              paramId: 'sys-uid-min',
            },
            {
              code: 'SYS_UID_MAX               999',
              kind: 'directive',
              paramId: 'sys-uid-max',
            },
            {
              code: 'PASS_MAX_DAYS           99999',
              kind: 'directive',
              paramId: 'pass-max-days',
            },
            {
              code: 'PASS_MIN_DAYS               0',
              kind: 'directive',
              paramId: 'pass-min-days',
            },
            {
              code: 'PASS_WARN_AGE               7',
              kind: 'directive',
              paramId: 'pass-warn-age',
            },
            {
              code: 'UMASK                    022',
              kind: 'directive',
              paramId: 'login-defs-umask',
            },
            {
              code: 'HOME_MODE                0700',
              kind: 'directive',
              paramId: 'home-mode',
              badge: 'security',
            },
            {
              code: 'CREATE_HOME              yes',
              kind: 'directive',
              paramId: 'create-home',
            },
            {
              code: 'ENCRYPT_METHOD           SHA512',
              kind: 'directive',
              paramId: 'encrypt-method',
              badge: 'el10',
            },
          ],
          parameters: [
            {
              id: 'uid-min',
              name: 'UID_MIN',
              syntax: 'UID_MIN <cislo>',
              defaultValue: '1000',
              recommendedValue: '1000',
              summary:
                'Nejnižší automaticky přidělované UID pro běžné lidské uživatele.',
              explanation:
                'Hodnoty pod 1000 jsou na AlmaLinuxu vyhrazeny systémovým účtům a démonům. Stejnou hranici 1000 používají i skripty v /etc/profile nebo pam_succeed_if.',
              category: 'Rozsahy UID',
              securityImpact: 'info',
              manRef: 'login.defs(5)',
            },
            {
              id: 'sys-uid-min',
              name: 'SYS_UID_MIN',
              syntax: 'SYS_UID_MIN <cislo>',
              defaultValue: '201',
              recommendedValue: '201',
              summary:
                'Dolní mez UID pro dynamicky zakládané systémové účty (useradd -r).',
              explanation:
                'Rozsah 0–200 je rezervován pro staticky přidělená systémová UID balíčků RHEL/AlmaLinux (např. bin, apache, sshd).',
              category: 'Rozsahy UID',
              securityImpact: 'info',
              manRef: 'login.defs(5)',
            },
            {
              id: 'sys-uid-max',
              name: 'SYS_UID_MAX',
              syntax: 'SYS_UID_MAX <cislo>',
              defaultValue: '999',
              recommendedValue: '999',
              summary:
                'Horní mez UID pro systémové účty vytvářené s parametrem -r.',
              explanation:
                'Odděluje systémové démony (201–999) od lidských uživatelů (1000+).',
              category: 'Rozsahy UID',
              securityImpact: 'info',
              manRef: 'login.defs(5)',
            },
            {
              id: 'pass-max-days',
              name: 'PASS_MAX_DAYS',
              syntax: 'PASS_MAX_DAYS <dny>',
              defaultValue: '99999',
              recommendedValue: '99999 (nebo 90 dle politiky)',
              summary:
                'Maximální doba platnosti hesla ve dnech pro nově založené účty.',
              explanation:
                'Změna této hodnoty v /etc/login.defs zpětně NEUPRAVÍ již existující uživatele v /etc/shadow! Pro stávající účty musíte spustit chage -M <dny> <uživatel>.',
              category: 'Politika hesel',
              securityImpact: 'warning',
              manRef: 'login.defs(5)',
            },
            {
              id: 'pass-min-days',
              name: 'PASS_MIN_DAYS',
              syntax: 'PASS_MIN_DAYS <dny>',
              defaultValue: '0',
              recommendedValue: '0 (nebo 1)',
              summary:
                'Minimální počet dní mezi dvěma změnami hesla uživatelem.',
              explanation:
                'Hodnota >= 1 brání uživatelům okamžitě protočit historii hesel zpět na původní heslo po vynucené změně.',
              category: 'Politika hesel',
              securityImpact: 'info',
              manRef: 'login.defs(5)',
            },
            {
              id: 'pass-warn-age',
              name: 'PASS_WARN_AGE',
              syntax: 'PASS_WARN_AGE <dny>',
              defaultValue: '7',
              recommendedValue: '7',
              summary:
                'Počet dní před vypršením hesla, kdy systém začne uživatele při přihlášení varovat.',
              explanation:
                'Zobrazuje varovnou hlášku při přihlášení přes SSH nebo lokální konzoli ještě před nutností heslo změnit.',
              category: 'Politika hesel',
              securityImpact: 'info',
              manRef: 'login.defs(5)',
            },
            {
              id: 'login-defs-umask',
              name: 'UMASK (login.defs)',
              syntax: 'UMASK <osmicova-maska>',
              defaultValue: '022',
              recommendedValue: '022',
              summary:
                'Výchozí maska pro soubory při vytváření poštovních schránek a přihlášení bez HOME_MODE.',
              explanation:
                'Důležitá souvislost na AlmaLinuxu: přestože je zde UMASK 022, domovský adresář se vytváří s právy 0700, protože přednost má direktiva HOME_MODE 0700.',
              category: 'Oprávnění',
              securityImpact: 'info',
              manRef: 'login.defs(5)',
            },
            {
              id: 'home-mode',
              name: 'HOME_MODE',
              syntax: 'HOME_MODE <osmicova-prava>',
              defaultValue: '0700',
              recommendedValue: '0700',
              summary:
                'Explicitní oprávnění nově vytvořeného domovského adresáře uživatele (/home/<user>).',
              explanation:
                'Chrání soukromí uživatelů (ostatní uživatelé nemohou číst soubory ani do adresáře vstoupit). Přepisuje volbu UMASK při zakládání domovské složky příkazem useradd.',
              category: 'Oprávnění',
              securityImpact: 'warning',
              manRef: 'login.defs(5)',
            },
            {
              id: 'create-home',
              name: 'CREATE_HOME',
              syntax: 'CREATE_HOME yes | no',
              defaultValue: 'yes',
              recommendedValue: 'yes',
              summary:
                'Na AlmaLinuxu automaticky vytváří domovský adresář a kopíruje obsah /etc/skel/ bez nutnosti přepínače -m.',
              explanation:
                'Na rozdíl od některých jiných distribucí příkaz useradd <uživatel> na AlmaLinuxu a RHEL domovský adresář založí automaticky.',
              category: 'Zakládání účtu',
              securityImpact: 'info',
              manRef: 'useradd(8)',
            },
            {
              id: 'encrypt-method',
              name: 'ENCRYPT_METHOD',
              syntax: 'ENCRYPT_METHOD SHA512 | YESCRYPT',
              defaultValue: 'SHA512 (EL9) / YESCRYPT (EL10)',
              recommendedValue: 'YESCRYPT (EL10) / SHA512 (EL9)',
              summary:
                'Určuje algoritmus hašování pro nástroje shadow-utils (v EL9 SHA512, v EL10 YESCRYPT).',
              explanation:
                'Pozor: interaktivní příkaz passwd se řídí primárně PAM konfigurací spravovanou přes authselect (pam_unix.so), zatímco chpasswd/newusers čtou tuto direktivu.',
              category: 'Kryptografie hesel',
              securityImpact: 'warning',
              el10Note:
                'AlmaLinux 10 přepíná výchozí hodnotu v /etc/login.defs na ENCRYPT_METHOD YESCRYPT.',
              manRef: 'login.defs(5)',
            },
          ],
        },
        {
          id: 'default-useradd-skel',
          title: 'Šablona useradd a /etc/skel/ (/etc/default/useradd)',
          description:
            'Výchozí šablony zobrazené příkazem useradd -D včetně cesty ke kostře domovského adresáře /etc/skel/.',
          filePath: '/etc/default/useradd',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Výchozí hodnoty pro useradd (zobrazíte přes useradd -D)',
              kind: 'comment',
            },
            {
              code: 'GROUP=100',
              kind: 'directive',
              paramId: 'useradd-group',
            },
            {
              code: 'HOME={{homeBase}}',
              kind: 'directive',
              paramId: 'useradd-home',
            },
            {
              code: 'INACTIVE=-1',
              kind: 'directive',
              paramId: 'useradd-inactive',
            },
            {
              code: 'EXPIRE=',
              kind: 'directive',
              paramId: 'useradd-expire',
            },
            {
              code: 'SHELL={{defaultShell}}',
              kind: 'directive',
              paramId: 'useradd-shell',
            },
            {
              code: 'SKEL=/etc/skel',
              kind: 'directive',
              paramId: 'useradd-skel',
              badge: 'security',
            },
            {
              code: 'CREATE_MAIL_SPOOL=yes',
              kind: 'directive',
              paramId: 'useradd-mail-spool',
            },
          ],
          parameters: [
            {
              id: 'useradd-group',
              name: 'GROUP',
              syntax: 'GROUP=<gid>',
              defaultValue: '100',
              recommendedValue: '100',
              summary:
                'Záložní výchozí skupina (users = GID 100), je-li v login.defs vypnuto USERGROUPS_ENAB.',
              explanation:
                'Při standardním USERGROUPS_ENAB yes v AlmaLinuxu dostane uživatel vlastní soukromou skupinu stejného jména.',
              category: 'Šablona useradd',
              securityImpact: 'info',
              manRef: 'useradd(8)',
            },
            {
              id: 'useradd-home',
              name: 'HOME',
              syntax: 'HOME=/cesta',
              defaultValue: '/home',
              recommendedValue: '{{homeBase}}',
              summary:
                'Kořenový adresář, pod nímž vznikají domovské složky nových uživatelů.',
              explanation:
                'Pokud přesunete domovské složky mimo /home (např. do /srv/home), musíte nastavit SELinux ekvivalenci kontextů přes semanage fcontext -a -e /home /srv/home a restorecon.',
              category: 'Šablona useradd',
              securityImpact: 'info',
              selinuxNote:
                'Jiný adresář než /home vyžaduje registraci ekvivalence kontextu: semanage fcontext -a -e /home /nova/cesta.',
              manRef: 'useradd(8)',
            },
            {
              id: 'useradd-inactive',
              name: 'INACTIVE',
              syntax: 'INACTIVE=<dny|-1>',
              defaultValue: '-1 (vypnuto)',
              recommendedValue: '30 (pro zpřísněnou politiku) nebo -1',
              summary:
                'Počet dní po vypršení hesla, po kterých je účet trvale uzamčen (-1 = vypnuto).',
              explanation:
                'Nastavení např. INACTIVE=30 automaticky uzamkne neaktivní účty 30 dní po expiraci jejich hesla.',
              category: 'Politika hesel',
              securityImpact: 'info',
              manRef: 'useradd(8)',
            },
            {
              id: 'useradd-expire',
              name: 'EXPIRE',
              syntax: 'EXPIRE=[YYYY-MM-DD]',
              defaultValue: 'prázdné (neexspiruje)',
              recommendedValue: 'prázdné (bez výchozí expirace)',
              summary:
                'Výchozí datum trvalého zneplatnění nových účtů (pro dočasné hosty lze měnit za běhu).',
              explanation:
                'U dočasných účtů vždy zadávejte konkrétní datum expirace přímo při založení přes useradd -e YYYY-MM-DD.',
              category: 'Životnost účtu',
              securityImpact: 'info',
              manRef: 'useradd(8)',
            },
            {
              id: 'useradd-shell',
              name: 'SHELL',
              syntax: 'SHELL=/cesta/k/shellu',
              defaultValue: '/bin/bash',
              recommendedValue: '{{defaultShell}}',
              summary:
                'Výchozí interaktivní shell přiřazený novým běžným uživatelům.',
              explanation:
                'Pro účty bez přihlášení přepište parametrem useradd -s /sbin/nologin.',
              category: 'Šablona useradd',
              securityImpact: 'info',
              manRef: 'useradd(8)',
            },
            {
              id: 'useradd-skel',
              name: 'SKEL',
              syntax: 'SKEL=/etc/skel',
              defaultValue: '/etc/skel',
              recommendedValue: '/etc/skel',
              summary:
                'Adresář se šablonami (.bashrc, .bash_profile, ~/.ssh/authorized_keys), které se zkopírují do nového domova.',
              explanation:
                'Cokoliv vložíte do /etc/skel/ (např. firemní .bashrc aliasy nebo vlastní ~/.vimrc), získá každý nově založený uživatel se změněným vlastníkem na jeho UID:GID.',
              category: 'Kostra /etc/skel/',
              securityImpact: 'info',
              manRef: 'useradd(8)',
            },
            {
              id: 'useradd-mail-spool',
              name: 'CREATE_MAIL_SPOOL',
              syntax: 'CREATE_MAIL_SPOOL=yes | no',
              defaultValue: 'yes',
              recommendedValue: 'yes',
              summary:
                'Rozhoduje, zda useradd založí prázdnou poštovní schránku v /var/spool/mail/.',
              explanation:
                'U systémů bez lokálního MTA (Postfix) lze přepnout na no, ale výchozí yes udržuje kompatibilitu s nástroji jako cron nebo mailx.',
              category: 'Šablona useradd',
              securityImpact: 'info',
              manRef: 'useradd(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['shadow-utils'],
          packagesEl10: ['shadow-utils'],
          commands: [
            {
              label: 'Výpis aktuálních výchozích šablon příkazu useradd',
              command: 'useradd -D',
              severity: 'verify',
            },
          ],
        },
        etcFiles: [
          {
            path: '/etc/login.defs',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose:
              'Systémové výchozí hodnoty pro UID/GID rozsahy, HOME_MODE 0700 a hašování hesel',
          },
          {
            path: '/etc/default/useradd',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Výchozí shell, cesta HOME a adresář /etc/skel/ pro useradd',
          },
          {
            path: '/etc/skel/',
            owner: 'root',
            mode: '0755',
            selinuxContext: 'etc_t',
            purpose:
              'Šablonové soubory kopírované do nových domovských složek (.bashrc, .bash_profile)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola aktivních direktiv v /etc/login.defs',
            command:
              'grep -E "^(UID_MIN|SYS_UID_MIN|SYS_UID_MAX|PASS_MAX_DAYS|UMASK|HOME_MODE|ENCRYPT_METHOD)" /etc/login.defs',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{homeBase}}/{{newUser}}(/.*)?',
              type: 'user_home_t',
              description: 'Domovský adresář založený s právy HOME_MODE 0700',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Založení testovacího účtu a kontrola oprávnění 0700 + SELinux kontextu',
              command: 'useradd {{newUser}} && ls -ldZ {{homeBase}}/{{newUser}}',
              severity: 'verify',
            },
          ],
          troubleshooting: [
            {
              label: 'Oprava SELinux kontextů při přesunutí domovů mimo /home',
              command: 'restorecon -Rv {{homeBase}}/{{newUser}}',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Konfigurační šablony účtů v /etc/login.defs, /etc/default/useradd a /etc/skel/ pracují čistě lokálně bez síťových portů.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Prohlídka šablon kopírovaných při založení účtu',
            command: 'ls -la /etc/skel/',
            severity: 'verify',
          },
          {
            label: 'Dodatečná změna politiky hesla pro již existujícího uživatele',
            command: 'chage -M 90 -W 14 {{newUser}} && chage -l {{newUser}}',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Výchozí ENCRYPT_METHOD YESCRYPT v /etc/login.defs (EL10)',
          el9Behavior:
            'V AlmaLinuxu 9 obsahuje /etc/login.defs direktivu ENCRYPT_METHOD SHA512.',
          el10Behavior:
            'V AlmaLinuxu 10 přechází /etc/login.defs na ENCRYPT_METHOD YESCRYPT pro moderní paměťově náročné hašování hesel.',
          impact: 'security',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Managing users and groups',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_basic_system_settings/managing-users-and-groups_configuring-basic-system-settings',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'Red Hat Certification Policy Guide: SHA512 vs YESCRYPT',
          url: 'https://docs.redhat.com/en/documentation/red_hat_certified_cloud_and_service_provider_certification/2025/html/red_hat_certified_cloud_and_service_provider_certification_policy_guide/assembly-security-practices-overview_cloud-image-pol-image-config-overview',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'sudoers-delegace',
      title: 'Delegace sudo: /etc/sudoers a /etc/sudoers.d/',
      description:
        'Bezpečné udělování administrátorských práv přes skupinu wheel v /etc/sudoers a modulární drop-in soubory /etc/sudoers.d/10-admins (povinná práva 0440, zákaz teček a ~ v názvu, validace visudo -cf).',
      variables: [
        {
          key: 'adminGroup',
          label: 'Administrátorská skupina',
          defaultValue: 'wheel',
          kind: 'identifier',
          placeholder: 'wheel',
          hint: 'Výchozí admin skupina na AlmaLinuxu je wheel (GID 10)',
        },
        {
          key: 'opsUser',
          label: 'Delegovaný operátor',
          defaultValue: 'deploy_bot',
          kind: 'identifier',
          placeholder: 'deploy_bot',
          hint: 'Účet s omezeným oprávněním ke konkrétním příkazům',
        },
        {
          key: 'dropinSuffix',
          label: 'Suffix souboru v /etc/sudoers.d/10-*',
          defaultValue: 'admins',
          kind: 'identifier',
          placeholder: 'admins',
          hint: 'Bez teček (.) a vlnovek (~), jinak sudo soubor tiše ignoruje!',
          pattern: '^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$',
        },
      ],
      scenarios: [
        {
          id: 'etc-sudoers-main',
          title: 'Hlavní konfigurace (/etc/sudoers)',
          description:
            'Základní politika prostředí (env_reset, secure_path), pravidlo pro skupinu wheel a direktiva @includedir pro drop-in soubory.',
          filePath: '/etc/sudoers',
          owner: 'root',
          mode: '0440',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Upravujte VÝHRADNĚ příkazem visudo (nikdy ne přímým editorem)',
              kind: 'comment',
            },
            {
              code: 'Defaults    env_reset',
              kind: 'directive',
              paramId: 'defaults-env-reset',
            },
            {
              code: 'Defaults    secure_path = /sbin:/bin:/usr/sbin:/usr/bin',
              kind: 'directive',
              paramId: 'defaults-secure-path',
              badge: 'security',
            },
            { code: '', kind: 'blank' },
            {
              code: 'root    ALL=(ALL)       ALL',
              kind: 'directive',
              paramId: 'sudo-root-all',
            },
            {
              code: '%{{adminGroup}}  ALL=(ALL)       ALL',
              kind: 'directive',
              paramId: 'sudo-wheel-all',
              badge: 'security',
            },
            { code: '', kind: 'blank' },
            {
              code: '@includedir /etc/sudoers.d',
              kind: 'directive',
              paramId: 'sudo-includedir',
              badge: 'critical',
            },
          ],
          parameters: [
            {
              id: 'defaults-env-reset',
              name: 'Defaults env_reset',
              syntax: 'Defaults env_reset',
              defaultValue: 'zapnuto',
              recommendedValue: 'env_reset',
              summary:
                'Spouští příkazy pod sudo s čistým minimálním prostředím (odstraňuje nebezpečné proměnné jako LD_PRELOAD).',
              explanation:
                'Chrání před podvržením sdílených knihoven nebo proměnných z uživatelského shellu do privilegovaného root procesu.',
              category: 'Bezpečnost sudo',
              securityImpact: 'warning',
              manRef: 'sudoers(5)',
            },
            {
              id: 'defaults-secure-path',
              name: 'Defaults secure_path',
              syntax: 'Defaults secure_path = <PATH>',
              recommendedValue: '/sbin:/bin:/usr/sbin:/usr/bin',
              summary:
                'Vynucuje důvěryhodnou systémovou cestu PATH pro příkazy spouštěné přes sudo.',
              explanation:
                'Zabraňuje tomu, aby sudo spustilo podvrženou binárku ze soukromého adresáře uživatele (např. ~/bin/systemctl).',
              category: 'Bezpečnost sudo',
              securityImpact: 'warning',
              manRef: 'sudoers(5)',
            },
            {
              id: 'sudo-root-all',
              name: 'root ALL=(ALL) ALL',
              syntax: 'root ALL=(ALL) ALL',
              recommendedValue: 'root ALL=(ALL) ALL',
              summary:
                'Umožňuje uživateli root spouštět libovolné příkazy pod libovolným účtem.',
              explanation:
                'Základní záchranný řádek v /etc/sudoers, který nesmí být odstraněn.',
              category: 'Pravidla',
              securityImpact: 'info',
              manRef: 'sudoers(5)',
            },
            {
              id: 'sudo-wheel-all',
              name: '%wheel ALL=(ALL) ALL',
              syntax: '%wheel ALL=(ALL) ALL',
              recommendedValue: '%{{adminGroup}} ALL=(ALL) ALL',
              summary:
                'Uděluje všem členům skupiny wheel plné administrátorské oprávnění po ověření heslem.',
              explanation:
                'Prefix % označuje skupinu v /etc/group. Na AlmaLinuxu jde o standardní mechanismus pro správu bez přímého přihlašování na účet root.',
              category: 'Delegace wheel',
              securityImpact: 'critical',
              selinuxNote:
                'Konfinovaný SELinux uživatel staff_u potřebuje pro spouštění příkazů přes sudo výslovně definovanou roli a typ (ROLE=sysadm_r TYPE=sysadm_t).',
              manRef: 'sudoers(5)',
            },
            {
              id: 'sudo-includedir',
              name: '@includedir /etc/sudoers.d',
              syntax: '@includedir /etc/sudoers.d',
              recommendedValue: '@includedir /etc/sudoers.d',
              summary:
                'Načítá všechna modulární pravidla z /etc/sudoers.d/ (pozor na přísná pravidla názvů a práv 0440).',
              explanation:
                'Kritická pravidla pro soubory v /etc/sudoers.d/: 1) jméno NESMÍ obsahovat tečku . (např. 10-admins.conf je tiše ignorováno!) ani končit ~, 2) vlastník musí být root:root a práva 0440, 3) každou změnu ověřte visudo -cf. Zápis @includedir je moderní náhrada historického #includedir.',
              category: 'Drop-in soubory',
              securityImpact: 'critical',
              manRef: 'sudoers(5)',
            },
          ],
        },
        {
          id: 'sudoers-dropin-admins',
          title: 'Drop-in pravidlo (/etc/sudoers.d/10-admins)',
          description:
            'Izolovaný drop-in soubor s oprávněním 0440 definující alias příkazů Cmnd_Alias a omezenou delegaci bez nutnosti sahat do /etc/sudoers.',
          filePath: '/etc/sudoers.d/10-admins',
          owner: 'root',
          mode: '0440',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Drop-in v /etc/sudoers.d/ bez tečky v názvu a s právy 0440',
              kind: 'comment',
            },
            {
              code: 'Cmnd_Alias SVC_RELOAD = /usr/bin/systemctl restart httpd, /usr/bin/systemctl status httpd',
              kind: 'directive',
              paramId: 'cmnd-alias-svc',
            },
            {
              code: '%{{adminGroup}} ALL=(ALL) ALL',
              kind: 'directive',
              paramId: 'dropin-admin-group',
            },
            {
              code: '{{opsUser}} ALL=(root) NOPASSWD: SVC_RELOAD',
              kind: 'directive',
              paramId: 'nopasswd-delegation',
              badge: 'security',
            },
          ],
          parameters: [
            {
              id: 'cmnd-alias-svc',
              name: 'Cmnd_Alias',
              syntax: 'Cmnd_Alias <NAZEV> = /plna/cesta [arg], ...',
              recommendedValue:
                '/usr/bin/systemctl restart httpd, /usr/bin/systemctl status httpd',
              summary:
                'Pojmenovaná skupina přesných absolutních příkazů (včetně argumentů) pro nejmenší nutná práva.',
              explanation:
                'Vždy uvádějte úplné absolutní cesty a konkrétní argumenty; nikdy nedelegujte interaktivní editory (vim, less) nebo shell s NOPASSWD, protože z nich lze snadno uniknout do root shellu.',
              category: 'Princip nejmenších práv',
              securityImpact: 'warning',
              manRef: 'sudoers(5)',
            },
            {
              id: 'dropin-admin-group',
              name: 'Pravidlo skupiny v drop-inu',
              syntax: '%<skupina> ALL=(ALL) ALL',
              recommendedValue: '%{{adminGroup}} ALL=(ALL) ALL',
              summary:
                'Povoluje skupině plnou správu bez úpravy výchozího souboru /etc/sudoers.',
              explanation:
                'Udržování vlastních pravidel v /etc/sudoers.d/ zjednodušuje automatizaci (Ansible/RPM) a zabraňuje konfliktům .rpmnew při aktualizacích balíčku sudo.',
              category: 'Drop-in soubory',
              securityImpact: 'info',
              manRef: 'sudoers(5)',
            },
            {
              id: 'nopasswd-delegation',
              name: 'Omezená delegace NOPASSWD',
              syntax: '<user> ALL=(root) NOPASSWD: <CMND_ALIAS>',
              recommendedValue: '{{opsUser}} ALL=(root) NOPASSWD: SVC_RELOAD',
              summary:
                'Povoluje vybranému účtu spouštět pouze schválený alias příkazů bez zadání hesla.',
              explanation:
                'Hodí se pro CI/CD nasazovací účty nebo skripty údržby. Každé použití sudo je i s NOPASSWD plně auditováno v žurnálu (journalctl _COMM=sudo).',
              category: 'Delegace',
              securityImpact: 'critical',
              selinuxNote:
                'Pokud má delegovaný uživatel přiřazen SELinux uživatel staff_u, doplňte za hostitel/uživatele ROLE=sysadm_r TYPE=sysadm_t.',
              manRef: 'sudoers(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['sudo'],
          packagesEl10: ['sudo'],
          commands: [
            {
              label: 'Bezpečná úprava drop-in souboru přes visudo',
              command: 'visudo -f /etc/sudoers.d/10-{{dropinSuffix}}',
              note: 'visudo před uložením zkontroluje syntaxi a nastaví práva 0440.',
            },
          ],
          notes:
            'Soubory v /etc/sudoers.d/ nesmí obsahovat tečku (.) ani končit ~ — takové soubory sudo tiše přeskočí!',
        },
        etcFiles: [
          {
            path: '/etc/sudoers',
            owner: 'root',
            mode: '0440',
            selinuxContext: 'etc_t',
            purpose: 'Hlavní konfigurační soubor politiky sudo (upravujte přes visudo)',
          },
          {
            path: '/etc/sudoers.d/10-admins',
            owner: 'root',
            mode: '0440',
            selinuxContext: 'etc_t',
            purpose:
              'Modulární drop-in pravidla bez tečky v názvu a s právy přesně 0440',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kompletní kontrola syntaxe /etc/sudoers i všech /etc/sudoers.d/*',
            command: 'visudo -c',
            severity: 'verify',
          },
          {
            label: 'Cílená validace konkrétního drop-in souboru',
            command: 'visudo -cf /etc/sudoers.d/10-{{dropinSuffix}}',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/sudoers.d(/.*)?',
              type: 'etc_t',
              description: 'Drop-in konfigurační soubory sudoers',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Nastavení přesných práv 0440, vlastníka a SELinux kontextu',
              command:
                'chown root:root /etc/sudoers.d/10-{{dropinSuffix}} && chmod 0440 /etc/sudoers.d/10-{{dropinSuffix}} && restorecon -Rv /etc/sudoers.d',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola SELinux zamítnutí při změně role přes sudo (staff_u)',
              command: 'ausearch -m USER_AVC,AVC -ts recent',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Pravidla /etc/sudoers a /etc/sudoers.d/ řeší lokální eskalaci oprávnění a nevyužívají síťové porty.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Výpis efektivních sudo oprávnění konkrétního uživatele',
            command: 'sudo -l -U {{opsUser}}',
            severity: 'verify',
          },
          {
            label: 'Auditní záznamy provedených příkazů sudo',
            command: 'journalctl _COMM=sudo -n 30 --no-pager',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Automatizace /etc/sudoers.d/ pomocí RHEL/AlmaLinux System Role',
          el9Behavior:
            'Konfigurace sudo v EL9 se spravuje ručně přes visudo nebo vlastní Ansible šablony.',
          el10Behavior:
            'Dokumentace pro EL10 rozšiřuje automatizovanou správu o dedikovanou systémovou roli sudo (rhel-system-roles / linux-system-roles) generující validované drop-iny v /etc/sudoers.d/.',
          impact: 'enhancement',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Managing sudo access',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_basic_system_settings/managing-sudo-access_configuring-basic-system-settings',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Administer — Using the sudo system role',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/administer-using_the_sudo_system_role',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'RHEL 9: Managing confined and unconfined SELinux users',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/managing-confined-and-unconfined-users_using-selinux',
          source: 'RHEL 9 Docs',
        },
      ],
    },
    {
      id: 'opravneni-bity-acl',
      title: 'Oprávnění, umask, SUID/SGID/Sticky a POSIX ACL',
      description:
        'Výchozí maska práv umask (0022/0002) v /etc/profile.d/, práce s chmod/chown, speciální bity SUID (4xxx), SGID (2xxx pro dědění skupiny v adresáři), Sticky bit (1xxx pro /tmp) a POSIX ACL (setfacl/getfacl včetně kritického vlivu chmod na ACL mask).',
      variables: [
        {
          key: 'sharedDir',
          label: 'Sdílený projektový adresář',
          defaultValue: '/srv/team_shared',
          kind: 'path',
          placeholder: '/srv/team_shared',
          hint: 'Adresář se SGID bitem (2770) a výchozími POSIX ACL',
        },
        {
          key: 'teamGroup',
          label: 'Vlastnická skupina adresáře',
          defaultValue: 'devs',
          kind: 'identifier',
          placeholder: 'devs',
          hint: 'Skupina předaná příkazu chown a systemd-tmpfiles',
        },
        {
          key: 'aclUser',
          label: 'Uživatel pro POSIX ACL záznam',
          defaultValue: 'alice',
          kind: 'identifier',
          placeholder: 'alice',
          hint: 'Pojmenovaný uživatel přidaný přes setfacl -m u:<uživatel>:rwx',
        },
      ],
      scenarios: [
        {
          id: 'team-umask-profile',
          title: 'Týmový umask (/etc/profile.d/99-team-umask.sh)',
          description:
            'Globální profilový skript nastavující masku umask 0002 pro členy sdíleného týmu (včetně vedlejších skupin přes id -Gn) bez snížení výchozí UPG masky 0002 a se striktní 0022 pro systémové a nesdílené non-UPG účty.',
          filePath: '/etc/profile.d/99-team-umask.sh',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Globální úprava umask při přihlášení do shellu (AlmaLinux 9 / 10)',
              kind: 'comment',
            },
            {
              code: 'if [ "$(id -u)" -ge 1000 ] && id -Gn | tr \'[:space:]\' \'\\n\' | grep -Fx -- "{{teamGroup}}" >/dev/null; then',
              kind: 'directive',
              paramId: 'uid-group-check',
            },
            {
              code: '    umask 0002',
              kind: 'directive',
              paramId: 'umask-team',
              badge: 'security',
            },
            {
              code: 'elif [ "$(id -u)" -lt 1000 ] || [ "$(id -gn)" != "$(id -un)" ]; then',
              kind: 'directive',
            },
            {
              code: '    umask 0022',
              kind: 'directive',
              paramId: 'umask-default',
            },
            { code: 'fi', kind: 'directive' },
          ],
          parameters: [
            {
              id: 'uid-group-check',
              name: 'Podmínka UID >= 1000 a všech skupin (id -Gn)',
              syntax:
                'if [ "$(id -u)" -ge 1000 ] && id -Gn | tr \'[:space:]\' \'\\n\' | grep -Fx -- "<skupina>" >/dev/null; then ...',
              recommendedValue:
                '[ "$(id -u)" -ge 1000 ] && id -Gn | tr \'[:space:]\' \'\\n\' | grep -Fx -- "{{teamGroup}}" >/dev/null',
              summary:
                'Ověřuje běžný účet (UID >= 1000) a přesnou shodu v seznamu všech skupin (id -Gn).',
              explanation:
                'Na AlmaLinuxu mají lidské účty soukromou primární skupinu (UPG, kdy id -gn odpovídá jménu účtu) a do týmových skupin se přidávají jako do vedlejších přes usermod -aG. Konstrukce tr \'[:space:]\' \'\\n\' | grep -Fx -- ... >/dev/null porovnává celý název skupiny přesně (na rozdíl od grep -w, kde pomlčka - funguje jako hranice slova a skupina devs-ro nebo my-ops-team by falešně prošla pro devs či ops-team). Přesměrování >/dev/null místo -q předchází chybě SIGPIPE v režimu pipefail, oddělovač -- chrání názvy s úvodní pomlčkou a větev elif zachová ostatním UPG účtům výchozí masku 0002.',
              category: 'Shell profil',
              securityImpact: 'info',
              manRef: 'bash(1)',
            },
            {
              id: 'umask-team',
              name: 'umask (0002 / 0022)',
              syntax: 'umask <osmicova-maska>',
              defaultValue: '0022 (nebo 0002 pro UPG)',
              recommendedValue: '0002',
              summary:
                'Maska odebíraných práv při tvorbě nových souborů (666 - umask) a adresářů (777 - umask).',
              explanation:
                'Hodnota umask 0002 ponechává skupinový zápis (nové soubory mají 0664, adresáře 0775), což je nezbytné pro týmovou spolupráci ve sdíleném adresáři. Naproti tomu umask 0022 vytváří soubory s právy 0644 a adresáře s 0755.',
              category: 'Základní oprávnění',
              securityImpact: 'warning',
              manRef: 'umask(1p)',
            },
            {
              id: 'umask-default',
              name: 'Striktní umask 0022',
              syntax: 'umask 0022',
              defaultValue: '0022',
              recommendedValue: '0022',
              summary:
                'Standardní izolující maska odečítající právo zápisu skupině i ostatním.',
              explanation:
                'Vynucuje se u systémových účtů (UID < 1000) a u non-UPG účtů mimo projektovou skupinu, aby nevytvářely soubory zapisovatelné sdílenou skupinou.',
              category: 'Základní oprávnění',
              securityImpact: 'info',
              manRef: 'umask(1p)',
            },
          ],
        },
        {
          id: 'tmpfiles-sgid-acl',
          title: 'Speciální bity a POSIX ACL (/etc/tmpfiles.d/team-shared.conf)',
          description:
            'Deklarativní správa vlastníka (chown), SGID (2770) a jemnozrnných POSIX ACL (setfacl a ACL mask) přes systemd-tmpfiles se srovnáním systémových bitů Sticky (1777) a SUID (4755).',
          filePath: '/etc/tmpfiles.d/team-shared.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Typ  Cesta                       Práva Vlastník Skupina Stáří Argument',
              kind: 'comment',
            },
            {
              code: 'd {{sharedDir}} 2770 root {{teamGroup}} -',
              kind: 'directive',
              paramId: 'sgid-bit-2770',
              badge: 'security',
            },
            {
              code: 'a+ {{sharedDir}} - - - - u:{{aclUser}}:rwx,d:u:{{aclUser}}:rwx',
              kind: 'directive',
              paramId: 'setfacl-posix-acl',
              badge: 'security',
            },
            {
              code: 'a+ {{sharedDir}} - - - - m::rwx',
              kind: 'directive',
              paramId: 'posix-acl-mask',
              badge: 'critical',
            },
            { code: '', kind: 'blank' },
            {
              code: '# Srovnání speciálních bitů v OS (nepřepisujte /usr/lib/tmpfiles.d/tmp.conf ani RPM):',
              kind: 'comment',
            },
            {
              code: '# Sticky bit 1777 na /tmp (spravuje systémový /usr/lib/tmpfiles.d/tmp.conf: q /tmp 1777 root root 10d)',
              kind: 'comment',
              paramId: 'sticky-bit-1777',
            },
            {
              code: '# SUID bit 4755 na /usr/bin/passwd (auditujte pomocí stat nebo find -perm -4000, nepřepisujte v tmpfiles)',
              kind: 'comment',
              paramId: 'suid-bit-4755',
              badge: 'critical',
            },
          ],
          parameters: [
            {
              id: 'sgid-bit-2770',
              name: 'SGID (2xxx), chmod a chown',
              syntax: 'chmod 2770 <adresar> && chown root:<skupina> <adresar>',
              recommendedValue: '2770 root {{teamGroup}}',
              summary:
                'Bit SGID (2xxx) na adresáři vynutí, aby všechny nově vytvořené soubory uvnitř zdědily skupinu adresáře.',
              explanation:
                'Kombinace chown root:<skupina> <adresář> a chmod 2770 <adresář> zajistí, že každý soubor založený kterýmkoliv členem týmu automaticky získá skupinu adresáře místo primární skupiny autora (ve výpisu ls -ld se zobrazí rwxrws---).',
              category: 'Speciální bity',
              securityImpact: 'warning',
              manRef: 'chmod(1)',
            },
            {
              id: 'sticky-bit-1777',
              name: 'Sticky bit (1xxx)',
              syntax: 'chmod 1777 <sdileny-adresar>',
              defaultValue: '1777 na /tmp a /var/tmp',
              recommendedValue: '1777',
              summary:
                'Sticky bit (1xxx, písmeno t v oprávněních) povoluje smazat nebo přejmenovat soubor jen jeho vlastníkovi nebo rootovi.',
              explanation:
                'Nezbytný pro veřejně zapisovatelné adresáře jako /tmp nebo /var/tmp (drwxrwxrwt), aby jeden uživatel nemohl smazat soubory jiného uživatele ani přes právo zápisu do adresáře. Pozor: v /etc/tmpfiles.d/ nedefinujte vlastní řádek pro /tmp, jinak koliduje s /usr/lib/tmpfiles.d/tmp.conf a potlačí 10denní úklid dočasných souborů.',
              category: 'Speciální bity',
              securityImpact: 'info',
              manRef: 'chmod(1)',
            },
            {
              id: 'suid-bit-4755',
              name: 'SUID (4xxx)',
              syntax: 'chmod 4755 <binarka> (pouze auditované systémové binárky)',
              recommendedValue: '4755 (auditovat přes find / -perm -4000)',
              summary:
                'Bit SUID (4xxx, písmeno s u vlastníka) spouští binárku s efektivními právy jejího vlastníka (např. root).',
              explanation:
                'Systémové nástroje jako /usr/bin/passwd potřebují SUID, aby běžný uživatel mohl aktualizovat své heslo v /etc/shadow. Na vlastních skriptech (bash/python) jádro SUID ignoruje a na vlastních binárkách jej minimalizujte nebo nahraďte file capabilities (setcap).',
              category: 'Speciální bity',
              securityImpact: 'critical',
              manRef: 'chmod(1)',
            },
            {
              id: 'setfacl-posix-acl',
              name: 'setfacl / getfacl (POSIX ACL)',
              syntax: 'setfacl -m u:<user>:rwx <cesta> / setfacl -d -m ...',
              recommendedValue: 'u:{{aclUser}}:rwx,d:u:{{aclUser}}:rwx',
              summary:
                'Jemnozrnná přístupová práva nad rámec jediné trojice vlastník/skupina/ostatní.',
              explanation:
                'Pomocí setfacl -m u:<uživatel>:rwx <adresář> přidáte práva konkrétnímu uživateli bez změny vlastníka; přepínač -d (default ACL) zajistí dědění tohoto ACL pravidla do nově vzniklých podadresářů a souborů. Přítomnost ACL signalizuje znak + ve výpisu ls -l a prohlíží se příkazem getfacl.',
              category: 'POSIX ACL',
              securityImpact: 'warning',
              manRef: 'setfacl(1)',
            },
            {
              id: 'posix-acl-mask',
              name: 'POSIX ACL mask (past s chmod)',
              syntax: 'm::<prava> (zobrazí getfacl jako #effective:...)',
              recommendedValue: 'm::rwx',
              summary:
                'ACL maska omezuje maximální efektivní práva všech pojmenovaných uživatelů i skupin — a příkaz chmod g=... ji mění!',
              explanation:
                'KRITICKÁ PAST: Jakmile má soubor nebo adresář nastaveno POSIX ACL, klasická skupinová číslice v chmod (např. chmod 750 soubor nebo chmod g-w soubor) NEUPRAVUJE jen skupinu, nýbrž přepisuje ACL masku! Tím může tiše oříznout práva i uživatelům přidaným přes setfacl (ve výpisu getfacl uvidíte #effective:r-x).',
              category: 'POSIX ACL',
              securityImpact: 'critical',
              manRef: 'acl(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['acl', 'coreutils', 'systemd'],
          packagesEl10: ['acl', 'coreutils', 'systemd'],
          commands: [
            {
              label: 'Instalace nástrojů setfacl a getfacl',
              command: 'dnf install -y acl',
            },
            {
              label: 'Vytvoření prerekvizitní skupiny a ACL účtu na čistém serveru',
              command:
                'groupadd -f {{teamGroup}} \\\n  && { id -u {{aclUser}} >/dev/null 2>&1 || useradd {{aclUser}}; }',
              note: 'Skupina a uživatel musí existovat před spuštěním systemd-tmpfiles, install -g a setfacl.',
            },
          ],
        },
        etcFiles: [
          {
            path: '/etc/profile.d/99-team-umask.sh',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Profilový skript nastavující umask 0002 pro členy týmu',
          },
          {
            path: '/etc/tmpfiles.d/team-shared.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose:
              'Deklarativní nastavení SGID (2770) a POSIX ACL (a+) pro sdílený projektový adresář',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola syntaxe profilového skriptu /etc/profile.d/99-team-umask.sh',
            command: 'bash -n /etc/profile.d/99-team-umask.sh',
            severity: 'verify',
          },
          {
            label: 'Zajištění prerekvizit a aplikace tmpfiles.d konfigurace bez restartu',
            command:
              'groupadd -f {{teamGroup}} \\\n  && { id -u {{aclUser}} >/dev/null 2>&1 || useradd {{aclUser}}; } \\\n  && systemd-tmpfiles --create /etc/tmpfiles.d/team-shared.conf',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{sharedDir}}(/.*)?',
              type: 'var_t',
              description:
                'Sdílený adresář v /srv/ (při sdílení přes Samba/HTTP nastavte specifický typ)',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Vytvoření skupiny/účtu, nastavení vlastnictví, SGID a POSIX ACL z příkazové řádky',
              command:
                'groupadd -f {{teamGroup}} \\\n  && { id -u {{aclUser}} >/dev/null 2>&1 || useradd {{aclUser}}; } \\\n  && install -d -o root -g {{teamGroup}} -m 2770 {{sharedDir}} \\\n  && setfacl -m u:{{aclUser}}:rwx -m d:u:{{aclUser}}:rwx {{sharedDir}}',
            },
            {
              label: 'Obnova SELinux kontextu profilového skriptu a tmpfiles drop-inu',
              command:
                'restorecon -Rv /etc/profile.d/99-team-umask.sh /etc/tmpfiles.d/team-shared.conf',
            },
          ],
          troubleshooting: [
            {
              label: 'Odhalení SUID/SGID souborů v systému (bezpečnostní audit)',
              command: 'find / -xdev -type f \\( -perm -4000 -o -perm -2000 \\) -ls 2>/dev/null',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Souborová oprávnění, umask, SUID/SGID/Sticky bity a POSIX ACL jsou lokální mechanismy jádra a souborového systému bez vazby na firewalld.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Kontrola aktivních POSIX ACL a masky (včetně #effective) přes getfacl',
            command: 'getfacl {{sharedDir}}',
            severity: 'verify',
          },
          {
            label: 'Bezpečná ukázka pasti s chmod na ACL souboru v /tmp (sledujte #effective:r--)',
            command:
              'install -m 660 /dev/null /tmp/acl-demo \\\n  && setfacl -m u:{{aclUser}}:rwx /tmp/acl-demo \\\n  && chmod 640 /tmp/acl-demo \\\n  && getfacl /tmp/acl-demo \\\n  && rm -f /tmp/acl-demo',
            severity: 'verify',
            note: 'Příkaz chmod 640 upraví ACL masku na r--, čímž omezí efektivní práva přidaného uživatele na #effective:r-- (vyžaduje existující účet).',
          },
          {
            label: 'Ověření systémových bitů Sticky (1777) a SUID (4755) v OS',
            command: 'stat -c "%a %U:%G %n" /tmp /usr/bin/passwd',
            severity: 'verify',
          },
          {
            label: 'Kontrola aktuální umask přihlášeného shellu',
            command: 'umask -S && umask',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Výchozí XFS/ext4 podpora POSIX ACL a systemd-tmpfiles v EL10',
          el9Behavior:
            'POSIX ACL jsou na výchozích souborových systémech XFS i ext4 v AlmaLinuxu 9 nativně zapnuty bez nutnosti připojovací volby acl.',
          el10Behavior:
            'AlmaLinux 10 plně zachovává nativní POSIX ACL podporu a v systemd 257 dále rozšiřuje deklarativní správu oprávnění a ACL přes /etc/tmpfiles.d/.',
          impact: 'info',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Managing file system permissions (chmod, umask, SUID/SGID, ACL)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_basic_system_settings/managing-file-system-permissions_configuring-basic-system-settings',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Getting started with SELinux',
          url: 'https://docs.redhat.com/en/documentation/Red_Hat_Enterprise_Linux/10/html/using_selinux/getting-started-with-selinux',
          source: 'RHEL 10 Docs',
        },
      ],
    },
  ],
};
