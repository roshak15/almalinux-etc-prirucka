import type { Chapter } from '../../types/content';

export const firewallSelinuxChapter: Chapter = {
  id: 'ch-11',
  number: 11,
  slug: 'firewall-selinux',
  category: 'system',
  title: 'Firewall a SELinux',
  subtitle:
    'Správa firewalld nad nftables (zóny, vlastní služby, rich rules, port-forwarding) a povinná kontrola přístupu SELinux včetně grubby a audit diagnostiky',
  summary:
    'Zabezpečení síťové i procesní vrstvy na AlmaLinuxu 9 a 10: firewalld s backendem nftables (úplné odstranění iptables v EL10), runtime vs --permanent, NetworkManager vazby zón a SELinux politika targeted včetně korektního vypínání přes grubby a vyšetřování AVC přes ausearch/sealert.',
  keyPaths: [
    '/etc/firewalld/firewalld.conf',
    '/etc/firewalld/zones/public.xml',
    '/etc/firewalld/services/custom-app.xml',
    '/etc/selinux/config',
    '/etc/selinux/targeted/contexts/files/file_contexts.local',
  ],
  defaultPorts: ['22/tcp', '8088/tcp', '8443/tcp', '9443/tcp'],
  subtopics: [
    {
      id: 'firewalld',
      title: 'firewalld, zóny, vlastní služby a rich rules',
      description:
        'Konfigurace /etc/firewalld/firewalld.conf s nftables backendem, správa XML souborů zón a vlastních služeb, rozdíl mezi runtime a --permanent, rich rules, přesměrování portů a vlastnictví zón v NetworkManageru.',
      variables: [
        {
          key: 'zoneName',
          label: 'Cílová zóna firewalld',
          defaultValue: 'public',
          kind: 'identifier',
          placeholder: 'public',
          hint: 'Název zóny firewalld (např. public, internal, dmz)',
        },
        {
          key: 'iface',
          label: 'Síťové rozhraní',
          defaultValue: 'ens192',
          kind: 'identifier',
          placeholder: 'ens192',
          hint: 'Název rozhraní spravovaného NetworkManagerem (např. ens192, eth0)',
        },
        {
          key: 'appPort',
          label: 'Port aplikace (TCP)',
          defaultValue: '8088',
          kind: 'port',
          placeholder: '8088',
          hint: 'Nezařazený TCP port služby (1–65535; např. 8088 místo obsazeného 8080)',
        },
        {
          key: 'forwardPort',
          label: 'Veřejný port pro přesměrování',
          defaultValue: '8443',
          kind: 'port',
          placeholder: '8443',
          hint: 'Příchozí port přesměrovaný na appPort',
        },
        {
          key: 'adminPort',
          label: 'Port správy (rich rule)',
          defaultValue: '9443',
          kind: 'port',
          placeholder: '9443',
          hint: 'TCP port administrace omezený rich rule pouze pro trustedCidr (1–65535)',
        },
        {
          key: 'trustedCidr',
          label: 'Důvěryhodná podsíť (rich rule)',
          defaultValue: '10.20.0.0/24',
          kind: 'cidr',
          placeholder: '10.20.0.0/24',
          hint: 'IPv4 nebo IPv6 podsíť v zápisu CIDR',
        },
        {
          key: 'serviceName',
          label: 'Název vlastní XML služby',
          defaultValue: 'custom-app',
          kind: 'identifier',
          placeholder: 'custom-app',
          hint: 'Identifikátor služby v /etc/firewalld/services/',
        },
      ],
      scenarios: [
        {
          id: 'firewalld-conf',
          title: 'Hlavní konfigurace /etc/firewalld/firewalld.conf',
          description:
            'Globální nastavení démona firewalld určující výchozí zónu, povinný backend nftables, ochranu IPv6 rpfilter a logování zahozených paketů.',
          filePath: '/etc/firewalld/firewalld.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'firewalld_etc_rw_t',
          elVersion: 'both',
          lines: [
            {
              code: '# /etc/firewalld/firewalld.conf — hlavní konfigurace firewalld na AlmaLinuxu 9/10',
              kind: 'comment',
            },
            {
              code: 'DefaultZone={{zoneName}}',
              kind: 'directive',
              paramId: 'fwd-default-zone',
            },
            {
              code: 'FirewallBackend=nftables',
              kind: 'directive',
              paramId: 'fwd-backend',
              badge: 'critical',
            },
            {
              code: 'CleanupOnExit=yes',
              kind: 'directive',
              paramId: 'fwd-cleanup',
            },
            {
              code: 'CleanupModulesOnExit=yes',
              kind: 'directive',
              paramId: 'fwd-cleanup-modules',
            },
            {
              code: 'IPv6_rpfilter=strict',
              kind: 'directive',
              paramId: 'fwd-rpfilter',
              badge: 'security',
            },
            {
              code: 'IndividualCalls=no',
              kind: 'directive',
              paramId: 'fwd-individual',
            },
            {
              code: 'LogDenied=unicast',
              kind: 'directive',
              paramId: 'fwd-log-denied',
              badge: 'security',
            },
            {
              code: '# AllowZoneDrifting bylo od EL9 zcela odstraněno — zóny jsou přísně izolovány.',
              kind: 'comment',
              paramId: 'fwd-zone-drifting',
              badge: 'el10',
            },
          ],
          parameters: [
            {
              id: 'fwd-default-zone',
              name: 'DefaultZone',
              syntax: 'DefaultZone=<název_zóny>',
              defaultValue: 'public',
              recommendedValue: '{{zoneName}}',
              summary:
                'Výchozí zóna pro síťová rozhraní, která nemají explicitně přiřazenou jinou zónu.',
              explanation:
                'Pokud profil v NetworkManageru neuvádí connection.zone, rozhraní spadne do DefaultZone. V produkci doporučujeme ponechat public (povoluje typicky pouze SSH a DHCPv6 klienta) nebo použít přísnější zónu drop/block a explicitně přidávat povolené služby.',
              category: 'Zóny a směrování',
              securityImpact: 'warning',
              manRef: 'firewalld.conf(5)',
            },
            {
              id: 'fwd-backend',
              name: 'FirewallBackend',
              syntax: 'FirewallBackend=nftables',
              defaultValue: 'nftables',
              recommendedValue: 'nftables',
              summary:
                'Určuje jádrový paketový filtr, do kterého firewalld kompiluje pravidla zón.',
              explanation:
                'AlmaLinux 9 používá výhradně nftables jako výchozí a doporučený backend (tabulka inet firewalld viditelná přes nft list ruleset). Starší iptables backend je v EL9 pouze z historických důvodů a v EL10 již neexistuje.',
              category: 'Backend jádra',
              securityImpact: 'critical',
              el10Note:
                'AlmaLinux 10 úplně odstraňuje balíčky iptables, ip6tables, ipset, ebtables a arptables; jediným podporovaným stackem je firewalld nad nftables.',
              manRef: 'firewalld.conf(5)',
            },
            {
              id: 'fwd-cleanup',
              name: 'CleanupOnExit',
              syntax: 'CleanupOnExit=yes|no',
              defaultValue: 'yes',
              recommendedValue: 'yes',
              summary:
                'Při řádném zastavení firewalld smaže tabulku inet firewalld z nftables.',
              explanation:
                'Zabraňuje zanechání sirotčích pravidel při úmyslném vypnutí démona. Pokud chcete, aby pravidla zůstala v jádře i po systemctl stop firewalld, nastavte no (pozor při ladění bez lokální konzole).',
              category: 'Životní cyklus démona',
              securityImpact: 'info',
              manRef: 'firewalld.conf(5)',
            },
            {
              id: 'fwd-cleanup-modules',
              name: 'CleanupModulesOnExit',
              syntax: 'CleanupModulesOnExit=yes|no',
              defaultValue: 'yes',
              recommendedValue: 'yes',
              summary:
                'Uvolní moduly jádra (např. conntrack helpery) načtené démonem firewalld při jeho ukončení.',
              explanation:
                'Udržuje čistý stav jaderných modulů při restartech nebo deaktivaci firewallu.',
              category: 'Životní cyklus démona',
              securityImpact: 'info',
              manRef: 'firewalld.conf(5)',
            },
            {
              id: 'fwd-rpfilter',
              name: 'IPv6_rpfilter',
              syntax: 'IPv6_rpfilter=strict|loose|loose-match|no',
              defaultValue: 'strict',
              recommendedValue: 'strict',
              summary:
                'Zapíná reverzní kontrolu zdrojové cesty (Reverse Path Filtering) pro IPv6 pakety proti spoofingu.',
              explanation:
                'Hodnota strict ověřuje, že příchozí IPv6 paket přichází stejným rozhraním, kudy by směrovací tabulka poslala odpověď. Na multihomed routerech s asymetrickým směrováním může být nutné přepnout na loose.',
              category: 'Ochrana sítě',
              securityImpact: 'warning',
              manRef: 'firewalld.conf(5)',
            },
            {
              id: 'fwd-individual',
              name: 'IndividualCalls',
              syntax: 'IndividualCalls=yes|no',
              defaultValue: 'no',
              recommendedValue: 'no',
              summary:
                'Při hodnotě no aplikuje firewalld všechny změny v nftables v jedné atomické dávce.',
              explanation:
                'Atomické načítání přes libnftables je řádově rychlejší než jednotlivá volání při velkém počtu ipsetů a zabraňuje přechodným výpadkům filtrování během firewall-cmd --reload.',
              category: 'Výkon nftables',
              securityImpact: 'info',
              manRef: 'firewalld.conf(5)',
            },
            {
              id: 'fwd-log-denied',
              name: 'LogDenied',
              syntax: 'LogDenied=off|all|unicast|broadcast|multicast',
              defaultValue: 'off',
              recommendedValue: 'unicast',
              summary:
                'Zapisuje odmítnuté nebo zahozené příchozí pakety do journald / dmesg pro diagnostiku.',
              explanation:
                'Hodnota unicast loguje zahozené cílené pokusy o spojení (v journalctl se objeví záznamy FINAL_REJECT / STATE_INVALID_DROP) bez zahlcení logu běžným síťovým broadcastovým a multicastovým šumem.',
              category: 'Audit a diagnostika',
              securityImpact: 'warning',
              manRef: 'firewalld.conf(5)',
            },
            {
              id: 'fwd-zone-drifting',
              name: 'AllowZoneDrifting (odstraněno v EL9+)',
              syntax: '# Odstraněno od RHEL/AlmaLinux 9',
              defaultValue: 'Není podporováno (odstraněno)',
              recommendedValue: 'Nepoužívat v EL9 ani EL10',
              summary:
                'Zastaralá volba z EL8 byla v EL9 a EL10 odstraněna — pakety již nikdy nepropadají z jedné zóny do druhé.',
              explanation:
                'V EL8 mohlo při shodě zdrojové IP v zóně bez shody portu dojít k pádu paketu do výchozí zóny. Od EL9 je chování přísně deterministické: každé rozhraní nebo zdrojová síť vyhodnocuje jen svou vlastní zónu a případné předávání řídí direktiva <forward/>.',
              category: 'Kompatibilita EL9/EL10',
              securityImpact: 'info',
              el10Note:
                'Pokud přenášíte /etc/firewalld/firewalld.conf ze staršího EL8 systému, řádek AllowZoneDrifting odstraňte — jinak firewalld hlásí varování při startu.',
              manRef: 'firewalld.conf(5)',
            },
          ],
        },
        {
          id: 'firewalld-zone-public',
          title: 'Zóna /etc/firewalld/zones/public.xml (rich rules a port-forwarding)',
          description:
            'Trvalá XML definice zóny generovaná přepínačem --permanent nebo --runtime-to-permanent včetně rich rule filtru pro podsíť a přesměrování portů.',
          filePath: '/etc/firewalld/zones/public.xml',
          owner: 'root',
          mode: '0644',
          selinuxType: 'firewalld_etc_rw_t',
          elVersion: 'both',
          lines: [
            {
              code: '<?xml version="1.0" encoding="utf-8"?>',
              kind: 'comment',
            },
            {
              code: '<zone>',
              kind: 'section',
            },
            {
              code: '  <short>Public</short>',
              kind: 'directive',
            },
            {
              code: '  <description>Veřejná zóna s řízeným přístupem a přesměrováním portů.</description>',
              kind: 'directive',
            },
            {
              code: '  <service name="ssh"/>',
              kind: 'directive',
              paramId: 'zone-service',
            },
            {
              code: '  <service name="{{serviceName}}"/>',
              kind: 'directive',
              paramId: 'zone-custom-service',
            },
            {
              code: '  <port port="{{appPort}}" protocol="tcp"/>',
              kind: 'directive',
              paramId: 'zone-port',
            },
            {
              code: '  <rule family="ipv4">',
              kind: 'directive',
              paramId: 'zone-rich-rule',
              badge: 'security',
            },
            {
              code: '    <source address="{{trustedCidr}}"/>',
              kind: 'directive',
              paramId: 'zone-rich-rule',
            },
            {
              code: '    <port port="{{adminPort}}" protocol="tcp"/>',
              kind: 'directive',
              paramId: 'zone-rich-rule',
            },
            {
              code: '    <accept/>',
              kind: 'directive',
              paramId: 'zone-rich-rule',
            },
            {
              code: '  </rule>',
              kind: 'directive',
              paramId: 'zone-rich-rule',
            },
            {
              code: '  <forward-port port="{{forwardPort}}" protocol="tcp" to-port="{{appPort}}"/>',
              kind: 'directive',
              paramId: 'zone-forward-port',
              badge: 'security',
            },
            {
              code: '  <masquerade/>',
              kind: 'directive',
              paramId: 'zone-masquerade',
            },
            {
              code: '  <forward/>',
              kind: 'directive',
              paramId: 'zone-forward',
            },
            {
              code: '</zone>',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'zone-service',
              name: '<service name="..."/>',
              syntax: 'firewall-cmd --zone=<zóna> --permanent --add-service=ssh',
              recommendedValue: 'ssh',
              summary:
                'Povoluje předdefinovanou systémovou službu ze složky /usr/lib/firewalld/services/.',
              explanation:
                'Preferujte povolování pojmenovaných služeb před holými porty — definice služby sdružuje porty, protokoly i případné conntrack helper moduly na jednom místě.',
              category: 'Základní pravidla zóny',
              securityImpact: 'info',
              manRef: 'firewalld.zone(5)',
            },
            {
              id: 'zone-custom-service',
              name: 'Vlastní služba (<service name="custom-app"/>)',
              syntax:
                'firewall-cmd --zone=<zóna> --permanent --add-service=<služba>',
              recommendedValue: '{{serviceName}}',
              summary:
                'Odkazuje na vlastní XML definici služby uloženou v /etc/firewalld/services/.',
              explanation:
                'Po vytvoření souboru v /etc/firewalld/services/ (např. custom-app.xml s právy 0640, restorecon a firewall-cmd --reload) jej lze v zónách používat stejně jako vestavěné služby.',
              category: 'Základní pravidla zóny',
              securityImpact: 'info',
              manRef: 'firewalld.service(5)',
            },
            {
              id: 'zone-port',
              name: '<port port="..." protocol="..."/>',
              syntax:
                'firewall-cmd --zone=<zóna> --permanent --add-port=<port>/tcp',
              recommendedValue: '{{appPort}}/tcp',
              summary:
                'Otevírá konkrétní TCP nebo UDP port pro všechny zdroje v dané zóně.',
              explanation:
                'Rychlý způsob otevření veřejně dostupného portu nebo rozsahu (např. 8000-8100/tcp) pro celou zónu. Pokud chcete přístup omezit jen na konkrétní zdrojovou IP/podsíť (zde u správního portu), NIKDY stejný port neuvádějte v elementu <port>, ale použijte výhradně <rule> (rich rule) — globální <port> by omezení obešel.',
              category: 'Porty v zóně',
              securityImpact: 'warning',
              selinuxNote:
                'Otevření portu ve firewalld nestačí, pokud službě brání SELinux — nový nezařazený port (např. 8088) zaregistrujte přes semanage port -a -t <typ> -p tcp <port>. U portů již definovaných v politice (např. 8080 jako http_cache_port_t nebo 443/8443 jako http_port_t) musíte použít -m místo -a.',
              manRef: 'firewalld.zone(5)',
            },
            {
              id: 'zone-rich-rule',
              name: '<rule family="ipv4"> (Rich Rule)',
              syntax:
                'rule family="ipv4" source address="<CIDR>" port port="<port>" protocol="tcp" accept',
              recommendedValue: 'source {{trustedCidr}} -> port {{adminPort}}/tcp',
              summary:
                'Podmíněné pravidlo pro konkrétní zdrojovou podsíť, protokol, logování nebo limitaci spojení.',
              explanation:
                'Rich rules umožňují povolit zvolený správní TCP port (oddělený od veřejného portu aplikace) výhradně pro důvěryhodnou správní nebo interní podsíť, aniž by byl stejný port otevřen pro celý internet přes holý element <port>. Umožňují také logovat pokusy s limitem rychlosti (log prefix="..." limit value="3/m").',
              category: 'Pokročilá filtrace',
              securityImpact: 'critical',
              manRef: 'firewalld.richlanguage(5)',
            },
            {
              id: 'zone-forward-port',
              name: '<forward-port .../>',
              syntax:
                'firewall-cmd --zone=<zóna> --permanent --add-forward-port=port=<veřejný_port>:proto=tcp:toport=<cílový_port>',
              recommendedValue: '{{forwardPort}} -> {{appPort}}',
              summary:
                'Přesměruje příchozí provoz z veřejného portu na jiný lokální port nebo interní IP adresu.',
              explanation:
                'Slouží například k přesměrování portu 443 nebo 8443 na neprivilegovaný port aplikace (bez nutnosti spouštět aplikaci jako root) nebo na jiný host v interní síti (parametr to-addr). Při směrování na jinou IP adresu musí být zapnuto i <masquerade/> a sysctl net.ipv4.ip_forward=1.',
              category: 'NAT a přesměrování',
              securityImpact: 'warning',
              manRef: 'firewalld.zone(5)',
            },
            {
              id: 'zone-masquerade',
              name: '<masquerade/>',
              syntax: 'firewall-cmd --zone=<zóna> --permanent --add-masquerade',
              recommendedValue: 'Pouze při NAT / forward-port na jiný server',
              summary:
                'Zapíná překlad zdrojových adres (SNAT/maškarádu) pro odchozí provoz přes tuto zónu.',
              explanation:
                'Nezbytné u bran, kontejnerových hostitelů (Podman) nebo přesměrování portů na vzdálenou IP adresu. Na běžném jednoúčelovém aplikačním serveru bez NAT ji nezapínejte.',
              category: 'NAT a přesměrování',
              securityImpact: 'warning',
              manRef: 'firewalld.zone(5)',
            },
            {
              id: 'zone-forward',
              name: '<forward/> (intra-zone forwarding)',
              syntax: 'firewall-cmd --zone=<zóna> --permanent --add-forward',
              recommendedValue: 'Pro zóny přenášející provoz mezi rozhraními',
              summary:
                'Povoluje předávání paketů uvnitř téže zóny (od firewalld 1.0+ v EL9/EL10 vyžadováno explicitně).',
              explanation:
                'Od přechodu na nftables v EL9 blokuje firewalld ve výchozím stavu i forwardovaný provoz uvnitř jedné zóny, pokud zóna nemá značku <forward/>. Nutné při routování nebo přeposílání mezi dvěma rozhraními ve stejné zóně.',
              category: 'Směrování v EL9+',
              securityImpact: 'info',
              manRef: 'firewalld.zone(5)',
            },
          ],
        },
        {
          id: 'firewalld-custom-service',
          title: 'Vlastní definice služby /etc/firewalld/services/custom-app.xml',
          description:
            'Ručně vytvořený XML popis vlastní služby vyžadující oprávnění 0640, správný SELinux kontext firewalld_etc_rw_t a ověření přes firewall-cmd --check-config.',
          filePath: '/etc/firewalld/services/custom-app.xml',
          owner: 'root',
          mode: '0640',
          selinuxType: 'firewalld_etc_rw_t',
          elVersion: 'both',
          lines: [
            {
              code: '<?xml version="1.0" encoding="utf-8"?>',
              kind: 'comment',
            },
            {
              code: '<service>',
              kind: 'section',
            },
            {
              code: '  <short>{{serviceName}}</short>',
              kind: 'directive',
              paramId: 'svc-short',
            },
            {
              code: '  <description>Vlastní aplikační služba naslouchající na TCP portu {{appPort}}.</description>',
              kind: 'directive',
              paramId: 'svc-description',
            },
            {
              code: '  <port protocol="tcp" port="{{appPort}}"/>',
              kind: 'directive',
              paramId: 'svc-port',
              badge: 'selinux',
            },
            {
              code: '</service>',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'svc-short',
              name: '<short>',
              syntax: '<short>Název</short>',
              recommendedValue: '{{serviceName}}',
              summary:
                'Krátký zobrazovaný název vlastní služby odpovídající názvu XML souboru bez přípony.',
              explanation:
                'Název souboru v /etc/firewalld/services/ (např. custom-app.xml) určuje identifikátor předávaný do --add-service. Po vytvoření nastavte chmod 0640 a restorecon -Rv /etc/firewalld/services.',
              category: 'Definice XML služby',
              securityImpact: 'info',
              selinuxNote:
                'Ručně nakopírovaný XML soubor z /tmp může nést chybný typ user_tmp_t; bez restorecon (firewalld_etc_rw_t) ho firewalld nemusí přečíst.',
              manRef: 'firewalld.service(5)',
            },
            {
              id: 'svc-description',
              name: '<description>',
              syntax: '<description>Textový popis</description>',
              recommendedValue: 'Popis vlastní služby',
              summary:
                'Dokumentační popis účelu služby zobrazovaný nástroji jako firewall-cmd --info-service.',
              explanation:
                'Usnadňuje audit bezpečnostních pravidel týmu správců při kontrole konfigurace firewallu.',
              category: 'Definice XML služby',
              securityImpact: 'info',
              manRef: 'firewalld.service(5)',
            },
            {
              id: 'svc-port',
              name: '<port protocol="..." port="..."/>',
              syntax: '<port protocol="tcp|udp" port="<port>"/>',
              recommendedValue: 'protocol="tcp" port="{{appPort}}"',
              summary:
                'Seznam portů a protokolů sdružených pod definici vlastní služby.',
              explanation:
                'Může obsahovat jeden port i rozsah portů oddělený pomlčkou (např. 8088-8090). Po úpravě vždy spusťte firewall-cmd --check-config a následně firewall-cmd --reload.',
              category: 'Definice XML služby',
              securityImpact: 'info',
              manRef: 'firewalld.service(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['firewalld', 'nftables'],
          packagesEl10: ['firewalld', 'nftables'],
          commands: [
            {
              label: 'Instalace firewalld a nástroje nft',
              command: 'dnf install -y firewalld nftables',
            },
          ],
          notes:
            'Na AlmaLinuxu 9 i 10 je firewalld výchozím správcem firewallu s nftables backendem (DNF 4.20). V EL10 byly nástroje iptables a ipset z distribuce odstraněny.',
        },
        etcFiles: [
          {
            path: '/etc/firewalld/firewalld.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'firewalld_etc_rw_t',
            purpose:
              'Globální parametry firewalld (DefaultZone, FirewallBackend=nftables, LogDenied).',
          },
          {
            path: '/etc/firewalld/zones/public.xml',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'firewalld_etc_rw_t',
            purpose:
              'Trvalá pravidla zóny public (služby, porty, rich rules, forward-port).',
          },
          {
            path: '/etc/firewalld/services/custom-app.xml',
            owner: 'root',
            mode: '0640',
            selinuxContext: 'firewalld_etc_rw_t',
            purpose:
              'Vlastní XML definice služby (vyžaduje oprávnění 0640 a SELinux typ firewalld_etc_rw_t).',
          },
        ],
        syntaxValidation: [
          {
            label: 'Validace syntaxe všech XML a konfiguračních souborů firewalld',
            command: 'firewall-cmd --check-config',
            severity: 'verify',
            note: 'Ověří firewalld.conf, zóny i vlastní služby v /etc/firewalld/ bez narušení běžícího provozu.',
          },
          {
            label: 'Nastavení oprávnění 0640 a SELinux kontextu pro vlastní službu',
            command:
              'chmod 0640 /etc/firewalld/services/{{serviceName}}.xml && restorecon -Rv /etc/firewalld/services',
            severity: 'warning',
          },
          {
            label: 'Načtení trvalé konfigurace do běžícího stavu (runtime)',
            command: 'firewall-cmd --reload',
            severity: 'normal',
            note: 'Pozor: změny zadané bez --permanent po --reload zmizí. Pro uložení otestovaného runtime stavu použijte --runtime-to-permanent.',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/firewalld(/.*)?',
              type: 'firewalld_etc_rw_t',
              description:
                'Konfigurační soubory a XML definice v /etc/firewalld/ (nutno obnovit pomocí restorecon po ručním editování).',
            },
          ],
          booleans: [],
          ports: [
            {
              type: 'http_port_t',
              proto: 'tcp',
              port: '{{appPort}}',
              note: 'Registrace nezařazeného portu (např. 8088). Porty již definované v politice — např. 8080 (http_cache_port_t) nebo 443/8443 (http_port_t) — nelze přidat přes -a, nutné je použít -m.',
            },
          ],
          commands: [
            {
              label: 'Obnovení SELinux kontextů konfiguračních souborů firewalld',
              command: 'restorecon -Rv /etc/firewalld',
            },
            {
              label: 'Povolení vlastního portu služby i v SELinux politice',
              command: 'semanage port -a -t http_port_t -p tcp {{appPort}}',
              note: 'Vyžaduje policycoreutils-python-utils. Pro již definované porty jako 8080 (http_cache_port_t) nebo 443/8443 (http_port_t) MUSÍTE místo -a použít přepínač -m (modify), jinak semanage selže s chybou ValueError: Port already defined.',
            },
          ],
          troubleshooting: [
            {
              label: 'Ověření SELinux kontextů v /etc/firewalld/services/',
              command: 'ls -Z /etc/firewalld/services/',
              severity: 'verify',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['ssh', 'custom-app'],
          ports: ['{{appPort}}/tcp', '{{forwardPort}}/tcp', '{{adminPort}}/tcp'],
          commands: [
            {
              label: 'Trvalé povolení vlastní služby v zóně',
              command:
                'firewall-cmd --zone={{zoneName}} --permanent --add-service={{serviceName}}',
            },
            {
              label: 'Trvalé povolení veřejného portu aplikace v zóně',
              command:
                'firewall-cmd --zone={{zoneName}} --permanent --add-port={{appPort}}/tcp',
            },
            {
              label: 'Přidání rich rule pro důvěryhodnou podsíť (port správy)',
              command:
                'firewall-cmd --zone={{zoneName}} --permanent --add-rich-rule=\'rule family="ipv4" source address="{{trustedCidr}}" port port="{{adminPort}}" protocol="tcp" accept\'',
              note: 'Správní port {{adminPort}} nepřidávejte globálně pomocí --add-port, jinak rich rule omezení ztratí účinek.',
            },
            {
              label: 'Nastavení přesměrování portu (port-forwarding)',
              command:
                'firewall-cmd --zone={{zoneName}} --permanent --add-forward-port=port={{forwardPort}}:proto=tcp:toport={{appPort}}',
            },
            {
              label: 'Uložení běžícího (runtime) nastavení do trvalé konfigurace',
              command: 'firewall-cmd --runtime-to-permanent',
              severity: 'verify',
              note: 'Nejprve otestujte pravidlo bez --permanent (pokud si odříznete SSH, restart vrátí původní stav), pak uložte tímto příkazem.',
            },
            {
              label: 'Aplikace trvalých změn bez přerušení navázaných spojení',
              command: 'firewall-cmd --reload',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Povolení a spuštění služby firewalld',
            command: 'systemctl enable --now firewalld',
            severity: 'normal',
          },
          {
            label: 'Trvalé přiřazení rozhraní k zóně přímo v NetworkManageru',
            command: 'nmcli con mod {{iface}} connection.zone {{zoneName}}',
            severity: 'warning',
            note: 'NetworkManager vlastní vazbu rozhraní na zónu — bez nastavení přes nmcli může reboot rozhraní vrátit do výchozí zóny profilu.',
          },
          {
            label: 'Výpis aktivních zón a kompletní konfigurace všech zón',
            command:
              'firewall-cmd --get-active-zones && firewall-cmd --list-all-zones',
            severity: 'verify',
          },
          {
            label: 'Kontrola vygenerovaných pravidel přímo v jádře nftables',
            command: 'nft list ruleset',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Úplné odstranění iptables, ip6tables, ipset, ebtables a arptables v EL10',
          el9Behavior:
            'EL9 stále poskytuje balíčky iptables-nft a ipset pro zpětnou kompatibilitu starších skriptů nad vrstvou nftables.',
          el10Behavior:
            'EL10 kompletně odstraňuje iptables, ip6tables, ipset, ebtables i arptables. Jediným podporovaným stackem je firewalld a nativní nftables.',
          impact: 'breaking',
          actionHint:
            'Veškeré starší skripty a Ansible úlohy přepište na firewall-cmd (případně firewall-cmd --permanent --new-ipset) nebo nativní příkaz nft.',
        },
        {
          title: 'Odstranění direktivy AllowZoneDrifting',
          el9Behavior:
            'AllowZoneDrifting byl v EL9 odstraněn; zóny již nemohou nechtěně předávat provoz do DefaultZone.',
          el10Behavior:
            'Chování zachováno i v EL10 — přísná izolace zón a explicitní <forward/> pro směrování.',
          impact: 'info',
        },
        {
          title: 'Vlastnictví přiřazení zóny přes NetworkManager (nmcli)',
          el9Behavior:
            'NetworkManager ukládá zónu do keyfile profilu (/etc/NetworkManager/system-connections/).',
          el10Behavior:
            'V EL10 jsou ifcfg soubory zcela odstraněny; jediným zdrojem pravdy pro síťové rozhraní je NM keyfile (nmcli con mod ... connection.zone).',
          impact: 'security',
        },
      ],
      officialLinks: [
        {
          title: 'AlmaLinux Wiki: Základy a konfigurace firewalld',
          url: 'https://wiki.almalinux.org/series/system/SystemSeriesA02',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'RHEL 9: Používání a konfigurace firewalld',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_firewalls_and_packet_filters/using-and-configuring-firewalld_firewall-packet-filters',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 9: Začínáme s nftables',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_firewalls_and_packet_filters/getting-started-with-nftables_firewall-packet-filters',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Předdefinované služby firewalld',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-predefined_firewalld_services',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'selinux',
      title: 'SELinux (/etc/selinux/config), kontexty, porty, booleany a audit',
      description:
        'Správa režimů SELinuxu v EL9/EL10 (sestatus, getenforce, setenforce a povinné vypínání přes grubby selinux=0), trvalého mapování kontextů v file_contexts.local, správy portů a booleanů (getsebool, setsebool -P) a diagnostiky AVC zamítnutí pomocí ausearch, audit2why a sealert.',
      variables: [
        {
          key: 'webRoot',
          label: 'Vlastní adresář dat aplikace',
          defaultValue: '/srv/webapp',
          kind: 'path',
          placeholder: '/srv/webapp',
          hint: 'Absolutní cesta adresáře pro semanage fcontext a restorecon',
        },
        {
          key: 'selinuxType',
          label: 'SELinux typ obsahu',
          defaultValue: 'httpd_sys_content_t',
          kind: 'identifier',
          placeholder: 'httpd_sys_content_t',
          hint: 'Cílový SELinux typ souboru (např. httpd_sys_content_t, samba_share_t)',
        },
        {
          key: 'appPort',
          label: 'Nestandardní TCP port',
          defaultValue: '8088',
          kind: 'port',
          placeholder: '8088',
          hint: 'Číslo nezařazeného TCP portu bez přípony protokolu (1–65535; např. 8088 místo obsazeného 8080)',
        },
        {
          key: 'portType',
          label: 'SELinux portový typ',
          defaultValue: 'http_port_t',
          kind: 'identifier',
          placeholder: 'http_port_t',
          hint: 'Např. http_port_t, ssh_port_t, websm_port_t',
        },
        {
          key: 'boolName',
          label: 'Název SELinux booleanu',
          defaultValue: 'httpd_can_network_connect',
          kind: 'identifier',
          placeholder: 'httpd_can_network_connect',
          hint: 'Název přepínače politiky SELinux (např. httpd_can_network_connect)',
        },
      ],
      scenarios: [
        {
          id: 'selinux-config-main',
          title: 'Hlavní konfigurace /etc/selinux/config a přepínání režimů',
          description:
            'Nastavení režimu vynucování (enforcing/permissive) a politiky targeted, včetně kritického rozdílu v EL9/EL10 při úplném vypínání přes grubby.',
          filePath: '/etc/selinux/config',
          owner: 'root',
          mode: '0644',
          selinuxType: 'selinux_config_t',
          elVersion: 'both',
          lines: [
            {
              code: '# /etc/selinux/config — řízení stavu a typu politiky SELinux',
              kind: 'comment',
            },
            {
              code: '# SELINUX= může nabývat hodnot: enforcing, permissive (disabled samotné v EL9/EL10 nestačí)',
              kind: 'comment',
            },
            {
              code: 'SELINUX=enforcing',
              kind: 'directive',
              paramId: 'selinux-mode',
              badge: 'critical',
            },
            { code: '', kind: 'blank' },
            {
              code: '# SELINUXTYPE= určuje použitou politiku (targeted nebo mls)',
              kind: 'comment',
            },
            {
              code: 'SELINUXTYPE=targeted',
              kind: 'directive',
              paramId: 'selinux-type',
              badge: 'selinux',
            },
            { code: '', kind: 'blank' },
            {
              code: '# Trvalé vypnutí jádrového LSM modulu v EL9/EL10 vyžaduje parametr jádra:',
              kind: 'comment',
            },
            {
              code: '# grubby --update-kernel ALL --args selinux=0',
              kind: 'comment',
              paramId: 'selinux-grubby-disable',
              badge: 'el10',
            },
          ],
          parameters: [
            {
              id: 'selinux-mode',
              name: 'SELINUX',
              syntax: 'SELINUX=enforcing|permissive',
              defaultValue: 'enforcing',
              recommendedValue: 'enforcing',
              summary:
                'Určuje výchozí režim SELinuxu po startu systému (enforcing blokuje a loguje, permissive pouze loguje).',
              explanation:
                'V produkčním prostředí vždy ponechte enforcing (aktuální režim a stav politiky ověříte příkazy getenforce a sestatus). Pro dočasné ladění podezřelého problému použijte příkaz setenforce 0 (přepne systém do permissive do příštího restartu) a okamžitě kontrolujte AVC záznamy. Kritická změna od EL9: nastavení SELINUX=disabled v tomto souboru již samo o sobě SELinux v jádře nevypne (systém nastartuje se zapnutými LSM hooky bez politiky). Pro případné znovuzapnutí po dřívějším selinux=0 nejprve přepněte na SELINUX=permissive, vytvořte /.autorelabel (fixfiles -F onboot), restartujte a teprve po kompletním přeznačení nastavte enforcing.',
              category: 'Režim politiky',
              securityImpact: 'critical',
              el10Note:
                'Jak v EL9, tak v EL10 vyžaduje úplné vypnutí SELinuxu zápis parametru jádra selinux=0 přes grubby.',
              manRef: 'selinux_config(5)',
            },
            {
              id: 'selinux-type',
              name: 'SELINUXTYPE',
              syntax: 'SELINUXTYPE=targeted|mls',
              defaultValue: 'targeted',
              recommendedValue: 'targeted',
              summary:
                'Vybírá adresář politiky pod /etc/selinux/ — standardem je targeted.',
              explanation:
                'Politika targeted izoluje vybrané síťové démony a citlivé procesy (httpd_t, sshd_t, smbd_t), zatímco běžní interaktivní uživatelé běží v neomezené doméně unconfined_t (lze zpřísnit přes semanage login). Politika mls je určena pro specializované víceúrovňové zabezpečení.',
              category: 'Typ politiky',
              securityImpact: 'info',
              selinuxNote:
                'Změna SELINUXTYPE vyžaduje nainstalovaný odpovídající balíček politiky a úplné přeznačení souborového systému při restartu.',
              manRef: 'selinux(8)',
            },
            {
              id: 'selinux-grubby-disable',
              name: 'Parametr jádra selinux=0 (grubby)',
              syntax: 'grubby --update-kernel ALL --args selinux=0',
              defaultValue: 'Není nastaveno (SELinux aktivní)',
              recommendedValue: 'Pouze v krajní nouzi (jinak SELINUX=permissive)',
              summary:
                'Jediný podporovaný způsob úplného vypnutí SELinuxu v jádře AlmaLinuxu 9 a 10.',
              explanation:
                'Od RHEL/AlmaLinuxu 9 byla podpora runtime deaktivace SELinuxu v jádře po spuštění init odstraněna. Chcete-li SELinux zcela vyřadit z paměti jádra, musíte předat selinux=0 přes grubby --update-kernel ALL --args selinux=0 a restartovat. Pro bezpečný návrat použijte grubby --update-kernel ALL --remove-args selinux, nastavte SELINUX=permissive + fixfiles -F onboot, restartujte a následně přepněte na enforcing.',
              category: 'Parametry zavaděče',
              securityImpact: 'critical',
              el10Note:
                'Stejný postup přes grubby platí i na AlmaLinuxu 10 s BLS (Boot Loader Specification).',
              manRef: 'grubby(8)',
            },
          ],
        },
        {
          id: 'selinux-file-contexts-local',
          title: 'Trvalé kontexty v /etc/selinux/targeted/contexts/files/file_contexts.local',
          description:
            'Lokální databáze regulárních výrazů pro semanage fcontext, která zaručuje zachování SELinux štítků i při hromadném spuštění restorecon.',
          filePath: '/etc/selinux/targeted/contexts/files/file_contexts.local',
          owner: 'root',
          mode: '0644',
          selinuxType: 'file_context_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Tento soubor je automaticky generován příkazem semanage fcontext',
              kind: 'comment',
            },
            {
              code: '{{webRoot}}(/.*)?    system_u:object_r:{{selinuxType}}:s0',
              kind: 'directive',
              paramId: 'fcontext-rule',
              badge: 'selinux',
            },
            {
              code: '/var/lib/customapp(/.*)?    system_u:object_r:var_lib_t:s0',
              kind: 'directive',
              paramId: 'fcontext-persistence',
              badge: 'selinux',
            },
          ],
          parameters: [
            {
              id: 'fcontext-rule',
              name: 'Pravidlo fcontext (<cesta>(/.*)? -> typ)',
              syntax: "semanage fcontext -a -t <typ> '<cesta>(/.*)?'",
              recommendedValue:
                "{{webRoot}}(/.*)? system_u:object_r:{{selinuxType}}:s0",
              summary:
                'Definuje trvalé přiřazení SELinux typu pro cílový adresář a veškerý jeho obsah.',
              explanation:
                'Samotný příkaz chcon změní pouze rozšířený atribut (xattr) na aktuálním souboru — při nejbližším restorecon nebo přeznačení disku však změna zmizí. Správný postup je vždy zapsat pravidlo přes semanage fcontext -a -t <typ> \'/cesta(/.*)?\' a následně jej aplikovat pomocí restorecon -Rv /cesta. Pozor také na příkaz mv, který zachová zdrojový kontext (např. user_tmp_t), zatímco cp přebere kontext cílového adresáře.',
              category: 'Kontexty souborů',
              securityImpact: 'critical',
              selinuxNote:
                'Regulární výraz (/.*)? pokryje jak samotný kořenový adresář, tak rekurzivně všechny podadresáře a soubory uvnitř.',
              manRef: 'semanage-fcontext(8)',
            },
            {
              id: 'fcontext-persistence',
              name: 'file_contexts.local vs chcon a ekvivalence (-e)',
              syntax:
                'semanage fcontext -a -e /var/www <cesta> && restorecon -Rv <cesta>',
              recommendedValue: 'semanage fcontext -C -l (výpis vlastních pravidel)',
              summary:
                'Odděluje lokální úpravy správce od distribuční politiky a umožňuje klonovat pravidla ekvivalencí (-e).',
              explanation:
                'Soubor file_contexts.local má přednost před základním file_contexts a přežije aktualizace balíčku selinux-policy-targeted. Pokud přesouváte celý komplexní strom (např. /var/www na nové umístění včetně podsložek cgi-bin a html), použijte ekvivalenci semanage fcontext -a -e /var/www /srv/webapp. Aktuální plánovaný kontext bez změny ověříte přes matchpathcon.',
              category: 'Kontexty souborů',
              securityImpact: 'info',
              manRef: 'restorecon(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: [
            'selinux-policy-targeted',
            'policycoreutils',
            'policycoreutils-python-utils',
            'setroubleshoot-server',
            'audit',
          ],
          packagesEl10: [
            'selinux-policy-targeted',
            'policycoreutils',
            'policycoreutils-python-utils',
            'setroubleshoot-server',
            'audit',
          ],
          commands: [
            {
              label:
                'Instalace nástrojů pro správu a diagnostiku SELinuxu (chybí v minimální instalaci)',
              command:
                'dnf install -y policycoreutils-python-utils setroubleshoot-server audit',
            },
          ],
          notes:
            'DŮLEŽITÉ: V minimální instalaci AlmaLinuxu 9 i 10 balíčky policycoreutils-python-utils (semanage, audit2why, audit2allow) a setroubleshoot-server (sealert) nejsou předinstalovány — doinstalujte je před správou kontextů a portů.',
        },
        etcFiles: [
          {
            path: '/etc/selinux/config',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'selinux_config_t',
            purpose:
              'Základní konfigurace SELINUX (enforcing/permissive) a SELINUXTYPE (targeted).',
          },
          {
            path: '/etc/selinux/targeted/contexts/files/file_contexts.local',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'file_context_t',
            purpose:
              'Trvalá vlastní pravidla pro kontexty souborů spravovaná příkazem semanage fcontext.',
          },
          {
            path: '/etc/audit/auditd.conf',
            owner: 'root',
            mode: '0640',
            selinuxContext: 'auditd_etc_t',
            purpose:
              'Konfigurace démona auditd ukládajícího SELinux AVC zamítnutí do /var/log/audit/audit.log.',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola celkového stavu, režimu a typu politiky SELinux',
            command: 'sestatus && getenforce',
            severity: 'verify',
          },
          {
            label: 'Ověření očekávaného kontextu dle platných pravidel fcontext',
            command: 'matchpathcon {{webRoot}}',
            severity: 'verify',
          },
          {
            label: 'Výpis pouze lokálních vlastních pravidel kontextů a portů',
            command: 'semanage fcontext -C -l && semanage port -C -l',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{webRoot}}(/.*)?',
              type: 'httpd_sys_content_t',
              description:
                'Trvalý SELinux kontext aplikovaný na vlastní datový adresář a všechny soubory uvnitř (typ upravte dle cílové služby).',
            },
          ],
          booleans: [
            {
              name: 'httpd_can_network_connect',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje procesům v doméně httpd_t navazovat odchozí síťová TCP spojení (reverzní proxy, externí API); stav čtete přes getsebool a trvale měníte příkazem setsebool -P.',
            },
          ],
          ports: [
            {
              type: 'http_port_t',
              proto: 'tcp',
              port: '{{appPort}}',
              note: 'Přiřazení nezařazeného portu (např. 8088) přes -a; pro již definované porty jako 8080 (http_cache_port_t) nebo 443/8443 (http_port_t) použijte přepínač -m místo -a.',
            },
          ],
          commands: [
            {
              label: 'Trvalé přidání fcontext pravidla a aplikace na soubory',
              command:
                "semanage fcontext -a -t {{selinuxType}} '{{webRoot}}(/.*)?' && restorecon -Rv {{webRoot}}",
            },
            {
              label: 'Registrace nestandardního portu v SELinux politice',
              command: 'semanage port -a -t {{portType}} -p tcp {{appPort}}',
              note: 'Pokud je port již definován pod jiným SELinux typem — např. 8080 (http_cache_port_t) nebo 443/8443 (http_port_t) — MUSÍTE nahradit -a přepínačem -m (modify), jinak příkaz selže s ValueError: Port already defined.',
            },
            {
              label: 'Trvalé přepnutí SELinux booleanu (-P přežije restart)',
              command:
                'setsebool -P {{boolName}} on && getsebool {{boolName}}',
            },
          ],
          troubleshooting: [
            {
              label: 'Výpis čerstvých AVC zamítnutí z auditního logu',
              command: 'ausearch -m AVC,USER_AVC,SELINUX_ERR -ts recent',
              severity: 'verify',
              note: 'Když běží auditd (výchozí stav), AVC záznamy NEJSOU v dmesg, ale výhradně v /var/log/audit/audit.log.',
            },
            {
              label: 'Lidsky čitelné vysvětlení příčiny AVC zamítnutí',
              command: 'ausearch -m AVC -ts recent | audit2why',
              severity: 'verify',
            },
            {
              label: 'Analýza logu a konkrétní návrhy oprav přes sealert',
              command: 'sealert -a /var/log/audit/audit.log',
              severity: 'normal',
              note: 'Vyžaduje nainstalovaný balíček setroubleshoot-server.',
            },
            {
              label: 'Kontrola SELinux domén běžících procesů a štítků adresáře',
              command: 'ps -eZ | grep -E "httpd|nginx|sshd" && ls -Zd {{webRoot}}',
              severity: 'verify',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'SELinux řídí povinnou kontrolu přístupu (MAC) na úrovni procesů, souborů a portových štítků jádra; filtrování síťových paketů na rozhraních řeší firewalld v sousední podkapitole.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Dočasné přepnutí do Permissive pro ověření příčiny chyby',
            command: 'setenforce 0',
            severity: 'warning',
            note: 'Používejte jen krátkodobě pro testování — po restartu se načte hodnota z /etc/selinux/config.',
          },
          {
            label: 'Návrat zpět do vynucujícího režimu Enforcing',
            command: 'setenforce 1 && getenforce',
            severity: 'verify',
          },
          {
            label: 'Úplné vypnutí SELinuxu v jádře EL9/EL10 přes grubby',
            command: 'grubby --update-kernel ALL --args selinux=0',
            severity: 'warning',
            note: 'Samotná úprava SELINUX=disabled nestačí — parametr jádra selinux=0 vyžaduje restart.',
          },
          {
            label: 'Bezpečné znovuzapnutí SELinuxu (odstranění selinux=0 + přeznačení)',
            command:
              'grubby --update-kernel ALL --remove-args selinux && fixfiles -F onboot',
            severity: 'warning',
            note: 'Před restartem nastavte v /etc/selinux/config nejprve SELINUX=permissive, jinak hrozí pád startu systemd před přeznačením; po bootu přepněte na enforcing.',
          },
          {
            label: 'Ověření běhu auditní služby auditd',
            command: 'systemctl enable --now auditd && systemctl status auditd',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Zákaz vypínání SELinuxu pouze přes SELINUX=disabled (EL9 i EL10)',
          el9Behavior:
            'EL9 odstranil runtime odpojení SELinuxu jádrem — bez parametru selinux=0 zůstávají LSM hooky aktivní bez politiky.',
          el10Behavior:
            'EL10 chování plně zachovává; úplná deaktivace je možná výhradně parametrem jádra přes grubby --update-kernel ALL --args selinux=0.',
          impact: 'breaking',
          actionHint:
            'Pro testování místo vypínání vždy používejte setenforce 0 nebo SELINUX=permissive, abyste nepřišli o kontexty nových souborů.',
        },
        {
          title: 'Chybějící semanage, audit2why a sealert v minimální instalaci',
          el9Behavior:
            'Minimální instalace neobsahuje policycoreutils-python-utils ani setroubleshoot-server.',
          el10Behavior:
            'Stejné chování i v EL10 — pro příkazy semanage, audit2why a sealert je nutné balíčky doinstalovat.',
          impact: 'info',
          actionHint:
            'Po instalaci systému přidejte dnf install -y policycoreutils-python-utils setroubleshoot-server.',
        },
        {
          title: 'Souběh SELinuxu a výchozího systemd sandboxingu v EL10',
          el9Behavior:
            'Řada jednotek (např. httpd.service) spoléhá primárně na omezení SELinux doménou.',
          el10Behavior:
            'EL10 přidává do vybraných systemd služeb výchozí sandbox (např. httpd.service má ProtectHome=read-only), takže zamítnutí přístupu může způsobit systemd i bez AVC záznamu.',
          impact: 'security',
          actionHint:
            'Pokud je ausearch -m AVC prázdný, zkontrolujte drop-in limity jednotky přes systemctl cat <služba>.',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Změna stavů a režimů SELinuxu (včetně grubby selinux=0)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/changing-selinux-states-and-modes_using-selinux',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 9: Řešení problémů souvisejících se SELinuxem (ausearch/sealert)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/troubleshooting-problems-related-to-selinux_using-selinux',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 9: Správa omezených a neomezených uživatelů v SELinuxu',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/managing-confined-and-unconfined-users_using-selinux',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Začínáme se SELinuxem',
          url: 'https://docs.redhat.com/en/documentation/Red_Hat_Enterprise_Linux/10/html/using_selinux/getting-started-with-selinux',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'RHEL 10: Přepnutí SELinuxu do režimu Enforcing',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-changing_selinux_to_enforcing_mode',
          source: 'RHEL 10 Docs',
        },
      ],
    },
  ],
};
