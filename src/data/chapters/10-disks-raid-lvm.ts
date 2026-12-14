import type { Chapter } from '../../types/content';

export const disksRaidLvmChapter: Chapter = {
  id: 'ch-10',
  number: 10,
  slug: 'disky-raid-lvm',
  category: 'system',
  title: 'Disky, RAID a LVM',
  subtitle:
    'Trvalé připojování v /etc/fstab (XFS/ext4), softwarový RAID /etc/mdadm.conf s dracut a správa LVM včetně system.devices',
  summary:
    'Praktická správa blokových zařízení na AlmaLinuxu 9 a 10: ověření /etc/fstab pomocí findmnt --verify a systemd-fstab-generator, softwarová pole mdadm s přegenerováním initramfs přes dracut -f a povolený LVM devices file v /etc/lvm/lvm.conf.',
  keyPaths: [
    '/etc/fstab',
    '/etc/mdadm.conf',
    '/etc/sysconfig/raid-check',
    '/etc/lvm/lvm.conf',
    '/etc/lvm/devices/system.devices',
  ],
  defaultPorts: [],
  subtopics: [
    {
      id: 'fstab-xfs',
      title: '/etc/fstab, XFS/ext4 a automatické připojování',
      description:
        'Konfigurace trvalých i na vyžádání připojovaných svazků v /etc/fstab, volby nofail a x-systemd.automount, rozdíly mezi XFS a ext4 a SELinux označování vlastních přípojných bodů.',
      variables: [
        {
          key: 'mountPoint',
          label: 'Přípojný bod (mountpoint)',
          defaultValue: '/srv/data',
          kind: 'path',
          placeholder: '/srv/data',
          hint: 'Absolutní cesta přípojného bodu začínající / bez mezer',
        },
        {
          key: 'blockDevice',
          label: 'Blokové zařízení / oddíl',
          defaultValue: '/dev/sdb1',
          kind: 'path',
          placeholder: '/dev/sdb1',
          hint: 'Např. /dev/sdb1, /dev/nvme0n1p1 nebo /dev/vg_data/lv_app',
        },
        {
          key: 'fsLabel',
          label: 'Štítek (LABEL) svazku',
          defaultValue: 'data_vol',
          kind: 'identifier',
          placeholder: 'data_vol',
          hint: 'Identifikátor oddílu (začíná písmenem nebo _, jen a-z, A-Z, 0-9, _ a -)',
        },
        {
          key: 'selinuxType',
          label: 'SELinux typ obsahu',
          defaultValue: 'httpd_sys_content_t',
          kind: 'identifier',
          placeholder: 'httpd_sys_content_t',
          hint: 'SELinux kontext pro službu využívající přípojný bod',
        },
      ],
      scenarios: [
        {
          id: 'fstab-xfs-persistent',
          title: 'Trvalé připojení XFS a ext4 v /etc/fstab',
          description:
            'Produkční záznamy v /etc/fstab využívající stabilní UUID/LABEL identifikátory, volbu nofail pro ochranu startu systému a správné hodnoty 6. sloupce fs_passno.',
          filePath: '/etc/fstab',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# /etc/fstab — tabulka staticky připojovaných souborových systémů',
              kind: 'comment',
            },
            {
              code: '# Struktura: <zařízení>  <mountpoint>  <typ>  <volby>  <dump>  <fs_passno>',
              kind: 'comment',
            },
            { code: '', kind: 'blank' },
            {
              code: 'UUID=a8e4c1d2-7b30-4f19-9a11-2c4d6e8f0001  /  xfs  defaults  0  0',
              kind: 'directive',
              paramId: 'fstab-fs-spec',
            },
            {
              code: 'LABEL={{fsLabel}}  {{mountPoint}}  xfs  defaults,nofail  0  0',
              kind: 'directive',
              paramId: 'fstab-xfs-options',
              badge: 'critical',
            },
            {
              code: 'UUID=d4b7a910-3e51-4c22-8f04-91a2b3c4d5e6  /var/backups  ext4  defaults,nofail,nodev,nosuid  0  2',
              kind: 'directive',
              paramId: 'fstab-ext4-passno',
              badge: 'security',
            },
            {
              code: '# Po každé úpravě /etc/fstab ověřte syntaxi: findmnt --verify --verbose && systemctl daemon-reload',
              kind: 'comment',
              paramId: 'fstab-systemd-generator',
            },
          ],
          parameters: [
            {
              id: 'fstab-fs-spec',
              name: 'UUID= / LABEL= (1. pole fs_spec)',
              syntax: 'UUID=<uuid> | LABEL=<štítek> | /dev/mapper/<vg>-<lv>',
              defaultValue: 'UUID=<zjištěno přes blkid>',
              recommendedValue: 'LABEL={{fsLabel}}',
              summary:
                'Stabilní identifikátor oddílu nezávislý na pořadí detekce disků jádrem.',
              explanation:
                'V /etc/fstab nikdy nepoužívejte holé názvy typu /dev/sdb1 pro fyzické disky, protože po přidání řadiče nebo změně pořadí NVMe/SCSI sběrnice se písmeno disku změní a systém připojí chybný svazek nebo nenabootuje. Stabilní UUID zjistíte příkazem lsblk -f nebo blkid /dev/sdb1. Výjimkou jsou deterministické cesty /dev/mapper/vg-lv u LVM nebo UUID/LABEL.',
              category: 'Identifikace zařízení',
              securityImpact: 'critical',
              manRef: 'fstab(5)',
            },
            {
              id: 'fstab-xfs-options',
              name: 'xfs + defaults,nofail (fs_vfstype a fs_mntops)',
              syntax: '<mountpoint>  xfs  defaults,nofail  0  0',
              defaultValue: 'defaults',
              recommendedValue: '{{mountPoint}} xfs defaults,nofail 0 0',
              summary:
                'Výchozí souborový systém AlmaLinuxu s ochranou proti selhání startu při chybějícím datovém disku.',
              explanation:
                'XFS je výchozím souborovým systémem na AlmaLinuxu 9 i 10 a podporuje pouze online zvětšování příkazem xfs_growfs — existující XFS svazek NELZE zmenšit (shrink). Volba nofail u všech vedlejších (nekořenových) datových disků zabrání tomu, aby výpadek nebo odpojení disku poslalo start systému do dracut/systemd emergency shellu.',
              category: 'Souborový systém a odolnost',
              securityImpact: 'critical',
              selinuxNote:
                'Nově připojený nestandardní adresář (např. /srv/data) získá výchozí kontext default_t nebo unlabeled_t, který démoni jako httpd či smbd nesmí číst. Nastavte trvalý kontext pomocí semanage fcontext -a -t httpd_sys_content_t \'/srv/data(/.*)?\' && restorecon -Rv /srv/data.',
              el10Note:
                'V AlmaLinuxu 10 vyžaduje mkfs.xfs minimální velikost svazku 300 MB a podpora zastaralého formátu XFS V4 (bez CRC) byla v jádře i nástrojích zcela odstraněna.',
              manRef: 'xfs(5)',
            },
            {
              id: 'fstab-ext4-passno',
              name: 'ext4 + nodev,nosuid a fs_passno (6. pole)',
              syntax: '<typ>  <volby>,nodev,nosuid  0  <0|1|2>',
              defaultValue: '0',
              recommendedValue: '0 2 (pro ext4) / 0 0 (pro XFS)',
              summary:
                'Bezpečnostní omezení speciálních souborů a SUID bitů spolu s pořadím kontroly fsck při bootu.',
              explanation:
                'Parametry nodev a nosuid na datových a záložních oddílech brání zneužití znakových/blokových zařízení a SUID binárek z uživatelských či zálohovaných svazků. Šesté pole fs_passno ponechte u XFS na hodnotě 0 (kontrola konzistence probíhá v jádru při mountu a fsck.xfs je prázdná operace). U ext4 nastavte 1 pouze pro kořenový svazek / a 2 pro ostatní ext4 svazky.',
              category: 'Bezpečnost a fsck',
              securityImpact: 'warning',
              el10Note:
                'Pro oddíly menší než 300 MB v AlmaLinuxu 10 použijte právě ext4, protože mkfs.xfs takto malé svazky odmítne vytvořit.',
              manRef: 'fsck(8)',
            },
            {
              id: 'fstab-systemd-generator',
              name: 'systemd-fstab-generator a ověření',
              syntax: 'findmnt --verify --verbose && systemctl daemon-reload',
              recommendedValue: 'findmnt --verify --verbose',
              summary:
                'Dynamické generování .mount jednotek z /etc/fstab a kontrola syntaxe před restartem.',
              explanation:
                'Na AlmaLinuxu 9 a 10 nečte připojení při startu pouze skript, ale generátor systemd-fstab-generator, který překládá řádky /etc/fstab na dočasné jednotky v /run/systemd/generator/. Po každé úpravě /etc/fstab nejprve spusťte findmnt --verify --verbose pro odhalení překlepů, poté systemctl daemon-reload pro přegenerování mount jednotek a nakonec mount -a.',
              category: 'Validace systemd',
              securityImpact: 'info',
              manRef: 'systemd-fstab-generator(8)',
            },
          ],
        },
        {
          id: 'fstab-automount-netdev',
          title: 'Připojování na vyžádání (x-systemd.automount), _netdev a swap',
          description:
            'Odložené připojování svazků pomocí systemd automount jednotek, čekání na síť u vzdálených úložišť a priorita odkládacího prostoru swap.',
          filePath: '/etc/fstab',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Připojení na vyžádání s automatickým odpojením po 5 minutách nečinnosti',
              kind: 'comment',
            },
            {
              code: 'LABEL={{fsLabel}}  {{mountPoint}}  xfs  defaults,nofail,x-systemd.automount,x-systemd.idle-timeout=300,x-systemd.device-timeout=10s  0  0',
              kind: 'directive',
              paramId: 'fstab-x-systemd-automount',
              badge: 'security',
            },
            { code: '', kind: 'blank' },
            {
              code: '# Příklad síťového nebo iSCSI svazku (řazení po network-online.target)',
              kind: 'comment',
            },
            {
              code: '# nas.example.cz:/export/data  /mnt/nas  nfs4  _netdev,nofail,noatime  0  0',
              kind: 'comment',
              paramId: 'fstab-netdev',
            },
            { code: '', kind: 'blank' },
            {
              code: '# Odkládací prostor (swap) s explicitní prioritou',
              kind: 'comment',
            },
            {
              code: 'UUID=b1c2d3e4-5f6a-4789-9012-abcdef123456  none  swap  defaults,pri=10  0  0',
              kind: 'directive',
              paramId: 'fstab-swap-pri',
            },
          ],
          parameters: [
            {
              id: 'fstab-x-systemd-automount',
              name: 'x-systemd.automount a timeouty',
              syntax:
                'x-systemd.automount,x-systemd.idle-timeout=300,x-systemd.device-timeout=10s',
              recommendedValue:
                'nofail,x-systemd.automount,x-systemd.idle-timeout=300',
              summary:
                'Vytvoří systemd .automount jednotku, která svazek připojí až při prvním přístupu do adresáře.',
              explanation:
                'Volba x-systemd.automount výrazně zrychluje a zabezpečuje boot systému, protože přípojný bod je v systemd hlídán jednotkou typu automount a reálné zařízení se připojí až v okamžiku prvního otevření souboru. Volba x-systemd.device-timeout=10s zkrátí výchozí 90s čekání na chybějící disk a idle-timeout=300 odpojí neaktivní svazek po 5 minutách.',
              category: 'Systemd mount volby',
              securityImpact: 'info',
              manRef: 'systemd.mount(5)',
            },
            {
              id: 'fstab-netdev',
              name: '_netdev (síťová závislost)',
              syntax: '_netdev,nofail',
              recommendedValue: '_netdev,nofail',
              summary:
                'Vynutí řazení připojení až po dosažení cíle network-online.target a odpojení před vypnutím sítě.',
              explanation:
                'Pro svazky přes iSCSI, NFS nebo CIFS musí být v /etc/fstab uvedena volba _netdev (systemd sice některé síťové FS rozpozná automaticky, ale u iSCSI blokových zařízení s XFS/ext4 je _netdev nezbytné). Bez _netdev se systém pokusí připojit disk dříve než naběhne síťové rozhraní, nebo při vypnutí nejprve shodí síť a připojení zamrzne.',
              category: 'Síťová úložiště',
              securityImpact: 'warning',
              manRef: 'systemd.mount(5)',
            },
            {
              id: 'fstab-swap-pri',
              name: 'swap a pri=<číslo>',
              syntax: 'UUID=<uuid>  none  swap  defaults,pri=10  0  0',
              defaultValue: 'pri=-2 (automatická klesající priorita)',
              recommendedValue: 'defaults,pri=10',
              summary:
                'Definuje odkládací oblast (oddíl nebo LV) a její prioritu využití v jádře.',
              explanation:
                'Vyšší kladná hodnota pri= znamená přednostní použití rychlejšího swapu (např. NVMe oddílu před pomalejším diskem). Pokud zadáte dvěma swapům stejnou prioritu, jádro mezi nimi stránkuje rovnoměrně (striping).',
              category: 'Správa paměti',
              securityImpact: 'info',
              manRef: 'swapon(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['xfsprogs', 'e2fsprogs', 'util-linux'],
          packagesEl10: ['xfsprogs', 'e2fsprogs', 'util-linux'],
          commands: [
            {
              label: 'Instalace nástrojů pro XFS, ext4 a ověření mountů',
              command: 'dnf install -y xfsprogs e2fsprogs util-linux',
            },
          ],
          notes:
            'Balíčky jsou standardně součástí repozitáře BaseOS na AlmaLinuxu 9 i 10 (DNF 4.20). V EL10 xfsprogs vyžaduje pro XFS alespoň 300 MB a odstraňuje XFS V4.',
        },
        etcFiles: [
          {
            path: '/etc/fstab',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose:
              'Hlavní deklarativní konfigurace trvalých přípojných bodů a swapu pro systemd-fstab-generator.',
          },
          {
            path: '/etc/selinux/targeted/contexts/files/file_contexts.local',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'file_context_t',
            purpose:
              'Lokální trvalá pravidla SELinux kontextů pro nestandardní přípojné body vytvořená přes semanage fcontext.',
          },
        ],
        syntaxValidation: [
          {
            label: 'Validace syntaxe a polí /etc/fstab bez připojení',
            command: 'findmnt --verify --verbose',
            severity: 'verify',
            note: 'Odhalí chybné volby, neexistující přípojné body i duplicity ještě před restartem.',
          },
          {
            label: 'Přegenerování systemd .mount a .automount jednotek',
            command: 'systemctl daemon-reload',
            severity: 'normal',
            note: 'Spustí systemd-fstab-generator nad upraveným /etc/fstab.',
          },
          {
            label: 'Okamžité otestování připojení všech záznamů z /etc/fstab',
            command: 'mount -a',
            severity: 'warning',
            note: 'Pokud mount -a vrátí chybu, opravte /etc/fstab ihned — jinak příští boot selže.',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{mountPoint}}(/.*)?',
              type: 'httpd_sys_content_t',
              description:
                'Trvalé SELinux označení nestandardního přípojného bodu pro cílovou službu (bez toho má adresář typ default_t nebo unlabeled_t; typ upravte podle vybrané služby).',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Nastavení trvalého SELinux kontextu na přípojný bod',
              command:
                "semanage fcontext -a -t {{selinuxType}} '{{mountPoint}}(/.*)?' && restorecon -Rv {{mountPoint}}",
              note: 'Vyžaduje balíček policycoreutils-python-utils.',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola aktuálního SELinux kontextu přípojného bodu',
              command: 'ls -Zd {{mountPoint}}',
              severity: 'verify',
            },
            {
              label: 'Vyhledání zamítnutých přístupů k novému svazku',
              command: 'ausearch -m AVC,USER_AVC -ts recent',
              severity: 'verify',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Lokální připojování blokových zařízení v /etc/fstab a správa souborových systémů XFS/ext4 neotevírá žádné síťové porty. U síťových svazků (NFS/SMB) se firewalld konfiguruje samostatně.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Zjištění UUID, štítku LABEL a typu FS blokového zařízení',
            command: 'lsblk -f {{blockDevice}} && blkid {{blockDevice}}',
            severity: 'verify',
          },
          {
            label: 'Vytvoření souborového systému XFS se štítkem',
            command: 'mkfs.xfs -L {{fsLabel}} {{blockDevice}}',
            severity: 'warning',
            note: 'V AlmaLinuxu 10 vyžaduje oddíl >= 300 MB; pro menší oddíly použijte mkfs.ext4 s parametrem -L.',
          },
          {
            label: 'Online zvětšení připojeného XFS svazku',
            command: 'xfs_growfs {{mountPoint}}',
            severity: 'normal',
            note: 'XFS lze pouze zvětšovat (nikdy zmenšit). Pro ext4 se používá resize2fs na daném blokovém zařízení.',
          },
          {
            label: 'Výpis aktivních systemd mount a automount jednotek',
            command: 'systemctl list-units --type=mount,automount',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Minimální velikost XFS 300 MB v AlmaLinuxu 10',
          el9Behavior:
            'mkfs.xfs v EL9 dovoluje vytvářet i malé XFS svazky pod 300 MB (např. menší testovací oddíly).',
          el10Behavior:
            'mkfs.xfs v EL10 odmítá vytvořit XFS souborový systém na zařízení menším než 300 MB.',
          impact: 'breaking',
          actionHint:
            'Pro oddíly a logické svazky menší než 300 MB (např. menší /boot či servisní oddíly) použijte ext4 (mkfs.ext4).',
        },
        {
          title: 'Konec podpory formátu XFS V4 v EL10',
          el9Behavior:
            'EL9 jádro a xfsprogs formát XFS V4 (bez CRC) označují jako zastaralý, ale stále jej umí připojit.',
          el10Behavior:
            'EL10 podporu XFS V4 z jádra i nástrojů úplně odstraňuje — staré oddíly V4 nelze připojit.',
          impact: 'breaking',
          actionHint:
            'Před migrací datových disků na AlmaLinux 10 ověřte přes xfs_info, zda svazky používají crc=1 (XFS V5).',
        },
        {
          title: 'XFS nelze zmenšit (pouze zvětšovat online)',
          el9Behavior:
            'xfs_growfs podporuje pouze zvětšení; zmenšení vyžaduje zálohu, přetvoření a obnovu.',
          el10Behavior:
            'Chování je beze změny — XFS zmenšení nepodporuje ani v EL10 (na rozdíl od odpojeného ext4 s resize2fs).',
          impact: 'info',
          actionHint:
            'Očekáváte-li potřebu budoucího zmenšování oddílů, zvolte od začátku ext4.',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Začínáme se souborovým systémem XFS',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_file_systems/getting-started-with-xfs_managing-file-systems',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 9: Připojování souborových systémů na vyžádání (x-systemd.automount)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_file_systems/mounting-file-systems-on-demand_managing-file-systems',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Změny v souborových systémech a úložištích',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/html/considerations_in_adopting_rhel_10/file-systems-and-storage',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'mdadm-raid',
      title: 'Softwarový RAID (/etc/mdadm.conf), dracut a výměna disku',
      description:
        'Správa softwarových RAID polí (úrovně 0, 1, 5, 10) pomocí mdadm, sledování synchronizace v /proc/mdstat, správná konfigurace v /etc/mdadm.conf, aktualizace initramfs přes dracut -f a postup výměny vadného disku.',
      variables: [
        {
          key: 'raidDevice',
          label: 'Zařízení RAID pole',
          defaultValue: '/dev/md0',
          kind: 'path',
          placeholder: '/dev/md0',
          hint: 'Cesta k výslednému softwarovému poli (např. /dev/md0)',
        },
        {
          key: 'memberA',
          label: 'První členský oddíl',
          defaultValue: '/dev/sdb1',
          kind: 'path',
          placeholder: '/dev/sdb1',
          hint: 'První blokové zařízení nebo oddíl v poli',
        },
        {
          key: 'memberB',
          label: 'Druhý / náhradní oddíl',
          defaultValue: '/dev/sdc1',
          kind: 'path',
          placeholder: '/dev/sdc1',
          hint: 'Druhý členský oddíl nebo nový oddíl pro výměnu',
        },
        {
          key: 'alertHost',
          label: 'Doména pro e-mailová hlášení',
          defaultValue: 'admin.example.cz',
          kind: 'domain',
          placeholder: 'admin.example.cz',
          hint: 'Doména použitá v MAILADDR (např. ops@admin.example.cz)',
        },
      ],
      scenarios: [
        {
          id: 'mdadm-conf-main',
          title: 'Definice pole a monitorování v /etc/mdadm.conf',
          description:
            'Standardní konfigurační soubor mdadm na AlmaLinuxu (/etc/mdadm.conf), vygenerovaný příkazem mdadm --detail --scan a spárovaný se službou mdmonitor.',
          filePath: '/etc/mdadm.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'mdadm_conf_t',
          elVersion: 'both',
          lines: [
            {
              code: '# /etc/mdadm.conf — konfigurace softwarového RAID na AlmaLinuxu 9/10',
              kind: 'comment',
            },
            {
              code: '# Přehled RAID: 0 (stripe, 0 chyb), 1 (mirror, >=2 disky), 5 (parita, >=3 disky), 10 (mirror+stripe, >=4 disky)',
              kind: 'comment',
              paramId: 'mdadm-raid-levels',
            },
            { code: '', kind: 'blank' },
            {
              code: 'DEVICE partitions',
              kind: 'directive',
              paramId: 'mdadm-device',
            },
            {
              code: 'HOMEHOST <system>',
              kind: 'directive',
              paramId: 'mdadm-homehost',
            },
            {
              code: 'MAILADDR ops@{{alertHost}}',
              kind: 'directive',
              paramId: 'mdadm-mailaddr',
              badge: 'security',
            },
            {
              code: 'MAILFROM mdadm-alert@{{alertHost}}',
              kind: 'directive',
              paramId: 'mdadm-mailfrom',
            },
            { code: '', kind: 'blank' },
            {
              code: 'ARRAY {{raidDevice}} metadata=1.2 spares=1 UUID=4b9e12a0:7c81d4e2:91a03f11:8e2d5509',
              kind: 'directive',
              paramId: 'mdadm-array',
              badge: 'critical',
            },
          ],
          parameters: [
            {
              id: 'mdadm-raid-levels',
              name: 'Úrovně RAID 0 / 1 / 5 / 10 (kompromisy)',
              syntax: '--level=0|1|5|10 --raid-devices=<N>',
              recommendedValue: 'RAID 1 (>=2 disky) nebo RAID 10 (>=4 disky)',
              summary:
                'Volba úrovně pole podle kapacity, redundance, rychlosti zápisu a rizika při obnově.',
              explanation:
                'RAID 0 (min. 2 disky, 100 % kapacity) zrychluje čtení/zápis bez redundance — selhání jednoho disku zničí celé pole. RAID 1 (min. 2 disky, 50 % kapacity) poskytuje plné zrcadlení, rychlé čtení a jednoduchou obnovu. RAID 5 (min. 3 disky, kapacita (N-1)/N) snese výpadek 1 disku, ale má pomalý náhodný zápis (write penalty) a u velkých disků hrozí při dlouhém rebuildu další chyba čtení (URE). RAID 10 (min. 4 disky, 50 % kapacity) kombinuje zrcadlení a striping pro vysoké IOPS i rychlou obnovu.',
              category: 'Architektura RAID',
              securityImpact: 'warning',
              manRef: 'mdadm(8)',
            },
            {
              id: 'mdadm-device',
              name: 'DEVICE',
              syntax: 'DEVICE <cesta | partitions>',
              defaultValue: 'partitions',
              recommendedValue: 'DEVICE partitions',
              summary:
                'Určuje množinu blokových zařízení a oddílů z /proc/partitions, které má mdadm skenovat.',
              explanation:
                'Klíčové slovo partitions instruuje mdadm, aby prohledával všechny diskové oddíly registrované v /proc/partitions. Na AlmaLinuxu/RHEL je konfigurační soubor vždy přímo /etc/mdadm.conf.',
              category: 'Skenování zařízení',
              securityImpact: 'info',
              manRef: 'mdadm.conf(5)',
            },
            {
              id: 'mdadm-homehost',
              name: 'HOMEHOST',
              syntax: 'HOMEHOST <system> | <none> | <hostname>',
              defaultValue: '<system>',
              recommendedValue: 'HOMEHOST <system>',
              summary:
                'Chrání pole před nechtěným přejmenováním při přesunu disků mezi různými servery.',
              explanation:
                'Speciální hodnota <system> použije aktuální hostname stroje zapsaný v superbloku metadata=1.2. Pokud pole přenesete z cizího serveru s jiným homehost, mdadm je při automatickém sestavení označí jako cizí (např. /dev/md127), aby nedošlo ke kolizi se stávajícím /dev/md0.',
              category: 'Identita pole',
              securityImpact: 'info',
              manRef: 'mdadm.conf(5)',
            },
            {
              id: 'mdadm-mailaddr',
              name: 'MAILADDR',
              syntax: 'MAILADDR <e-mail>',
              recommendedValue: 'ops@{{alertHost}}',
              summary:
                'Cílová adresa pro okamžitá upozornění démona mdmonitor při degradaci pole.',
              explanation:
                'Služba mdmonitor.service čte tuto adresu při startu a při výpadku disku (Fail), degradaci (DegradedArray) nebo chybě čtení okamžitě odešle alert přes lokální MTA (např. postfix). Bez nastaveného MAILADDR běží monitoring tiše bez varování správce.',
              category: 'Monitoring a alerty',
              securityImpact: 'warning',
              manRef: 'mdadm.conf(5)',
            },
            {
              id: 'mdadm-mailfrom',
              name: 'MAILFROM',
              syntax: 'MAILFROM <odesílatel>',
              recommendedValue: 'mdadm-alert@{{alertHost}}',
              summary:
                'Nastavuje adresu odesílatele v hlavičce From odchozích upozornění mdmonitor.',
              explanation:
                'Zajišťuje průchodnost notifikačních e-mailů přes firemní relay servery (SPF/DMARC pravidla pro zvolenou doménu).',
              category: 'Monitoring a alerty',
              securityImpact: 'info',
              manRef: 'mdadm.conf(5)',
            },
            {
              id: 'mdadm-array',
              name: 'ARRAY',
              syntax: 'ARRAY <zařízení> metadata=1.2 [spares=N] UUID=<uuid>',
              recommendedValue:
                'ARRAY {{raidDevice}} metadata=1.2 spares=1 UUID=...',
              summary:
                'Váže konkrétní název MD zařízení na neměnný UUID superbloku pole a počet hot-spare disků.',
              explanation:
                'Řádek ARRAY vždy generujte příkazem mdadm --detail --scan >> /etc/mdadm.conf, nikoliv ručním opisováním UUID. Volba spares=1 upozorní mdmonitor, pokud pole nemá alespoň jeden připravený záložní disk. Stav sestavení a průběh resynchronizace sledujte v /proc/mdstat (nebo přes mdadm --detail). Po každé změně řádku ARRAY nezapomeňte přegenerovat initramfs pomocí dracut -f, jinak si bootovací obraz ponese zastaralou konfiguraci.',
              category: 'Definice pole',
              securityImpact: 'critical',
              el10Note:
                'AlmaLinux 10 vrací do jádra řadu starších ovladačů PCI řadičů (megaraid_sas, mpt3sas, hpsa, aacraid), které RHEL 10 odstranil, a navíc poskytuje architekturu x86_64_v2 pro starší servery.',
              manRef: 'mdadm.conf(5)',
            },
          ],
        },
        {
          id: 'mdadm-raid-check',
          title: 'Pravidelná kontrola integrity polí v /etc/sysconfig/raid-check',
          description:
            'Plánovaná týdenní kontrola konzistence bloků a parity RAID polí na AlmaLinuxu pomocí systemd časovače raid-check.',
          filePath: '/etc/sysconfig/raid-check',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# /etc/sysconfig/raid-check — konfigurace periodického scrubu MD polí',
              kind: 'comment',
            },
            {
              code: 'ENABLED=yes',
              kind: 'directive',
              paramId: 'raidcheck-enabled',
              badge: 'security',
            },
            {
              code: 'CHECK=check',
              kind: 'directive',
              paramId: 'raidcheck-mode',
            },
            {
              code: 'NICE=low',
              kind: 'directive',
              paramId: 'raidcheck-nice',
            },
            {
              code: 'MAXCONCURRENT=2',
              kind: 'directive',
              paramId: 'raidcheck-concurrent',
            },
          ],
          parameters: [
            {
              id: 'raidcheck-enabled',
              name: 'ENABLED',
              syntax: 'ENABLED=yes|no',
              defaultValue: 'yes',
              recommendedValue: 'yes',
              summary:
                'Povoluje pravidelnou kontrolu datových a paritních bloků všech aktivních MD polí.',
              explanation:
                'Pravidelný scrub odhalí tiché chyby čtení (bad sectors / bit rot) na záložních discích dříve, než selže hlavní disk a dojde k nutnosti kompletního rebuildu.',
              category: 'Údržba pole',
              securityImpact: 'info',
              manRef: 'mdadm(8)',
            },
            {
              id: 'raidcheck-mode',
              name: 'CHECK',
              syntax: 'CHECK=check|repair',
              defaultValue: 'check',
              recommendedValue: 'check',
              summary:
                'Volí režim pouze čtení/ověřování (check) oproti automatickému přepisu parity (repair).',
              explanation:
                'U RAID 1 a RAID 10 doporučujeme check, který neshody nahlásí správci bez slepého přepisu potenciálně zdravé kopie dat. Případnou opravu po ověření spustíte ručně zápisem repair do /sys/block/md0/md/sync_action.',
              category: 'Údržba pole',
              securityImpact: 'warning',
              manRef: 'md(4)',
            },
            {
              id: 'raidcheck-nice',
              name: 'NICE',
              syntax: 'NICE=low|high|normal',
              defaultValue: 'low',
              recommendedValue: 'low',
              summary:
                'Nastavuje I/O a CPU prioritu kontroly tak, aby neomezovala produkční zátěž.',
              explanation:
                'Hodnota low používá třídu ionice idle/best-effort a brzdí rychlost kontroly podle /proc/sys/dev/raid/speed_limit_min.',
              category: 'Výkon I/O',
              securityImpact: 'info',
            },
            {
              id: 'raidcheck-concurrent',
              name: 'MAXCONCURRENT',
              syntax: 'MAXCONCURRENT=<počet>',
              defaultValue: '2',
              recommendedValue: '2',
              summary:
                'Maximální počet RAID polí kontrolovaných současně.',
              explanation:
                'Brání zahlcení sběrnice a řadiče v případě, že má server velké množství samostatných MD polí na sdílených discích.',
              category: 'Výkon I/O',
              securityImpact: 'info',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['mdadm', 'dracut'],
          packagesEl10: ['mdadm', 'dracut'],
          commands: [
            {
              label: 'Instalace mdadm a dracut',
              command: 'dnf install -y mdadm dracut',
            },
          ],
          notes:
            'Na AlmaLinuxu/RHEL leží konfigurace vždy v /etc/mdadm.conf a startovací obraz initramfs se přegenerovává výhradně příkazem dracut -f.',
        },
        etcFiles: [
          {
            path: '/etc/mdadm.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'mdadm_conf_t',
            purpose:
              'Definice polí (UUID, metadata, spares) a adres pro monitorovací démon mdmonitor.',
          },
          {
            path: '/etc/sysconfig/raid-check',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose:
              'Parametry pravidelné týdenní kontroly konzistence RAID polí.',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola MD superbloků na oddílech',
            command: 'mdadm --examine --scan',
            severity: 'verify',
          },
          {
            label: 'Porovnání běžících polí s výstupem pro /etc/mdadm.conf',
            command: 'mdadm --detail --scan',
            severity: 'verify',
          },
          {
            label: 'Přegenerování initramfs po změně /etc/mdadm.conf',
            command: 'dracut -f',
            severity: 'warning',
            note: 'Kritické u systémových a bootovacích RAID polí — bez dracut -f ponese initramfs starou konfiguraci.',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/mdadm.conf',
              type: 'mdadm_conf_t',
              description:
                'Dedikovaný SELinux kontext mdadm_conf_t pro soubor /etc/mdadm.conf přiřazovaný příkazem restorecon (čteno démonem mdmonitor).',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Obnovení výchozího SELinux kontextu /etc/mdadm.conf',
              command: 'restorecon -v /etc/mdadm.conf',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola kontextu konfiguračních souborů a zařízení',
              command: 'ls -Z /etc/mdadm.conf {{raidDevice}}',
              severity: 'verify',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Softwarový RAID mdadm pracuje výhradně na vrstvě lokálních blokových zařízení jádra a neotevírá síťové porty.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Vytvoření RAID 1 pole ze dvou oddílů',
            command:
              'mdadm --create {{raidDevice}} --level=1 --raid-devices=2 {{memberA}} {{memberB}}',
            severity: 'warning',
            note: 'Pro RAID 5 zadejte --level=5 --raid-devices=3+, pro RAID 10 --level=10 --raid-devices=4+.',
          },
          {
            label: 'Uložení definice pole do /etc/mdadm.conf a obnova initramfs',
            command: 'mdadm --detail --scan >> /etc/mdadm.conf && dracut -f',
            severity: 'normal',
          },
          {
            label: 'Označení vadného disku a jeho bezpečné odebrání z pole',
            command:
              'mdadm {{raidDevice}} --fail {{memberB}} --remove {{memberB}}',
            severity: 'warning',
          },
          {
            label: 'Přidání nového náhradního disku/oddílu k synchronizaci',
            command: 'mdadm {{raidDevice}} --add {{memberB}}',
            severity: 'normal',
            note: 'Nový oddíl musí být na sektor přesně alespoň stejně velký jako původní člen pole, jinak --add selže.',
          },
          {
            label: 'Sledování stavu synchronizace a detailu pole',
            command: 'cat /proc/mdstat && mdadm --detail {{raidDevice}}',
            severity: 'verify',
          },
          {
            label: 'Povolení monitorovací služby mdmonitor',
            command: 'systemctl enable --now mdmonitor',
            severity: 'normal',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Obnovená podpora starších storage PCI řadičů v AlmaLinuxu 10',
          el9Behavior:
            'Starší HW RAID a SAS/FC řadiče jsou plně podporovány v jádře 5.14.',
          el10Behavior:
            'RHEL 10 odstranil řadu starších PCI ID (např. megaraid_sas, mpt3sas, hpsa, aacraid), ale AlmaLinux 10 je ve svém jádře záměrně znovu povolil.',
          impact: 'enhancement',
          actionHint:
            'Na starším serverovém hardwaru s těmito řadiči máte v AlmaLinuxu 10 funkční podporu i bez migrace na nové HBA karty.',
        },
        {
          title: 'Architektura x86-64-v3 a doplňková sestava x86_64_v2 v EL10',
          el9Behavior: 'AlmaLinux 9 cílí na základní instrukční sadu x86-64-v2.',
          el10Behavior:
            'Výchozí EL10 vyžaduje x86-64-v3 (Intel Haswell+), AlmaLinux 10 však vydává i samostatnou větev x86_64_v2 včetně EPEL.',
          impact: 'info',
          actionHint:
            'Při instalaci na starší RAID servery bez podpory AVX2 zvolte ISO obraz AlmaLinux 10 pro x86_64_v2.',
        },
        {
          title: 'Konvence /etc/mdadm.conf a dracut -f zůstávají stejné',
          el9Behavior:
            'Konfigurace v /etc/mdadm.conf, obnova initramfs pomocí dracut -f a služba mdmonitor.',
          el10Behavior:
            'Stejné cesty, jednotky i správa polí přes mdadm v jádře 6.12.',
          impact: 'info',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Správa softwarového RAID (mdadm)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_storage_devices/managing-raid_managing-storage-devices',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'AlmaLinux 10.0 Release Notes (obnovené storage ovladače a x86_64_v2)',
          url: 'https://wiki.almalinux.org/release-notes/10.0.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'RHEL 10: Úložiště a souborové systémy (Considerations)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/html/considerations_in_adopting_rhel_10/file-systems-and-storage',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'lvm-devices',
      title: 'LVM, /etc/lvm/lvm.conf a filtr system.devices',
      description:
        'Konfigurace Logical Volume Manageru v /etc/lvm/lvm.conf, práce s výchozím seznamem povolených zařízení /etc/lvm/devices/system.devices (klíčové při klonování VM a připojování SAN LUNů) a online rozšiřování svazků.',
      variables: [
        {
          key: 'pvDevice',
          label: 'Fyzický svazek (PV)',
          defaultValue: '/dev/sdb1',
          kind: 'path',
          placeholder: '/dev/sdb1',
          hint: 'Cesta k oddílu nebo disku pro PV a lvmdevices --adddev',
        },
        {
          key: 'vgName',
          label: 'Název Volume Group (VG)',
          defaultValue: 'vg_data',
          kind: 'identifier',
          placeholder: 'vg_data',
          hint: 'Název skupiny svazků (začíná písmenem nebo _)',
        },
        {
          key: 'lvName',
          label: 'Název Logical Volume (LV)',
          defaultValue: 'lv_app',
          kind: 'identifier',
          placeholder: 'lv_app',
          hint: 'Název logického svazku (začíná písmenem nebo _)',
        },
        {
          key: 'mountPoint',
          label: 'Přípojný bod LV',
          defaultValue: '/srv/app',
          kind: 'path',
          placeholder: '/srv/app',
          hint: 'Absolutní cesta připojení LV pro xfs_growfs a SELinux',
        },
      ],
      scenarios: [
        {
          id: 'lvm-conf-devicesfile',
          title: 'Hlavní konfigurace /etc/lvm/lvm.conf a LVM devices file',
          description:
            'Klíčové volby v /etc/lvm/lvm.conf určující povolení system.devices, získávání seznamu zařízení z udev, předávání TRIM/discard a automatické rozšiřování thin-poolů.',
          filePath: '/etc/lvm/lvm.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'lvm_etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# /etc/lvm/lvm.conf — výchozí a doporučené direktivy pro AlmaLinux 9/10',
              kind: 'comment',
            },
            {
              code: 'devices {',
              kind: 'section',
            },
            {
              code: '    use_devicesfile = 1',
              kind: 'directive',
              paramId: 'lvm-use-devicesfile',
              badge: 'critical',
            },
            {
              code: '    obtain_device_list_from_udev = 1',
              kind: 'directive',
              paramId: 'lvm-udev',
            },
            {
              code: '    issue_discards = 1',
              kind: 'directive',
              paramId: 'lvm-discards',
            },
            {
              code: '}',
              kind: 'section',
            },
            { code: '', kind: 'blank' },
            {
              code: 'activation {',
              kind: 'section',
            },
            {
              code: '    udev_sync = 1',
              kind: 'directive',
              paramId: 'lvm-udev-sync',
            },
            {
              code: '    snapshot_autoextend_threshold = 70',
              kind: 'directive',
              paramId: 'lvm-snap-threshold',
            },
            {
              code: '    snapshot_autoextend_percent = 20',
              kind: 'directive',
              paramId: 'lvm-snap-percent',
            },
            {
              code: '    thin_pool_autoextend_threshold = 70',
              kind: 'directive',
              paramId: 'lvm-thin-threshold',
              badge: 'security',
            },
            {
              code: '    thin_pool_autoextend_percent = 20',
              kind: 'directive',
              paramId: 'lvm-thin-percent',
            },
            {
              code: '}',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'lvm-use-devicesfile',
              name: 'use_devicesfile',
              syntax: 'use_devicesfile = 1 | 0',
              defaultValue: '1',
              recommendedValue: '1',
              summary:
                'Zapíná striktní whitelist fyzických svazků v /etc/lvm/devices/system.devices.',
              explanation:
                'Od AlmaLinuxu 9 je use_devicesfile = 1 výchozím chováním. LVM pak vidí výhradně disky zapsané v /etc/lvm/devices/system.devices podle WWID nebo sériového čísla — tím brání kolizím UUID při připojení naklonovaných disků virtuálních strojů nebo SAN snapshotů. Častá past: po klonování VM s novými sériovými čísly disků vypisuje pvs/vgs prázdný výstup nebo systém spadne do dracut shellu, dokud disk neregistrujete příkazem lvmdevices --adddev /dev/sdb1 nebo vgimportdevices -a.',
              category: 'Detekce PV zařízení',
              securityImpact: 'critical',
              el10Note:
                'EL10 zachovává use_devicesfile = 1 jako jediný doporučený výchozí mechanismus místo starších ručních filter=[] regulárních výrazů.',
              manRef: 'lvm.conf(5)',
            },
            {
              id: 'lvm-udev',
              name: 'obtain_device_list_from_udev',
              syntax: 'obtain_device_list_from_udev = 1 | 0',
              defaultValue: '1',
              recommendedValue: '1',
              summary:
                'Získává seznam blokových zařízení z databáze udev místo skenování celého /dev.',
              explanation:
                'Zrychluje start příkazů pvs/vgs/lvs a eliminuje přístupy k odpojeným nebo zablokovaným blokovým uzlům.',
              category: 'Detekce PV zařízení',
              securityImpact: 'info',
              manRef: 'lvm.conf(5)',
            },
            {
              id: 'lvm-discards',
              name: 'issue_discards',
              syntax: 'issue_discards = 1 | 0',
              defaultValue: '0',
              recommendedValue: '1',
              summary:
                'Předává příkaz TRIM/UNMAP podkladovému SSD nebo thin-provisioned SAN úložišti při uvolnění LV.',
              explanation:
                'Při smazání nebo zmenšení LV (lvremove / lvreduce) předá LVM informace o uvolněných blocích dolů do NVMe/SSD řadiče nebo hypervizoru, čímž se uvolňuje reálný prostor na tenkém (thin) úložišti.',
              category: 'Výkon a úložiště',
              securityImpact: 'info',
              manRef: 'lvm.conf(5)',
            },
            {
              id: 'lvm-udev-sync',
              name: 'udev_sync',
              syntax: 'udev_sync = 1 | 0',
              defaultValue: '1',
              recommendedValue: '1',
              summary:
                'Synchronizuje operace LVM s udev tak, aby uzly v /dev/<vg>/ vznikaly deterministicky.',
              explanation:
                'Na systémech se systemd musí zůstat zapnuto (= 1), jinak může docházet k souběhům (race conditions) při aktivaci svazků a vytváření symlinků.',
              category: 'Aktivace svazků',
              securityImpact: 'info',
              manRef: 'lvm.conf(5)',
            },
            {
              id: 'lvm-snap-threshold',
              name: 'snapshot_autoextend_threshold',
              syntax: 'snapshot_autoextend_threshold = <50..100>',
              defaultValue: '100 (vypnuto)',
              recommendedValue: '70',
              summary:
                'Procento zaplnění klasického LVM snapshotu, při kterém ho lvm2-monitor automaticky zvětší.',
              explanation:
                'Klasický LVM snapshot při dosažení 100 % zaplnění okamžitě přejde do neplatného stavu (Invalid) a všechna rozdílová data jsou ztracena. Nastavení hodnoty 70 spolu s běžící službou lvm2-monitor.service včas zvětší snapshot o snapshot_autoextend_percent z volného místa ve Volume Group.',
              category: 'Snapshoty a thin-pool',
              securityImpact: 'warning',
              manRef: 'lvm.conf(5)',
            },
            {
              id: 'lvm-snap-percent',
              name: 'snapshot_autoextend_percent',
              syntax: 'snapshot_autoextend_percent = <procenta>',
              defaultValue: '20',
              recommendedValue: '20',
              summary:
                'Určuje o kolik procent se zvětší klasický snapshot při překročení prahu.',
              explanation:
                'Pracuje společně s snapshot_autoextend_threshold; hodnota 20 přidá pětinu aktuální velikosti snapshotu.',
              category: 'Snapshoty a thin-pool',
              securityImpact: 'info',
              manRef: 'lvm.conf(5)',
            },
            {
              id: 'lvm-thin-threshold',
              name: 'thin_pool_autoextend_threshold',
              syntax: 'thin_pool_autoextend_threshold = <50..100>',
              defaultValue: '100 (vypnuto)',
              recommendedValue: '70',
              summary:
                'Spustí automatické rozšíření thin-poolu po dosažení daného procenta kapacity dat či metadat.',
              explanation:
                'Zaplnění thin-poolu na 100 % způsobí zablokování zápisů a přepnutí všech thin svazků (včetně kontejnerových či VM obrazů) do režimu pouze pro čtení nebo chyby I/O. Prahová hodnota 70 s běžícím lvm2-monitor tomuto výpadku spolehlivě předchází.',
              category: 'Snapshoty a thin-pool',
              securityImpact: 'warning',
              manRef: 'lvmthin(7)',
            },
            {
              id: 'lvm-thin-percent',
              name: 'thin_pool_autoextend_percent',
              syntax: 'thin_pool_autoextend_percent = <procenta>',
              defaultValue: '20',
              recommendedValue: '20',
              summary:
                'Procentuální přírůstek kapacity thin-poolu při automatickém zvětšení.',
              explanation:
                'Rozšiřuje datovou i metadatovou část thin-poolu z volného prostoru v cílové Volume Group.',
              category: 'Snapshoty a thin-pool',
              securityImpact: 'info',
              manRef: 'lvmthin(7)',
            },
          ],
        },
        {
          id: 'lvm-system-devices',
          title: 'Seznam povolených PV v /etc/lvm/devices/system.devices',
          description:
            'Struktura souboru system.devices, který váže fyzické svazky LVM na hardwarové WWID či názvy zařízení a spravuje se nástroji lvmdevices a vgimportdevices.',
          filePath: '/etc/lvm/devices/system.devices',
          owner: 'root',
          mode: '0644',
          selinuxType: 'lvm_etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# LVM uses devices listed in this file.',
              kind: 'comment',
            },
            {
              code: '# Spravujte přes lvmdevices / vgimportdevices — neupravujte PVID ručně.',
              kind: 'comment',
            },
            {
              code: 'VERSION=1.1.2',
              kind: 'directive',
              paramId: 'sysdev-version',
            },
            {
              code: 'IDTYPE=sys_wwid IDNAME=naa.6001405a9b1c2d3e4f5a6b7c8d9e0f10 DEVNAME={{pvDevice}} PVID=k9LmNpQrStUvWxYz0123456789AbCdEf',
              kind: 'directive',
              paramId: 'sysdev-entry',
              badge: 'critical',
            },
          ],
          parameters: [
            {
              id: 'sysdev-version',
              name: 'VERSION',
              syntax: 'VERSION=<major>.<minor>.<patch>',
              defaultValue: '1.1.2',
              recommendedValue: '1.1.2',
              summary:
                'Verze formátu souboru system.devices automaticky navyšovaná příkazem lvmdevices.',
              explanation:
                'LVM při každé změně pomocí lvmdevices nebo pvcreate zvýší číslo verze na konci řádku. Ruční zásahy do souboru bez lvmdevices se nedoporučují.',
              category: 'Metadata devices file',
              securityImpact: 'info',
              manRef: 'lvmdevices(8)',
            },
            {
              id: 'sysdev-entry',
              name: 'IDTYPE / IDNAME / DEVNAME / PVID',
              syntax:
                'IDTYPE=<sys_wwid|devname|md_uuid> IDNAME=<id> DEVNAME=<cesta> PVID=<uuid>',
              recommendedValue: 'lvmdevices --adddev {{pvDevice}}',
              summary:
                'Záznam povolující konkrétní fyzický svazek na základě jeho stabilního hardwarového ID a PVID.',
              explanation:
                'Nejbezpečnější identifikátory jsou sys_wwid (WWID nebo sériové číslo disku) případně md_uuid pro LVM nad RAIDem. Pokud po klonování VM nebo připojení cizího SAN LUNu nesedí IDNAME, LVM zařízení ignoruje. Nový disk přidáte přes lvmdevices --adddev /dev/sdb1 (případně hromadně pro celou existující VG pomocí vgimportdevices -a), zatímco vyřazený nebo zaniklý PV odeberete ze souboru příkazem lvmdevices --deldev /dev/sdb1 (u kořenové VG následně vždy spusťte dracut -f).',
              category: 'Párování hardwarového ID',
              securityImpact: 'critical',
              el10Note:
                'V EL9 i EL10 používá dracut při bootu právě /etc/lvm/devices/system.devices zabalené do initramfs; po opravě kořenového VG vždy spusťte dracut -f.',
              manRef: 'lvmdevices(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['lvm2', 'xfsprogs', 'e2fsprogs'],
          packagesEl10: ['lvm2', 'xfsprogs', 'e2fsprogs'],
          commands: [
            {
              label: 'Instalace LVM2 a souborových systémů',
              command: 'dnf install -y lvm2 xfsprogs e2fsprogs',
            },
          ],
          notes:
            'Součástí balíčku lvm2 jsou příkazy lvmdevices, vgimportdevices i služba lvm2-monitor.service.',
        },
        etcFiles: [
          {
            path: '/etc/lvm/lvm.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'lvm_etc_t',
            purpose:
              'Hlavní konfigurace LVM2 včetně use_devicesfile, issue_discards a automatického rozšiřování snapshotů/thin-poolů.',
          },
          {
            path: '/etc/lvm/devices/system.devices',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'lvm_etc_t',
            purpose:
              'Whitelist povolených PV zařízení svázaných přes WWID/sériové číslo a PVID.',
          },
        ],
        syntaxValidation: [
          {
            label: 'Validace syntaxe /etc/lvm/lvm.conf',
            command: 'lvmconfig --validate',
            severity: 'verify',
          },
          {
            label: 'Kontrola konzistence /etc/lvm/devices/system.devices vůči HW',
            command: 'lvmdevices --check',
            severity: 'verify',
            note: 'Odhalí rozdíly mezi DEVNAME, WWID a PVID po migraci nebo klonování disku.',
          },
          {
            label: 'Kontrola metadat Volume Group',
            command: 'vgck {{vgName}}',
            severity: 'normal',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/lvm/devices/system.devices',
              type: 'lvm_etc_t',
              description:
                'Konfigurační SELinux kontext pro lvm.conf a system.devices.',
            },
            {
              path: '{{mountPoint}}(/.*)?',
              type: 'var_t',
              description:
                'Výchozí typ cílového přípojného bodu LV (u webových či sdílených dat přepište na typ konkrétní služby, např. httpd_sys_content_t).',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Obnovení SELinux kontextů LVM konfigurace a mountpointu',
              command: 'restorecon -Rv /etc/lvm {{mountPoint}}',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola kontextů konfiguračních souborů LVM',
              command: 'ls -Z /etc/lvm/lvm.conf /etc/lvm/devices/system.devices',
              severity: 'verify',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'LVM2 pracuje výhradně na vrstvě lokálního device-mapperu jádra a nevyužívá síťové porty firewalld.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Inicializace PV a vytvoření Volume Group',
            command: 'pvcreate {{pvDevice}} && vgcreate {{vgName}} {{pvDevice}}',
            severity: 'normal',
          },
          {
            label: 'Vytvoření logického svazku a formátování XFS',
            command:
              'lvcreate -L 2G -n {{lvName}} {{vgName}} && mkfs.xfs /dev/{{vgName}}/{{lvName}}',
            severity: 'normal',
            note: 'V AlmaLinuxu 10 musí mít LV pro XFS alespoň 300 MB; menší svazky formátujte jako ext4.',
          },
          {
            label: 'Online zvětšení LV i souborového systému jedním příkazem (-r)',
            command: 'lvextend -r -L +1G /dev/{{vgName}}/{{lvName}}',
            severity: 'normal',
            note: 'Přepínač -r automaticky zavolá xfs_growfs nebo resize2fs. XFS nikdy nelze zmenšit (na rozdíl od odpojeného ext4).',
          },
          {
            label: 'Přidání disku do system.devices (řešení prázdného pvs po klonu VM)',
            command: 'lvmdevices --adddev {{pvDevice}}',
            severity: 'warning',
          },
          {
            label: 'Odebrání vyřazeného či neplatného PV ze souboru system.devices',
            command: 'lvmdevices --deldev {{pvDevice}}',
            severity: 'warning',
            note: 'Po vyřazení disku z VG (vgreduce/pvremove) nebo před odpojením LUNu odstraňte záznam ze system.devices; u kořenové VG poté spusťte dracut -f.',
          },
          {
            label: 'Hromadný import všech PV z nalezené VG do system.devices',
            command: 'vgimportdevices -a && dracut -f',
            severity: 'warning',
            note: 'dracut -f zajistí zapsání aktualizovaného system.devices do initramfs pro příští boot.',
          },
          {
            label: 'Přehled PV, VG a mapování LV na fyzické disky',
            command: 'pvs && vgs && lvs -o +devices',
            severity: 'verify',
          },
          {
            label: 'Zapnutí monitorovací služby lvm2-monitor (autoextend)',
            command: 'systemctl enable --now lvm2-monitor.service',
            severity: 'normal',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Výchozí LVM devices file (use_devicesfile = 1) v EL9 i EL10',
          el9Behavior:
            'EL9 zavedl use_devicesfile = 1 a /etc/lvm/devices/system.devices jako nový výchozí režim místo starých regex filtrů.',
          el10Behavior:
            'EL10 tento mechanismus plně zachovává; klonované VM či přenesené SAN LUNy vyžadují lvmdevices --adddev nebo vgimportdevices -a.',
          impact: 'breaking',
          actionHint:
            'Při klonování VM nebo migraci disku na jiný řadič aktualizujte system.devices a u kořenové VG přegenerujte initramfs pomocí dracut -f.',
        },
        {
          title: 'XFS >= 300 MB na logických svazcích v EL10',
          el9Behavior:
            'Malé XFS svazky pod 300 MB lze na LVM vytvořit bez omezení.',
          el10Behavior:
            'mkfs.xfs v EL10 vyžaduje velikost LV alespoň 300 MB a nepodporuje formát XFS V4.',
          impact: 'breaking',
          actionHint:
            'Pro malé logické svazky pod 300 MB použijte ext4 nebo zvyšte velikost LV alespoň na 300 MB.',
        },
        {
          title: 'Zmenšování logických svazků: XFS vs ext4',
          el9Behavior:
            'XFS nelze zmenšit; zmenšení LV vyžaduje pouze ext4 (odpojit + lvreduce -r).',
          el10Behavior:
            'Platí totožné omezení jádra — XFS umí pouze online růst pomocí xfs_growfs nebo lvextend -r.',
          impact: 'info',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9: Omezení viditelnosti zařízení LVM pomocí system.devices',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_and_managing_logical_volumes/limiting-lvm-device-visibility-and-usage_configuring-and-managing-logical-volumes',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10: Použití souboru LVM devices (system.devices)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/storage-the_lvm_devices_file',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'RHEL 10: Změny v souborových systémech a úložištích',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/html/considerations_in_adopting_rhel_10/file-systems-and-storage',
          source: 'RHEL 10 Docs',
        },
      ],
    },
  ],
};
