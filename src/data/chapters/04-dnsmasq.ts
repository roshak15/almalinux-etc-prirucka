import type { Chapter } from '../../types/content';

export const dnsmasqChapter: Chapter = {
  id: 'ch-04',
  number: 4,
  slug: 'dnsmasq',
  category: 'services',
  title: 'dnsmasq (DNS & DHCP)',
  subtitle:
    'Lokální DNS forwarder, záznamy A/CNAME/PTR, DHCPv4 server a přechod na Kea v EL10',
  summary:
    'Konfigurace lehké služby dnsmasq v /etc/dnsmasq.conf a /etc/dnsmasq.d/lan.conf včetně pasti conf-dir na záložní soubory .bak, publikování záznamů z /etc/hosts, DHCPv4 poolů a rezervací MAC na IP, diagnostiky portů 53 a 67 i rozdílů v AlmaLinuxu 10 (local-service=host a Kea 3.0.3 místo ISC dhcp-server).',
  keyPaths: [
    '/etc/dnsmasq.conf',
    '/etc/dnsmasq.d/lan.conf',
    '/etc/dnsmasq.d/20-dhcp-hosts.conf',
    '/etc/hosts',
    '/var/lib/dnsmasq/dnsmasq.leases',
  ],
  defaultPorts: ['53/udp', '53/tcp', '67/udp'],
  subtopics: [
    {
      id: 'dns-forwarder',
      title: 'DNS forwarder a lokální doména',
      description:
        'Konfigurace dnsmasq jako lokálního DNS forwarderu a autoritativního DNS serveru pro interní LAN zónu pomocí /etc/dnsmasq.conf, /etc/dnsmasq.d/lan.conf a /etc/hosts.',
      variables: [
        {
          key: 'domain',
          label: 'Lokální doména LAN',
          defaultValue: 'lan.example.cz',
          kind: 'domain',
          placeholder: 'lan.example.cz',
          hint: 'Interní doména bez úvodní či koncové tečky (např. lan.example.cz)',
        },
        {
          key: 'iface',
          label: 'Síťové rozhraní LAN',
          defaultValue: 'enp1s0',
          kind: 'identifier',
          placeholder: 'enp1s0',
          hint: 'Název síťového rozhraní bez teček a lomítek (např. enp1s0, eth0)',
        },
        {
          key: 'serverIp',
          label: 'IP adresa DNS serveru',
          defaultValue: '192.168.10.10',
          kind: 'ip',
          placeholder: '192.168.10.10',
          hint: 'Lokální IPv4/IPv6 adresa, na které dnsmasq naslouchá',
        },
        {
          key: 'upstreamDns',
          label: 'Upstream DNS resolver',
          defaultValue: '1.1.1.1',
          kind: 'ip',
          placeholder: '1.1.1.1',
          hint: 'Nadřazený DNS server pro dotazy mimo lokální doménu',
        },
        {
          key: 'appIp',
          label: 'IP adresa cílové aplikace',
          defaultValue: '192.168.10.20',
          kind: 'ip',
          placeholder: '192.168.10.20',
          hint: 'IP adresa interního hostitele pro záznamy A, CNAME a PTR',
        },
      ],
      scenarios: [
        {
          id: 'dnsmasq-main',
          title: '/etc/dnsmasq.conf (hlavní profil)',
          description:
            'Hlavní konfigurační soubor v AlmaLinuxu řídící bezpečnostní filtry, upstream DNS forwarder, rozhraní poslechu (EL9 vs EL10) a načítání drop-in souborů z /etc/dnsmasq.d/.',
          filePath: '/etc/dnsmasq.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'dnsmasq_etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Ochrana před únikem nekvalifikovaných a privátních dotazů do internetu',
              kind: 'comment',
            },
            {
              code: 'domain-needed',
              kind: 'directive',
              paramId: 'domain-needed',
              badge: 'security',
            },
            {
              code: 'bogus-priv',
              kind: 'directive',
              paramId: 'bogus-priv',
              badge: 'security',
            },
            {
              code: 'no-resolv',
              kind: 'directive',
              paramId: 'no-resolv',
            },
            {
              code: 'server={{upstreamDns}}',
              kind: 'directive',
              paramId: 'server',
            },
            { code: '', kind: 'blank' },
            {
              code: '# Rozhraní poslechu — EL9: interface=lo + bind-interfaces | EL10: local-service=host',
              kind: 'comment',
            },
            {
              code: 'interface=lo',
              kind: 'directive',
              paramId: 'interface-lo',
              badge: 'el10',
            },
            {
              code: 'interface={{iface}}',
              kind: 'directive',
              paramId: 'interface-lan',
            },
            {
              code: 'bind-interfaces',
              kind: 'directive',
              paramId: 'bind-interfaces',
              badge: 'el10',
            },
            { code: '', kind: 'blank' },
            {
              code: '# POZOR: ignoruje jen .rpmnew, .rpmsave, .rpmorig — záložní .bak soubory SE NAČTOU!',
              kind: 'comment',
            },
            {
              code: 'conf-dir=/etc/dnsmasq.d,.rpmnew,.rpmsave,.rpmorig',
              kind: 'directive',
              paramId: 'conf-dir',
              badge: 'critical',
            },
          ],
          parameters: [
            {
              id: 'domain-needed',
              name: 'domain-needed',
              syntax: 'domain-needed',
              defaultValue: 'zakomentováno',
              recommendedValue: 'domain-needed',
              summary:
                'Nepřeposílá jednoduchá jména bez tečky (např. server01) na nadřazené veřejné DNS servery.',
              explanation:
                'Pokud klient pošle dotaz na nekvalifikované jméno bez doménové části a záznam neexistuje v /etc/hosts ani v DHCP pronájmech, dnsmasq vrátí rovnou NXDOMAIN. Zabraňuje tím úniku interních názvů počítačů do internetu a zrychluje odpověď.',
              category: 'Bezpečnost DNS',
              securityImpact: 'warning',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'bogus-priv',
              name: 'bogus-priv',
              syntax: 'bogus-priv',
              defaultValue: 'zakomentováno',
              recommendedValue: 'bogus-priv',
              summary:
                'Blokuje přeposílání reverzních PTR dotazů pro privátní adresní rozsahy RFC 1918 do veřejného internetu.',
              explanation:
                'Reverzní dotazy (in-addr.arpa) na adresy z rozsahů 10.0.0.0/8, 172.16.0.0/12 a 192.168.0.0/16 bez lokálního záznamu končí okamžitým NXDOMAIN. Chrání interní topologii před zbytečným dotazováním kořenových DNS serverů.',
              category: 'Bezpečnost DNS',
              securityImpact: 'warning',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'no-resolv',
              name: 'no-resolv',
              syntax: 'no-resolv',
              defaultValue: 'zakomentováno (čte /etc/resolv.conf)',
              recommendedValue: 'no-resolv',
              summary:
                'Zabrání čtení souboru /etc/resolv.conf a vynutí použití pouze explicitně uvedených direktiv server=.',
              explanation:
                'Když samotný hostitel používá v /etc/resolv.conf adresu 127.0.0.1, aby dotazy šly přes dnsmasq, vznikla by bez direktivy no-resolv nekonečná smyčka nebo nechtěné přeposílání podle dočasného DNS z DHCP klienta.',
              category: 'DNS forwarder',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'server',
              name: 'server',
              syntax: 'server=[/domena/]ip_adresa[#port]',
              defaultValue: 'nenastaveno (bere z /etc/resolv.conf)',
              recommendedValue: '{{upstreamDns}}',
              summary:
                'Určuje nadřazený rekurzivní DNS server pro externí dotazy, případně i podmíněné přesměrování podle domény.',
              explanation:
                'Bez prefixu domény nastavuje výchozí upstream resolver. Pro split-horizon DNS v podnikové síti lze přidat například server=/corp.internal/10.0.0.53, čímž se dotazy jen pro danou doménu směrují na konkrétní interní DNS.',
              category: 'DNS forwarder',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'interface-lo',
              name: 'interface=lo',
              syntax: 'interface=<nazev_rozhrani>',
              defaultValue: 'interface=lo (EL9) / local-service=host (EL10)',
              recommendedValue: 'lo',
              summary:
                'Ponechává naslouchání na zpětné smyčce loopback (127.0.0.1 / ::1) pro lokální procesy serveru.',
              explanation:
                'Jakmile uvedete alespoň jednu direktivu interface= pro síťovou kartu LAN, dnsmasq přestane automaticky naslouchat na ostatních rozhraních včetně lo. Pro zachování funkčního lokálního DNS na samotném serveru proto vždy uveďte interface=lo.',
              category: 'Síť a rozhraní',
              securityImpact: 'info',
              el10Note:
                'AlmaLinux 9 zapíná ve výchozím /etc/dnsmasq.conf kombinaci interface=lo a bind-interfaces. AlmaLinux 10 ji nahrazuje direktivou local-service=host, která však podle manuálu dnsmasq(8) přestane platit v okamžiku, kdy doplníte jakékoli interface= nebo listen-address=.',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'interface-lan',
              name: 'interface (LAN)',
              syntax: 'interface=<nazev_rozhrani>',
              defaultValue: 'nenastaveno',
              recommendedValue: '{{iface}}',
              summary:
                'Povoluje příjem DNS (a případně DHCP) požadavků z konkrétního síťového rozhraní LAN.',
              explanation:
                'Omezuje naslouchání služby pouze na vnitřní rozhraní, takže na případném WAN rozhraní server nevystavuje otevřený DNS resolver ani DHCP démon.',
              category: 'Síť a rozhraní',
              securityImpact: 'warning',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'bind-interfaces',
              name: 'bind-interfaces',
              syntax: 'bind-interfaces',
              defaultValue: 'aktivní v EL9 / vypnuto za local-service=host v EL10',
              recommendedValue: 'bind-interfaces',
              summary:
                'Váže sokety striktně na IP adresy vyjmenovaných rozhraní místo obecného 0.0.0.0:53.',
              explanation:
                'Výchozí chování bez bind-interfaces otevírá wildcard soket 0.0.0.0:53 a pakety filtruje aplikačně. S bind-interfaces může na stejném stroji souběžně běžet např. libvirtd na virbr0 (192.168.122.1:53) bez kolize adresy portu 53.',
              category: 'Síť a rozhraní',
              securityImpact: 'info',
              el10Note:
                'V EL10 výchozí /etc/dnsmasq.conf používá local-service=host místo bind-interfaces. Při přidání vlastního LAN rozhraní nebo souběhu s libvirt doplňte bind-interfaces explicitně.',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'conf-dir',
              name: 'conf-dir',
              syntax: 'conf-dir=<adresar>[,<pripona_k_vynechani>...]',
              defaultValue: 'conf-dir=/etc/dnsmasq.d,.rpmnew,.rpmsave,.rpmorig',
              recommendedValue: '/etc/dnsmasq.d,.rpmnew,.rpmsave,.rpmorig',
              summary:
                'Načítá všechny soubory v /etc/dnsmasq.d/ kromě výslovně vyjmenovaných přípon — záložní soubory .bak SE NAČTOU!',
              explanation:
                'Častá produkční chyba v AlmaLinuxu: správce před úpravou zkopíruje lan.conf na lan.conf.bak přímo v /etc/dnsmasq.d/. Výchozí seznam výjimek ignoruje pouze .rpmnew, .rpmsave a .rpmorig, takže dnsmasq načte i .bak a buď selže na duplicitní volbě, nebo potichu aplikuje staré hodnoty. Zálohy vždy ukládejte mimo /etc/dnsmasq.d/.',
              category: 'Struktura /etc',
              securityImpact: 'critical',
              selinuxNote:
                'Všechny drop-in soubory v /etc/dnsmasq.d/ musí nést kontext dnsmasq_etc_t (ověřte pomocí restorecon -Rv /etc/dnsmasq.d).',
              manRef: 'dnsmasq(8)',
            },
          ],
        },
        {
          id: 'dnsmasq-lan-dns',
          title: '/etc/dnsmasq.d/lan.conf (DNS záznamy)',
          description:
            'Drop-in konfigurace pro lokální doménu, přímé záznamy A (address=), aliasy CNAME, reverzní záznamy PTR, explicitní IP poslechu a velikost DNS cache.',
          filePath: '/etc/dnsmasq.d/lan.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'dnsmasq_etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Autoritativní obsluha interní domény bez dotazování upstreamu',
              kind: 'comment',
            },
            {
              code: 'local=/{{domain}}/',
              kind: 'directive',
              paramId: 'local',
            },
            {
              code: 'domain={{domain}}',
              kind: 'directive',
              paramId: 'domain',
            },
            {
              code: 'expand-hosts',
              kind: 'directive',
              paramId: 'expand-hosts',
            },
            {
              code: 'listen-address={{serverIp}}',
              kind: 'directive',
              paramId: 'listen-address',
              badge: 'el10',
            },
            { code: '', kind: 'blank' },
            {
              code: '# Vlastní záznamy A, CNAME a PTR přímo v dnsmasq',
              kind: 'comment',
            },
            {
              code: 'address=/app.{{domain}}/{{appIp}}',
              kind: 'directive',
              paramId: 'address',
            },
            {
              code: 'cname=portal.{{domain}},app.{{domain}}',
              kind: 'directive',
              paramId: 'cname',
            },
            {
              code: 'ptr-record=20.10.168.192.in-addr.arpa,app.{{domain}}',
              kind: 'directive',
              paramId: 'ptr-record',
            },
            {
              code: 'cache-size=1000',
              kind: 'directive',
              paramId: 'cache-size',
            },
          ],
          parameters: [
            {
              id: 'local',
              name: 'local',
              syntax: 'local=/domena/',
              recommendedValue: '/{{domain}}/',
              summary:
                'Označuje doménu jako čistě lokální; neexistující záznamy se nikdy nepředávají na nadřazený DNS server.',
              explanation:
                'Dotazy do lokální domény vyřizuje dnsmasq výhradně z /etc/hosts, aktivních DHCP pronájmů a direktiv address=/cname=. Pokud jméno neexistuje, klient dostane okamžitě NXDOMAIN místo úniku dotazu do internetu.',
              category: 'Lokální zóna',
              securityImpact: 'warning',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'domain',
              name: 'domain',
              syntax: 'domain=<domena>[,<rozsah_ip>]',
              recommendedValue: '{{domain}}',
              summary:
                'Nastavuje výchozí doménovou příponu pro expand-hosts i pro DHCP klienty.',
              explanation:
                'Sjednocuje interní DNS doménu mezi statickými záznamy v /etc/hosts a dynamickými jmény registrovanými DHCP serverem.',
              category: 'Lokální zóna',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'expand-hosts',
              name: 'expand-hosts',
              syntax: 'expand-hosts',
              defaultValue: 'vypnuto',
              recommendedValue: 'expand-hosts',
              summary:
                'Automaticky doplňuje doménu z direktivy domain= za krátké názvy hostitelů v /etc/hosts.',
              explanation:
                'Pokud v /etc/hosts uvedete řádek s krátkým aliasem app, klienti mohou po zapnutí expand-hosts překládat jak krátké jméno app, tak plné FQDN app.lan.example.cz bez duplikace řádků.',
              category: 'Lokální zóna',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'listen-address',
              name: 'listen-address',
              syntax: 'listen-address=<ip_adresa>',
              recommendedValue: '{{serverIp}}',
              summary:
                'Váže DNS (a DHCP) poslech explicitně na zadanou IP adresu serveru.',
              explanation:
                'Vhodné zejména tehdy, má-li jedno síťové rozhraní více IP adres (aliasy nebo VIP) a dnsmasq smí odpovídat pouze na jedné z nich. V kombinaci s interface= se seznamy adres sčítají.',
              category: 'Síť a rozhraní',
              securityImpact: 'info',
              el10Note:
                'Podle manuálu dnsmasq(8) samotná přítomnost listen-address= vypíná výchozí EL10 chování local-service=host — nezapomeňte mít v /etc/dnsmasq.conf ponechané také interface=lo (nebo listen-address=127.0.0.1), pokud se má překládat i lokálně na serveru.',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'address',
              name: 'address',
              syntax: 'address=/domena/ip_adresa',
              recommendedValue: '/app.{{domain}}/{{appIp}}',
              summary:
                'Vrací pevnou IPv4 nebo IPv6 adresu (A/AAAA záznam) pro zadané jméno i všechny jeho subdomény.',
              explanation:
                'Na rozdíl od /etc/hosts se direktiva address= chová jako zástupný wildcard záznam: zadaný zápis vrátí stejnou IP také pro poddomény (např. api.app.lan.example.cz), což je ideální pro reverzní proxy či testovací klastry.',
              category: 'Záznamy A/CNAME/PTR',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'cname',
              name: 'cname',
              syntax: 'cname=<alias>,<cil>[,<TTL>]',
              recommendedValue: 'portal.{{domain}},app.{{domain}}',
              summary:
                'Vytváří CNAME alias odkazující na kanonický název známý v rámci dnsmasq.',
              explanation:
                'Cílové jméno musí být pro dnsmasq řešitelné lokálně (přes /etc/hosts, DHCP pronájmy, host-record= nebo konfiguraci dnsmasq). Pokud cíl chybí, dnsmasq CNAME záznam nevrátí.',
              category: 'Záznamy A/CNAME/PTR',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'ptr-record',
              name: 'ptr-record',
              syntax: 'ptr-record=<reverzni_jmeno.in-addr.arpa>,<cil>',
              recommendedValue: '20.10.168.192.in-addr.arpa,app.{{domain}}',
              summary:
                'Definuje reverzní PTR záznam pro zpětný překlad IPv4/IPv6 adresy na FQDN.',
              explanation:
                'Oktety IPv4 adresy se zapisují v opačném pořadí před příponu .in-addr.arpa (pro 192.168.10.20 tedy 20.10.168.192.in-addr.arpa). Pro záznamy z /etc/hosts nebo DHCP pronájmů generuje dnsmasq PTR automaticky, ptr-record= se používá pro vlastní záznamy z address=.',
              category: 'Záznamy A/CNAME/PTR',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'cache-size',
              name: 'cache-size',
              syntax: 'cache-size=<pocet_zaznamu>',
              defaultValue: '150',
              recommendedValue: '1000',
              summary:
                'Nastavuje počet DNS záznamů uchovávaných v operační paměti služby.',
              explanation:
                'Zvýšení z výchozích 150 na 1000 výrazně snižuje latenci opakovaných externích dotazů v menších a středních sítích při minimální spotřebě RAM. Hodnota 0 cachování zcela vypíná.',
              category: 'Výkon DNS',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
          ],
        },
        {
          id: 'etc-hosts-dnsmasq',
          title: '/etc/hosts (statické záznamy pro LAN)',
          description:
            'Dnsmasq při startu i na signál SIGHUP automaticky čte /etc/hosts a v kombinaci s expand-hosts publikuje krátká jména i plné FQDN záznamy do celé sítě.',
          filePath: '/etc/hosts',
          owner: 'root',
          mode: '0644',
          selinuxType: 'net_conf_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Lokální loopback záznamy systému (nemazat)',
              kind: 'comment',
            },
            {
              code: '127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4',
              kind: 'directive',
              paramId: 'hosts-v4',
              badge: 'critical',
            },
            {
              code: '::1         localhost localhost.localdomain localhost6 localhost6.localdomain6',
              kind: 'directive',
              paramId: 'hosts-v6',
            },
            { code: '', kind: 'blank' },
            {
              code: '# Záznamy publikované přes dnsmasq (s expand-hosts vznikne i FQDN)',
              kind: 'comment',
            },
            {
              code: '{{serverIp}}  ns1.{{domain}} ns1',
              kind: 'directive',
              paramId: 'hosts-server',
            },
            {
              code: '{{appIp}}  app.{{domain}} app',
              kind: 'directive',
              paramId: 'hosts-app',
            },
          ],
          parameters: [
            {
              id: 'hosts-v4',
              name: '127.0.0.1 localhost',
              syntax: '127.0.0.1   localhost [aliasy...]',
              defaultValue: '127.0.0.1   localhost localhost.localdomain ...',
              recommendedValue:
                '127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4',
              summary:
                'Základní IPv4 mapování loopbacku vyžadované lokálními službami AlmaLinuxu.',
              explanation:
                'Smazání výchozího řádku localhost způsobí selhání lokální komunikace řady démonů. Pozor: jméno samotného DNS serveru nepište na 127.0.0.1, jinak by klienti v síti dostávali adresu 127.0.0.1.',
              category: 'Statické záznamy',
              securityImpact: 'critical',
              manRef: 'hosts(5)',
            },
            {
              id: 'hosts-v6',
              name: '::1 localhost',
              syntax: '::1         localhost [aliasy...]',
              defaultValue: '::1         localhost localhost.localdomain ...',
              recommendedValue:
                '::1         localhost localhost.localdomain localhost6 localhost6.localdomain6',
              summary:
                'Standardní IPv6 loopback záznam pro lokální rozlišení názvu localhost.',
              explanation:
                'Zajišťuje konzistentní překlad IPv6 dotazů (AAAA) na loopback rozhraní bez posílání dotazů směrem k upstream resolveru.',
              category: 'Statické záznamy',
              securityImpact: 'info',
              manRef: 'hosts(5)',
            },
            {
              id: 'hosts-server',
              name: 'Záznam DNS serveru (ns1)',
              syntax: '<ip_adresa>  <fqdn> [<kratke_jmeno>]',
              recommendedValue: '{{serverIp}}  ns1.{{domain}} ns1',
              summary:
                'Publikuje A i automatický PTR záznam samotného DNS/DHCP serveru v LAN.',
              explanation:
                'Dnsmasq automaticky vytváří dopředný A záznam i reverzní PTR záznam pro první kanonické jméno na řádku. Krátký alias ns1 navíc díky expand-hosts zpřístupní také tvar s připojenou lokální doménou.',
              category: 'Statické záznamy',
              securityImpact: 'info',
              selinuxNote:
                'Soubor /etc/hosts musí mít kontext net_conf_t (nikoli user_tmp_t po přesunu přes mv); v případě potíží spusťte restorecon -v /etc/hosts.',
              manRef: 'hosts(5)',
            },
            {
              id: 'hosts-app',
              name: 'Záznam aplikačního uzlu (app)',
              syntax: '<ip_adresa>  <fqdn> [<kratke_jmeno>]',
              recommendedValue: '{{appIp}}  app.{{domain}} app',
              summary:
                'Mapuje IP adresu interního serveru na jeho doménové jméno a krátký alias.',
              explanation:
                'Po úpravě /etc/hosts není nutné démon restartovat — spusťte systemctl kill -s HUP dnsmasq (systemd jednotka dnsmasq.service totiž nemá definované ExecReload=, takže systemctl reload dnsmasq nefunguje). Signál SIGHUP načte změny v /etc/hosts a vyčistí a obnoví DNS cache bez restartu démona a bez výpadku služby.',
              category: 'Statické záznamy',
              securityImpact: 'info',
              manRef: 'hosts(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['dnsmasq', 'bind-utils'],
          packagesEl10: ['dnsmasq', 'bind-utils'],
          commands: [
            {
              label:
                'Instalace služby dnsmasq a nástroje dig pro ověření překladu (EL9 i EL10)',
              command: 'dnf install -y dnsmasq bind-utils',
              elVersion: 'both',
              note: 'Balíček bind-utils poskytuje příkazy dig a host pro přímé testování dotazů.',
            },
          ],
          notes:
            'AlmaLinux 9 (AppStream) dodává dnsmasq 2.85 a AlmaLinux 10 (AppStream) dodává dnsmasq 2.90. Oba systémy používají DNF 4 (4.14 v EL9 a 4.20 v EL10) bez nutnosti zapínat jakékoli moduly.',
        },
        etcFiles: [
          {
            path: '/etc/dnsmasq.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:dnsmasq_etc_t:s0',
            purpose:
              'Hlavní konfigurace s filtry (domain-needed, bogus-priv) a direktivou conf-dir',
          },
          {
            path: '/etc/dnsmasq.d/lan.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:dnsmasq_etc_t:s0',
            purpose:
              'Drop-in konfigurace lokální domény, záznamů A/CNAME/PTR a poslechové IP',
          },
          {
            path: '/etc/hosts',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:net_conf_t:s0',
            purpose:
              'Statická tabulka IP → hostname načítaná přímo službou dnsmasq',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola syntaxe /etc/dnsmasq.conf i všech drop-in souborů',
            command: 'dnsmasq --test',
            severity: 'verify',
            note: 'Očekávaný výstup je „dnsmasq: syntax check OK.“ s návratovým kódem 0.',
          },
          {
            label:
              'Kontrola obsahu /etc/dnsmasq.d/ proti pasti se záložními .bak soubory',
            command: 'ls -la /etc/dnsmasq.d/',
            severity: 'warning',
            note: 'Ověřte, že v adresáři nezůstaly žádné *.bak ani dočasné soubory — výchozí conf-dir vynechává pouze přípony .rpmnew, .rpmsave a .rpmorig.',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/dnsmasq.d(/.*)?',
              type: 'dnsmasq_etc_t',
              description:
                'Drop-in konfigurační soubory čtené démonem v doméně dnsmasq_t',
            },
            {
              path: '/var/lib/dnsmasq(/.*)?',
              type: 'dnsmasq_lease_t',
              description:
                'Stavový adresář a databáze pronájmů /var/lib/dnsmasq/dnsmasq.leases',
            },
          ],
          booleans: [
            {
              name: 'dnsmasq_use_ipset',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Povoluje dnsmasq dynamicky zapisovat vyřešené IP adresy do sad ipset/nftset při použití voleb --ipset nebo --nftset.',
            },
          ],
          ports: [
            {
              type: 'dns_port_t',
              proto: 'udp',
              port: '53',
              note: 'Standardní UDP port DNS resolveru',
            },
            {
              type: 'dns_port_t',
              proto: 'tcp',
              port: '53',
              note: 'TCP port DNS pro větší odpovědi (EDNS0 fallback / zónové dotazy)',
            },
          ],
          commands: [
            {
              label:
                'Obnovení výchozích SELinux kontextů konfigurace a stavových souborů',
              command:
                'restorecon -Rv /etc/dnsmasq.conf /etc/dnsmasq.d /var/lib/dnsmasq',
            },
            {
              label: 'Výpis dostupných SELinux booleanů pro dnsmasq',
              command: 'semanage boolean -l | grep dnsmasq',
              severity: 'verify',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola AVC zamítnutí pro doménu dnsmasq_t a kontextů',
              command:
                'ls -laZ /etc/dnsmasq.d /etc/hosts && ausearch -m AVC,USER_AVC -ts recent | grep dnsmasq',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['dns'],
          ports: ['53/udp', '53/tcp'],
          commands: [
            {
              label: 'Povolení DNS služby (53/udp a 53/tcp) ve firewalld',
              command:
                'firewall-cmd --permanent --add-service=dns && firewall-cmd --reload',
            },
            {
              label: 'Ověření aktivních služeb ve výchozí zóně firewalld',
              command: 'firewall-cmd --list-services',
              severity: 'verify',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label:
              'Kontrola kolize portu 53 před spuštěním (libvirt virbr0 / NetworkManager)',
            command: "ss -ulpn 'sport = :53' && ss -tlpn 'sport = :53'",
            severity: 'warning',
            note: 'Na AlmaLinuxu 9 a 10 je systemd-resolved ve výchozím presetu zakázán; obsazení portu 53 nejčastěji způsobuje libvirt (192.168.122.1) nebo NetworkManager s dns=dnsmasq.',
          },
          {
            label:
              'Ověření zakázaného presetu systemd-resolved a IP adresy rozhraní',
            command:
              'systemctl is-enabled systemd-resolved || true; ip -br addr show {{iface}}',
          },
          {
            label: 'Povolení a spuštění služby dnsmasq',
            command: 'systemctl enable --now dnsmasq',
          },
          {
            label: 'Ověření dopředného A a CNAME překladu přes dig',
            command:
              'dig @{{serverIp}} app.{{domain}} portal.{{domain}} +short',
            severity: 'verify',
          },
          {
            label: 'Ověření reverzního PTR překladu přes dig',
            command: 'dig @{{serverIp}} -x {{appIp}} +short',
            severity: 'verify',
          },
          {
            label: 'Kontrola provozních logů služby dnsmasq',
            command: 'journalctl -u dnsmasq -n 40 --no-pager',
          },
        ],
      },
      el10Notes: [
        {
          title:
            'Výchozí poslech v /etc/dnsmasq.conf: interface=lo + bind-interfaces vs local-service=host',
          el9Behavior:
            'Výchozí /etc/dnsmasq.conf v EL9 (dnsmasq 2.85) zapíná direktivy interface=lo a bind-interfaces.',
          el10Behavior:
            'Výchozí /etc/dnsmasq.conf v EL10 (dnsmasq 2.90) nahrazuje tyto řádky volbou local-service=host (poslouchá pouze na lo a přijímá dotazy jen z lokálního hostitele).',
          impact: 'info',
          actionHint:
            'Jakmile v /etc/dnsmasq.d/lan.conf přidáte jakékoli interface= nebo listen-address=, volba local-service=host podle manuálu dnsmasq(8) přestane platit — pro zachování lokálních dotazů doplňte i interface=lo a pro souběh s libvirt ponechte bind-interfaces.',
        },
        {
          title: 'Pořadí startu dnsmasq.service vůči nss-lookup.target',
          el9Behavior:
            'Systémová jednotka dnsmasq.service v EL9 neobsahuje vazby na nss-lookup.target.',
          el10Behavior:
            'Jednotka dnsmasq.service v EL10 přidává Wants=nss-lookup.target a Before=nss-lookup.target, aby služby závislé na DNS startovaly až po připravení dnsmasq.',
          impact: 'enhancement',
        },
        {
          title: 'systemd-resolved zakázán výchozím presetem na EL9 i EL10',
          el9Behavior:
            'Balíček almalinux-release-9 (90-default.preset) nastavuje disable systemd-resolved.service.',
          el10Behavior:
            'Balíček almalinux-release-10 (99-default-disable.preset) rovněž nechává systemd-resolved ve výchozím stavu vypnutý.',
          impact: 'info',
          actionHint:
            'Pokud na portu 53 přesto již naslouchá jiný proces, prověřte pomocí ss -ulpn výskyt procesu dnsmasq spuštěného službou libvirt na virbr0 (192.168.122.1) nebo režim sdílení připojení v NetworkManageru.',
        },
      ],
      officialLinks: [
        {
          title: 'Dnsmasq — oficiální dokumentace a přehled funkcí',
          url: 'https://thekelleys.org.uk/dnsmasq/doc.html',
          source: 'Upstream Docs',
        },
        {
          title: 'Manuálová stránka dnsmasq(8)',
          url: 'https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html',
          source: 'Man Page',
        },
        {
          title:
            'RHEL 9: Směrování DNS dotazů přes dnsmasq v NetworkManageru',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_and_managing_networking/using-different-dns-servers-for-different-domains_configuring-and-managing-networking',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'Manuálová stránka systemd-resolved.service(8)',
          url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html',
          source: 'Man Page',
        },
        {
          title: 'AlmaLinux System Series: Práce s firewalld',
          url: 'https://wiki.almalinux.org/series/system/SystemSeriesA02.html',
          source: 'AlmaLinux Wiki',
        },
      ],
    },
    {
      id: 'dhcpv4',
      title: 'DHCPv4 server, rezervace MAC a EL10 Kea',
      description:
        'Konfigurace dynamického rozsahu IPv4, předávání DHCP voleb (brána, DNS, doména), statické rezervace MAC na IP, správa databáze /var/lib/dnsmasq/dnsmasq.leases a náhrada ISC dhcp-server za Kea 3.0.3 v AlmaLinuxu 10.',
      variables: [
        {
          key: 'domain',
          label: 'Doména sítě LAN',
          defaultValue: 'lan.example.cz',
          kind: 'domain',
          placeholder: 'lan.example.cz',
          hint: 'Doména předávaná DHCP klientům i pro automatické DNS záznamy',
        },
        {
          key: 'iface',
          label: 'Rozhraní DHCP serveru',
          defaultValue: 'enp1s0',
          kind: 'identifier',
          placeholder: 'enp1s0',
          hint: 'Rozhraní připojené do spravovaného VLAN/LAN segmentu',
        },
        {
          key: 'serverIp',
          label: 'IPv4 adresa DNS/DHCP serveru',
          defaultValue: '192.168.10.10',
          kind: 'ip',
          placeholder: '192.168.10.10',
          hint: 'IPv4 adresa DNS/DHCP serveru předávaná v dhcp-option=option:dns-server',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$',
        },
        {
          key: 'gatewayIp',
          label: 'Výchozí brána (IPv4 router)',
          defaultValue: '192.168.10.1',
          kind: 'ip',
          placeholder: '192.168.10.1',
          hint: 'IPv4 adresa výchozí brány sítě předávaná klientům',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$',
        },
        {
          key: 'dhcpStart',
          label: 'Začátek DHCPv4 rozsahu',
          defaultValue: '192.168.10.100',
          kind: 'ip',
          placeholder: '192.168.10.100',
          hint: 'IPv4 adresa začátku dynamického DHCPv4 poolu',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$',
        },
        {
          key: 'dhcpEnd',
          label: 'Konec DHCPv4 rozsahu',
          defaultValue: '192.168.10.200',
          kind: 'ip',
          placeholder: '192.168.10.200',
          hint: 'IPv4 adresa konce dynamického DHCPv4 poolu',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$',
        },
        {
          key: 'reservedIp',
          label: 'Rezervovaná IPv4 pro MAC',
          defaultValue: '192.168.10.50',
          kind: 'ip',
          placeholder: '192.168.10.50',
          hint: 'IPv4 adresa statické rezervace pro konkrétní MAC adresu mimo dynamický pool',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$',
        },
      ],
      scenarios: [
        {
          id: 'dnsmasq-dhcp-lan',
          title: '/etc/dnsmasq.d/lan.conf (DHCPv4 pool a volby)',
          description:
            'Kompletní DHCPv4 konfigurace pro LAN podsíť s odděleným dynamickým rozsahem, základními síťovými opcemi, souborem pronájmů a logováním handshake zpráv.',
          filePath: '/etc/dnsmasq.d/lan.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'dnsmasq_etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# DHCPv4 server pro rozhraní {{iface}}',
              kind: 'comment',
            },
            {
              code: 'interface={{iface}}',
              kind: 'directive',
              paramId: 'dhcp-interface',
            },
            {
              code: 'bind-interfaces',
              kind: 'directive',
              paramId: 'dhcp-bind-interfaces',
              badge: 'el10',
            },
            {
              code: 'domain={{domain}}',
              kind: 'directive',
              paramId: 'dhcp-domain',
            },
            {
              code: 'dhcp-range={{dhcpStart}},{{dhcpEnd}},255.255.255.0,12h',
              kind: 'directive',
              paramId: 'dhcp-range',
            },
            {
              code: 'dhcp-option=option:router,{{gatewayIp}}',
              kind: 'directive',
              paramId: 'dhcp-opt-router',
            },
            {
              code: 'dhcp-option=option:dns-server,{{serverIp}}',
              kind: 'directive',
              paramId: 'dhcp-opt-dns',
            },
            {
              code: 'dhcp-option=option:domain-name,{{domain}}',
              kind: 'directive',
              paramId: 'dhcp-opt-domain',
            },
            {
              code: 'dhcp-leasefile=/var/lib/dnsmasq/dnsmasq.leases',
              kind: 'directive',
              paramId: 'dhcp-leasefile',
              badge: 'selinux',
            },
            {
              code: 'dhcp-authoritative',
              kind: 'directive',
              paramId: 'dhcp-authoritative',
              badge: 'security',
            },
            {
              code: 'log-dhcp',
              kind: 'directive',
              paramId: 'log-dhcp',
            },
          ],
          parameters: [
            {
              id: 'dhcp-interface',
              name: 'interface (DHCP)',
              syntax: 'interface=<nazev_rozhrani>',
              recommendedValue: '{{iface}}',
              summary:
                'Omezuje přijímání DHCP broadcastů výhradně na zvolené rozhraní LAN.',
              explanation:
                'Démon dnsmasq poslouchá na UDP portu 67 pouze na zadaných rozhraních (plus rozhraních bez zákazu no-dhcp-interface=). Nikdy nepouštějte DHCP do cizího WAN segmentu.',
              category: 'Síť a rozhraní',
              securityImpact: 'warning',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-bind-interfaces',
              name: 'bind-interfaces',
              syntax: 'bind-interfaces',
              defaultValue: 'aktivní v EL9 / nutné doplnit při přepisu EL10',
              recommendedValue: 'bind-interfaces',
              summary:
                'Povoluje bezpečné souběžné provozování více instancí dnsmasq na různých rozhraních.',
              explanation:
                'Zabraňuje konfliktu portů na hostitelích s virtualizací libvirt, kde druhý proces dnsmasq obsluhuje izolovanou síť virbr0.',
              category: 'Síť a rozhraní',
              securityImpact: 'info',
              el10Note:
                'Výchozí konfigurace EL10 používá local-service=host; při provozu DHCP na konkrétním rozhraní definujte interface= a bind-interfaces explicitně.',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-domain',
              name: 'domain',
              syntax: 'domain=<domena>[,<rozsah>]',
              recommendedValue: '{{domain}}',
              summary:
                'Přiřazuje DHCP klientům doménovou příponu a registruje jejich jména v lokálním DNS.',
              explanation:
                'Když si klient v DHCPDISCOVER/REQUEST předá hostname, dnsmasq ho automaticky přidá do lokálního DNS pod zadanou doménou (např. workstation.lan.example.cz).',
              category: 'DHCPv4',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-range',
              name: 'dhcp-range',
              syntax: 'dhcp-range=<start_ip>,<end_ip>[,<maska>][,<doba_pronajmu>]',
              recommendedValue: '{{dhcpStart}},{{dhcpEnd}},255.255.255.0,12h',
              summary:
                'Aktivuje DHCPv4 server a vymezuje rozsah dynamicky přidělovaných adres s maskou a dobou pronájmu.',
              explanation:
                'Maska sítě 255.255.255.0 je určena automaticky nebo explicitně; doba pronájmu 12h vyhovuje běžným kancelářským stanicím. Statické rezervace v dhcp-host= umisťujte mimo tento dynamický rozsah.',
              category: 'DHCPv4',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-opt-router',
              name: 'dhcp-option (router)',
              syntax: 'dhcp-option=option:router,<ip_brany>',
              recommendedValue: 'option:router,{{gatewayIp}}',
              summary:
                'Posílá klientům DHCP volbu 3 — IP adresu výchozí brány (default gateway).',
              explanation:
                'Pokud chcete izolovaný testovací VLAN segment bez směrování do internetu, zadejte dhcp-option=3 (bez hodnoty), čímž se výchozí brána klientům vůbec nepředá.',
              category: 'DHCP volby',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-opt-dns',
              name: 'dhcp-option (dns-server)',
              syntax: 'dhcp-option=option:dns-server,<ip_dns>[,<sekundarni_ip>]',
              recommendedValue: 'option:dns-server,{{serverIp}}',
              summary:
                'Posílá klientům DHCP volbu 6 — adresu DNS resolveru (typicky samotný dnsmasq).',
              explanation:
                'Nasměrováním klientů přímo na lokální dnsmasq jim umožníte okamžitě využívat jak lokální záznamy z /etc/hosts, tak dynamická jména ostatních DHCP klientů.',
              category: 'DHCP volby',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-opt-domain',
              name: 'dhcp-option (domain-name)',
              syntax: 'dhcp-option=option:domain-name,<domena>',
              recommendedValue: 'option:domain-name,{{domain}}',
              summary:
                'Posílá klientům DHCP volbu 15 — výchozí vyhledávací doménu DNS (search domain).',
              explanation:
                'Operační systémy klientů automaticky připojují tuto doménu při zadání krátkých jmen (např. ping nas01).',
              category: 'DHCP volby',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-leasefile',
              name: 'dhcp-leasefile',
              syntax: 'dhcp-leasefile=/cesta/k/dnsmasq.leases',
              defaultValue: '/var/lib/dnsmasq/dnsmasq.leases (AlmaLinux RPM)',
              recommendedValue: '/var/lib/dnsmasq/dnsmasq.leases',
              summary:
                'Určuje cestu k textové databázi aktivních DHCP pronájmů přetrvávajících přes restart služby.',
              explanation:
                'Balíček dnsmasq v AlmaLinuxu je zkompilován s výchozí cestou /var/lib/dnsmasq/dnsmasq.leases. Každý řádek obsahuje čas vypršení (epoch), MAC adresu, IP adresu, hostname a Client-ID.',
              category: 'Stav a databáze',
              securityImpact: 'warning',
              selinuxNote:
                'Databáze pronájmů musí mít kontext dnsmasq_lease_t (výchozí v /var/lib/dnsmasq/). Při přesunu souboru do nestandardní cesty by démon v režimu Enforcing selhal při zápisu.',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-authoritative',
              name: 'dhcp-authoritative',
              syntax: 'dhcp-authoritative',
              defaultValue: 'vypnuto',
              recommendedValue: 'dhcp-authoritative',
              summary:
                'Označuje dnsmasq jako jediný autoritativní DHCP server v dané síti.',
              explanation:
                'Pokud se klient připojí z jiné sítě a žádá obnovení staré IP adresy, autoritativní server okamžitě odešle DHCPNAK, aby si klient bez zbytečného čekání požádal o novou platnou adresu.',
              category: 'DHCPv4',
              securityImpact: 'warning',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'log-dhcp',
              name: 'log-dhcp',
              syntax: 'log-dhcp',
              defaultValue: 'vypnuto',
              recommendedValue: 'log-dhcp',
              summary:
                'Zaznamenává kompletní průběh DHCP komunikace a předávaných voleb do systemd žurnálu.',
              explanation:
                'Při ladění v journalctl -u dnsmasq ihned uvidíte zprávy DHCPDISCOVER, DHCPOFFER, DHCPREQUEST, DHCPACK včetně MAC adres a přiřazených voleb.',
              category: 'Diagnostika',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
          ],
        },
        {
          id: 'dnsmasq-dhcp-reservations',
          title: '/etc/dnsmasq.d/20-dhcp-hosts.conf (rezervace MAC→IP)',
          description:
            'Modulární drop-in soubor se statickými DHCP rezervacemi podle MAC adresy, ignorováním nežádoucích zařízení a předáním NTP serveru.',
          filePath: '/etc/dnsmasq.d/20-dhcp-hosts.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'dnsmasq_etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Statická rezervace MAC -> IP + hostname (automaticky registrován i v DNS)',
              kind: 'comment',
            },
            {
              code: 'dhcp-host=52:54:00:1a:2b:3c,{{reservedIp}},nas01,24h',
              kind: 'directive',
              paramId: 'dhcp-host-reserve',
            },
            {
              code: 'dhcp-host=52:54:00:de:ad:01,ignore',
              kind: 'directive',
              paramId: 'dhcp-host-ignore',
              badge: 'security',
            },
            {
              code: 'dhcp-option=option:ntp-server,{{gatewayIp}}',
              kind: 'directive',
              paramId: 'dhcp-opt-ntp',
            },
            {
              code: 'dhcp-leasefile=/var/lib/dnsmasq/dnsmasq.leases',
              kind: 'directive',
              paramId: 'dhcp-leasefile-path',
              badge: 'selinux',
            },
          ],
          parameters: [
            {
              id: 'dhcp-host-reserve',
              name: 'dhcp-host (rezervace)',
              syntax: 'dhcp-host=<mac_adresa>,<ip_adresa>,<hostname>[,<lease>]',
              recommendedValue: '52:54:00:1a:2b:3c,{{reservedIp}},nas01,24h',
              summary:
                'Váže konkrétní MAC adresu na pevnou IP adresu a název hostitele v DNS.',
              explanation:
                'Statické rezervace garantují stálou adresu serverům, tiskárnám a úložištím bez nutnosti konfigurovat IP ručně na každém zařízení. Uvedený hostname nas01 se automaticky zpřístupní v lokálním DNS pod nakonfigurovanou doménou.',
              category: 'Statické rezervace',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-host-ignore',
              name: 'dhcp-host (ignore)',
              syntax: 'dhcp-host=<mac_adresa>,ignore',
              recommendedValue: '52:54:00:de:ad:01,ignore',
              summary:
                'Tiše ignoruje DHCP požadavky od konkrétní MAC adresy a nepřidělí jí žádnou IP adresu.',
              explanation:
                'Užitečné při karanténě neautorizovaného zařízení nebo tehdy, když určitý hardware v segmentu obsluhuje jiný PXE/provisioning systém.',
              category: 'Řízení přístupu',
              securityImpact: 'warning',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-opt-ntp',
              name: 'dhcp-option (ntp-server)',
              syntax: 'dhcp-option=option:ntp-server,<ip_ntp_serveru>',
              recommendedValue: 'option:ntp-server,{{gatewayIp}}',
              summary:
                'Předává DHCP klientům volbu 42 — IP adresu interního NTP serveru pro synchronizaci času.',
              explanation:
                'Synchronizovaný čas v lokální síti je nezbytný pro Kerberos/Samba autentizaci, platnost TLS certifikátů a korelaci auditních logů.',
              category: 'DHCP volby',
              securityImpact: 'info',
              manRef: 'dnsmasq(8)',
            },
            {
              id: 'dhcp-leasefile-path',
              name: 'dhcp-leasefile (kontext)',
              syntax: 'dhcp-leasefile=/var/lib/dnsmasq/dnsmasq.leases',
              defaultValue: '/var/lib/dnsmasq/dnsmasq.leases',
              recommendedValue: '/var/lib/dnsmasq/dnsmasq.leases',
              summary:
                'Potvrzuje standardní umístění databáze pronájmů chráněné SELinux politikou.',
              explanation:
                'Cesta /var/lib/dnsmasq/dnsmasq.leases je předdefinovaná v RPM balíčku AlmaLinuxu 9 i 10 a v SELinux politice nese typ dnsmasq_lease_t.',
              category: 'Stav a databáze',
              securityImpact: 'info',
              selinuxNote:
                'Soubor musí mít kontext dnsmasq_lease_t; po ručním vytvoření nebo obnově ze zálohy vždy spusťte restorecon -v /var/lib/dnsmasq/dnsmasq.leases.',
              manRef: 'dnsmasq(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['dnsmasq', 'dnsmasq-utils'],
          packagesEl10: ['dnsmasq', 'dnsmasq-utils'],
          commands: [
            {
              label:
                'Instalace dnsmasq a nástrojů dhcp_release / dhcp_lease_time (EL9 i EL10)',
              command: 'dnf install -y dnsmasq dnsmasq-utils',
              elVersion: 'both',
            },
            {
              label:
                'EL10 alternativa pro rozsáhlé sítě: instalace ISC Kea 3.0.3',
              command: 'dnf install -y kea',
              elVersion: 'el10',
              note: 'V AlmaLinuxu 10 byl balíček dhcp-server (ISC DHCP) odstraněn; podnikové DHCP zajišťuje Kea (jednotka kea-dhcp4.service), zatímco dnsmasq zůstává v AppStream.',
            },
          ],
          notes:
            'Balíček dnsmasq (2.85 v EL9, 2.90 v EL10) zůstává plně podporován v repozitáři AppStream na obou verzích AlmaLinuxu. Balíček dnsmasq-utils dodává příkazy dhcp_release a dhcp_lease_time pro správu pronájmů.',
        },
        etcFiles: [
          {
            path: '/etc/dnsmasq.d/lan.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:dnsmasq_etc_t:s0',
            purpose:
              'Konfigurace DHCPv4 poolu, masky, doby pronájmu a síťových voleb',
          },
          {
            path: '/etc/dnsmasq.d/20-dhcp-hosts.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'system_u:object_r:dnsmasq_etc_t:s0',
            purpose:
              'Statické rezervace MAC na IP adresu a doplňkové DHCP opce',
          },
          {
            path: '/var/lib/dnsmasq/dnsmasq.leases',
            owner: 'dnsmasq',
            mode: '0644',
            selinuxContext: 'system_u:object_r:dnsmasq_lease_t:s0',
            purpose:
              'Databáze aktivních DHCPv4 pronájmů spravovaná démonem dnsmasq',
          },
        ],
        syntaxValidation: [
          {
            label: 'Test syntaxe konfigurace dnsmasq',
            command: 'dnsmasq --test',
            severity: 'verify',
            note: 'Ověří všechny konfigurační drop-in soubory načtené přes conf-dir.',
          },
          {
            label: 'Test syntaxe Kea DHCPv4 (při migraci z dhcp-server na EL10)',
            command: 'kea-dhcp4 -t /etc/kea/kea-dhcp4.conf',
            elVersion: 'el10',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/dnsmasq.d(/.*)?',
              type: 'dnsmasq_etc_t',
              description:
                'Drop-in konfigurace DHCP a DNS v /etc/dnsmasq.d/',
            },
            {
              path: '/var/lib/dnsmasq(/.*)?',
              type: 'dnsmasq_lease_t',
              description:
                'Databáze aktivních DHCP pronájmů (/var/lib/dnsmasq/dnsmasq.leases)',
            },
          ],
          booleans: [
            {
              name: 'dnsmasq_use_ipset',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Povoluje dynamické přidávání IP adres do ipset/nftset firewallových sad.',
            },
          ],
          ports: [
            {
              type: 'dhcpd_port_t',
              proto: 'udp',
              port: '67',
              note: 'Serverový DHCPv4 port (bootps)',
            },
            {
              type: 'dns_port_t',
              proto: 'udp',
              port: '53',
              note: 'UDP port DNS pro kombinovaný DNS/DHCP server',
            },
            {
              type: 'dns_port_t',
              proto: 'tcp',
              port: '53',
              note: 'TCP port DNS pro kombinovaný DNS/DHCP server',
            },
          ],
          commands: [
            {
              label:
                'Obnovení SELinux kontextů pro konfiguraci i databázi pronájmů',
              command: 'restorecon -Rv /etc/dnsmasq.d /var/lib/dnsmasq',
            },
          ],
          troubleshooting: [
            {
              label:
                'Kontrola SELinux zamítnutí pro dnsmasq_t (např. při změně cesty lease souboru)',
              command:
                'ls -lZ /var/lib/dnsmasq/dnsmasq.leases && ausearch -m AVC,USER_AVC -ts recent | grep dnsmasq',
              severity: 'warning',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['dhcp', 'dns'],
          ports: ['67/udp', '53/udp', '53/tcp'],
          commands: [
            {
              label: 'Povolení DHCP (67/udp) a DNS (53/udp, 53/tcp) ve firewalld',
              command:
                'firewall-cmd --permanent --add-service=dhcp --add-service=dns && firewall-cmd --reload',
            },
            {
              label: 'Kontrola aktivních pravidel firewallu',
              command: 'firewall-cmd --list-services',
              severity: 'verify',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label:
              'Kontrola obsazení portů 67/udp a 53 před spuštěním služby',
            command: "ss -ulpn 'sport = :67 or sport = :53'",
            severity: 'warning',
            note: 'Ujistěte se, že na stejném rozhraní již neběží jiný DHCP nebo DNS server.',
          },
          {
            label: 'Povolení a spuštění služby dnsmasq',
            command: 'systemctl enable --now dnsmasq',
          },
          {
            label:
              'Výpis aktivních DHCP pronájmů a ověření jejich SELinux kontextu',
            command:
              'cat /var/lib/dnsmasq/dnsmasq.leases && ls -lZ /var/lib/dnsmasq/dnsmasq.leases',
            severity: 'verify',
          },
          {
            label:
              'Ověření automatického DNS záznamu rezervovaného hostitele nas01',
            command: 'dig @{{serverIp}} nas01.{{domain}} +short',
            severity: 'verify',
          },
          {
            label: 'Sledování DHCP handshake (DISCOVER/OFFER/REQUEST/ACK) živě',
            command: 'journalctl -u dnsmasq -f',
          },
          {
            label:
              'EL10 Kea alternativa: spuštění služby kea-dhcp4 místo dnsmasq',
            command: 'systemctl enable --now kea-dhcp4',
            elVersion: 'el10',
            note: 'Použijte kea-dhcp4.service pouze tehdy, pokud nasazujete enterprise ISC Kea 3.0.3 místo dnsmasq.',
          },
        ],
      },
      el10Notes: [
        {
          title:
            'Odebrání ISC dhcp-server a přechod na Kea 3.0.3 v AlmaLinuxu 10',
          el9Behavior:
            'AlmaLinux 9 obsahoval jak zastaralý balíček dhcp-server (ISC DHCP 4.4.2, označený jako deprecated), tak dnsmasq 2.85.',
          el10Behavior:
            'Balíček dhcp-server (ISC DHCP) je v AlmaLinuxu 10 zcela odstraněn; podnikovou náhradou je Kea 3.0.3 (balíček kea, služba kea-dhcp4.service, JSON konfigurace /etc/kea/kea-dhcp4.conf), zatímco dnsmasq 2.90 zůstává plně podporován v AppStream.',
          impact: 'breaking',
          actionHint:
            'Pro menší sítě a lab prostředí lze dál používat dnsmasq 2.90 beze změny; při migraci z dhcpd.conf na EL10 přejděte na Kea (/etc/kea/kea-dhcp4.conf, validace kea-dhcp4 -t).',
        },
        {
          title:
            'Chování výchozí volby local-service=host při přidání DHCP rozhraní',
          el9Behavior:
            'EL9 ve výchozím /etc/dnsmasq.conf používá interface=lo a bind-interfaces.',
          el10Behavior:
            'EL10 nastavuje volbu local-service=host, která se automaticky deaktivuje, jakmile v drop-in souboru uvedete interface= nebo listen-address=.',
          impact: 'info',
          actionHint:
            'Při použití DHCP na rozhraní LAN v EL10 vždy v konfiguraci výslovně ponechte také interface=lo a bind-interfaces.',
        },
      ],
      officialLinks: [
        {
          title: 'Manuálová stránka dnsmasq(8)',
          url: 'https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html',
          source: 'Man Page',
        },
        {
          title:
            'RHEL 9: Poskytování DHCP služeb a infrastruktura sítě',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_networking_infrastructure_services/providing-dhcp-services_networking-infrastructure-services',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Poskytování DHCP služeb (přechod na Kea)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/network-providing_dhcp_services',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'ISC Kea 3.0.3: Dokumentace DHCPv4 serveru (kea-dhcp4)',
          url: 'https://kea.readthedocs.io/en/kea-3.0.3/arm/dhcp4-srv.html',
          source: 'Upstream Docs',
        },
        {
          title: 'Manuálová stránka kea-dhcp4(8) — Kea 3.0.3',
          url: 'https://kea.readthedocs.io/en/kea-3.0.3/man/kea-dhcp4.8.html',
          source: 'Man Page',
        },
        {
          title: 'AlmaLinux 10.0 Release Notes',
          url: 'https://wiki.almalinux.org/release-notes/10.0.html',
          source: 'AlmaLinux Wiki',
        },
      ],
    },
  ],
};
