import type { Chapter } from '../../types/content';

export const ftpSftpChapter: Chapter = {
  id: 'ch-02',
  number: 2,
  slug: 'ftp-sftp',
  category: 'services',
  title: 'FTP & SFTP',
  subtitle: 'vsftpd a chrootovaný OpenSSH internal-sftp na AlmaLinux 9 a 10',
  summary:
    'Konfigurace klasického FTP serveru vsftpd (/etc/vsftpd/, povinná oprávnění 0600, dual-stack IPv6/IPv4 past, PAM pam_shells/ftpusers vs user_list, pasivní porty ve firewalld a SELinux ftpd_*) i bezpečné šifrované alternativy OpenSSH SFTP chroot (/etc/ssh/sshd_config.d/60-sftp-chroot.conf, pravidlo first-match-wins, ChrootDirectory root:root 0755 a ssh_chroot_rw_homedirs).',
  keyPaths: [
    '/etc/vsftpd/vsftpd.conf',
    '/etc/vsftpd/user_list',
    '/etc/vsftpd/ftpusers',
    '/etc/pam.d/vsftpd',
    '/etc/ssh/sshd_config.d/60-sftp-chroot.conf',
    '/etc/ssh/sshd_config',
  ],
  defaultPorts: ['21/tcp', '30000-30100/tcp', '22/tcp'],
  subtopics: [
    {
      id: 'vsftpd',
      title: 'FTP server (vsftpd)',
      description:
        'Nastavení /etc/vsftpd/vsftpd.conf, seznamů /etc/vsftpd/user_list a /etc/vsftpd/ftpusers (všechno 0600 root:root), rozlišení PAM kontroly oproti user_list, pasivního rozsahu portů pro firewalld a SELinux kontextů i booleanů.',
      variables: [
        {
          key: 'ftpPort',
          label: 'Řídicí FTP port',
          defaultValue: '21',
          kind: 'port',
          placeholder: '21',
          hint: 'Standardní řídicí port FTP je 21 (rozsah 1–65535).',
        },
        {
          key: 'pasvMin',
          label: 'Pasivní port (minimum)',
          defaultValue: '30000',
          kind: 'port',
          placeholder: '30000',
          hint: 'Dolní hranice rozsahu pasivních datových portů (>= 1024).',
        },
        {
          key: 'pasvMax',
          label: 'Pasivní port (maximum)',
          defaultValue: '30100',
          kind: 'port',
          placeholder: '30100',
          hint: 'Horní hranice rozsahu pasivních datových portů (> minimum, <= 65535).',
        },
        {
          key: 'pasvIp',
          label: 'Veřejná IP pro PASV (NAT)',
          defaultValue: '203.0.113.10',
          kind: 'ip',
          placeholder: '203.0.113.10',
          pattern:
            '^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$',
          hint: 'Veřejná IPv4 adresa vrácená klientům v pasivním režimu (direktiva pasv_address podporuje pouze IPv4).',
        },
        {
          key: 'anonRoot',
          label: 'Adresář anonymního FTP',
          defaultValue: '/var/ftp/pub',
          kind: 'path',
          placeholder: '/var/ftp/pub',
          hint: 'Absolutní cesta se SELinux typem public_content_t nebo public_content_rw_t.',
        },
        {
          key: 'ftpUser',
          label: 'Lokální FTP účet',
          defaultValue: 'ftpuser',
          kind: 'identifier',
          placeholder: 'ftpuser',
          hint: 'Účet v /etc/vsftpd/user_list s platným shellem uvedeným v /etc/shells.',
        },
      ],
      scenarios: [
        {
          id: 'vsftpd-conf',
          title: 'Hlavní konfigurace vsftpd.conf',
          description:
            'Produkční konfigurace /etc/vsftpd/vsftpd.conf démona vsftpd na AlmaLinux 9 a 10 se zakázaným anonymním přístupem, chrootem lokálních uživatelů, přísným whitelistováním v user_list a pevným rozsahem pasivních portů.',
          filePath: '/etc/vsftpd/vsftpd.conf',
          owner: 'root',
          mode: '0600',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Konfigurace vsftpd na AlmaLinux 9 / 10 (oprávnění souboru 0600)',
              kind: 'comment',
            },
            {
              code: 'anonymous_enable=NO',
              kind: 'directive',
              paramId: 'vsftpd-anon',
              badge: 'security',
            },
            {
              code: 'local_enable=YES',
              kind: 'directive',
              paramId: 'vsftpd-local',
              badge: 'selinux',
            },
            {
              code: 'write_enable=YES',
              kind: 'directive',
              paramId: 'vsftpd-write',
            },
            {
              code: 'local_umask=022',
              kind: 'directive',
              paramId: 'vsftpd-umask',
            },
            {
              code: 'anon_root={{anonRoot}}',
              kind: 'directive',
              paramId: 'vsftpd-anon-root',
              badge: 'selinux',
            },
            {
              code: 'chroot_local_user=YES',
              kind: 'directive',
              paramId: 'vsftpd-chroot',
              badge: 'security',
            },
            {
              code: 'allow_writeable_chroot=NO',
              kind: 'directive',
              paramId: 'vsftpd-writeable-chroot',
              badge: 'security',
            },
            {
              code: 'userlist_enable=YES',
              kind: 'directive',
              paramId: 'vsftpd-userlist-enable',
            },
            {
              code: 'userlist_deny=NO',
              kind: 'directive',
              paramId: 'vsftpd-userlist-deny',
              badge: 'security',
            },
            {
              code: 'userlist_file=/etc/vsftpd/user_list',
              kind: 'directive',
              paramId: 'vsftpd-userlist-file',
            },
            {
              code: 'pam_service_name=vsftpd',
              kind: 'directive',
              paramId: 'vsftpd-pam',
              badge: 'security',
            },
            {
              code: 'listen=NO',
              kind: 'directive',
              paramId: 'vsftpd-listen',
              badge: 'critical',
            },
            {
              code: 'listen_ipv6=YES',
              kind: 'directive',
              paramId: 'vsftpd-listen-ipv6',
              badge: 'critical',
            },
            {
              code: 'listen_port={{ftpPort}}',
              kind: 'directive',
              paramId: 'vsftpd-listen-port',
              badge: 'selinux',
            },
            {
              code: 'pasv_enable=YES',
              kind: 'directive',
              paramId: 'vsftpd-pasv-enable',
              badge: 'selinux',
            },
            {
              code: 'pasv_min_port={{pasvMin}}',
              kind: 'directive',
              paramId: 'vsftpd-pasv-min',
            },
            {
              code: 'pasv_max_port={{pasvMax}}',
              kind: 'directive',
              paramId: 'vsftpd-pasv-max',
            },
            {
              code: 'pasv_address={{pasvIp}}',
              kind: 'directive',
              paramId: 'vsftpd-pasv-ip',
            },
            {
              code: 'xferlog_enable=YES',
              kind: 'directive',
              paramId: 'vsftpd-xferlog',
            },
          ],
          parameters: [
            {
              id: 'vsftpd-anon',
              name: 'anonymous_enable',
              syntax: 'anonymous_enable=YES | NO',
              defaultValue: 'NO',
              recommendedValue: 'NO',
              summary: 'Určuje, zda se mohou připojovat anonymní FTP uživatelé bez hesla.',
              explanation:
                'Na AlmaLinuxu je anonymní přístup ve výchozí konfiguraci vypnutý. Pokud je zapnutý pro veřejný archiv, musí adresář nést typ public_content_t (pouze ke čtení) nebo public_content_rw_t pro uploady.',
              category: 'Autentizace',
              securityImpact: 'warning',
              selinuxNote:
                'Anonymní nahrávání vyžaduje kromě anon_upload_enable=YES také kontext public_content_rw_t a zapnutý boolean ftpd_anon_write=1.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-local',
              name: 'local_enable',
              syntax: 'local_enable=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Povoluje přihlášení lokálních linuxových účtů přes PAM.',
              explanation:
                'Účty se ověřují prostřednictvím modulu PAM /etc/pam.d/vsftpd. Nezapomeňte, že nešifrované FTP přenáší přihlašovací údaje v čitelné podobě — pro produkci vždy zapněte FTPS (Kapitola 03) nebo použijte SFTP.',
              category: 'Autentizace',
              securityImpact: 'warning',
              selinuxNote:
                'V režimu SELinux Enforcing je nutné povolit boolean ftpd_full_access=1, aby lokální FTP uživatelé směli přistupovat do svých domovských adresářů a souborů podle DAC práv.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-write',
              name: 'write_enable',
              syntax: 'write_enable=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Globálně povoluje příkazy měnící souborový systém (STOR, MKD, DELE, RNFR).',
              explanation:
                'Bez zapnutého write_enable není možné nahrávat soubory ani vytvářet složky bez ohledu na DAC či SELinux oprávnění.',
              category: 'Oprávnění',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-umask',
              name: 'local_umask',
              syntax: 'local_umask=022',
              defaultValue: '022',
              recommendedValue: '022',
              summary: 'Maska práv pro nově nahrané soubory a vytvořené složky lokálními uživateli.',
              explanation:
                'Hodnota 022 znamená, že nahrané soubory dostanou práva 0644 (666 - 022) a složky 0755 (777 - 022). Pro soukromé složky lze zpřísnit na 077.',
              category: 'Oprávnění',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-anon-root',
              name: 'anon_root',
              syntax: 'anon_root=/cesta/k/adresari',
              defaultValue: '/var/ftp',
              recommendedValue: '{{anonRoot}}',
              summary: 'Kořenový adresář pro anonymní relace (pokud je anonymous_enable=YES).',
              explanation:
                'Na AlmaLinuxu má adresář /var/ftp/pub přednastavený SELinux kontext public_content_t.',
              category: 'Adresáře',
              securityImpact: 'info',
              selinuxNote:
                'Adresář pro čtení označte jako public_content_t, případný upload podadresář jako public_content_rw_t.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-chroot',
              name: 'chroot_local_user',
              syntax: 'chroot_local_user=YES | NO',
              defaultValue: 'NO (zakomentováno)',
              recommendedValue: 'YES',
              summary: 'Izoluje přihlášené lokální uživatele uvnitř jejich domovského adresáře.',
              explanation:
                'Zabraňuje FTP uživatelům v procházení kořenového souborového systému serveru mimo vlastní přidělený adresář.',
              category: 'Izolace (chroot)',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-writeable-chroot',
              name: 'allow_writeable_chroot',
              syntax: 'allow_writeable_chroot=NO | YES',
              defaultValue: 'NO',
              recommendedValue: 'NO',
              summary: 'Při hodnotě NO blokuje přihlášení, pokud má samotný kořen chrootu právo zápisu.',
              explanation:
                'Z bezpečnostních důvodů brání vsftpd v přihlášení chybou 500 OOPS: refusing to run with writable root inside chroot(). Bezpečné řešení je nastavit domovskému adresáři chmod a-w a zápis povolit až do podadresáře upload/ místo povolování YES.',
              category: 'Izolace (chroot)',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-userlist-enable',
              name: 'userlist_enable',
              syntax: 'userlist_enable=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Aktivuje kontrolu uživatelského jména proti souboru /etc/vsftpd/user_list.',
              explanation:
                'Kontrola probíhá nativně v démonu vsftpd ještě před výzvou k zadání hesla, takže odmítnuté účty nezatěžují PAM ani neodhalují stav účtu.',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-userlist-deny',
              name: 'userlist_deny',
              syntax: 'userlist_deny=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'NO',
              summary: 'Přepíná chování souboru user_list mezi blacklistem (YES) a přísným whitelistem (NO).',
              explanation:
                'Výchozí YES odmítá všechny uživatele uvedené v user_list. Doporučené nastavení NO mění soubor na whitelist: přihlásit se smí výhradně uživatelé zapsaní v /etc/vsftpd/user_list.',
              category: 'Řízení přístupu',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-userlist-file',
              name: 'userlist_file',
              syntax: 'userlist_file=/etc/vsftpd/user_list',
              defaultValue: '/etc/vsftpd/user_list',
              recommendedValue: '/etc/vsftpd/user_list',
              summary: 'Cesta k souboru se seznamem povolených nebo zakázaných účtů.',
              explanation:
                'Soubor musí mít na AlmaLinuxu vlastníka root a přísná práva 0600.',
              category: 'Řízení přístupu',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-pam',
              name: 'pam_service_name',
              syntax: 'pam_service_name=vsftpd',
              defaultValue: 'vsftpd',
              recommendedValue: 'vsftpd',
              summary: 'Určuje název PAM profilu v /etc/pam.d/, kterým se ověřují lokální účty.',
              explanation:
                'Profil /etc/pam.d/vsftpd na AlmaLinuxu obsahuje modul pam_listfile.so (trvale blokuje účty z /etc/vsftpd/ftpusers) a pam_shells.so (vyžaduje platný shell ze souboru /etc/shells — účet s /sbin/nologin se nepřihlásí!).',
              category: 'Autentizace',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-listen',
              name: 'listen',
              syntax: 'listen=YES | NO',
              defaultValue: 'NO',
              recommendedValue: 'NO',
              summary: 'Řídí samostatné navázání IPv4 socketu (nesmí být YES současně s listen_ipv6=YES).',
              explanation:
                'Kritická past konfigurace vsftpd: pokud odkomentujete listen=YES a ponecháte aktivní listen_ipv6=YES, služba při startu okamžitě havaruje s chybou 500 OOPS: run two copies of vsftpd for IPv4 and IPv6. Výchozí AlmaLinux nastavení listen=NO + listen_ipv6=YES obsluhuje IPv6 i IPv4-mapovaná spojení najednou.',
              category: 'Síť',
              securityImpact: 'critical',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-listen-ipv6',
              name: 'listen_ipv6',
              syntax: 'listen_ipv6=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Zapíná dual-stack IPv6 + IPv4 naslouchání na jednom socketu.',
              explanation:
                'V kombinaci s listen=NO je to standardní režim AlmaLinuxu. Pouze pokud máte IPv6 zcela vypnuté na úrovni jádra (ipv6.disable=1), nastavte listen=YES a listen_ipv6=NO.',
              category: 'Síť',
              securityImpact: 'critical',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-listen-port',
              name: 'listen_port',
              syntax: 'listen_port=21',
              defaultValue: '21',
              recommendedValue: '{{ftpPort}}',
              summary: 'TCP port řídicího kanálu FTP (výchozí 21).',
              explanation:
                'Při změně z portu 21 je nutné aktualizovat jak SELinux mapování portů (ftp_port_t), tak pravidlo firewalld.',
              category: 'Síť',
              securityImpact: 'warning',
              selinuxNote:
                'Standardní port 21/tcp již má typ ftp_port_t; vlastní port zaregistrujte přes semanage port -a -t ftp_port_t -p tcp <PORT>.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-pasv-enable',
              name: 'pasv_enable',
              syntax: 'pasv_enable=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Povoluje pasivní režim datových přenosů (klient navazuje datové spojení k serveru).',
              explanation:
                'Pasivní režim je nezbytný pro klienty za NATem nebo firewallem, protože datová spojení iniciuje klient na porty v rozsahu pasv_min_port..pasv_max_port.',
              category: 'Pasivní režim',
              securityImpact: 'info',
              selinuxNote:
                'Pro bindování neprivilegovaných portů v režimu Enforcing zapněte SELinux boolean ftpd_use_passive_mode=1.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-pasv-min',
              name: 'pasv_min_port',
              syntax: 'pasv_min_port=číslo',
              defaultValue: '0 (libovolný)',
              recommendedValue: '{{pasvMin}}',
              summary: 'Dolní hranice rozsahu portů vyhrazených pro pasivní datové přenosy.',
              explanation:
                'Omezení rozsahu (např. 30000–30100) je nutné pro přesné otevření portů ve firewalld, zejména pokud později zapnete šifrování FTPS.',
              category: 'Pasivní režim',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-pasv-max',
              name: 'pasv_max_port',
              syntax: 'pasv_max_port=číslo',
              defaultValue: '0 (libovolný)',
              recommendedValue: '{{pasvMax}}',
              summary: 'Horní hranice rozsahu portů pro pasivní datová spojení.',
              explanation:
                'Velikost rozsahu volte podle očekávaného počtu souběžných přenosů (pro běžný server stačí 100 portů).',
              category: 'Pasivní režim',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-pasv-ip',
              name: 'pasv_address',
              syntax: 'pasv_address=IPv4-adresa',
              defaultValue: 'nenastaveno',
              recommendedValue: '{{pasvIp}}',
              summary: 'Veřejná IPv4 adresa, kterou server vrací klientům v odpovědi na příkaz PASV.',
              explanation:
                'Pokud server stojí za NATem a má jen privátní IP adresu, klienti se bez pasv_address pokusí připojit k privátní IP a datový přenos zamrzne.',
              category: 'Pasivní režim',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vsftpd-xferlog',
              name: 'xferlog_enable',
              syntax: 'xferlog_enable=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Zapíná podrobné protokolování nahrávaných a stahovaných souborů.',
              explanation:
                'Záznamy ukládá do /var/log/xferlog, kde jsou spravovány výchozí konfigurací logrotate.',
              category: 'Logování',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
          ],
        },
        {
          id: 'vsftpd-user-list',
          title: 'Whitelist user_list (před heslem)',
          description:
            'Soubor /etc/vsftpd/user_list (oprávnění 0600) vyhodnocovaný démonem vsftpd ještě před výzvou k zadání hesla.',
          filePath: '/etc/vsftpd/user_list',
          owner: 'root',
          mode: '0600',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Při userlist_enable=YES a userlist_deny=NO jde o přísný whitelist',
              kind: 'comment',
            },
            {
              code: '# Při výchozím userlist_deny=YES je soubor naopak blacklistem (odmítá před heslem)',
              kind: 'comment',
            },
            {
              code: '{{ftpUser}}',
              kind: 'directive',
              paramId: 'userlist-entry',
              badge: 'security',
            },
          ],
          parameters: [
            {
              id: 'userlist-entry',
              name: 'Položka uživatele v user_list',
              syntax: 'uživatelské_jméno (jeden účet na řádek)',
              recommendedValue: '{{ftpUser}}',
              summary: 'Uživatelské jméno povolené (userlist_deny=NO) nebo odmítnuté (YES) ještě před heslem.',
              explanation:
                'Na rozdíl od /etc/vsftpd/ftpusers čte vsftpd tento soubor přímo v paměti před zobrazením výzvy k heslu, čímž účinně snižuje dopad útoků hrubou silou. Soubor musí zachovat přísná práva 0600.',
              category: 'Řízení přístupu',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
          ],
        },
        {
          id: 'vsftpd-ftpusers',
          title: 'PAM blokace ftpusers (po heslu)',
          description:
            'Seznam systémových účtů v /etc/vsftpd/ftpusers s trvalým zákazem FTP přihlášení přes modul pam_listfile.so v /etc/pam.d/vsftpd.',
          filePath: '/etc/vsftpd/ftpusers',
          owner: 'root',
          mode: '0600',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Uživatelé s trvalým zákazem přes /etc/pam.d/vsftpd (pam_listfile.so sense=deny)',
              kind: 'comment',
            },
            {
              code: '# Kontrola probíhá až PO ověření hesla, nezávisle na user_list',
              kind: 'comment',
            },
            {
              code: 'root',
              kind: 'directive',
              paramId: 'ftpusers-root',
              badge: 'critical',
            },
            {
              code: 'bin',
              kind: 'directive',
              paramId: 'ftpusers-system',
            },
            {
              code: 'daemon',
              kind: 'directive',
              paramId: 'ftpusers-system',
            },
            {
              code: 'adm',
              kind: 'directive',
              paramId: 'ftpusers-system',
            },
            {
              code: 'nobody',
              kind: 'directive',
              paramId: 'ftpusers-system',
            },
          ],
          parameters: [
            {
              id: 'ftpusers-root',
              name: 'root (zákaz v ftpusers)',
              syntax: 'root',
              defaultValue: 'přítomen v souboru',
              recommendedValue: 'root',
              summary: 'Trvale blokuje FTP přihlášení superuživatele root přes PAM bez ohledu na user_list.',
              explanation:
                'Účet root musí v /etc/vsftpd/ftpusers zůstat zapsán. I kdybyste jej omylem přidali na whitelist user_list, PAM po zadání hesla relaci zamítne chybou 530 Login incorrect.',
              category: 'PAM bezpečnost',
              securityImpact: 'critical',
              manRef: 'pam_listfile(8)',
            },
            {
              id: 'ftpusers-system',
              name: 'Systémové účty (bin, daemon, adm, nobody)',
              syntax: 'název_systémového_účtu',
              summary: 'Blokuje přihlášení servisních a pseudosystémových účtů přes PAM.',
              explanation:
                'Kromě seznamu ftpusers kontroluje /etc/pam.d/vsftpd také modul pam_shells.so, který vyžaduje, aby měl lokální FTP uživatel platný shell uvedený v /etc/shells (účty s /sbin/nologin se přes vsftpd nepřihlásí).',
              category: 'PAM bezpečnost',
              securityImpact: 'warning',
              manRef: 'pam_shells(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['vsftpd', 'policycoreutils-python-utils'],
          packagesEl10: ['vsftpd', 'policycoreutils-python-utils'],
          commands: [
            {
              label: 'Instalace vsftpd a SELinux nástrojů (EL9 i EL10)',
              command: 'dnf install -y vsftpd policycoreutils-python-utils',
              elVersion: 'both',
            },
          ],
          notes:
            'Balíček vsftpd (3.0.5) instaluje na EL9 i EL10 shodné cesty a přísná oprávnění 0600 na všechny tři konfigurační soubory v /etc/vsftpd/.',
        },
        etcFiles: [
          {
            path: '/etc/vsftpd/vsftpd.conf',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'etc_t',
            purpose: 'Hlavní konfigurace démona vsftpd (přísný režim 0600)',
          },
          {
            path: '/etc/vsftpd/user_list',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'etc_t',
            purpose: 'Seznam uživatelů vyhodnocovaný před výzvou k heslu',
          },
          {
            path: '/etc/vsftpd/ftpusers',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'etc_t',
            purpose: 'Trvalý PAM zákaz přihlášení vyhodnocovaný po zadání hesla',
          },
          {
            path: '/etc/pam.d/vsftpd',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'PAM pravidla: pam_listfile.so (ftpusers) a pam_shells.so (/etc/shells)',
          },
          {
            path: '/etc/shells',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Seznam povolených shellů kontrolovaný modulem pam_shells.so',
          },
        ],
        syntaxValidation: [
          {
            label: 'Výpis aktivních direktiv a ověření práv 0600 v /etc/vsftpd/',
            command:
              "grep -vE '^(#|$)' /etc/vsftpd/vsftpd.conf && stat -c '%a %U:%G %n' /etc/vsftpd/*",
            severity: 'verify',
            note: 'Binárka vsftpd nemá samostatný dry-run přepínač -t; při syntaktické chybě nebo konfliktu listen/listen_ipv6 selže start služby a přesnou chybu 500 OOPS najdete v journalctl -u vsftpd.',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{anonRoot}}(/.*)?',
              type: 'public_content_t',
              description: 'Veřejný obsah pouze ke čtení pro anonymní FTP',
            },
            {
              path: '{{anonRoot}}/upload(/.*)?',
              type: 'public_content_rw_t',
              description: 'Zapisovatelný adresář pro anonymní FTP nahrávání (s ftpd_anon_write=1)',
            },
          ],
          booleans: [
            {
              name: 'ftpd_full_access',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje lokálním FTP uživatelům čtení a zápis v jejich adresářích podle DAC oprávnění',
            },
            {
              name: 'ftpd_use_passive_mode',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje démonu ftpd_t naslouchat na neprivilegovaných pasivních datových portech',
            },
            {
              name: 'ftpd_anon_write',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Povoluje anonymní upload pouze do adresářů označených kontextem public_content_rw_t',
            },
          ],
          ports: [
            {
              type: 'ftp_port_t',
              proto: 'tcp',
              port: '{{ftpPort}}',
              note: 'Port 21/tcp je v SELinuxu již zapsán pod typem ftp_port_t; jiný řídicí port přidejte přes semanage port.',
            },
          ],
          commands: [
            {
              label: 'Povolení SELinux booleanů pro lokální FTP uživatele a pasivní režim',
              command: 'setsebool -P ftpd_full_access 1 && setsebool -P ftpd_use_passive_mode 1',
            },
            {
              label: 'Nastavení kontextu veřejného FTP adresáře (při zapnutém anonymním přístupu)',
              command:
                "semanage fcontext -a -t public_content_t '{{anonRoot}}(/.*)?' && semanage fcontext -a -t public_content_rw_t '{{anonRoot}}/upload(/.*)?' && restorecon -Rv {{anonRoot}}",
            },
            {
              label: 'Volitelné povolení anonymního zápisu (pouze pro public_content_rw_t)',
              command: 'setsebool -P ftpd_anon_write 1',
              severity: 'warning',
              note: 'Zapněte jen v případě, že skutečně vyžadujete anonymní nahrávání souborů.',
            },
          ],
          troubleshooting: [
            {
              label: 'Výpis všech SELinux booleanů pro FTP démona',
              command: 'getsebool -a | grep ftpd',
            },
            {
              label: 'Kontrola nedávných AVC zamítnutí',
              command: 'ausearch -m AVC,USER_AVC -ts recent',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['ftp'],
          ports: ['{{ftpPort}}/tcp', '{{pasvMin}}-{{pasvMax}}/tcp'],
          commands: [
            {
              label: 'Povolení služby FTP a pasivního rozsahu portů ve firewalld',
              command:
                'firewall-cmd --permanent --add-service=ftp --add-port={{pasvMin}}-{{pasvMax}}/tcp && firewall-cmd --reload',
              note: 'Služba ftp otevře port 21/tcp a aktivuje conntrack helper; explicitní pasivní rozsah (např. 30000-30100/tcp) zaručí funkčnost datových spojení i za NATem nebo po zapnutí TLS (FTPS).',
            },
            {
              label: 'Otevření vlastního řídicího FTP portu (pokud není 21)',
              command:
                'firewall-cmd --permanent --add-port={{ftpPort}}/tcp && firewall-cmd --reload',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Vytvoření lokálního FTP uživatele s platným shellem a zabezpečeným chrootem',
            command:
              'useradd -m -s /bin/bash {{ftpUser}} && passwd {{ftpUser}} && chmod a-w /home/{{ftpUser}} && mkdir -p /home/{{ftpUser}}/upload && chown {{ftpUser}}:{{ftpUser}} /home/{{ftpUser}}/upload && chmod 0750 /home/{{ftpUser}}/upload',
            note: 'Kvůli modulu pam_shells.so musí mít uživatel shell uvedený v /etc/shells; kořen chrootu zůstává bez práva zápisu (a-w) a zápis probíhá do podsložky upload.',
          },
          {
            label: 'Přidání FTP uživatele na whitelist /etc/vsftpd/user_list (práva 0600)',
            command:
              'echo {{ftpUser}} >> /etc/vsftpd/user_list && chmod 0600 /etc/vsftpd/user_list',
            note: 'Protože vsftpd.conf používá režim whitelistu (userlist_enable=YES a userlist_deny=NO), musí být účet v /etc/vsftpd/user_list uveden ještě před testem přihlášení.',
          },
          {
            label: 'Povolení a spuštění služby vsftpd + kontrola socketu',
            command: "systemctl enable --now vsftpd && ss -tulpn | grep -E 'vsftpd|:{{ftpPort}}'",
            severity: 'verify',
          },
          {
            label: 'Ověření přihlášení a pasivního výpisu pomocí curl',
            command: 'curl --ftp-skip-pasv-ip -u {{ftpUser}} ftp://127.0.0.1:{{ftpPort}}/',
            severity: 'verify',
            note: 'Přepínač --ftp-skip-pasv-ip je nutný pro lokální test proti 127.0.0.1, pokud konfigurace nastavuje pasv_address={{pasvIp}} pro klienty za NATem — bez něj by se curl pokoušel navázat datové spojení na veřejnou IP místo localhostu.',
          },
          {
            label: 'Diagnostika chyb startu nebo přihlášení v žurnálu',
            command: 'journalctl -u vsftpd -n 40 --no-pager',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Shodné chování vsftpd 3.0.5 a oprávnění 0600 v EL10',
          el9Behavior:
            'Balíček vsftpd 3.0.5 používá dual-stack výchozí režim listen=NO + listen_ipv6=YES, soubory v /etc/vsftpd/ mají mód 0600 a řídí se booleany ftpd_full_access / ftpd_use_passive_mode.',
          el10Behavior:
            'AlmaLinux 10 ponechává vsftpd 3.0.5 se stejnými výchozími parametry, oprávněními 0600 i SELinux booleany.',
          impact: 'info',
        },
        {
          title: 'Doporučení migrace na šifrované SFTP nebo FTPS',
          el9Behavior:
            'Prosté FTP přenáší hesla i soubory nešifrovaně v otevřené podobě.',
          el10Behavior:
            'V moderních prostředích AlmaLinux 9 a 10 preferujte buď chrootovaný OpenSSH internal-sftp (druhá podkapitola), nebo explicitní FTPS přes TLS (Kapitola 03).',
          impact: 'security',
          actionHint:
            'Pro nové integrace upřednostněte SFTP na portu 22 před nešifrovaným FTP.',
        },
      ],
      officialLinks: [
        {
          title: 'vsftpd.conf(5) — Oficiální manuál direktiv',
          url: 'https://security.appspot.com/vsftpd/vsftpd_conf.html',
          source: 'Man Page',
        },
        {
          title: 'vsftpd — Oficiální projektová dokumentace',
          url: 'https://security.appspot.com/vsftpd.html',
          source: 'Upstream Docs',
        },
        {
          title: 'RHEL 9 — Securing network services (vsftpd)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/securing_networks/securing-network-services_securing-networks',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10 — Securing the FTP service',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-securing_the_ftp_service',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'AlmaLinux 10.3 Release Notes',
          url: 'https://wiki.almalinux.org/release-notes/10.3.html',
          source: 'AlmaLinux Wiki',
        },
      ],
    },
    {
      id: 'sftp-chroot',
      title: 'OpenSSH SFTP chroot (internal-sftp)',
      description:
        'Šifrovaný přenos souborů s izolací uživatelů přes /etc/ssh/sshd_config.d/60-sftp-chroot.conf (0600 v adresáři 0700), přepis Subsystem sftp internal-sftp podle pravidla first-match-wins, přísná práva ChrootDirectory (root:root 0755) se zapisovatelným podadresářem (0750), SELinux (ssh_chroot_rw_homedirs, selinuxuser_use_ssh_chroot) a validace sshd -t / -T.',
      variables: [
        {
          key: 'sshPort',
          label: 'SSH/SFTP port',
          defaultValue: '22',
          kind: 'port',
          placeholder: '22',
          hint: 'Standardní TCP port SSH je 22 (jiný port nejprve registrujte v ssh_port_t).',
        },
        {
          key: 'sftpGroup',
          label: 'Skupina pro SFTP chroot',
          defaultValue: 'sftpusers',
          kind: 'identifier',
          placeholder: 'sftpusers',
          hint: 'Unixová skupina použitá v direktivě Match Group.',
        },
        {
          key: 'sftpUser',
          label: 'Ukázkový SFTP uživatel',
          defaultValue: 'alice',
          kind: 'identifier',
          placeholder: 'alice',
          hint: 'Uživatel se shellem /sbin/nologin zařazený do SFTP skupiny.',
        },
        {
          key: 'chrootRoot',
          label: 'Základní cesta chrootu',
          defaultValue: '/srv/sftp',
          kind: 'path',
          placeholder: '/srv/sftp',
          hint: 'Nadřazený adresář ChrootDirectory vlastněný root:root s právy 0755.',
        },
      ],
      scenarios: [
        {
          id: 'sftp-dropin',
          title: 'Drop-in 60-sftp-chroot.conf',
          description:
            'Čistá izolace SFTP uživatelů v /etc/ssh/sshd_config.d/60-sftp-chroot.conf bez zásahu do hlavního /etc/ssh/sshd_config. Přepisuje subsystém na vestavěný internal-sftp a omezuje skupinu na ChrootDirectory.',
          filePath: '/etc/ssh/sshd_config.d/60-sftp-chroot.conf',
          owner: 'root',
          mode: '0600',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Izolovaný SFTP server v rámci OpenSSH (soubor 0600 v adresáři 0700)',
              kind: 'comment',
            },
            {
              code: 'Subsystem sftp internal-sftp',
              kind: 'directive',
              paramId: 'sftp-subsystem',
              badge: 'critical',
            },
            {
              code: 'Match Group {{sftpGroup}}',
              kind: 'section',
              paramId: 'sftp-match-group',
            },
            {
              code: '    ChrootDirectory {{chrootRoot}}/%u',
              kind: 'directive',
              paramId: 'sftp-chroot-dir',
              badge: 'critical',
            },
            {
              code: '    ForceCommand internal-sftp',
              kind: 'directive',
              paramId: 'sftp-force-command',
              badge: 'security',
            },
            {
              code: '    AllowTcpForwarding no',
              kind: 'directive',
              paramId: 'sftp-tcp-fwd',
              badge: 'security',
            },
            {
              code: '    X11Forwarding no',
              kind: 'directive',
              paramId: 'sftp-x11-fwd',
              badge: 'security',
            },
            {
              code: '    PermitTunnel no',
              kind: 'directive',
              paramId: 'sftp-permit-tunnel',
            },
            {
              code: '    AllowAgentForwarding no',
              kind: 'directive',
              paramId: 'sftp-agent-fwd',
            },
          ],
          parameters: [
            {
              id: 'sftp-subsystem',
              name: 'Subsystem sftp internal-sftp',
              syntax: 'Subsystem sftp internal-sftp',
              defaultValue: '/usr/libexec/openssh/sftp-server (v sshd_config)',
              recommendedValue: 'Subsystem sftp internal-sftp',
              summary: 'Přepíná SFTP na vestavěný subsystém běžící uvnitř procesu sshd bez externích knihoven.',
              explanation:
                'Hlavní /etc/ssh/sshd_config na AlmaLinuxu má direktivu Include /etc/ssh/sshd_config.d/*.conf na samém začátku, zatímco původní Subsystem sftp /usr/libexec/openssh/sftp-server je až na konci. Díky pravidlu first-match-wins vyhraje tento řádek v drop-inu, takže chroot funguje bez kopírování /lib64 a binárek do jailu.',
              category: 'Subsystém SFTP',
              securityImpact: 'critical',
              el10Note:
                'OpenSSH 9.9p1 v EL10 (i EL9.8+) rozděluje proces na sshd-session a sshd-auth, ale pravidlo first-match-wins pro 60-sftp-chroot.conf funguje shodně.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sftp-match-group',
              name: 'Match Group',
              syntax: 'Match Group skupina',
              recommendedValue: 'Match Group {{sftpGroup}}',
              summary: 'Omezí platnost následujících direktiv výhradně na členy zadané unixové skupiny.',
              explanation:
                'Všechny řádky pod Match Group platí pouze pro členy této skupiny (až do dalšího bloku Match nebo konce souboru). Administrátoři mimo skupinu si ponechají standardní SSH přístup.',
              category: 'Podmínky přístupu',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sftp-chroot-dir',
              name: 'ChrootDirectory',
              syntax: 'ChrootDirectory /cesta/%u',
              recommendedValue: '{{chrootRoot}}/%u',
              summary: 'Uzamkne SFTP relaci uživatele do zadaného kořenového adresáře (token %u = login).',
              explanation:
                'Kritické pravidlo OpenSSH: každá složka od kořene / až po cílový adresář (např. /, /srv, /srv/sftp i /srv/sftp/alice) musí mít vlastníka root:root a nesmí mít práva zápisu pro skupinu ani ostatní (0755). Pro nahrávání souborů vytvořte podadresář upload/ vlastněný uživatelem (0750), jinak se spojení okamžitě ukončí chybou fatal: bad ownership or modes for chroot directory.',
              category: 'Izolace (chroot)',
              securityImpact: 'critical',
              selinuxNote:
                'Pokud mají uživatelé omezenou SELinux roli nebo chrootovaný domovský adresář, povolte boolean ssh_chroot_rw_homedirs (a selinuxuser_use_ssh_chroot) a nastavte upload podadresáři kontext user_home_t.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sftp-force-command',
              name: 'ForceCommand internal-sftp',
              syntax: 'ForceCommand internal-sftp',
              recommendedValue: 'internal-sftp',
              summary: 'Vynutí spuštění výhradně interního SFTP a zablokuje interaktivní shell i příkazy.',
              explanation:
                'I kdyby měl uživatel platný shell nebo se pokusil spustit příkaz přes ssh <uživatel>@<server> <příkaz>, OpenSSH relaci omezí výhradně na protokol SFTP.',
              category: 'Izolace (chroot)',
              securityImpact: 'warning',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sftp-tcp-fwd',
              name: 'AllowTcpForwarding no',
              syntax: 'AllowTcpForwarding yes | no',
              defaultValue: 'yes',
              recommendedValue: 'no',
              summary: 'Zakazuje vytváření TCP tunelů (-L, -R, -D) přes SSH spojení SFTP účtu.',
              explanation:
                'Brání zneužití SFTP účtu jako odrazového můstku (SOCKS/port-forward) do interní sítě za serverem.',
              category: 'Hardening',
              securityImpact: 'warning',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sftp-x11-fwd',
              name: 'X11Forwarding no',
              syntax: 'X11Forwarding yes | no',
              defaultValue: 'yes (v 50-redhat.conf)',
              recommendedValue: 'no',
              summary: 'Vypíná předávání grafického X11 spojení pro SFTP uživatele.',
              explanation:
                'Snižuje útočnou plochu; pro čistý přenos souborů nemá X11 forwarding žádné využití.',
              category: 'Hardening',
              securityImpact: 'warning',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sftp-permit-tunnel',
              name: 'PermitTunnel no',
              syntax: 'PermitTunnel yes | no',
              defaultValue: 'no',
              recommendedValue: 'no',
              summary: 'Explicitně blokuje zakládání L2/L3 tunelových rozhraní tun/tap.',
              explanation:
                'Zajišťuje, že chrootovaný účet nelze využít k síťovému tunelování ani při změně globální politiky.',
              category: 'Hardening',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sftp-agent-fwd',
              name: 'AllowAgentForwarding no',
              syntax: 'AllowAgentForwarding yes | no',
              defaultValue: 'yes',
              recommendedValue: 'no',
              summary: 'Vypíná předávání socketu ssh-agent do izolované SFTP relace.',
              explanation:
                'Minimalizuje riziko zneužití přeposlaných identit na serveru.',
              category: 'Hardening',
              securityImpact: 'info',
              manRef: 'sshd_config(5)',
            },
          ],
        },
        {
          id: 'sftp-sshd-main',
          title: 'Hlavní sshd_config (first-match)',
          description:
            'Ukázka struktury výchozího souboru /etc/ssh/sshd_config na AlmaLinuxu vysvětlující, proč drop-in soubory v sshd_config.d/ vyhrávají nad direktivami níže.',
          filePath: '/etc/ssh/sshd_config',
          owner: 'root',
          mode: '0600',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Výchozí /etc/ssh/sshd_config na AlmaLinux 9 / 10 (upravujte přes drop-iny)',
              kind: 'comment',
            },
            {
              code: 'Include /etc/ssh/sshd_config.d/*.conf',
              kind: 'directive',
              paramId: 'sshd-include-top',
              badge: 'el10',
            },
            {
              code: 'Port {{sshPort}}',
              kind: 'directive',
              paramId: 'sshd-port',
              badge: 'selinux',
            },
            {
              code: '# ... další výchozí nastavení OpenSSH ...',
              kind: 'comment',
            },
            {
              code: 'Subsystem sftp /usr/libexec/openssh/sftp-server',
              kind: 'directive',
              paramId: 'sshd-default-subsystem',
              badge: 'critical',
            },
          ],
          parameters: [
            {
              id: 'sshd-include-top',
              name: 'Include /etc/ssh/sshd_config.d/*.conf',
              syntax: 'Include /etc/ssh/sshd_config.d/*.conf',
              defaultValue: 'na začátku souboru',
              recommendedValue: 'Include /etc/ssh/sshd_config.d/*.conf',
              summary: 'Načítá drop-in konfigurace v abecedním pořadí na samém začátku sshd_config.',
              explanation:
                'Protože OpenSSH uplatňuje princip first-match-wins (první nalezená hodnota direktivy platí), mají soubory v /etc/ssh/sshd_config.d/ přednost před zbytkem /etc/ssh/sshd_config.',
              category: 'Struktura konfigurace',
              securityImpact: 'info',
              el10Note:
                'V EL10 je systémová krypto-politika vyčleněna do 40-redhat-crypto-policies.conf před 50-redhat.conf; kryptografické přepisy proto dávejte do čísel < 40 (viz Kapitola 06).',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sshd-port',
              name: 'Port',
              syntax: 'Port číslo',
              defaultValue: '22',
              recommendedValue: '{{sshPort}}',
              summary: 'TCP port, na kterém naslouchá služba sshd (a tím i SFTP).',
              explanation:
                'Změna portu se projeví pro SSH i SFTP. Před restartem služby musíte nový port povolit v SELinuxu a otevřít ve firewalld.',
              category: 'Síť',
              securityImpact: 'warning',
              selinuxNote:
                'Před restartem sshd s vlastním portem spusťte semanage port -a -t ssh_port_t -p tcp <PORT>, jinak se služba nespustí.',
              manRef: 'sshd_config(5)',
            },
            {
              id: 'sshd-default-subsystem',
              name: 'Subsystem sftp (výchozí externí binárka)',
              syntax: 'Subsystem sftp /usr/libexec/openssh/sftp-server',
              defaultValue: '/usr/libexec/openssh/sftp-server',
              summary: 'Výchozí externí SFTP server, který v chrootu nefunguje bez kopie knihoven.',
              explanation:
                'Tato výchozí řádka v sshd_config je díky pravidlu first-match-wins přepsána dříve načtenou direktivou Subsystem sftp internal-sftp ze souboru 60-sftp-chroot.conf.',
              category: 'Subsystém SFTP',
              securityImpact: 'critical',
              manRef: 'sftp-server(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['openssh-server', 'policycoreutils-python-utils'],
          packagesEl10: ['openssh-server', 'policycoreutils-python-utils'],
          commands: [
            {
              label: 'Instalace OpenSSH serveru a SELinux nástrojů (EL9 i EL10)',
              command: 'dnf install -y openssh-server policycoreutils-python-utils',
              elVersion: 'both',
            },
          ],
          notes:
            'OpenSSH server bývá nainstalován již v základu AlmaLinux 9 i 10; pro příkazy semanage doinstalujte policycoreutils-python-utils.',
        },
        etcFiles: [
          {
            path: '/etc/ssh/sshd_config.d/60-sftp-chroot.conf',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'etc_t',
            purpose: 'Drop-in konfigurace internal-sftp a Match Group chrootu',
          },
          {
            path: '/etc/ssh/sshd_config',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'etc_t',
            purpose: 'Hlavní konfigurace sshd s Include na začátku souboru',
          },
          {
            path: '/etc/ssh/sshd_config.d/',
            owner: 'root',
            mode: '0700',
            selinuxContext: 'etc_t',
            purpose: 'Adresář pro drop-in soubory OpenSSH (přísná práva 0700)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola syntaxe OpenSSH před reloadem služby',
            command: 'sshd -t',
            severity: 'verify',
          },
          {
            label: 'Ověření výsledných efektivních direktiv pro konkrétního SFTP uživatele',
            command:
              "sshd -T -C user={{sftpUser}},addr=127.0.0.1,lport={{sshPort}} | grep -E 'subsystem|chrootdirectory|forcecommand|allowtcpforwarding'",
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{chrootRoot}}/[^/]+/upload(/.*)?',
              type: 'user_home_t',
              description:
                'Zapisovatelný podadresář uvnitř chrootu přístupný pro izolovanou SFTP relaci',
            },
          ],
          booleans: [
            {
              name: 'ssh_chroot_rw_homedirs',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje chrootovaným SSH/SFTP procesům (chroot_user_t) čtení a zápis v domovských adresářích',
            },
            {
              name: 'selinuxuser_use_ssh_chroot',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje omezeným SELinux uživatelům používat prostředí SSH chroot',
            },
          ],
          ports: [
            {
              type: 'ssh_port_t',
              proto: 'tcp',
              port: '{{sshPort}}',
              note: 'Port 22/tcp je již definován jako ssh_port_t; vlastní port zaregistrujte před restartem sshd.',
            },
          ],
          commands: [
            {
              label: 'Povolení SELinux booleanů pro chrootovaný SFTP zápis',
              command:
                'setsebool -P ssh_chroot_rw_homedirs 1 && setsebool -P selinuxuser_use_ssh_chroot 1',
            },
            {
              label: 'Nastavení kontextu zapisovatelné složky upload uvnitř chrootu',
              command:
                "semanage fcontext -a -t user_home_t '{{chrootRoot}}/[^/]+/upload(/.*)?' && restorecon -Rv {{chrootRoot}}",
            },
            {
              label: 'Registrace vlastního SSH portu (pouze pokud nepoužíváte výchozí 22)',
              command: 'semanage port -a -t ssh_port_t -p tcp {{sshPort}}',
              note: 'Proveďte vždy PŘED změnou Port v konfiguraci a restartem sshd.',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola nedávných SELinux AVC zamítnutí',
              command: 'ausearch -m AVC,USER_AVC -ts recent',
            },
            {
              label: 'Zobrazení manuálové dokumentace SELinuxu pro SFTP a chroot',
              command: 'man 8 sftpd_selinux',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['ssh'],
          ports: ['{{sshPort}}/tcp'],
          commands: [
            {
              label: 'Povolení standardní služby SSH ve firewalld',
              command: 'firewall-cmd --permanent --add-service=ssh && firewall-cmd --reload',
            },
            {
              label: 'Otevření vlastního SSH/SFTP portu ve firewalld (mimo port 22)',
              command:
                'firewall-cmd --permanent --add-port={{sshPort}}/tcp && firewall-cmd --reload',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Vytvoření SFTP skupiny a uživatele bez shellu (-M bez domovského adresáře)',
            command:
              'groupadd -f {{sftpGroup}} && useradd -M -d {{chrootRoot}}/{{sftpUser}} -s /sbin/nologin -G {{sftpGroup}} {{sftpUser}} && passwd {{sftpUser}}',
            note: 'Přepínač -M nevytvoří složku pod vlastnictvím uživatele — kořen ChrootDirectory musí vlastnit root:root s právy 0755.',
          },
          {
            label: 'Příprava adresářové struktury chrootu (root:root 0755 + upload 0750)',
            command:
              'mkdir -p {{chrootRoot}}/{{sftpUser}}/upload && chown root:root {{chrootRoot}} {{chrootRoot}}/{{sftpUser}} && chmod 0755 {{chrootRoot}} {{chrootRoot}}/{{sftpUser}} && chown {{sftpUser}}:{{sftpGroup}} {{chrootRoot}}/{{sftpUser}}/upload && chmod 0750 {{chrootRoot}}/{{sftpUser}}/upload',
          },
          {
            label: 'Ověření konfigurace a reload služby sshd',
            command: 'sshd -t && systemctl enable --now sshd && systemctl reload sshd',
            severity: 'verify',
          },
          {
            label: 'Lokální test SFTP přihlášení',
            command: 'sftp -P {{sshPort}} {{sftpUser}}@127.0.0.1',
            severity: 'verify',
          },
          {
            label: 'Kontrola chyb chrootu v žurnálu sshd',
            command: 'journalctl -u sshd -n 40 --no-pager',
            note: 'Při špatných právech na ChrootDirectory zde uvidíte zprávu fatal: bad ownership or modes for chroot directory.',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Rozdělení procesů sshd-session a sshd-auth v OpenSSH 9.9p1 (EL10)',
          el9Behavior:
            'AlmaLinux 9.0–9.7 používal monolitický proces sshd (8.7p1); od vydání 9.8 přešel na OpenSSH 9.9p1.',
          el10Behavior:
            'AlmaLinux 10 od počátku nasazuje OpenSSH 9.9p1 se separátními binárkami /usr/libexec/openssh/sshd-session a sshd-auth (SELinux typy sshd_session_t / sshd_auth_t).',
          impact: 'info',
          actionHint:
            'Drop-in konfigurace 60-sftp-chroot.conf s direktivou internal-sftp funguje na EL9 i EL10 beze změny.',
        },
        {
          title: 'Pořadí drop-in souborů vůči 40-redhat-crypto-policies.conf v EL10',
          el9Behavior:
            'Výchozí pravidla OpenSSH a krypto-politiky jsou sloučena v /etc/ssh/sshd_config.d/50-redhat.conf.',
          el10Behavior:
            'EL10 odděluje krypto-politiku do souboru 40-redhat-crypto-policies.conf před 50-redhat.conf.',
          impact: 'security',
          actionHint:
            'Soubor 60-sftp-chroot.conf bez potíží nastavuje Subsystem a Match Group; vlastní přepisy šifer nebo KEX však vždy umisťujte pod číslo < 40 (viz Kapitola 06).',
        },
      ],
      officialLinks: [
        {
          title: 'OpenSSH Manual Pages (sshd_config & internal-sftp)',
          url: 'https://www.openssh.com/manual.html',
          source: 'Upstream Docs',
        },
        {
          title: 'RHEL 9 — Using OpenSSH (SFTP chroot)',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/securing_networks/assembly_using-secure-communications-between-two-systems-with-openssh_securing-networks',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'AlmaLinux 9.8 Release Notes (OpenSSH 9.9p1)',
          url: 'https://wiki.almalinux.org/release-notes/9.8.html',
          source: 'AlmaLinux Wiki',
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
