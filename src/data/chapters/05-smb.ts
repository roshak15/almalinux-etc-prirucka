import type { Chapter } from '../../types/content';

export const smbChapter: Chapter = {
  id: 'ch-05',
  number: 5,
  slug: 'smb',
  category: 'services',
  title: 'SMB / Samba',
  subtitle:
    'Samba souborový server (/etc/samba/smb.conf) a odolné CIFS připojování v /etc/fstab',
  summary:
    'Nastavení samostatného Samba serveru (/etc/samba/smb.conf, server min protocol SMB2_02/SMB3, databáze tdbsam, týmové SGID sdílení 2770, jednotky smb.service a nmb.service, SELinux samba_share_t a booleany) a bezpečné klientské připojování přes /etc/fstab (_netdev, nofail, vers=3.1.1) se souborem /etc/samba/smb.creds (0600).',
  keyPaths: ['/etc/samba/smb.conf', '/etc/samba/smb.creds', '/etc/fstab'],
  defaultPorts: ['445/tcp', '139/tcp', '137/udp', '138/udp'],
  subtopics: [
    {
      id: 'samba-server',
      title: 'Samba server (/etc/samba/smb.conf)',
      description:
        'Konfigurace samostatného SMB/CIFS serveru s autentizací tdbsam, týmovým sdílením se SGID bitem (2770), validací přes testparm -s, správou účtů smbpasswd/pdbedit a nastavením SELinuxu i firewalld.',
      variables: [
        {
          key: 'workgroup',
          label: 'Pracovní skupina (workgroup)',
          defaultValue: 'WORKGROUP',
          kind: 'identifier',
          placeholder: 'WORKGROUP',
          hint: 'NetBIOS název pracovní skupiny (alfanumerický identifikátor)',
        },
        {
          key: 'shareName',
          label: 'Název sdílení v síti',
          defaultValue: 'team',
          kind: 'identifier',
          placeholder: 'team',
          hint: 'Název sekce [sdílení] bez mezer a speciálních znaků',
        },
        {
          key: 'sharePath',
          label: 'Lokální adresář sdílení',
          defaultValue: '/srv/samba/team',
          kind: 'path',
          placeholder: '/srv/samba/team',
          hint: 'Absolutní cesta ke sdílenému adresáři na serveru (vlastní cesta mimo /home)',
        },
        {
          key: 'teamGroup',
          label: 'Týmová UNIX skupina',
          defaultValue: 'smbteam',
          kind: 'identifier',
          placeholder: 'smbteam',
          hint: 'Systémová skupina pro SGID dědění oprávnění 2770',
        },
        {
          key: 'allowedNet',
          label: 'Povolená IPv4 podsíť (firewalld)',
          defaultValue: '192.168.10.0/24',
          kind: 'cidr',
          placeholder: '192.168.10.0/24',
          hint: 'IPv4 CIDR podsíť pro firewalld rich rule (family="ipv4"; pro IPv6 CIDR je v rich rule nutné family="ipv6")',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}/(?:[0-9]|[12][0-9]|3[0-2])$',
        },
      ],
      scenarios: [
        {
          id: 'smb-team-share',
          title: '/etc/samba/smb.conf (týmové SGID sdílení)',
          description:
            'Samostatný Samba server s databází tdbsam, minimálním protokolem SMB2_02 a týmovým sdílením udržujícím jednotné skupinové vlastnictví pomocí SGID 2770.',
          filePath: '/etc/samba/smb.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'samba_etc_t',
          elVersion: 'both',
          lines: [
            { code: '[global]', kind: 'section' },
            {
              code: '    workgroup = {{workgroup}}',
              kind: 'directive',
              paramId: 'workgroup',
            },
            {
              code: '    server string = AlmaLinux Samba Server',
              kind: 'directive',
              paramId: 'server-string',
            },
            {
              code: '    security = user',
              kind: 'directive',
              paramId: 'security',
              badge: 'security',
            },
            {
              code: '    passdb backend = tdbsam',
              kind: 'directive',
              paramId: 'passdb-backend',
            },
            {
              code: '    server min protocol = SMB2_02',
              kind: 'directive',
              paramId: 'server-min-protocol',
              badge: 'security',
            },
            {
              code: '    map to guest = Never',
              kind: 'directive',
              paramId: 'map-to-guest',
              badge: 'security',
            },
            {
              code: '    hosts allow = 127. 192.168.10.',
              kind: 'directive',
              paramId: 'hosts-allow',
            },
            { code: '', kind: 'blank' },
            { code: '[{{shareName}}]', kind: 'section' },
            {
              code: '    comment = Týmové sdílení s děděním skupiny',
              kind: 'directive',
              paramId: 'share-comment',
            },
            {
              code: '    path = {{sharePath}}',
              kind: 'directive',
              paramId: 'share-path',
              badge: 'selinux',
            },
            {
              code: '    browseable = yes',
              kind: 'directive',
              paramId: 'browseable',
            },
            {
              code: '    read only = no',
              kind: 'directive',
              paramId: 'read-only',
            },
            {
              code: '    valid users = @{{teamGroup}}',
              kind: 'directive',
              paramId: 'valid-users',
            },
            {
              code: '    force group = {{teamGroup}}',
              kind: 'directive',
              paramId: 'force-group',
            },
            {
              code: '    create mask = 0660',
              kind: 'directive',
              paramId: 'create-mask',
            },
            {
              code: '    directory mask = 2770',
              kind: 'directive',
              paramId: 'directory-mask',
              badge: 'security',
            },
          ],
          parameters: [
            {
              id: 'workgroup',
              name: 'workgroup',
              syntax: 'workgroup = <NAZEV_SKUPINY>',
              defaultValue: 'SAMBA',
              recommendedValue: '{{workgroup}}',
              summary:
                'Nastavuje název pracovní skupiny nebo domény NetBIOS hlášený klientům v síti.',
              explanation:
                'V pracovních sítích bez Active Directory sjednocuje zobrazení serveru v prohlížečích sítě Windows a macOS s ostatními stanicemi v segmentu.',
              category: 'Identita serveru',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'server-string',
              name: 'server string',
              syntax: 'server string = <popis>',
              defaultValue: 'Samba %v',
              recommendedValue: 'AlmaLinux Samba Server',
              summary:
                'Lidsky čitelný popis serveru v seznamu sdílených prostředků (doporučeno bez čísla verze).',
              explanation:
                'Výchozí řetězec %v prozrazuje klientům přesnou verzi Samby. Vlastní statický text zbytečně neprozrazuje konkrétní sestavení démona při síťovém skenování.',
              category: 'Identita serveru',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'security',
              name: 'security',
              syntax: 'security = user | ads | domain',
              defaultValue: 'user',
              recommendedValue: 'user',
              summary:
                'Vyžaduje uživatelskou autentizaci ke každé relaci (pro samostatný server vždy user).',
              explanation:
                'Každý klient se musí před přístupem k libovolnému sdílení ověřit účtem uloženým v databázi Samba (tdbsam) spárovaným s lokálním uživatelem v /etc/passwd.',
              category: 'Autentizace',
              securityImpact: 'critical',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'passdb-backend',
              name: 'passdb backend',
              syntax: 'passdb backend = tdbsam',
              defaultValue: 'tdbsam',
              recommendedValue: 'tdbsam',
              summary:
                'Určuje lokální binární databázi TDB pro ukládání NT hashů hesel uživatelů Samby.',
              explanation:
                'Soubor /var/lib/samba/private/passdb.tdb se spravuje příkazy smbpasswd -a a pdbedit -L. Hesla jsou oddělena od /etc/shadow, protože protokol SMB vyžaduje vlastní formát hashů.',
              category: 'Autentizace',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'server-min-protocol',
              name: 'server min protocol',
              syntax: 'server min protocol = SMB2_02 | SMB2_10 | SMB3',
              defaultValue: 'SMB2_02 (Samba 4.24 v EL9 i EL10)',
              recommendedValue: 'SMB2_02',
              summary:
                'Zakazuje zastaralý a zranitelný protokol SMB1/NT1 a vynucuje minimálně SMB2.',
              explanation:
                'AlmaLinux 9 i 10 dodávají Sambu 4.24 s výchozím minimem SMB2_02. V čistě moderních sítích (Windows 10/11, Linux 4.x+) můžete zpřísnit na SMB3 pro povinnou podporu moderního šifrování.',
              category: 'Protokol a šifrování',
              securityImpact: 'critical',
              el10Note:
                'Samba 4.24.5 v AlmaLinuxu 10 zachovává výchozí hodnotu SMB2_02, ale přísnější systémová crypto-politika EL10 bez SHA-1 dále omezuje zastaralé kryptografické režimy.',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'map-to-guest',
              name: 'map to guest',
              syntax: 'map to guest = Never | Bad User | Bad Password',
              defaultValue: 'Never',
              recommendedValue: 'Never',
              summary:
                'Zajišťuje, že neznámé přihlašovací jméno není tiše převedeno na anonymního hosta.',
              explanation:
                'Nastavení Never spolehlivě odmítne neplatné pokusy o přihlášení chybou autentizace. Volbu Bad User používejte jen u záměrných veřejných sdílení pro čtení bez hesla.',
              category: 'Autentizace',
              securityImpact: 'warning',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'hosts-allow',
              name: 'hosts allow',
              syntax: 'hosts allow = 127. 192.168.10. [síť/maska]',
              defaultValue: 'všichni klienti',
              recommendedValue: '127. 192.168.10.',
              summary:
                'Aplikační seznam povolených IP rozsahů nad rámec pravidel firewalld.',
              explanation:
                'Manuál smb.conf(5) i výchozí příklady v /etc/samba/smb.conf.example používají tečkový prefix (192.168.10.) nebo síť/čtyřbajtovou masku (192.168.10.0/255.255.255.0). Ačkoliv Samba 4.24 krátký IPv4 CIDR prefix jako /24 přijme, delší prefixové masky (např. IPv6 /128 se třemi číslicemi) neparsuje; rich rules ve firewalld naopak používají plný CIDR zápis (192.168.10.0/24).',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'share-comment',
              name: 'comment',
              syntax: 'comment = <text>',
              recommendedValue: 'Týmové sdílení s děděním skupiny',
              summary: 'Popis konkrétního sdíleného prostředku pro uživatele.',
              explanation:
                'Zobrazuje se ve výpisu příkazu smbclient -L i v síťovém průzkumníku Windows a Linuxu.',
              category: 'Sdílení',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'share-path',
              name: 'path',
              syntax: 'path = /absolutni/cesta',
              recommendedValue: '{{sharePath}}',
              summary:
                'Absolutní cesta v lokálním souborovém systému exportovaná jako SMB sdílení.',
              explanation:
                'Kromě standardních UNIX práv musí mít tento adresář a všechny jeho soubory správný SELinux kontext, jinak jádro přístup služby Samba v režimu Enforcing zamítne.',
              category: 'Sdílení a oprávnění',
              securityImpact: 'critical',
              selinuxNote:
                'Vlastní adresář mimo /home musí mít trvale nastavený typ samba_share_t přes semanage fcontext a aplikovaný přes restorecon -Rv.',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'browseable',
              name: 'browseable',
              syntax: 'browseable = yes | no',
              defaultValue: 'yes',
              recommendedValue: 'yes',
              summary:
                'Určuje, zda bude sdílení viditelné při výpisu dostupných prostředků serveru.',
              explanation:
                'Hodnota no skryje sdílení z přehledu smbclient -L (stejně jako sekce [homes]), ale nebrání přímému připojení při znalosti názvu sdílení.',
              category: 'Sdílení',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'read-only',
              name: 'read only',
              syntax: 'read only = yes | no',
              defaultValue: 'yes',
              recommendedValue: 'no',
              summary:
                'Řídí oprávnění k zápisu do sdílení na úrovni Samby (výchozí je pouze pro čtení).',
              explanation:
                'Nastavení read only = no je synonymum pro writable = yes. Aby mohl uživatel skutečně zapisovat, musí zápis dovolovat současně tři vrstvy: Samba (read only = no), UNIX práva (SGID skupina 2770) a SELinux (samba_share_t).',
              category: 'Sdílení a oprávnění',
              securityImpact: 'warning',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'valid-users',
              name: 'valid users',
              syntax: 'valid users = uzivatel, @skupina',
              defaultValue: 'všichni autentizovaní uživatelé',
              recommendedValue: '@{{teamGroup}}',
              summary:
                'Omezuje připojení k tomuto sdílení pouze na vyjmenované uživatele nebo členy skupiny (@).',
              explanation:
                'Znak @ před názvem označuje lokální UNIX skupinu z /etc/group (např. @smbteam). Ostatní uživatelé z databáze tdbsam dostanou chybu NT_STATUS_ACCESS_DENIED.',
              category: 'Řízení přístupu',
              securityImpact: 'warning',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'force-group',
              name: 'force group',
              syntax: 'force group = <skupina>',
              recommendedValue: '{{teamGroup}}',
              summary:
                'Vynucuje primární skupinu všech operací se soubory v rámci daného sdílení.',
              explanation:
                'V kombinaci se SGID adresářem (chmod 2770) zaručuje, že každý nový soubor vytvořený kterýmkoli členem týmu bude vlastnit společná skupina a ostatní členové jej budou moci ihned upravovat.',
              category: 'Sdílení a oprávnění',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'create-mask',
              name: 'create mask',
              syntax: 'create mask = <osmicova_maska>',
              defaultValue: '0744',
              recommendedValue: '0660',
              summary:
                'Maximální UNIX oprávnění přidělovaná nově vytvořeným souborům přes SMB.',
              explanation:
                'Hodnota 0660 povoluje čtení i zápis vlastníkovi i týmové skupině a zcela odnímá práva ostatním (others) i bity spustitelnosti.',
              category: 'Sdílení a oprávnění',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'directory-mask',
              name: 'directory mask',
              syntax: 'directory mask = <osmicova_maska>',
              defaultValue: '0755',
              recommendedValue: '2770',
              summary:
                'Maximální oprávnění nově vytvářených podadresářů včetně zachování speciálního SGID bitu (2770).',
              explanation:
                'Číslice 2 na prvním místě znamená SGID bit: každý podadresář založený přes SMB automaticky dědí týmovou skupinu z nadřazeného adresáře a zůstává nepřístupný uživatelům mimo skupinu.',
              category: 'Sdílení a oprávnění',
              securityImpact: 'warning',
              manRef: 'smb.conf(5)',
            },
          ],
        },
        {
          id: 'smb-hardening-homes',
          title: '/etc/samba/smb.conf (SMB3 šifrování a [homes])',
          description:
            'Zpřísněná konfigurace vyžadující výhradně SMB3 s povinným šifrováním přenosu, vypnutím NetBIOSu (stačí samotná smb.service) a sdílením domovských adresářů.',
          filePath: '/etc/samba/smb.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'samba_etc_t',
          elVersion: 'both',
          lines: [
            { code: '[global]', kind: 'section' },
            {
              code: '    workgroup = {{workgroup}}',
              kind: 'directive',
              paramId: 'h-workgroup',
            },
            {
              code: '    security = user',
              kind: 'directive',
              paramId: 'h-security',
            },
            {
              code: '    passdb backend = tdbsam',
              kind: 'directive',
              paramId: 'h-passdb',
            },
            {
              code: '    server min protocol = SMB3',
              kind: 'directive',
              paramId: 'h-min-proto',
              badge: 'security',
            },
            {
              code: '    server smb encrypt = required',
              kind: 'directive',
              paramId: 'h-smb-encrypt',
              badge: 'critical',
            },
            {
              code: '    disable netbios = yes',
              kind: 'directive',
              paramId: 'h-disable-netbios',
            },
            { code: '', kind: 'blank' },
            { code: '[homes]', kind: 'section' },
            {
              code: '    comment = Domovské adresáře uživatelů',
              kind: 'directive',
              paramId: 'homes-comment',
            },
            {
              code: '    browseable = no',
              kind: 'directive',
              paramId: 'homes-browseable',
            },
            {
              code: '    read only = no',
              kind: 'directive',
              paramId: 'homes-readonly',
            },
            {
              code: '    valid users = %S',
              kind: 'directive',
              paramId: 'homes-valid-users',
              badge: 'selinux',
            },
          ],
          parameters: [
            {
              id: 'h-workgroup',
              name: 'workgroup',
              syntax: 'workgroup = <NAZEV_SKUPINY>',
              defaultValue: 'SAMBA',
              recommendedValue: '{{workgroup}}',
              summary: 'Pracovní skupina serveru v zabezpečeném SMB3 profilu.',
              explanation:
                'Udržuje jednotný název pracovní skupiny i při vypnutém NetBIOSu.',
              category: 'Identita serveru',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'h-security',
              name: 'security',
              syntax: 'security = user',
              defaultValue: 'user',
              recommendedValue: 'user',
              summary: 'Vyžaduje ověření uživatele před připojením ke sdílení.',
              explanation:
                'Bez platného uživatele v databázi tdbsam server nedovolí ani čtení domovských adresářů.',
              category: 'Autentizace',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'h-passdb',
              name: 'passdb backend',
              syntax: 'passdb backend = tdbsam',
              defaultValue: 'tdbsam',
              recommendedValue: 'tdbsam',
              summary: 'Lokální TDB úložiště přihlašovacích údajů uživatelů.',
              explanation:
                'Spravuje se standardními nástroji smbpasswd a pdbedit z balíčku samba-common-tools.',
              category: 'Autentizace',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'h-min-proto',
              name: 'server min protocol',
              syntax: 'server min protocol = SMB3',
              defaultValue: 'SMB2_02',
              recommendedValue: 'SMB3',
              summary:
                'Vynucuje minimálně protokol SMB 3.0 pro podporu nativního end-to-end šifrování.',
              explanation:
                'Protokol SMB2 neumí plné nativní šifrování přenosu dat. Pokud zapnete server smb encrypt = required, starší klienti omezení na SMB 2.x se k serveru vůbec nepřipojí.',
              category: 'Protokol a šifrování',
              securityImpact: 'warning',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'h-smb-encrypt',
              name: 'server smb encrypt',
              syntax: 'server smb encrypt = default | desired | required | off',
              defaultValue: 'default',
              recommendedValue: 'required',
              summary:
                'Vyžaduje povinné šifrování veškerého SMB3 provozu a odmítá nešifrované klienty.',
              explanation:
                'V moderní Sambě 4.24 nahrazuje dřívější název smb encrypt. Chrání přenášené soubory i metadata před odposlechem v lokální síti bez nutnosti nasazovat VPN.',
              category: 'Protokol a šifrování',
              securityImpact: 'critical',
              el10Note:
                'V kombinaci se zpřísněnou crypto-politikou AlmaLinuxu 10 zajišťuje moderní AES-GCM / AES-CCM šifrování SMB 3.1.1.',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'h-disable-netbios',
              name: 'disable netbios',
              syntax: 'disable netbios = yes | no',
              defaultValue: 'no',
              recommendedValue: 'yes',
              summary:
                'Vypíná zastaralý protokol NetBIOS over TCP/IP (porty 137–139) a ponechává čistý SMB přes 445/tcp.',
              explanation:
                'Moderní klienti přistupují přes DNS a port 445/tcp. Po vypnutí NetBIOSu není nutné spouštět ani povolovat službu nmb.service — postačí samotná smb.service.',
              category: 'Síť a porty',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'homes-comment',
              name: 'comment ([homes])',
              syntax: 'comment = <text>',
              recommendedValue: 'Domovské adresáře uživatelů',
              summary: 'Popis speciální dynamické sekce [homes].',
              explanation:
                'Sekce [homes] dynamicky mapuje /home/<uživatel> jako sdílení se stejným jménem, jaké použil přihlášený klient.',
              category: 'Sdílení',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'homes-browseable',
              name: 'browseable ([homes])',
              syntax: 'browseable = no',
              defaultValue: 'yes',
              recommendedValue: 'no',
              summary:
                'Skryje obecný název [homes] ze seznamu sdílení a zobrazí uživateli jen jeho vlastní domovský adresář.',
              explanation:
                'Standardní bezpečnostní doporučení pro sekci [homes], aby klient po přihlášení viděl pouze //<server>/<své_jméno>.',
              category: 'Sdílení',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'homes-readonly',
              name: 'read only ([homes])',
              syntax: 'read only = no',
              defaultValue: 'yes',
              recommendedValue: 'no',
              summary:
                'Povoluje přihlášeným uživatelům zapisovat do jejich vlastního domovského adresáře.',
              explanation:
                'Nutné nastavit explicitně na no, jinak mohou uživatelé svůj domovský adresář přes SMB pouze číst.',
              category: 'Sdílení a oprávnění',
              securityImpact: 'info',
              manRef: 'smb.conf(5)',
            },
            {
              id: 'homes-valid-users',
              name: 'valid users = %S',
              syntax: 'valid users = %S',
              recommendedValue: '%S',
              summary:
                'Zabraňuje ostatním uživatelům připojit se k cizímu domovskému sdílení.',
              explanation:
                'Zástupný symbol %S se nahradí názvem právě připojovaného sdílení (tedy jménem vlastníka domovského adresáře). Připojit se tak smí výhradně daný uživatel.',
              category: 'Řízení přístupu',
              securityImpact: 'critical',
              selinuxNote:
                'Pro funkci sekce [homes] pod SELinuxem je nutné trvale zapnout boolean: setsebool -P samba_enable_home_dirs 1.',
              manRef: 'smb.conf(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['samba', 'samba-common-tools', 'samba-client'],
          packagesEl10: ['samba', 'samba-common-tools', 'samba-client'],
          commands: [
            {
              label:
                'Instalace Samba serveru, administračních nástrojů a klienta (EL9 i EL10)',
              command: 'dnf install -y samba samba-common-tools samba-client',
              elVersion: 'both',
              note: 'Balíček samba-common-tools poskytuje testparm, smbpasswd a pdbedit.',
            },
          ],
          notes:
            'AlmaLinux 9.9 i AlmaLinux 10 dodávají v repozitářích BaseOS/AppStream shodnou řadu Samba 4.24.5. Instalace probíhá přes DNF 4 (4.14 v EL9, 4.20 v EL10) bez nutnosti zapínat modularity.',
        },
        etcFiles: [
          {
            path: '/etc/samba/smb.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:samba_etc_t:s0',
            purpose:
              'Hlavní INI konfigurace Samba serveru ([global] a definice sdílení)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Validace syntaxe smb.conf a výpis efektivních direktiv',
            command: 'testparm -s',
            severity: 'verify',
            note: 'Hlásí syntaktické chyby, zastaralé parametry i konflikty práv ještě před reloadem.',
          },
          {
            label: 'Kontrola konkrétní sekce sdílení přes testparm',
            command: 'testparm -s --section-name={{shareName}}',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{sharePath}}(/.*)?',
              type: 'samba_share_t',
              description:
                'Povinný SELinux kontext pro vlastní sdílené adresáře Samby mimo /home',
            },
          ],
          booleans: [
            {
              name: 'samba_enable_home_dirs',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje Sambě sdílet domovské adresáře uživatelů (sekce [homes]). Zapněte pouze pokud [homes] používáte.',
            },
            {
              name: 'samba_export_all_rw',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Nouzový globální přepínač pro čtení i zápis do jakýchkoli adresářů systému — oslabuje SELinux izolaci, preferujte samba_share_t.',
            },
            {
              name: 'samba_export_all_ro',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Globální přepínač pouze pro čtení existujících souborů v systému bez přeznačení na samba_share_t.',
            },
          ],
          ports: [
            {
              type: 'smbd_port_t',
              proto: 'tcp',
              port: '445',
              note: 'Přímý SMB/CIFS protokol přes TCP',
            },
            {
              type: 'smbd_port_t',
              proto: 'tcp',
              port: '139',
              note: 'NetBIOS Session Service',
            },
            {
              type: 'nmbd_port_t',
              proto: 'udp',
              port: '137',
              note: 'NetBIOS Name Service (pouze při aktivní nmb.service)',
            },
            {
              type: 'nmbd_port_t',
              proto: 'udp',
              port: '138',
              note: 'NetBIOS Datagram Service (pouze při aktivní nmb.service)',
            },
          ],
          commands: [
            {
              label:
                'Nastavení trvalého SELinux kontextu samba_share_t na sdílený adresář',
              command:
                "semanage fcontext -a -t samba_share_t '{{sharePath}}(/.*)?' && restorecon -Rv {{sharePath}}",
            },
            {
              label:
                'Volitelně pro [homes]: povolení sdílení domovských adresářů',
              command: 'setsebool -P samba_enable_home_dirs 1',
            },
          ],
          troubleshooting: [
            {
              label:
                'Ověření SELinux štítku adresáře a hledání AVC zamítnutí Samby',
              command:
                'ls -ldZ {{sharePath}} && ausearch -m AVC,USER_AVC -ts recent | grep -i samba',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['samba'],
          ports: ['445/tcp', '139/tcp', '137/udp', '138/udp'],
          commands: [
            {
              label: 'Povolení služby samba ve výchozí zóně firewalld',
              command:
                'firewall-cmd --permanent --add-service=samba && firewall-cmd --reload',
            },
            {
              label: 'Omezení přístupu k Sambě pouze z důvěryhodné podsítě',
              command:
                'firewall-cmd --permanent --add-rich-rule=\'rule family="ipv4" source address="{{allowedNet}}" service name="samba" accept\' && firewall-cmd --reload',
              note: 'Pokud používáte rich rule pro konkrétní podsíť, odeberte obecně povolenou službu --remove-service=samba.',
            },
            {
              label: 'Ověření aktivních pravidel firewallu',
              command: 'firewall-cmd --list-all',
              severity: 'verify',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label:
              'Vytvoření týmové skupiny a sdíleného adresáře s právy SGID 2770',
            command:
              'groupadd -f {{teamGroup}} && mkdir -p {{sharePath}} && chown root:{{teamGroup}} {{sharePath}} && chmod 2770 {{sharePath}}',
          },
          {
            label:
              'Založení systémového účtu a přidání hesla do databáze tdbsam',
            command:
              'useradd -M -s /sbin/nologin -G {{teamGroup}} smbuser && smbpasswd -a smbuser && pdbedit -L -v',
            note: 'Uživatel musí nejprve existovat v /etc/passwd; teprve poté ho lze přidat pomocí smbpasswd -a.',
          },
          {
            label:
              'Povolení a spuštění systemd jednotek smb.service a nmb.service',
            command: 'systemctl enable --now smb.service nmb.service',
            note: 'Na AlmaLinuxu se jednotky jmenují vždy smb.service a nmb.service (nmb.service není potřeba, pokud nastavíte disable netbios = yes).',
          },
          {
            label:
              'Ověření naslouchajících portů a lokální test připojení klientem',
            command:
              "ss -tlpn 'sport = :445 or sport = :139' && smbclient //localhost/{{shareName}} -U smbuser -c 'ls'",
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title:
            'Shodná verze Samba 4.24.5 a přísnější systémová crypto-politika v EL10',
          el9Behavior:
            'AlmaLinux 9.9 dodává Sambu 4.24.5 s výchozím server min protocol = SMB2_02 a jednotkami smb.service / nmb.service.',
          el10Behavior:
            'AlmaLinux 10 dodává rovněž Sambu 4.24.5 se stejnou strukturou /etc/samba/smb.conf; starší klienty a kryptografické režimy bez podpory moderních šifer nebo závislé na SHA-1 však blokuje přísnější systémová crypto-politika EL10.',
          impact: 'security',
          actionHint:
            'V produkčních sítích na EL9 i EL10 nastavte server min protocol = SMB3 a server smb encrypt = required.',
        },
        {
          title: 'Jednotná správa balíčků přes DNF 4 (4.20.0)',
          el9Behavior:
            'Instalace balíčků samba, samba-common-tools a samba-client probíhá přes dnf 4.14.',
          el10Behavior:
            'AlmaLinux 10 nadále používá DNF 4 (4.20.0) s odebranou modularitou AppStream; instalace všech Samba balíčků zůstává beze změny.',
          impact: 'info',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Použití Samby jako souborového serveru',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_and_using_network_file_services/assembly_using-samba-as-a-server_configuring-and-using-network-file-services',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Konfigurace Samba serveru',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/storage-using_samba_as_a_server',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'Manuálová stránka smb.conf(5) — Samba',
          url: 'https://www.samba.org/samba/docs/current/man-html/smb.conf.5.html',
          source: 'Man Page',
        },
        {
          title: 'Manuálová stránka testparm(1) — kontrola smb.conf',
          url: 'https://www.samba.org/samba/docs/current/man-html/testparm.1.html',
          source: 'Man Page',
        },
        {
          title: 'Manuálová stránka smbpasswd(8)',
          url: 'https://www.samba.org/samba/docs/current/man-html/smbpasswd.8.html',
          source: 'Man Page',
        },
        {
          title: 'Manuálová stránka pdbedit(8) — databáze Samba účtů',
          url: 'https://www.samba.org/samba/docs/current/man-html/pdbedit.8.html',
          source: 'Man Page',
        },
        {
          title: 'Samba Wiki: Setting up Samba as a Standalone Server',
          url: 'https://wiki.samba.org/index.php/Setting_up_Samba_as_a_Standalone_Server',
          source: 'Upstream Docs',
        },
        {
          title: 'AlmaLinux System Series: Konfigurace firewalld',
          url: 'https://wiki.almalinux.org/series/system/SystemSeriesA02.html',
          source: 'AlmaLinux Wiki',
        },
      ],
    },
    {
      id: 'cifs-client',
      title: 'CIFS klient (/etc/fstab a smb.creds)',
      description:
        'Trvalé a bezpečné připojování vzdálených SMB/CIFS sdílení na klientském systému AlmaLinux pomocí /etc/fstab (_netdev, nofail, vers=3.1.1), chráněného souboru /etc/samba/smb.creds (0600), ověření findmnt --verify a SELinux kontextu cifs_t.',
      variables: [
        {
          key: 'serverIp',
          label: 'IP adresa Samba serveru',
          defaultValue: '192.168.10.20',
          kind: 'ip',
          placeholder: '192.168.10.20',
          hint: 'IPv4/IPv6 adresa vzdáleného SMB serveru',
        },
        {
          key: 'shareName',
          label: 'Název vzdáleného sdílení',
          defaultValue: 'team',
          kind: 'identifier',
          placeholder: 'team',
          hint: 'Název sdílení vystaveného na SMB serveru',
        },
        {
          key: 'mountPoint',
          label: 'Lokální přípojný bod',
          defaultValue: '/mnt/team',
          kind: 'path',
          placeholder: '/mnt/team',
          hint: 'Existující adresář na klientovi pro připojení CIFS svazku',
        },
        {
          key: 'credsPath',
          label: 'Cesta k souboru s heslem',
          defaultValue: '/etc/samba/smb.creds',
          kind: 'path',
          placeholder: '/etc/samba/smb.creds',
          hint: 'Soubor s právy 0600 root:root pro volbu credentials=',
        },
        {
          key: 'smbUser',
          label: 'Uživatel pro přihlášení k SMB',
          defaultValue: 'smbuser',
          kind: 'identifier',
          placeholder: 'smbuser',
          hint: 'Uživatelské jméno v Samba databázi tdbsam serveru',
        },
      ],
      scenarios: [
        {
          id: 'cifs-fstab',
          title: '/etc/fstab (trvalé CIFS připojení)',
          description:
            'Produkční záznamy v /etc/fstab s parametry _netdev a nofail proti zablokování startu systému, explicitním SMB 3.1.1, systemd automountem i příkladem pro webové servery.',
          filePath: '/etc/fstab',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# 1) Standardní týmové CIFS sdílení při startu systému (SMB 3.1.1 + _netdev + nofail)',
              kind: 'comment',
            },
            {
              code: '//{{serverIp}}/{{shareName}}  {{mountPoint}}  cifs  _netdev,nofail,credentials={{credsPath}},vers=3.1.1,uid=1000,gid=1000,file_mode=0660,dir_mode=0770  0  0',
              kind: 'directive',
              paramId: 'fstab-cifs-team',
              badge: 'security',
            },
            { code: '', kind: 'blank' },
            {
              code: '# 2) Připojení na vyžádání (systemd automount) s odpojením po nečinnosti',
              kind: 'comment',
            },
            {
              code: '//{{serverIp}}/archive  /mnt/archive  cifs  noauto,x-systemd.automount,x-systemd.idle-timeout=60,_netdev,nofail,credentials={{credsPath}},vers=3.1.1  0  0',
              kind: 'directive',
              paramId: 'fstab-cifs-automount',
            },
            { code: '', kind: 'blank' },
            {
              code: '# 3) Sdílení jen pro čtení pro Apache/Nginx (SELinux kontext cifs_t + httpd_use_cifs)',
              kind: 'comment',
            },
            {
              code: '//{{serverIp}}/webassets  /var/www/cifs  cifs  _netdev,nofail,ro,credentials={{credsPath}},vers=3.1.1  0  0',
              kind: 'directive',
              paramId: 'fstab-cifs-httpd',
              badge: 'selinux',
            },
          ],
          parameters: [
            {
              id: 'fstab-cifs-team',
              name: 'CIFS záznam (_netdev,nofail,vers=3.1.1)',
              syntax:
                '//<server>/<sdileni> <bod> cifs _netdev,nofail,credentials=<soubor>,vers=3.1.1 0 0',
              recommendedValue:
                '//{{serverIp}}/{{shareName}}  {{mountPoint}}  cifs  _netdev,nofail,credentials={{credsPath}},vers=3.1.1,uid=1000,gid=1000,file_mode=0660,dir_mode=0770  0  0',
              summary:
                'Připojí síťové SMB sdílení po naběhnutí sítě bez rizika zablokování bootu při výpadku serveru.',
              explanation:
                'Volba _netdev informuje systemd, aby s připojením počkal až na network-online.target. Volba nofail zabrání pádu systému do emergency shellu, je-li SMB server při startu nedostupný. Parametr credentials= odkazuje na soubor 0600 místo zapisování hesla do veřejně čitelného /etc/fstab (0644), vers=3.1.1 vynucuje moderní dialekt a uid/gid/file_mode/dir_mode mapují UNIX vlastníka bez POSIX rozšíření. Poslední dvě nuly vypínají dump a fsck.',
              category: 'Trvalé připojení',
              securityImpact: 'critical',
              selinuxNote:
                'Všechny soubory na CIFS mountu dostávají hromadný typ cifs_t (protokol nepodporuje individuální xattr štítky na soubor). Pro přístup omezených procesů zapněte příslušný SELinux boolean (např. use_samba_home_dirs).',
              manRef: 'mount.cifs(8)',
            },
            {
              id: 'fstab-cifs-automount',
              name: 'Systemd CIFS automount',
              syntax:
                'noauto,x-systemd.automount,x-systemd.idle-timeout=60,_netdev,nofail',
              recommendedValue:
                '//{{serverIp}}/archive  /mnt/archive  cifs  noauto,x-systemd.automount,x-systemd.idle-timeout=60,_netdev,nofail,credentials={{credsPath}},vers=3.1.1  0  0',
              summary:
                'Připojí sdílení automaticky až při prvním přístupu do adresáře a po 60 s nečinnosti ho uvolní.',
              explanation:
                'Po změně těchto voleb spusťte systemctl daemon-reload, aby systemd-fstab-generator vytvořil jednotku .automount. Výborné řešení pro občasné zálohovací nebo archivní svazky, které nemusí držet trvalé síťové spojení.',
              category: 'Automount',
              securityImpact: 'info',
              manRef: 'systemd.mount(5)',
            },
            {
              id: 'fstab-cifs-httpd',
              name: 'CIFS pro webové servery (cifs_t)',
              syntax: '_netdev,nofail,ro,credentials=...,vers=3.1.1',
              recommendedValue:
                '//{{serverIp}}/webassets  /var/www/cifs  cifs  _netdev,nofail,ro,credentials={{credsPath}},vers=3.1.1  0  0',
              summary:
                'Připojí statická webová aktiva přes CIFS pouze pro čtení (ro).',
              explanation:
                'Pokud webový server Apache httpd nebo Nginx čte obsah přímo z připojeného SMB sdílení, bez úpravy SELinux politiky dojde k zamítnutí přístupu mezi doménou httpd_t a typem cifs_t.',
              category: 'Integrace se službami',
              securityImpact: 'warning',
              selinuxNote:
                'Pro čtení cifs_t webovým serverem Apache/Nginx zapněte boolean httpd_use_cifs (setsebool -P httpd_use_cifs 1); pro sdílené domovské adresáře zapněte use_samba_home_dirs.',
              manRef: 'fstab(5)',
            },
          ],
        },
        {
          id: 'smb-creds-file',
          title: '/etc/samba/smb.creds (přihlašovací údaje 0600)',
          description:
            'Oddělený soubor s přihlašovacími údaji pro mount.cifs s přísnými právy 0600 root:root, aby hesla nebyla čitelná ostatním lokálním uživatelům v /etc/fstab.',
          filePath: '/etc/samba/smb.creds',
          owner: 'root',
          mode: '0600',
          selinuxType: 'samba_etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Soubor musí vlastnit root:root s režimem 0600 (chmod 600)',
              kind: 'comment',
            },
            {
              code: 'username={{smbUser}}',
              kind: 'directive',
              paramId: 'creds-username',
            },
            {
              code: 'password=SilneHesloProLab2026!',
              kind: 'directive',
              paramId: 'creds-password',
              badge: 'critical',
            },
            {
              code: 'domain=WORKGROUP',
              kind: 'directive',
              paramId: 'creds-domain',
            },
          ],
          parameters: [
            {
              id: 'creds-username',
              name: 'username',
              syntax: 'username=<uzivatelske_jmeno>',
              recommendedValue: '{{smbUser}}',
              summary:
                'Uživatelské jméno účtu na SMB serveru bez mezer kolem znaku rovná se.',
              explanation:
                'Parser cifs-utils bere veškeré znaky za rovnítkem doslovně — mezera před nebo za rovnítkem způsobí selhání autentizace.',
              category: 'Přihlašovací údaje',
              securityImpact: 'info',
              manRef: 'mount.cifs(8)',
            },
            {
              id: 'creds-password',
              name: 'password',
              syntax: 'password=<heslo_bez_uvozovek>',
              recommendedValue: 'SilneHesloProLab2026!',
              summary:
                'Heslo účtu uložené výhradně v chráněném souboru s právy 0600 (nikdy ne v /etc/fstab).',
              explanation:
                'Soubor /etc/fstab má výchozí oprávnění 0644 (čitelný všemi lokálními uživateli i neprivilegovanými účty služeb). Soubor smb.creds proto vždy chraňte přes chmod 0600 a nepoužívejte kolem hesla uvozovky ani koncové mezery.',
              category: 'Přihlašovací údaje',
              securityImpact: 'critical',
              selinuxNote:
                'Umístění do /etc/samba/ zajišťuje typ samba_etc_t (ověřte příkazem restorecon -v /etc/samba/smb.creds).',
              manRef: 'mount.cifs(8)',
            },
            {
              id: 'creds-domain',
              name: 'domain',
              syntax: 'domain=<workgroup_nebo_AD_domena>',
              defaultValue: 'WORKGROUP',
              recommendedValue: 'WORKGROUP',
              summary:
                'Volitelný název pracovní skupiny nebo domény Active Directory.',
              explanation:
                'U samostatného Samba serveru může být hodnota vynechána nebo odpovídat direktivě workgroup v serverovém smb.conf; v prostředí AD je nutná.',
              category: 'Přihlašovací údaje',
              securityImpact: 'info',
              manRef: 'mount.cifs(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['cifs-utils', 'samba-client'],
          packagesEl10: ['cifs-utils', 'samba-client'],
          commands: [
            {
              label:
                'Instalace balíčku cifs-utils (mount.cifs) a diagnostického smbclient (EL9 i EL10)',
              command: 'dnf install -y cifs-utils samba-client',
              elVersion: 'both',
            },
          ],
          notes:
            'AlmaLinux 9 i AlmaLinux 10 dodávají v BaseOS balíček cifs-utils 7.7; jaderný modul cifs.ko je již součástí standardního jádra na obou verzích.',
        },
        etcFiles: [
          {
            path: '/etc/fstab',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose:
              'Tabulka trvalých připojení souborových systémů zpracovávaná systemd-fstab-generatorem',
          },
          {
            path: '/etc/samba/smb.creds',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'system_u:object_r:samba_etc_t:s0',
            purpose:
              'Zabezpečený soubor s heslem pro volbu credentials= při mountu CIFS',
          },
        ],
        syntaxValidation: [
          {
            label:
              'Kontrola syntaxe /etc/fstab a existence přípojných bodů před restartem',
            command: 'findmnt --verify --verbose',
            severity: 'verify',
            note: 'Odhalí překlepy ve volbách, chybějící adresáře i duplicitní záznamy před rebootem.',
          },
          {
            label: 'Přegenerování systemd .mount jednotek po úpravě /etc/fstab',
            command: 'systemctl daemon-reload',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{mountPoint}}',
              type: 'cifs_t',
              description:
                'Výchozí SELinux typ přidělovaný jádrem všem souborům na připojeném SMB/CIFS svazku',
            },
          ],
          booleans: [
            {
              name: 'use_samba_home_dirs',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje přihlášeným uživatelům a omezeným službám pracovat s domovskými adresáři připojenými přes CIFS (cifs_t).',
            },
            {
              name: 'httpd_use_cifs',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje webovým serverům Apache (httpd) a Nginx (doména httpd_t) číst obsah připojený přes CIFS (cifs_t).',
            },
          ],
          ports: [],
          commands: [
            {
              label:
                'Povolení přístupu služeb k CIFS domovským adresářům a webovým souborům',
              command:
                'setsebool -P use_samba_home_dirs 1 && setsebool -P httpd_use_cifs 1',
            },
            {
              label: 'Obnovení kontextu souboru /etc/samba/smb.creds',
              command: 'restorecon -v {{credsPath}}',
            },
          ],
          troubleshooting: [
            {
              label:
                'Kontrola kontextu cifs_t na přípojném bodu a případných AVC zamítnutí',
              command:
                'ls -ldZ {{mountPoint}} && ausearch -m AVC,USER_AVC -ts recent | grep cifs',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'CIFS klient navazuje výhradně odchozí TCP spojení na port 445/tcp vzdáleného SMB serveru — na klientském stroji není nutné otevírat žádné příchozí porty ve firewalld.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label:
              'Vytvoření přípojného bodu a zajištění striktních práv 0600 pro soubor s heslem',
            command:
              'mkdir -p {{mountPoint}} && chown root:root {{credsPath}} && chmod 0600 {{credsPath}}',
          },
          {
            label:
              'Ověření odchozí síťové dostupnosti a výpisu sdílení na serveru',
            command: 'smbclient -L //{{serverIp}} -U {{smbUser}}',
            severity: 'verify',
          },
          {
            label: 'Připojení všech záznamů z /etc/fstab bez restartu serveru',
            command: 'systemctl daemon-reload && mount -a',
            severity: 'verify',
          },
          {
            label: 'Ověření aktivního CIFS připojení, dialektu SMB a kapacity',
            command:
              'findmnt {{mountPoint}} && df -hT {{mountPoint}} && grep cifs /proc/mounts',
            severity: 'verify',
          },
          {
            label: 'Diagnostika jádrových CIFS chyb v logu při selhání mountu',
            command: 'journalctl -k -g "CIFS" -n 30 --no-pager',
            severity: 'warning',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Přísnější výchozí kryptografie v EL10 a dialekty SMB',
          el9Behavior:
            'Balíček cifs-utils 7.7 na AlmaLinuxu 9 vyjednává standardně SMB 2.1 až 3.1.1 (výchozí vers=default).',
          el10Behavior:
            'Balíček cifs-utils 7.7 na AlmaLinuxu 10 podléhá přísnější systémové crypto-politice bez SHA-1; starší NAS úložiště vyžadující staré podpisové algoritmy nebo dialekt SMB1 selžou bez upgradu.',
          impact: 'security',
          actionHint:
            'V /etc/fstab uvádějte explicitně vers=3.1.1 (minimálně vers=3.0) a uchovávejte přihlašovací údaje výhradně v souboru s právy 0600.',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Připojování SMB/CIFS sdílení na klientovi',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_file_systems/mounting-an-smb-share-on-red-hat-enterprise-linux_managing-file-systems',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Připojování SMB sdílení (CIFS)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/storage-mounting_an_smb_share',
          source: 'RHEL 10 Docs',
        },
        {
          title:
            'RHEL 9 SELinux: Booleany pro CIFS a sdílení (httpd_use_cifs, use_samba_home_dirs)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/configuring-selinux-for-applications-and-services-with-non-standard-configurations_using-selinux#adjusting-the-policy-for-sharing-nfs-and-cifs-volumes-using-selinux-booleans_configuring-selinux-for-applications-and-services-with-non-standard-configurations',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'Manuálová stránka mount.cifs(8)',
          url: 'https://man7.org/linux/man-pages/man8/mount.cifs.8.html',
          source: 'Man Page',
        },
        {
          title: 'Manuálová stránka fstab(5)',
          url: 'https://man7.org/linux/man-pages/man5/fstab.5.html',
          source: 'Man Page',
        },
        {
          title:
            'Manuálová stránka systemd.mount(5) (_netdev, nofail, automount)',
          url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.mount.html',
          source: 'Man Page',
        },
      ],
    },
  ],
};
