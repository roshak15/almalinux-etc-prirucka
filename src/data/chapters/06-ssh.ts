import type { Chapter } from '../../types/content';

export const sshChapter: Chapter = {
  id: 'ch-06',
  number: 6,
  slug: 'ssh',
  category: 'services',
  title: 'SSH (OpenSSH)',
  subtitle:
    'Hardening sshd (prefix < 40), změna portu se SELinux a klient ssh_config',
  summary:
    'Konfigurace OpenSSH serveru (/etc/ssh/sshd_config a drop-in soubory v /etc/ssh/sshd_config.d/), pravidlo first-match-wins pro 10-hardening.conf před EL9 50-redhat.conf i EL10 40-redhat-crypto-policies.conf, bezpečná změna portu se SELinux (ssh_port_t) a firewalld, klíče Ed25519 vs režim FIPS a EL10 post-kvantová kryptografie mlkem768x25519-sha256.',
  keyPaths: [
    '/etc/ssh/sshd_config',
    '/etc/ssh/sshd_config.d/10-hardening.conf',
    '/etc/ssh/sshd_config.d/40-redhat-crypto-policies.conf',
    '/etc/ssh/sshd_config.d/50-redhat.conf',
    '/etc/issue.net',
    '/etc/ssh/ssh_config',
    '/etc/ssh/ssh_config.d/50-redhat.conf',
  ],
  defaultPorts: ['22/tcp'],
  subtopics: [
    {
      id: 'sshd-hardening',
      title: 'Server sshd, drop-in < 40 & vlastní port',
      description:
        'Zabezpečení démona sshd přes /etc/ssh/sshd_config.d/10-hardening.conf (prefix < 40 při pravidlu first-match-wins), hlavní /etc/ssh/sshd_config, pre-auth banner /etc/issue.net, bezpečné pořadí změny portu a EL10 PQ kryptografie.',
      variables: [
        {
          key: 'sshPort',
          label: 'Vlastní TCP port SSH',
          defaultValue: '2222',
          kind: 'port',
          placeholder: '2222',
          hint: 'Cílový TCP port 1–65535; před restartem sshd nejprve povolte přes semanage port a firewalld',
        },
        {
          key: 'listenIp',
          label: 'IP adresa pro naslouchání',
          defaultValue: '0.0.0.0',
          kind: 'ip',
          placeholder: '0.0.0.0',
          hint: 'IPv4/IPv6 adresa rozhraní (0.0.0.0 = všechna rozhraní nebo IP správcovské VLAN)',
        },
        {
          key: 'sshGroup',
          label: 'Povolená skupina (AllowGroups)',
          defaultValue: 'wheel',
          kind: 'identifier',
          placeholder: 'wheel',
          hint: 'Unixová skupina oprávněná ke vzdálenému SSH přístupu (na AlmaLinuxu typicky wheel)',
        },
        {
          key: 'bannerPath',
          label: 'Cesta k pre-auth banneru',
          defaultValue: '/etc/issue.net',
          kind: 'path',
          placeholder: '/etc/issue.net',
          hint: 'Absolutní cesta k souboru zobrazenému před přihlášením (direktiva Banner)',
        },
      ],
      scenarios: [
        {
          id: 'sshd-dropin-hardening',
          title: '/etc/ssh/sshd_config.d/10-hardening.conf (drop-in < 40)',
          description:
            'Zabezpečený drop-in profil s číselným prefixem 10- (< 40), díky němuž vaše direktivy bezpečně vyhrají před výchozími EL9 i EL10 soubory Red Hat / AlmaLinux.',
          filePath: '/etc/ssh/sshd_config.d/10-hardening.conf',
          owner: 'root',
          mode: '0600',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Vlastní hardening OpenSSH (prefix 10- < 40 vyhrává před 40-redhat-crypto-policies.conf i 50-redhat.conf)',
              kind: 'comment',
            },
            {
              code: 'Port {{sshPort}}',
              kind: 'directive',
              paramId: 'port',
              badge: 'selinux',
            },
            {
              code: 'ListenAddress {{listenIp}}',
              kind: 'directive',
              paramId: 'listen-address',
            },
            {
              code: 'PermitRootLogin no',
              kind: 'directive',
              paramId: 'permit-root-login',
              badge: 'critical',
            },
            {
              code: 'PasswordAuthentication no',
              kind: 'directive',
              paramId: 'password-auth',
              badge: 'critical',
            },
            {
              code: 'KbdInteractiveAuthentication no',
              kind: 'directive',
              paramId: 'kbd-interactive',
              badge: 'security',
            },
            {
              code: 'PubkeyAuthentication yes',
              kind: 'directive',
              paramId: 'pubkey-auth',
              badge: 'security',
            },
            {
              code: 'AllowGroups {{sshGroup}}',
              kind: 'directive',
              paramId: 'allow-groups',
              badge: 'critical',
            },
            {
              code: 'MaxAuthTries 3',
              kind: 'directive',
              paramId: 'max-auth-tries',
              badge: 'security',
            },
            {
              code: 'LoginGraceTime 30',
              kind: 'directive',
              paramId: 'login-grace-time',
            },
            {
              code: 'ClientAliveInterval 300',
              kind: 'directive',
              paramId: 'client-alive-interval',
            },
            {
              code: 'ClientAliveCountMax 2',
              kind: 'directive',
              paramId: 'client-alive-count-max',
            },
            {
              code: 'X11Forwarding no',
              kind: 'directive',
              paramId: 'x11-forwarding',
              badge: 'el10',
            },
            {
              code: 'Banner {{bannerPath}}',
              kind: 'directive',
              paramId: 'banner',
            },
          ],
          parameters: [
            {
              id: 'port',
              name: 'Port',
              syntax: 'Port <cislo_portu>',
              defaultValue: '22',
              recommendedValue: '{{sshPort}}',
              summary:
                'Nastavuje TCP port, na kterém démon sshd přijímá příchozí spojení.',
              explanation:
                'Změna z výchozího portu 22 výrazně snižuje objem automatizovaného skenování v logu, není však náhradou za vypnutí hesel. Při přechodu na vlastní port vždy dodržte přesné pořadí: nejprve SELinux port, pak firewalld, poté reload sshd a teprve po ověření druhé relace uzavřete port 22.',
              category: 'Síť a port',
              securityImpact: 'warning',
              selinuxNote:
                'Před restartem nebo reloadem sshd s vlastním portem musíte port zaregistrovat do typu ssh_port_t příkazem semanage port -a -t ssh_port_t -p tcp <PORT>, jinak SELinux v režimu Enforcing zamítne bind() soketu.',
              el10Note:
                'V EL10 se čte 40-redhat-crypto-policies.conf před 50-redhat.conf; pojmenování vlastního souboru pod prefixem < 40 (např. 10-hardening.conf) zaručí spolehlivou přednost všech direktiv.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'listen-address',
              name: 'ListenAddress',
              syntax: 'ListenAddress <ip_adresa>[:port]',
              defaultValue: '0.0.0.0 / :: (všechna rozhraní)',
              recommendedValue: '{{listenIp}}',
              summary:
                'Omezuje síťové rozhraní a IP adresu, na kterou se sshd váže.',
              explanation:
                'Na serverech s více síťovými rozhraními omezte naslouchání na správcovskou VLAN nebo VPN adresu místo veřejného internetu. Po úpravě ověřte skutečnou vazbu přes ss -tlnp.',
              category: 'Síť a port',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'permit-root-login',
              name: 'PermitRootLogin',
              syntax: 'PermitRootLogin no | prohibit-password | yes',
              defaultValue: 'prohibit-password (vestavěný výchozí stav OpenSSH)',
              recommendedValue: 'no',
              summary:
                'Zakazuje přímé vzdálené přihlášení uživatele root přes SSH (včetně veřejných klíčů).',
              explanation:
                'Hodnota prohibit-password je vestavěný výchozí stav OpenSSH (v /etc/ssh/sshd_config je uvedena jako zakomentovaný řádek #PermitRootLogin prohibit-password, nikoli v 50-redhat.conf). Pozor na instalátor Anaconda: pokud při instalaci AlmaLinuxu povolíte přihlášení uživatele root heslem přes SSH, vytvoří soubor /etc/ssh/sshd_config.d/01-permitrootlogin.conf, který má abecedně přednost před 10-hardening.conf (01- < 10-) a je nutné jej zkontrolovat nebo odstranit. Zpřístupnění výhradně přes osobní účet člena skupiny wheel spolu s eskalací přes sudo navíc zajišťuje jednoznačnou auditní stopu, který konkrétní administrátor příkaz spustil.',
              category: 'Autentizace',
              securityImpact: 'critical',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'password-auth',
              name: 'PasswordAuthentication',
              syntax: 'PasswordAuthentication yes | no',
              defaultValue: 'yes',
              recommendedValue: 'no',
              summary:
                'Vypíná autentizaci běžným heslem a vynucuje přihlášení kryptografickým klíčem.',
              explanation:
                'Eliminuje riziko hrubé síly (brute-force) na uživatelská hesla. Před aktivací vždy ověřte funkční přihlášení klíčem z jiné relace a ponechte stávající terminál otevřený.',
              category: 'Autentizace',
              securityImpact: 'critical',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'kbd-interactive',
              name: 'KbdInteractiveAuthentication',
              syntax: 'KbdInteractiveAuthentication yes | no',
              defaultValue:
                'yes (vestavěný OpenSSH), v AlmaLinuxu 50-redhat.conf přepisuje na no',
              recommendedValue: 'no',
              summary:
                'Zakazuje interaktivní dotazování přes PAM (výzva na heslo mimo PasswordAuthentication).',
              explanation:
                'Vestavěný výchozí stav v OpenSSH je yes (při UsePAM yes by tak sshd přijímal heslo přes PAM konverzaci i při PasswordAuthentication no). Distribuční soubor /etc/ssh/sshd_config.d/50-redhat.conf na AlmaLinuxu tuto volbu sice explicitně vypíná pomocí zastaralého aliasu ChallengeResponseAuthentication no (efektivní hodnota v sshd -T je proto již no), ale explicitní zápis KbdInteractiveAuthentication no v 10-hardening.conf odstraňuje závislost na 50-redhat.conf a předchází varováním o zastaralém názvu direktivy.',
              category: 'Autentizace',
              securityImpact: 'warning',
              el10Note:
                'V OpenSSH 8.7+ / 9.9 nahrazuje zastaralý název ChallengeResponseAuthentication — starší název v logu vyvolává upozornění na depreciaci.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'pubkey-auth',
              name: 'PubkeyAuthentication',
              syntax: 'PubkeyAuthentication yes | no',
              defaultValue: 'yes',
              recommendedValue: 'yes',
              summary:
                'Povoluje bezpečnou autentizaci pomocí asymetrických klíčů v authorized_keys.',
              explanation:
                'Doporučený typ klíče pro běžné systémy je Ed25519 (ssh-keygen -t ed25519 -a 100); v prostředí se zapnutým režimem FIPS použijte ECDSA P-384 nebo RSA 3072+.',
              category: 'Autentizace',
              securityImpact: 'info',
              selinuxNote:
                'Soubory v ~/.ssh/ (včetně authorized_keys) musí mít kontext ssh_home_t. Pokud uživatel klíč přesunul z /tmp příkazem mv, zůstane typ user_tmp_t a přihlášení tiše selže, dokud nespustíte restorecon -Rv ~/.ssh.',
              el10Note:
                'AlmaLinux 10 v politice DEFAULT automaticky vyjednává post-kvantovou výměnu klíčů mlkem768x25519-sha256 (vypnout ji lze příkazem update-crypto-policies --set DEFAULT:NO-PQ). Klíče Ed25519 jsou zakázány v režimu FIPS.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'allow-groups',
              name: 'AllowGroups',
              syntax: 'AllowGroups <skupina1> [<skupina2>...]',
              defaultValue: 'neomezeno (všichni lokální uživatelé)',
              recommendedValue: '{{sshGroup}}',
              summary:
                'Povoluje SSH přístup pouze členům vyjmenovaných skupin (výrazně omezuje plochu útoku).',
              explanation:
                'Odmítne přihlášení všech ostatních systémových i aplikačních účtů ještě před zahájením relace. Pozor: pokud v konfiguraci použijete současně AllowUsers i AllowGroups, platí logický průnik (AND).',
              category: 'Řízení přístupu',
              securityImpact: 'critical',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'max-auth-tries',
              name: 'MaxAuthTries',
              syntax: 'MaxAuthTries <pocet>',
              defaultValue: '6',
              recommendedValue: '3',
              summary:
                'Omezuje počet neúspěšných pokusů o ověření v rámci jednoho TCP spojení.',
              explanation:
                'Snižuje možnost hromadného zkoušení klíčů či hesel v jednom spojení. Pozor na ssh-agenta na straně klienta: má-li uživatel načtených více klíčů bez IdentitiesOnly yes, může vyčerpat 3 pokusy ještě před použitím správného klíče.',
              category: 'Omezení relace',
              securityImpact: 'warning',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'login-grace-time',
              name: 'LoginGraceTime',
              syntax: 'LoginGraceTime <sekundy|cas>',
              defaultValue: '2m (120s)',
              recommendedValue: '30',
              summary:
                'Zkracuje dobu, po kterou smí klient držet otevřené neověřené SSH spojení.',
              explanation:
                'Pokud se klient nepřihlásí do 30 sekund, démon spojení ukončí a uvolní slot z limitu MaxStartups proti vyčerpání spojení.',
              category: 'Omezení relace',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'client-alive-interval',
              name: 'ClientAliveInterval',
              syntax: 'ClientAliveInterval <sekundy>',
              defaultValue: '0 (vypnuto)',
              recommendedValue: '300',
              summary:
                'Posílá šifrovaný keep-alive dotaz nečinným klientům každých 300 sekund.',
              explanation:
                'Udržuje aktivní stav v NAT/firewallových tabulkách a v kombinaci s ClientAliveCountMax spolehlivě odstraňuje odpojené nebo zamrzlé administrátorské relace.',
              category: 'Omezení relace',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'client-alive-count-max',
              name: 'ClientAliveCountMax',
              syntax: 'ClientAliveCountMax <pocet>',
              defaultValue: '3',
              recommendedValue: '2',
              summary:
                'Maximální počet ztracených alive zpráv před automatickým ukončením relace.',
              explanation:
                'S intervalem 300 s a počtem 2 je mrtvá relace korektně uzavřena přibližně po 10 minutách výpadku spojení ze strany klienta.',
              category: 'Omezení relace',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'x11-forwarding',
              name: 'X11Forwarding',
              syntax: 'X11Forwarding yes | no',
              defaultValue: 'yes (v 50-redhat.conf)',
              recommendedValue: 'no',
              summary:
                'Zakazuje přesměrování grafického rozhraní X11 na bezhlavých serverech.',
              explanation:
                'Na produkčních serverech není X11 potřeba a jeho povolení zvyšuje riziko v případě kompromitace klientského prostředí.',
              category: 'Přesměrování',
              securityImpact: 'warning',
              el10Note:
                'Ačkoli hlavní /etc/ssh/sshd_config neobsahuje aktivní X11Forwarding yes, výchozí Red Hat / AlmaLinux drop-in 50-redhat.conf jej zapíná — proto musí mít váš 10-hardening.conf prefix < 40, aby přepsal výchozí chování.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'banner',
              name: 'Banner',
              syntax: 'Banner /cesta/k/souboru | none',
              defaultValue: 'none',
              recommendedValue: '{{bannerPath}}',
              summary:
                'Zobrazuje obsah textového souboru (např. /etc/issue.net) před zahájením autentizace.',
              explanation:
                'Právní upozornění o autorizovaném přístupu a auditování spojení se odešle vzdálenému klientovi těsně před výzvou k přihlášení (na rozdíl od /etc/motd, které se zobrazuje až po přihlášení).',
              category: 'Audit a banner',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
          ],
        },
        {
          id: 'sshd-main-config',
          title: '/etc/ssh/sshd_config (hlavní soubor & Include)',
          description:
            'Hlavní konfigurační soubor sshd na AlmaLinuxu 9 a 10: pořadí načítání přes Include na začátku souboru (pravidlo first-match-wins), hostitelské klíče, PAM integrace a subsystém SFTP.',
          filePath: '/etc/ssh/sshd_config',
          owner: 'root',
          mode: '0600',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Hlavní konfigurace OpenSSH serveru na AlmaLinux 9 / 10',
              kind: 'comment',
            },
            {
              code: 'Include /etc/ssh/sshd_config.d/*.conf',
              kind: 'directive',
              paramId: 'include-dropins',
              badge: 'el10',
            },
            { code: '', kind: 'blank' },
            {
              code: 'HostKey /etc/ssh/ssh_host_ed25519_key',
              kind: 'directive',
              paramId: 'host-key-ed25519',
              badge: 'security',
            },
            {
              code: 'HostKey /etc/ssh/ssh_host_ecdsa_key',
              kind: 'directive',
              paramId: 'host-key-ecdsa',
            },
            {
              code: 'HostKey /etc/ssh/ssh_host_rsa_key',
              kind: 'directive',
              paramId: 'host-key-rsa',
            },
            {
              code: 'SyslogFacility AUTHPRIV',
              kind: 'directive',
              paramId: 'syslog-facility',
            },
            {
              code: 'AuthorizedKeysFile .ssh/authorized_keys',
              kind: 'directive',
              paramId: 'authorized-keys-file',
              badge: 'selinux',
            },
            {
              code: 'UsePAM yes',
              kind: 'directive',
              paramId: 'use-pam',
              badge: 'critical',
            },
            {
              code: 'Subsystem sftp /usr/libexec/openssh/sftp-server',
              kind: 'directive',
              paramId: 'subsystem-sftp',
            },
          ],
          parameters: [
            {
              id: 'include-dropins',
              name: 'Include',
              syntax: 'Include /etc/ssh/sshd_config.d/*.conf',
              defaultValue: 'Include /etc/ssh/sshd_config.d/*.conf (na začátku)',
              recommendedValue: '/etc/ssh/sshd_config.d/*.conf',
              summary:
                'Načítá drop-in soubory v abecedním pořadí na úplném začátku konfigurace — v OpenSSH vyhrává první výskyt (first-match-wins).',
              explanation:
                'Na rozdíl od jiných démonů (kde vyhrává poslední zápis) bere sshd první definici každé direktivy. Protože je Include úplně nahoře, vlastní soubor 10-hardening.conf přepíše jak 40-redhat-crypto-policies.conf (EL10), tak 50-redhat.conf i řádky níže v sshd_config. Soubor pojmenovaný 90-custom.conf by naopak prohrál pro všechna nastavení již definovaná v 40-* nebo 50-*!',
              category: 'Pořadí načítání',
              securityImpact: 'critical',
              el10Note:
                'AlmaLinux 10 odděluje kryptografické direktivy do /etc/ssh/sshd_config.d/40-redhat-crypto-policies.conf před 50-redhat.conf. Vlastní přepisy proto vždy pojmenujte s prefixem menším než 40.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'host-key-ed25519',
              name: 'HostKey (Ed25519)',
              syntax: 'HostKey /etc/ssh/ssh_host_ed25519_key',
              defaultValue: '/etc/ssh/ssh_host_ed25519_key',
              recommendedValue: '/etc/ssh/ssh_host_ed25519_key',
              summary:
                'Primární moderní hostitelský klíč Ed25519 serveru (zakázán v režimu FIPS).',
              explanation:
                'Ed25519 nabízí vysokou bezpečnost při malých klíčích a rychlém ověření. Pozor: v režimu FIPS (fips-mode-setup --enable) je algoritmus Ed25519 v crypto-policies zakázán a sshd-keygen generuje pouze klíče ECDSA a RSA.',
              category: 'Kryptografie',
              securityImpact: 'warning',
              selinuxNote:
                'Privátní hostitelské klíče v /etc/ssh/ssh_host_*_key musí mít práva 0600 (root:root) a SELinux typ sshd_key_t.',
              el10Note:
                'Stejně jako na EL9 platí i na EL10: v režimu FIPS není Ed25519 povolen.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'host-key-ecdsa',
              name: 'HostKey (ECDSA)',
              syntax: 'HostKey /etc/ssh/ssh_host_ecdsa_key',
              defaultValue: '/etc/ssh/ssh_host_ecdsa_key',
              recommendedValue: '/etc/ssh/ssh_host_ecdsa_key',
              summary:
                'Hostitelský klíč na eliptických křivkách NIST kompatibilní i s režimem FIPS.',
              explanation:
                'Používá se na systémech s požadavkem na certifikované křivky P-256 / P-384 a jako spolehlivá záloha vedle Ed25519.',
              category: 'Kryptografie',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'host-key-rsa',
              name: 'HostKey (RSA)',
              syntax: 'HostKey /etc/ssh/ssh_host_rsa_key',
              defaultValue: '/etc/ssh/ssh_host_rsa_key',
              recommendedValue: '/etc/ssh/ssh_host_rsa_key',
              summary:
                'Hostitelský klíč RSA (moderní OpenSSH vyžaduje podpis rsa-sha2-256/512).',
              explanation:
                'Podpisový algoritmus ssh-rsa (SHA-1) je v AlmaLinuxu 9 i 10 z bezpečnostních důvodů zakázán výchozí politikou DEFAULT; aktivní zůstávají výhradně SHA-2 varianty RSA.',
              category: 'Kryptografie',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'syslog-facility',
              name: 'SyslogFacility',
              syntax: 'SyslogFacility AUTHPRIV',
              defaultValue: 'AUTHPRIV',
              recommendedValue: 'AUTHPRIV',
              summary:
                'Směruje záznamy přihlášení sshd do chráněného autentizačního žurnálu /var/log/secure.',
              explanation:
                'Udržuje citlivé záznamy o neúspěšných pokusech, použitých klíčích a zdrojových IP adresách mimo obecný /var/log/messages.',
              category: 'Audit a logy',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'authorized-keys-file',
              name: 'AuthorizedKeysFile',
              syntax: 'AuthorizedKeysFile .ssh/authorized_keys',
              defaultValue: '.ssh/authorized_keys',
              recommendedValue: '.ssh/authorized_keys',
              summary:
                'Cesta k souboru s veřejnými klíči uživatele (relativně k jeho domovskému adresáři).',
              explanation:
                'OpenSSH striktně kontroluje práva celého řetězce adresářů: domovský adresář nesmí být zapisovatelný skupinou/ostatními, ~/.ssh musí mít 0700 a authorized_keys 0600.',
              category: 'Autentizace',
              securityImpact: 'warning',
              selinuxNote:
                'Vyžaduje SELinux typ ssh_home_t na ~/.ssh a authorized_keys; u vzdálených NFS domovských adresářů zapněte boolean use_nfs_home_dirs.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'use-pam',
              name: 'UsePAM',
              syntax: 'UsePAM yes | no',
              defaultValue: 'yes (v 50-redhat.conf / sshd_config)',
              recommendedValue: 'yes',
              summary:
                'Integruje přihlašování sshd se systémem PAM (/etc/pam.d/sshd), uzamykáním účtů a SELinux kontexty.',
              explanation:
                'Vypnutí UsePAM na AlmaLinuxu rozbije kontrolu vypršelých účtů v /etc/shadow, pam_faillock i korektní přiřazení SELinux rolí uživatelům přes pam_selinux. Vždy ponechte yes.',
              category: 'Autentizace',
              securityImpact: 'critical',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'subsystem-sftp',
              name: 'Subsystem sftp',
              syntax: 'Subsystem sftp <cesta_k_binarce | internal-sftp>',
              defaultValue: '/usr/libexec/openssh/sftp-server',
              recommendedValue: 'internal-sftp',
              summary:
                'Definuje SFTP serverový subsystém (přepisitelný v drop-in souborech pro chroot).',
              explanation:
                'Protože Include na začátku souboru předchází tomuto řádku, drop-in /etc/ssh/sshd_config.d/60-sftp-chroot.conf s direktivou Subsystem sftp internal-sftp tuto volbu díky first-match-wins spolehlivě přepíše bez úpravy hlavního sshd_config.',
              category: 'Subsystémy',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
          ],
        },
        {
          id: 'sshd-issue-banner',
          title: '/etc/issue.net (pre-auth banner)',
          description:
            'Soubor zobrazený vzdálenému SSH klientovi před samotným ověřením identity při zapnuté direktivě Banner /etc/issue.net.',
          filePath: '/etc/issue.net',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '********************************************************************',
              kind: 'comment',
            },
            {
              code: '* AUTHORIZED ACCESS ONLY — PRISTUP POUZE PRO OPRAVNENE SPRAVCE   *',
              kind: 'directive',
              paramId: 'banner-legal',
              badge: 'security',
            },
            {
              code: '* All SSH connections and commands are logged and audited.       *',
              kind: 'directive',
              paramId: 'banner-no-leak',
            },
            {
              code: '* Disconnect immediately if you are not authorized to access.      *',
              kind: 'directive',
              paramId: 'banner-motd-diff',
            },
            {
              code: '********************************************************************',
              kind: 'comment',
            },
          ],
          parameters: [
            {
              id: 'banner-legal',
              name: 'Právní upozornění (Authorized access)',
              syntax: 'Textový řádek v /etc/issue.net',
              recommendedValue:
                '* AUTHORIZED ACCESS ONLY — PRISTUP POUZE PRO OPRAVNENE SPRAVCE   *',
              summary:
                'Informuje přihlašujícího se klienta před autentizací, že systém je vyhrazen oprávněným správcům.',
              explanation:
                'Soubor /etc/issue.net (balíček almalinux-release, práva 0644) odesílá démon sshd před zadáním hesla nebo ověřením klíče, jakmile je v konfiguraci aktivní Banner /etc/issue.net.',
              category: 'Audit a banner',
              securityImpact: 'warning',
              manRef: 'issue.net(5)',
            },
            {
              id: 'banner-no-leak',
              name: 'Zákaz úniku verze OS a jádra',
              syntax: 'Bez escapů typu \\r, \\v nebo verze AlmaLinuxu',
              recommendedValue:
                '* All SSH connections and commands are logged and audited.       *',
              summary:
                'Upozorňuje na auditování relací bez prozrazení verze operačního systému či jádra.',
              explanation:
                'Do /etc/issue.net nikdy nevkládejte název distribuce, verzi OpenSSH, IP adresy interní sítě ani verzi jádra — banner je dostupný každému neověřenému skeneru v síti.',
              category: 'Audit a banner',
              securityImpact: 'info',
              manRef: 'issue.net(5)',
            },
            {
              id: 'banner-motd-diff',
              name: 'Rozdíl oproti /etc/motd a /etc/issue',
              syntax: '/etc/issue.net (síť před přihlášením) vs /etc/motd (po přihlášení)',
              recommendedValue:
                '* Disconnect immediately if you are not authorized to access.      *',
              summary:
                'Odděluje veřejné varování před autentizací (/etc/issue.net) od interních zpráv po přihlášení (/etc/motd).',
              explanation:
                'Soubor /etc/issue je určen pro lokální TTY konzoli, /etc/issue.net pro vzdálené síťové přihlášení před autentizací a /etc/motd teprve pro uživatele po úspěšném přihlášení (zde již mohou být interní provozní informace).',
              category: 'Audit a banner',
              securityImpact: 'info',
              manRef: 'issue.net(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: [
            'openssh-server',
            'openssh',
            'policycoreutils-python-utils',
          ],
          packagesEl10: [
            'openssh-server',
            'openssh',
            'policycoreutils-python-utils',
          ],
          commands: [
            {
              label:
                'Instalace OpenSSH serveru a nástrojů SELinux (semanage) na EL9 i EL10',
              command:
                'dnf install -y openssh-server policycoreutils-python-utils',
              elVersion: 'both',
              note: 'Balíček policycoreutils-python-utils dodává příkaz semanage port nutný pro změnu TCP portu SSH.',
            },
          ],
          notes:
            'AlmaLinux 9.0–9.7 obsahoval OpenSSH 8.7p1; od AlmaLinuxu 9.8+ i v AlmaLinuxu 10 je nasazen OpenSSH 9.9p1. Systémová jednotka se na obou verzích jmenuje výhradně sshd.service (nikoli zkrácený tvar z Debianu).',
        },
        etcFiles: [
          {
            path: '/etc/ssh/sshd_config',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose:
              'Hlavní konfigurace serveru s direktivou Include /etc/ssh/sshd_config.d/*.conf nahoře',
          },
          {
            path: '/etc/ssh/sshd_config.d/',
            owner: 'root',
            mode: '0700',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose: 'Adresář pro modulární drop-in soubory sshd',
          },
          {
            path: '/etc/ssh/sshd_config.d/10-hardening.conf',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose:
              'Vlastní hardening s prefixem < 40 (vyhrává před 40-* i 50-* soubory)',
          },
          {
            path: '/etc/ssh/sshd_config.d/40-redhat-crypto-policies.conf',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose:
              'EL10: samostatný drop-in odkazující na systémové crypto-policies (před 50-redhat.conf)',
          },
          {
            path: '/etc/ssh/sshd_config.d/50-redhat.conf',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose:
              'Výchozí nastavení distribuce (UsePAM, X11Forwarding, GSSAPIAuthentication, ChallengeResponseAuthentication no)',
          },
          {
            path: '/etc/issue.net',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose: 'Pre-auth bezpečnostní banner načítaný direktivou Banner',
          },
          {
            path: '/etc/ssh/ssh_host_ed25519_key',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'system_u:object_r:sshd_key_t:s0',
            purpose:
              'Privátní hostitelský klíč SSH serveru (chráněný typem sshd_key_t)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Ověření syntaxe veškeré konfigurace sshd před reloadem',
            command: 'sshd -t',
            severity: 'verify',
            note: 'Prázdný výstup s návratovým kódem 0 znamená bezchybnou syntaxi.',
          },
          {
            label:
              'Výpis výsledné sloučené konfigurace (ověření vítězných hodnot z 10-hardening.conf)',
            command:
              "sshd -T | grep -iE '^(port|listenaddress|permitrootlogin|passwordauthentication|allowgroups|banner|x11forwarding|kexalgorithms)'",
            severity: 'verify',
          },
          {
            label:
              'Test vyhodnocení konfigurace včetně Match bloků (-C parametry spojení)',
            command:
              'sshd -T -C user=admin,host=client.example.cz,addr=192.0.2.10 | head -n 30',
            note: 'Pokud používáte bloky Match, přepínač -T vyžaduje simulaci parametrů uživatele/adresy přes -C.',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/ssh/sshd_config(.d/.*)?',
              type: 'etc_t',
              description:
                'Hlavní konfigurace a drop-in soubory sshd (v SELinux politice mají standardní typ etc_t)',
            },
            {
              path: '/etc/ssh/ssh_host_.*_key',
              type: 'sshd_key_t',
              description:
                'Privátní hostitelské klíče SSH serveru s právy 0600',
            },
            {
              path: '/home/[^/]+/\\.ssh(/.*)?',
              type: 'ssh_home_t',
              description:
                'Uživatelské adresáře ~/.ssh a soubory authorized_keys',
            },
          ],
          booleans: [
            {
              name: 'use_nfs_home_dirs',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Povoluje sshd číst authorized_keys, pokud jsou domovské adresáře připojeny přes NFS.',
            },
            {
              name: 'ssh_sysadm_login',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Povoluje přihlašování konfinovaných administrátorských uživatelů do role sysadm_r přes SSH.',
            },
          ],
          ports: [
            {
              type: 'ssh_port_t',
              proto: 'tcp',
              port: '{{sshPort}}',
              note: 'Vlastní TCP port pro sshd (22/tcp je v politice předem definován)',
            },
          ],
          commands: [
            {
              label:
                'Krok 1 (před restartem sshd!): registrace vlastního portu do ssh_port_t',
              command: 'semanage port -a -t ssh_port_t -p tcp {{sshPort}}',
              severity: 'warning',
              note: 'Toto musí proběhnout PŘED úpravou/reloadem sshd.service, jinak se démon na novém portu vůbec nespustí.',
            },
            {
              label: 'Kontrola zaregistrovaných SSH portů v SELinuxu',
              command: 'semanage port -l | grep ssh_port_t',
              severity: 'verify',
            },
            {
              label: 'Obnovení kontextů konfigurace i uživatelských ~/.ssh',
              command: 'restorecon -Rv /etc/ssh /home/*/.ssh',
            },
          ],
          troubleshooting: [
            {
              label: 'Analýza SELinux zamítnutí (vč. klíčů nebo vlastního portu)',
              command:
                'ausearch -m AVC,USER_AVC -ts recent | audit2why && ls -lZ /etc/ssh /home/*/.ssh',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['ssh'],
          ports: ['{{sshPort}}/tcp'],
          commands: [
            {
              label:
                'Krok 2 (před reloadem sshd): otevření vlastního TCP portu ve firewalld',
              command:
                'firewall-cmd --permanent --add-port={{sshPort}}/tcp && firewall-cmd --reload',
              severity: 'warning',
              note: 'Výchozí službu ssh (22/tcp) ponechte otevřenou až do úspěšného ověření přihlášení na novém portu!',
            },
            {
              label:
                'Krok 5 (teprve po testu v nové relaci): odebrání portu 22/tcp',
              command:
                'firewall-cmd --permanent --remove-service=ssh && firewall-cmd --reload',
              note: 'Odeberte až poté, co se bez problémů přihlásíte z druhého terminálu na vlastním portu.',
            },
            {
              label: 'Ověření aktivních portů a služeb ve firewalld',
              command: 'firewall-cmd --list-all',
              severity: 'verify',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Povolení služby sshd.service při startu systému',
            command: 'systemctl enable --now sshd',
          },
          {
            label:
              'Krok 3 (až po semanage port, firewall-cmd a sshd -t): bezpečný reload sshd',
            command: 'sshd -t && systemctl reload sshd',
            severity: 'warning',
            note: 'Stávající SSH relaci NIKDY nezavírejte, dokud si v druhém terminálu neověříte nové přihlášení na upraveném portu.',
          },
          {
            label:
              'Krok 4: kontrola naslouchání na novém portu a logů služby sshd',
            command:
              "ss -tlnp 'sport = :{{sshPort}}' && journalctl -u sshd -n 50 --no-pager",
            severity: 'verify',
          },
          {
            label:
              'Kontrola vyjednaných KEX algoritmů (vč. EL10 PQ) a aktivní crypto-politiky',
            command:
              'sshd -T | grep -i kexalgorithms && update-crypto-policies --show',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title:
            'Rozdělení 40-redhat-crypto-policies.conf před 50-redhat.conf (pravidlo < 40)',
          el9Behavior:
            'AlmaLinux 9 obsahuje jediný distribuční drop-in /etc/ssh/sshd_config.d/50-redhat.conf (0600), takže i prefixy 40-* mohly přepisovat výchozí hodnoty.',
          el10Behavior:
            'AlmaLinux 10 vyčleňuje systémovou crypto-politiku do samostatného souboru /etc/ssh/sshd_config.d/40-redhat-crypto-policies.conf před 50-redhat.conf.',
          impact: 'breaking',
          actionHint:
            'Vlastní hardening vždy ukládejte s prefixem menším než 40 (např. 10-hardening.conf s právy 0600) a efektivní výsledek vždy ověřte příkazem sshd -T.',
        },
        {
          title:
            'Výchozí post-kvantový KEX mlkem768x25519-sha256 v politice DEFAULT',
          el9Behavior:
            'OpenSSH 8.7p1 (EL9.0–9.7) PQ KEX nepodporoval; OpenSSH 9.9p1 (EL9.8+) umožňuje opt-in přes update-crypto-policies --set DEFAULT:PQ.',
          el10Behavior:
            'AlmaLinux 10 aktivuje hybridní post-kvantovou výměnu klíčů mlkem768x25519-sha256 ve výchozí systémové politice DEFAULT automaticky.',
          impact: 'security',
          actionHint:
            'Pokud starší síťový prvek nebo bastion neumí větší post-kvantové KEX pakety zpracovat, přepněte hostitele pomocí update-crypto-policies --set DEFAULT:NO-PQ && systemctl reload sshd.',
        },
        {
          title:
            'Oddělení souboru sshd-session (OpenSSH 9.9) a přidání SELinux domén sshd_session_t / sshd_auth_t v EL10',
          el9Behavior:
            'EL9.0–9.7 spouštěl monolitický proces sshd; od EL9.8+ (OpenSSH 9.8/9.9) je vyčleněn samostatný spustitelný soubor /usr/libexec/openssh/sshd-session (samostatný program sshd-auth v OpenSSH 9.9 neexistuje — přibyl až v OpenSSH 10.0 upstream). SELinux politika v EL9 však neobsahuje domény sshd_session_t ani sshd_auth_t.',
          el10Behavior:
            'AlmaLinux 10 (OpenSSH 9.9) rovněž odděluje spustitelný soubor /usr/libexec/openssh/sshd-session (nikoli samostatný sshd-auth) a navíc v selinux-policy (42.1.27) doplňuje vyhrazené SELinux domény sshd_session_t (sshd_session_selinux(8)) a sshd_auth_t (sshd_auth_selinux(8)) vedle naslouchací domény sshd_t.',
          impact: 'info',
        },
        {
          title: 'Jednotný název služby sshd.service a správa balíčků přes DNF 4',
          el9Behavior:
            'OpenSSH server běží pod jednotkou sshd.service; správa balíčků přes DNF 4.14.',
          el10Behavior:
            'Název systemd jednotky sshd.service i instalační postup přes DNF 4 (4.20.0) zůstávají v AlmaLinuxu 10 zcela shodné.',
          impact: 'info',
        },
      ],
      officialLinks: [
        {
          title: 'OpenSSH — oficiální manuály',
          url: 'https://www.openssh.org/manual.html',
          source: 'Upstream Docs',
        },
        {
          title: 'Manuálová stránka sshd_config(5)',
          url: 'https://man.openbsd.org/sshd_config',
          source: 'Man Page',
        },
        {
          title: 'Manuálová stránka sshd(8)',
          url: 'https://man.openbsd.org/sshd',
          source: 'Man Page',
        },
        {
          title: 'AlmaLinux 9.8 Release Notes (aktualizace OpenSSH 9.9p1)',
          url: 'https://wiki.almalinux.org/release-notes/9.8.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'AlmaLinux 10.0 Release Notes (OpenSSH 9.9 a PQ kryptografie)',
          url: 'https://wiki.almalinux.org/release-notes/10.0.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'RHEL 9: Zabezpečená komunikace pomocí OpenSSH',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/securing_networks/assembly_using-secure-communications-between-two-systems-with-openssh_securing-networks',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Zabezpečení OpenSSH (Making OpenSSH more secure)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-making_openssh_more_secure',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'RHEL 10: Systémové kryptografické politiky',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-using_system_wide_cryptographic_policies',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'ssh-client-keys',
      title: 'Klient ssh_config, klíče Ed25519 & FIPS',
      description:
        'Systémová konfigurace SSH klienta (/etc/ssh/ssh_config a /etc/ssh/ssh_config.d/50-redhat.conf s Match final all), generování klíčů Ed25519 (ssh-keygen -t ed25519 -a 100), omezení v režimu FIPS a ověření efektivních hodnot přes ssh -G.',
      variables: [
        {
          key: 'hostAlias',
          label: 'Alias hostitele (Host)',
          defaultValue: 'prod-web',
          kind: 'identifier',
          placeholder: 'prod-web',
          hint: 'Krátký alias pro příkaz ssh prod-web (písmena, číslice, _ nebo -)',
        },
        {
          key: 'remoteHost',
          label: 'Cílová adresa serveru (HostName)',
          defaultValue: 'app.example.cz',
          kind: 'domain',
          placeholder: 'app.example.cz',
          hint: 'FQDN nebo hostname cílového SSH serveru',
        },
        {
          key: 'clientPort',
          label: 'Cílový TCP port SSH',
          defaultValue: '2222',
          kind: 'port',
          placeholder: '2222',
          hint: 'TCP port cílového serveru sshd (1–65535)',
        },
        {
          key: 'remoteUser',
          label: 'Vzdálený uživatel (User)',
          defaultValue: 'opsadmin',
          kind: 'identifier',
          placeholder: 'opsadmin',
          hint: 'Výchozí přihlašovací jméno na cílovém serveru',
        },
      ],
      scenarios: [
        {
          id: 'ssh-client-main',
          title: '/etc/ssh/ssh_config (systémový klient)',
          description:
            'Hlavní klientská konfigurace načítající distribuční drop-in soubory a definující pojmenovaný profil připojení pro správce.',
          filePath: '/etc/ssh/ssh_config',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Systémová konfigurace klienta OpenSSH (nejvyšší prioritu má ~/.ssh/config)',
              kind: 'comment',
            },
            {
              code: 'Include /etc/ssh/ssh_config.d/*.conf',
              kind: 'directive',
              paramId: 'client-include',
              badge: 'security',
            },
            { code: '', kind: 'blank' },
            {
              code: 'Host {{hostAlias}}',
              kind: 'section',
              paramId: 'client-host-block',
            },
            {
              code: '    HostName {{remoteHost}}',
              kind: 'directive',
              paramId: 'client-hostname',
            },
            {
              code: '    Port {{clientPort}}',
              kind: 'directive',
              paramId: 'client-port',
            },
            {
              code: '    User {{remoteUser}}',
              kind: 'directive',
              paramId: 'client-user',
            },
            {
              code: '    IdentityFile ~/.ssh/id_ed25519',
              kind: 'directive',
              paramId: 'client-identity-file',
              badge: 'critical',
            },
            {
              code: '    IdentitiesOnly yes',
              kind: 'directive',
              paramId: 'client-identities-only',
              badge: 'security',
            },
            {
              code: '    ServerAliveInterval 60',
              kind: 'directive',
              paramId: 'client-alive-interval',
            },
            {
              code: '    ServerAliveCountMax 3',
              kind: 'directive',
              paramId: 'client-alive-count-max',
            },
            {
              code: '    StrictHostKeyChecking ask',
              kind: 'directive',
              paramId: 'client-strict-hostkey',
              badge: 'security',
            },
            {
              code: '    HashKnownHosts yes',
              kind: 'directive',
              paramId: 'client-hash-known-hosts',
            },
          ],
          parameters: [
            {
              id: 'client-include',
              name: 'Include',
              syntax: 'Include /etc/ssh/ssh_config.d/*.conf',
              defaultValue: 'Include /etc/ssh/ssh_config.d/*.conf',
              recommendedValue: '/etc/ssh/ssh_config.d/*.conf',
              summary:
                'Načítá distribuční výchozí profily klienta včetně systémových crypto-policies.',
              explanation:
                'V OpenSSH klientovi má nejvyšší přednost příkazová řádka, poté uživatelský ~/.ssh/config a nakonec systémový /etc/ssh/ssh_config s jeho drop-in adresářem (stále platí first-match-wins).',
              category: 'Pořadí načítání',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-host-block',
              name: 'Host',
              syntax: 'Host <alias_nebo_vzor>',
              recommendedValue: '{{hostAlias}}',
              summary:
                'Zahajuje podmíněný blok nastavení aplikovaný jen pro zadaný alias nebo vzor hostitele.',
              explanation:
                'Umožňuje administrátorům připojovat se krátkým příkazem ssh <alias> bez opakovaného vypisování portu, uživatele a cesty ke klíči.',
              category: 'Profil připojení',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-hostname',
              name: 'HostName',
              syntax: 'HostName <fqdn_nebo_ip>',
              recommendedValue: '{{remoteHost}}',
              summary:
                'Skutečný cílový název DNS nebo IP adresa serveru pro alias v bloku Host.',
              explanation:
                'Odděluje krátký alias zadávaný v terminálu od produkčního FQDN serveru.',
              category: 'Profil připojení',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-port',
              name: 'Port',
              syntax: 'Port <cislo_portu>',
              defaultValue: '22',
              recommendedValue: '{{clientPort}}',
              summary: 'Cílový TCP port vzdáleného SSH démona.',
              explanation:
                'Eliminuje nutnost zadávat parametr -p u serverů provozovaných na nestandardním portu.',
              category: 'Profil připojení',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-user',
              name: 'User',
              syntax: 'User <uzivatelske_jmeno>',
              recommendedValue: '{{remoteUser}}',
              summary: 'Výchozí vzdálený účet použitý při připojení.',
              explanation:
                'Pokud se lokální přihlašovací jméno administrátora liší od účtu na serveru, nemusí jej pokaždé uvádět před znakem @.',
              category: 'Profil připojení',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-identity-file',
              name: 'IdentityFile',
              syntax: 'IdentityFile ~/.ssh/<soubor_klice>',
              defaultValue: '~/.ssh/id_ed25519, ~/.ssh/id_ecdsa, ~/.ssh/id_rsa',
              recommendedValue: '~/.ssh/id_ed25519',
              summary:
                'Určuje privátní klíč klienta (Ed25519 je standardem, v režimu FIPS však zakázán!).',
              explanation:
                'Klíče Ed25519 generujte pomocí ssh-keygen -t ed25519 -a 100 (100 kol KDF proti offline hádání hesla klíče). Důležitá výjimka: na systémech se zapnutým režimem FIPS jsou klíče Ed25519 odmítnuty systémovou crypto-politikou — v režimu FIPS použijte ECDSA P-384 (-t ecdsa -b 384) nebo RSA 3072+ (-t rsa -b 3072).',
              category: 'Klíče a FIPS',
              securityImpact: 'critical',
              selinuxNote:
                'Adresář ~/.ssh musí mít oprávnění 0700 a privátní klíč 0600 se SELinux kontextem ssh_home_t.',
              el10Note:
                'OpenSSH 9.9 v AlmaLinuxu 10 navíc úplně odebírá podporu zastaralých klíčů DSA (ssh-dss) a neumožňuje povolit SHA-1 modul.',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-identities-only',
              name: 'IdentitiesOnly',
              syntax: 'IdentitiesOnly yes | no',
              defaultValue: 'no',
              recommendedValue: 'yes',
              summary:
                'Zabrání ssh-agentovi posílat na server všechny načtené klíče a použije jen klíč z IdentityFile.',
              explanation:
                'Klíčová ochrana proti překročení limitu MaxAuthTries na serveru — bez této volby může klient vyzkoušet pět jiných klíčů z agenta dříve, než dojde řada na správný klíč, a server spojení přeruší.',
              category: 'Klíče a FIPS',
              securityImpact: 'warning',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-alive-interval',
              name: 'ServerAliveInterval',
              syntax: 'ServerAliveInterval <sekundy>',
              defaultValue: '0',
              recommendedValue: '60',
              summary:
                'Odesílá klientský keep-alive paket každých 60 s při nečinnosti spojení.',
              explanation:
                'Udržuje relaci přes stavové firewally a umožňuje klientovi rychle detekovat výpadek vzdáleného serveru.',
              category: 'Spolehlivost relace',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-alive-count-max',
              name: 'ServerAliveCountMax',
              syntax: 'ServerAliveCountMax <pocet>',
              defaultValue: '3',
              recommendedValue: '3',
              summary:
                'Počet neúspěšných keep-alive kontrol, po kterých klient sám ukončí zamrzlou relaci.',
              explanation:
                'Při intervalu 60 s a počtu 3 se ztracené spojení čistě zavře do 3 minut místo nekonečného visení terminálu.',
              category: 'Spolehlivost relace',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-strict-hostkey',
              name: 'StrictHostKeyChecking',
              syntax: 'StrictHostKeyChecking ask | yes | no | accept-new',
              defaultValue: 'ask',
              recommendedValue: 'ask',
              summary:
                'Chrání před útokem typu MitM dotazem na nový otisk hostitele a blokováním změněného klíče.',
              explanation:
                'Hodnota ask uloží nový klíč po ručním potvrzení uživatele a striktně odmítne spojení, pokud se uložený hostitelský klíč v ~/.ssh/known_hosts neočekávaně změní.',
              category: 'Autentizace serveru',
              securityImpact: 'warning',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-hash-known-hosts',
              name: 'HashKnownHosts',
              syntax: 'HashKnownHosts yes | no',
              defaultValue: 'no',
              recommendedValue: 'yes',
              summary:
                'Ukládá názvy a IP adresy serverů v ~/.ssh/known_hosts ve formě HMAC-SHA1 hašů.',
              explanation:
                'Pokud útočník získá obsah souboru ~/.ssh/known_hosts na pracovní stanici, nezjistí z něj seznam interních IP adres a názvů spravovaných serverů.',
              category: 'Soukromí klienta',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
          ],
        },
        {
          id: 'ssh-client-redhat',
          title: '/etc/ssh/ssh_config.d/50-redhat.conf (výchozí profil klienta)',
          description:
            'Výchozí distribuční soubor balíčku openssh-clients na AlmaLinuxu 9 a 10: všechny direktivy včetně napojení crypto-policies jsou uvnitř bloku Match final all, aby mělo přednost uživatelské nastavení v ~/.ssh/config.',
          filePath: '/etc/ssh/ssh_config.d/50-redhat.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Výchozí klientský drop-in balíčku openssh-clients na AlmaLinuxu 9 / 10',
              kind: 'comment',
            },
            {
              code: '# Volby v "Match final all" se vyhodnocují až nakonec, aby je ~/.ssh/config mohl přepsat',
              kind: 'comment',
            },
            {
              code: 'Match final all',
              kind: 'section',
              paramId: 'client-match-final',
              badge: 'security',
            },
            {
              code: '    Include /etc/crypto-policies/back-ends/openssh.config',
              kind: 'directive',
              paramId: 'client-crypto-include',
              badge: 'el10',
            },
            {
              code: '    GSSAPIAuthentication yes',
              kind: 'directive',
              paramId: 'client-gssapi',
            },
            {
              code: '    ForwardX11Trusted yes',
              kind: 'directive',
              paramId: 'client-x11-trusted',
              badge: 'critical',
            },
            { code: '', kind: 'blank' },
            {
              code: '# Pozn.: Na rozdíl od staršího EL8 AlmaLinux 9/10 v 50-redhat.conf nenastavuje',
              kind: 'comment',
            },
            {
              code: '# SendEnv ani serverové AcceptEnv — pro přenos locale je doplňte na obou stranách.',
              kind: 'comment',
            },
          ],
          parameters: [
            {
              id: 'client-match-final',
              name: 'Match final all',
              syntax: 'Match final all',
              recommendedValue: 'final all',
              summary:
                'Vyhodnocuje všechny následující výchozí volby (Include crypto-policies, GSSAPI, X11) až po zpracování aliasů a uživatelského ~/.ssh/config.',
              explanation:
                'Klíčové slovo final způsobí druhý průchod konfigurací po vyhodnocení všech aliasů a kanonizace jmen (HostName). Protože je celý obsah 50-redhat.conf uvnitř bloku Match final all, aplikuje se až jako poslední a pravidlo first-match-wins respektuje dřívější hodnoty z ~/.ssh/config.',
              category: 'Pořadí načítání',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-crypto-include',
              name: 'Include (openssh.config)',
              syntax: 'Include /etc/crypto-policies/back-ends/openssh.config',
              defaultValue: 'zahrnuto uvnitř Match final all v 50-redhat.conf',
              recommendedValue: '/etc/crypto-policies/back-ends/openssh.config',
              summary:
                'Vynucuje pro SSH odchozí relace šifry, MAC a KEX podle systémové crypto-politiky, pokud je uživatel nepřepíše v ~/.ssh/config.',
              explanation:
                'V reálném souboru 50-redhat.conf na AlmaLinuxu 9 i 10 je tato direktiva odsazena přímo uvnitř bloku Match final all. Díky tomu se systémová crypto-politika (řízená příkazem update-crypto-policies) vyhodnotí až na závěr, takže případné explicitní volby uživatele v ~/.ssh/config mají podle pravidla first-match-wins přednost.',
              category: 'Kryptografie',
              securityImpact: 'warning',
              el10Note:
                'Na AlmaLinuxu 10 obsahuje /etc/crypto-policies/back-ends/openssh.config automaticky post-kvantový algoritmus mlkem768x25519-sha256 jako preferovaný KEX.',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-gssapi',
              name: 'GSSAPIAuthentication',
              syntax: 'GSSAPIAuthentication yes | no',
              defaultValue: 'yes (v 50-redhat.conf)',
              recommendedValue: 'yes',
              summary:
                'Povoluje jednotné přihlašování pomocí Kerberos lístků (FreeIPA / Active Directory).',
              explanation:
                'V prostředích bez Kerberosu může GSSAPI způsobovat několikasekundové zdržení při navazování spojení — v takovém případě jej lze v ~/.ssh/config vypnout nastavením GSSAPIAuthentication no.',
              category: 'Autentizace',
              securityImpact: 'info',
              manRef: 'ssh_config(5)',
            },
            {
              id: 'client-x11-trusted',
              name: 'ForwardX11Trusted',
              syntax: 'ForwardX11Trusted yes | no',
              defaultValue: 'yes (v 50-redhat.conf)',
              recommendedValue: 'no',
              summary:
                'Při ručním použití ssh -X dává vzdáleným X11 klientům neomezený přístup k lokálnímu X serveru.',
              explanation:
                'Výchozí distribuční profil povoluje trusted režim z důvodu kompatibility starších GUI aplikací při spuštění s parametrem -X/-Y. Na nedůvěryhodných serverech X11 forwarding nepoužívejte, případně v ~/.ssh/config explicitně nastavte ForwardX11 no a ForwardX11Trusted no.',
              category: 'Bezpečnost klienta',
              securityImpact: 'critical',
              manRef: 'ssh_config(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['openssh-clients', 'openssh'],
          packagesEl10: ['openssh-clients', 'openssh'],
          commands: [
            {
              label: 'Instalace klienta OpenSSH (EL9 i EL10)',
              command: 'dnf install -y openssh-clients',
              elVersion: 'both',
              note: 'Dodává příkazy ssh, scp, sftp, ssh-keygen a ssh-copy-id.',
            },
          ],
          notes:
            'Klientské nástroje OpenSSH jsou součástí běžných instalací AlmaLinuxu 9 i 10 a respektují společnou systémovou crypto-politiku.',
        },
        etcFiles: [
          {
            path: '/etc/ssh/ssh_config',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose: 'Globální systémová konfigurace odchozího SSH klienta',
          },
          {
            path: '/etc/ssh/ssh_config.d/50-redhat.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:etc_t:s0',
            purpose:
              'Distribuční profil klienta (Match final all s crypto-policies, GSSAPI a X11; na EL9/10 bez výchozího SendEnv)',
          },
          {
            path: '~/.ssh/config',
            owner: 'uživatel',
            mode: '0600',
            selinuxContext: 'unconfined_u:object_r:ssh_home_t:s0',
            purpose:
              'Osobní klientská konfigurace uživatele (vyšší priorita než /etc/ssh/ssh_config)',
          },
          {
            path: '~/.ssh/id_ed25519',
            owner: 'uživatel',
            mode: '0600',
            selinuxContext: 'unconfined_u:object_r:ssh_home_t:s0',
            purpose: 'Privátní klíč uživatele (v režimu FIPS nutno použít ECDSA/RSA)',
          },
          {
            path: '~/.ssh/known_hosts',
            owner: 'uživatel',
            mode: '0644',
            selinuxContext: 'unconfined_u:object_r:ssh_home_t:s0',
            purpose: 'Databáze ověřených veřejných klíčů vzdálených serverů',
          },
        ],
        syntaxValidation: [
          {
            label:
              'Výpis výsledných efektivních voleb klienta pro vybraný alias (bez připojení)',
            command:
              "ssh -G {{hostAlias}} | grep -E '^(hostname|port|user|identityfile|identitiesonly|serveraliveinterval|forwardx11trusted|gssapiauthentication)'",
            severity: 'verify',
          },
          {
            label:
              'Test čistě systémového /etc/ssh/ssh_config bez uživatelského ~/.ssh/config',
            command: 'ssh -F /etc/ssh/ssh_config -G {{remoteHost}} | head -n 25',
            severity: 'normal',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '~/.ssh(/.*)?',
              type: 'ssh_home_t',
              description:
                'Uživatelský adresář klíčů a konfigurace (~/.ssh/config, id_ed25519, known_hosts)',
            },
            {
              path: '/etc/ssh/ssh_config(.d/.*)?',
              type: 'etc_t',
              description: 'Globální konfigurace SSH klienta v /etc/ssh/',
            },
          ],
          booleans: [
            {
              name: 'ssh_keysign',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Povoluje pomocný program ssh-keysign pro host-based autentizaci (pro běžné uživatelské klíče nechte vypnuto).',
            },
          ],
          ports: [],
          commands: [
            {
              label:
                'Oprava oprávnění a SELinux kontextu ssh_home_t pro klientské klíče',
              command:
                'chmod 700 ~/.ssh && chmod 600 ~/.ssh/config ~/.ssh/id_ed25519 && restorecon -Rv ~/.ssh',
              severity: 'warning',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola štítků ~/.ssh a případných SELinux zamítnutí',
              command:
                'ls -laZ ~/.ssh && ausearch -m AVC,USER_AVC -ts recent | grep ssh',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Klient ssh (/etc/ssh/ssh_config) navazuje pouze odchozí TCP spojení na vzdálený SSH server a nevyžaduje otevírání žádných příchozích portů ve firewalld na klientském stroji.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label:
              'Vygenerování moderního klíče Ed25519 se 100 koly KDF (nepoužívejte v režimu FIPS)',
            command:
              'ssh-keygen -t ed25519 -a 100 -C "{{remoteUser}}@{{remoteHost}}"',
            severity: 'warning',
            note: 'Na systémech se zapnutým režimem FIPS jsou klíče Ed25519 zakázány — použijte alternativní příkaz ECDSA nebo RSA níže.',
          },
          {
            label:
              'Alternativa kompatibilní s FIPS režimem (ECDSA P-384 nebo RSA 3072+)',
            command:
              'ssh-keygen -t ecdsa -b 384 -a 100 -C "{{remoteUser}}@{{remoteHost}}-fips"',
          },
          {
            label: 'Bezpečné nahrání veřejného klíče na cílový server',
            command:
              'ssh-copy-id -i ~/.ssh/id_ed25519.pub -p {{clientPort}} {{remoteUser}}@{{remoteHost}}',
          },
          {
            label:
              'Detailní ladění vyjednávání algoritmů, klíčů a připojení k aliasu',
            command: 'ssh -vvv -p {{clientPort}} {{hostAlias}}',
            severity: 'verify',
          },
          {
            label:
              'Kontrola klientských šifer a PQ KEX generovaných z crypto-policies',
            command: 'cat /etc/crypto-policies/back-ends/openssh.config',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title:
            'Výchozí post-kvantový KEX mlkem768x25519-sha256 v klientském profilu DEFAULT',
          el9Behavior:
            'OpenSSH klient na EL9.0–9.7 používá klasické křivky (curve25519-sha256); od EL9.8+ lze PQ zapnout volitelně profilem DEFAULT:PQ.',
          el10Behavior:
            'Klientský profil v AlmaLinuxu 10 upřednostňuje hybridní post-kvantovou výměnu klíčů mlkem768x25519-sha256 přímo ve výchozí politice DEFAULT.',
          impact: 'enhancement',
        },
        {
          title:
            'Odstranění DSA (ssh-dss) v OpenSSH 9.9 a zákaz Ed25519 v režimu FIPS',
          el9Behavior:
            'Starší EL9.0–9.7 ještě obsahovalo kompilovanou (byť vypnutou) podporu DSA; Ed25519 zůstává zakázán při zapnutém FIPS.',
          el10Behavior:
            'OpenSSH 9.9 v EL10 podporu algoritmu DSA (ssh-dss) zcela odebírá. Současně nadále platí, že při aktivním režimu FIPS nelze použít klíče Ed25519 (použijte ECDSA P-384 nebo RSA >= 3072).',
          impact: 'breaking',
          actionHint:
            'Nahraďte případné historické klíče ~/.ssh/id_dsa za Ed25519 (standardní režim) nebo ECDSA P-384 (FIPS).',
        },
        {
          title: 'Odebrání modulu SHA1.pmod v AlmaLinuxu 10',
          el9Behavior:
            'Na EL9 bylo možné nouzově povolit starší servery vyžadující ssh-rsa (SHA-1) příkazem update-crypto-policies --set DEFAULT:SHA1.',
          el10Behavior:
            'Modul SHA1.pmod je v EL10 zcela odstraněn — příkaz DEFAULT:SHA1 selže s chybou neexistujícího podmodulu.',
          impact: 'security',
          actionHint:
            'Aktualizujte OpenSSH na cílových zařízeních, aby tato zařízení podporovala rsa-sha2-256/512 nebo ECDSA/Ed25519.',
        },
      ],
      officialLinks: [
        {
          title: 'OpenSSH — oficiální manuály',
          url: 'https://www.openssh.org/manual.html',
          source: 'Upstream Docs',
        },
        {
          title: 'Manuálová stránka ssh_config(5)',
          url: 'https://man.openbsd.org/ssh_config',
          source: 'Man Page',
        },
        {
          title: 'Manuálová stránka ssh-keygen(1)',
          url: 'https://man.openbsd.org/ssh-keygen',
          source: 'Man Page',
        },
        {
          title: 'AlmaLinux 10.0 Release Notes',
          url: 'https://wiki.almalinux.org/release-notes/10.0.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title:
            'RHEL 9: Systémové kryptografické politiky (Security Hardening)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/security_hardening/using-the-system-wide-cryptographic-policies_security-hardening',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Používání zabezpečené komunikace s OpenSSH',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-using_secure_communications_between_two_systems_with_openssh',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'RHEL 10: Konfigurace autentizace OpenSSH',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-configure_openssh_authentication',
          source: 'RHEL 10 Docs',
        },
      ],
    },
  ],
};
