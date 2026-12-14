import type { Chapter } from '../../types/content';

export const httpsFtpsCaChapter: Chapter = {
  id: 'ch-03',
  number: 3,
  slug: 'https-ftps-ca',
  category: 'services',
  title: 'HTTPS, FTPS & CA',
  subtitle:
    'OpenSSL CA v /etc/pki, Let’s Encrypt (certbot), mod_ssl, Nginx TLS, vsftpd FTPS a crypto-policies',
  summary:
    'Kompletní správa TLS certifikátů a šifrovaných služeb na AlmaLinuxu 9 a 10: lokální OpenSSL CA se SAN a update-ca-trust, automatizace Let’s Encrypt přes certbot-renew.timer, konfigurace Apache mod_ssl i Nginx TLS (http2 on;), šifrované FTPS ve vsftpd s explicitními pasivními porty a systémové politiky /etc/crypto-policies/config včetně post-kvantové kryptografie a odstranění SHA-1 v EL10.',
  keyPaths: [
    '/etc/pki/tls/openssl.cnf',
    '/etc/pki/tls/san-ext.cnf',
    '/etc/pki/ca-trust/source/anchors/',
    '/etc/letsencrypt/cli.ini',
    '/etc/sysconfig/certbot',
    '/etc/httpd/conf.d/ssl.conf',
    '/etc/nginx/conf.d/ssl.conf',
    '/etc/vsftpd/vsftpd.conf',
    '/etc/crypto-policies/config',
  ],
  defaultPorts: ['443/tcp', '80/tcp', '21/tcp', '30000-30100/tcp'],
  subtopics: [
    {
      id: 'local-ca-trust',
      title: 'Lokální OpenSSL CA & truststore',
      description:
        'Vytvoření interní certifikační autority v /etc/pki/CA pomocí /etc/pki/tls/openssl.cnf, podepisování serverových certifikátů s povinným rozšířením SAN (subjectAltName), ochrana privátních klíčů (0600, cert_t) a systémová důvěra přes /etc/pki/ca-trust/source/anchors/ a update-ca-trust.',
      variables: [
        {
          key: 'domain',
          label: 'Doména serverového certifikátu (SAN DNS)',
          defaultValue: 'app.example.cz',
          kind: 'domain',
          placeholder: 'app.example.cz',
          hint: 'Platné FQDN zapsané do Subject Alternative Name (DNS.1).',
        },
        {
          key: 'serverIp',
          label: 'IP adresa serveru (SAN IP)',
          defaultValue: '192.168.10.20',
          kind: 'ip',
          placeholder: '192.168.10.20',
          hint: 'IPv4 nebo IPv6 adresa serveru pro rozšíření IP.1 v SAN.',
        },
        {
          key: 'caDir',
          label: 'Adresář interní OpenSSL CA',
          defaultValue: '/etc/pki/CA',
          kind: 'path',
          placeholder: '/etc/pki/CA',
          hint: 'Výchozí kořen CA v [ CA_default ] v AlmaLinuxu je /etc/pki/CA.',
        },
        {
          key: 'caAlias',
          label: 'Název souboru CA v anchors',
          defaultValue: 'internal-ca',
          kind: 'identifier',
          placeholder: 'internal-ca',
          hint: 'Identifikátor souboru <nazev>.crt v /etc/pki/ca-trust/source/anchors/.',
        },
      ],
      scenarios: [
        {
          id: 'openssl-cnf',
          title: 'OpenSSL CA a politika (openssl.cnf)',
          description:
            'Systémová konfigurace /etc/pki/tls/openssl.cnf pro OpenSSL 3.5 na AlmaLinuxu 9 a 10: inicializační řetězec crypto-policies, bezpečné výchozí rozšíření usr_cert v [ CA_default ] a profil v3_ca v [ req ].',
          filePath: '/etc/pki/tls/openssl.cnf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'cert_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Systémová konfigurace OpenSSL na AlmaLinuxu 9 / 10',
              kind: 'comment',
            },
            {
              code: 'openssl_conf = openssl_init',
              kind: 'directive',
              paramId: 'cp_init',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[openssl_init]',
              kind: 'section',
              paramId: 'openssl_init_sec',
            },
            {
              code: 'ssl_conf = ssl_sect',
              kind: 'directive',
              paramId: 'openssl_init_ssl',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ssl_sect]',
              kind: 'section',
              paramId: 'ssl_sect_sec',
            },
            {
              code: 'system_default = crypto_policy',
              kind: 'directive',
              paramId: 'ssl_sect_sys',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[crypto_policy]',
              kind: 'section',
              paramId: 'cp_section',
              badge: 'security',
            },
            {
              code: '.include = /etc/crypto-policies/back-ends/opensslcnf.config',
              kind: 'directive',
              paramId: 'cp_include',
              badge: 'security',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ ca ]',
              kind: 'section',
              paramId: 'ca_sec',
            },
            {
              code: 'default_ca = CA_default',
              kind: 'directive',
              paramId: 'ca_default_ca',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ CA_default ]',
              kind: 'section',
              paramId: 'ca_default_sec',
            },
            {
              code: 'dir = {{caDir}}',
              kind: 'directive',
              paramId: 'ca_dir',
            },
            {
              code: 'new_certs_dir = $dir/newcerts',
              kind: 'directive',
              paramId: 'ca_new_certs',
            },
            {
              code: 'database = $dir/index.txt',
              kind: 'directive',
              paramId: 'ca_database',
            },
            {
              code: 'serial = $dir/serial',
              kind: 'directive',
              paramId: 'ca_serial',
            },
            {
              code: 'private_key = $dir/private/cakey.pem',
              kind: 'directive',
              paramId: 'ca_privkey',
              badge: 'critical',
            },
            {
              code: 'certificate = $dir/cacert.pem',
              kind: 'directive',
              paramId: 'ca_cert',
            },
            {
              code: 'default_days = 825',
              kind: 'directive',
              paramId: 'ca_days',
            },
            {
              code: 'default_md = sha256',
              kind: 'directive',
              paramId: 'ca_md',
              badge: 'security',
            },
            {
              code: 'policy = policy_anything',
              kind: 'directive',
              paramId: 'ca_policy',
            },
            {
              code: 'x509_extensions = usr_cert',
              kind: 'directive',
              paramId: 'ca_x509_ext',
              badge: 'critical',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ policy_anything ]',
              kind: 'section',
              paramId: 'policy_any_sec',
            },
            {
              code: 'countryName = optional',
              kind: 'directive',
              paramId: 'policy_any_c',
            },
            {
              code: 'organizationName = optional',
              kind: 'directive',
              paramId: 'policy_any_o',
            },
            {
              code: 'commonName = supplied',
              kind: 'directive',
              paramId: 'policy_any_cn',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ usr_cert ]',
              kind: 'section',
              paramId: 'usr_cert_sec',
              badge: 'security',
            },
            {
              code: 'basicConstraints = CA:FALSE',
              kind: 'directive',
              paramId: 'usr_cert_bc',
              badge: 'security',
            },
            {
              code: 'subjectKeyIdentifier = hash',
              kind: 'directive',
              paramId: 'usr_cert_ski',
            },
            {
              code: 'authorityKeyIdentifier = keyid,issuer',
              kind: 'directive',
              paramId: 'usr_cert_aki',
            },
            {
              code: 'keyUsage = critical, digitalSignature, keyEncipherment',
              kind: 'directive',
              paramId: 'usr_cert_ku',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ req ]',
              kind: 'section',
              paramId: 'req_sec',
            },
            {
              code: 'distinguished_name = req_distinguished_name',
              kind: 'directive',
              paramId: 'req_dn',
            },
            {
              code: 'x509_extensions = v3_ca',
              kind: 'directive',
              paramId: 'req_x509_ext',
              badge: 'security',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ req_distinguished_name ]',
              kind: 'section',
              paramId: 'req_dn_sec',
            },
            {
              code: 'commonName = Common Name',
              kind: 'directive',
              paramId: 'req_dn_cn',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ v3_ca ]',
              kind: 'section',
              paramId: 'v3_ca_sec',
            },
            {
              code: 'subjectKeyIdentifier = hash',
              kind: 'directive',
              paramId: 'v3_ca_ski',
            },
            {
              code: 'authorityKeyIdentifier = keyid:always,issuer',
              kind: 'directive',
              paramId: 'v3_ca_aki',
            },
            {
              code: 'basicConstraints = critical, CA:true',
              kind: 'directive',
              paramId: 'v3_ca_bc',
              badge: 'security',
            },
            {
              code: 'keyUsage = critical, digitalSignature, cRLSign, keyCertSign',
              kind: 'directive',
              paramId: 'v3_ca_ku',
              badge: 'security',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ v3_req ]',
              kind: 'section',
              paramId: 'v3_req_sec',
            },
            {
              code: 'basicConstraints = CA:FALSE',
              kind: 'directive',
              paramId: 'v3_req_bc',
            },
            {
              code: 'keyUsage = nonRepudiation, digitalSignature, keyEncipherment',
              kind: 'directive',
              paramId: 'v3_req_ku',
            },
          ],
          parameters: [
            {
              id: 'cp_init',
              name: 'openssl_conf',
              syntax: 'openssl_conf = openssl_init',
              defaultValue: 'openssl_init',
              recommendedValue: 'openssl_init',
              summary: 'Aktivuje inicializační sekci OpenSSL načítající systémovou krypto-politiku.',
              explanation:
                'Odkazuje na sekci [openssl_init], která přes řetězec ssl_conf = ssl_sect -> [ssl_sect] system_default = crypto_policy aktivuje systémovou politiku v [crypto_policy]. Bez tohoto propojení by knihovna OpenSSL direktivy v [crypto_policy] tiše přeskočila.',
              category: 'Krypto-politika',
              securityImpact: 'info',
              manRef: 'openssl-config(5)',
            },
            {
              id: 'openssl_init_sec',
              name: '[openssl_init]',
              syntax: '[openssl_init]',
              summary: 'Hlavní inicializační sekce knihovny OpenSSL spouštěná při startu procesu.',
              explanation:
                'Propojuje globální konfiguraci knihovny se subsekcemi pro SSL/TLS nastavení (ssl_conf), poskytovatele a algoritmy.',
              category: 'Krypto-politika',
              securityImpact: 'info',
              manRef: 'openssl-config(5)',
            },
            {
              id: 'openssl_init_ssl',
              name: 'ssl_conf',
              syntax: 'ssl_conf = ssl_sect',
              defaultValue: 'ssl_sect',
              recommendedValue: 'ssl_sect',
              summary: 'Ukazuje na sekci definující výchozí profily TLS/SSL kontextů.',
              explanation:
                'Bez této direktivy uvnitř [openssl_init] OpenSSL nevyhodnotí sekci [ssl_sect] ani připojenou krypto-politiku.',
              category: 'Krypto-politika',
              securityImpact: 'warning',
              manRef: 'openssl-config(5)',
            },
            {
              id: 'ssl_sect_sec',
              name: '[ssl_sect]',
              syntax: '[ssl_sect]',
              summary: 'Sekce registrující pojmenované SSL konfigurace včetně system_default.',
              explanation:
                'Mapuje klíč system_default na konkrétní sekci s TLS parametry (v AlmaLinuxu na [crypto_policy]).',
              category: 'Krypto-politika',
              securityImpact: 'info',
              manRef: 'openssl-config(5)',
            },
            {
              id: 'ssl_sect_sys',
              name: 'system_default',
              syntax: 'system_default = crypto_policy',
              defaultValue: 'crypto_policy',
              recommendedValue: 'crypto_policy',
              summary: 'Napojí všechny výchozí SSL_CTX objekty aplikace na sekci [crypto_policy].',
              explanation:
                'Zajišťuje, že aplikace využívající OpenSSL automaticky přebírají systémové šifry, minimální verzi TLS a úroveň zabezpečení bez ruční změny kódu.',
              category: 'Krypto-politika',
              securityImpact: 'warning',
              manRef: 'openssl-config(5)',
            },
            {
              id: 'cp_section',
              name: '[crypto_policy]',
              syntax: '[crypto_policy]',
              summary: 'Sekce odkazovaná z [ssl_sect], která napojuje OpenSSL na systémové politiky.',
              explanation:
                'Na AlmaLinuxu zajišťuje jednotné dodržování minimálních délek klíčů, šifer a TLS verzí napříč všemi aplikacemi využívajícími libssl.',
              category: 'Krypto-politika',
              securityImpact: 'warning',
              manRef: 'openssl-config(5)',
            },
            {
              id: 'cp_include',
              name: '.include (opensslcnf.config)',
              syntax: '.include = /etc/crypto-policies/back-ends/opensslcnf.config',
              defaultValue: '/etc/crypto-policies/back-ends/opensslcnf.config',
              recommendedValue: '/etc/crypto-policies/back-ends/opensslcnf.config',
              summary: 'Načítá generovanou backend konfiguraci ze systémového nástroje update-crypto-policies.',
              explanation:
                'Soubor v /etc/crypto-policies/back-ends/ nesmí správce upravovat ručně; přepisy se provádějí přes update-crypto-policies --set nebo vlastní .pmod moduly.',
              category: 'Krypto-politika',
              securityImpact: 'warning',
              el10Note:
                'V AlmaLinux 10 tento back-end natvrdo zakazuje SHA-1 v certifikátech (sha1_in_certs = 0) a standardně aktivuje PQ výměnu klíčů X25519MLKEM768.',
              manRef: 'update-crypto-policies(8)',
            },
            {
              id: 'ca_sec',
              name: '[ ca ]',
              syntax: '[ ca ]',
              summary: 'Hlavní řídicí sekce příkazu openssl ca.',
              explanation:
                'Určuje výchozí sekci konfigurace CA (default_ca = CA_default), pokud na příkazové řádce neuvedete parametr -name.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_default_ca',
              name: 'default_ca',
              syntax: 'default_ca = CA_default',
              defaultValue: 'CA_default',
              recommendedValue: 'CA_default',
              summary: 'Odkazuje příkaz openssl ca na výchozí konfiguraci v sekci [ CA_default ].',
              explanation:
                'Umožňuje provozovat i více nezávislých autorit v jednom konfiguračním souboru pod různými názvy sekcí.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_default_sec',
              name: '[ CA_default ]',
              syntax: '[ CA_default ]',
              summary: 'Výchozí konfigurační profil pro příkaz openssl ca při podepisování certifikátů.',
              explanation:
                'Definuje adresářovou strukturu pro sériová čísla, index certifikátů, privátní klíč CA a podpisové parametry pro vydávané koncové certifikáty.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_dir',
              name: 'dir',
              syntax: 'dir = /cesta/k/CA',
              defaultValue: '/etc/pki/CA',
              recommendedValue: '{{caDir}}',
              summary: 'Kořenový adresář databáze, certifikátů a klíče lokální CA.',
              explanation:
                'Obsahuje podadresáře certs/, crl/, newcerts/ a private/ spolu se soubory index.txt a serial.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              selinuxNote:
                'Pokud zvolíte adresář mimo /etc/pki/, nastavte mu SELinux typ cert_t pomocí semanage fcontext a restorecon -Rv.',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_new_certs',
              name: 'new_certs_dir',
              syntax: 'new_certs_dir = $dir/newcerts',
              defaultValue: '$dir/newcerts',
              recommendedValue: '$dir/newcerts',
              summary: 'Adresář, kam openssl ca ukládá archivní kopie všech vydaných certifikátů.',
              explanation:
                'Každý nově podepsaný certifikát se zde uloží pod svým hexadecimálním sériovým číslem (např. 1000.pem).',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_database',
              name: 'database',
              syntax: 'database = $dir/index.txt',
              defaultValue: '$dir/index.txt',
              recommendedValue: '$dir/index.txt',
              summary: 'Textová databáze všech vydaných a odvolaných certifikátů CA.',
              explanation:
                'Před prvním spuštěním openssl ca je nutné prázdný soubor založit příkazem touch index.txt (příkaz openssl x509 -req databázi nevyužívá).',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_serial',
              name: 'serial',
              syntax: 'serial = $dir/serial',
              defaultValue: '$dir/serial',
              recommendedValue: '$dir/serial',
              summary: 'Soubor uchovávající další volné hexadecimální sériové číslo certifikátu.',
              explanation:
                'Inicializuje se před prvním podpisem přes openssl ca např. pomocí echo 1000 > serial (příkaz openssl x509 -req -CAcreateserial používá vlastní soubor cacert.srl).',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_privkey',
              name: 'private_key',
              syntax: 'private_key = $dir/private/cakey.pem',
              defaultValue: '$dir/private/cakey.pem',
              recommendedValue: '$dir/private/cakey.pem',
              summary: 'Cesta k privátnímu klíči certifikační autority (nejcitlivější soubor CA).',
              explanation:
                'Kompromitace kořenového klíče CA umožňuje vystavit důvěryhodný certifikát pro libovolnou doménu. Soubor musí mít vlastníka root a přísná práva 0600 (adresář private/ pak 0700 nebo 0755 s klíči 0600).',
              category: 'Bezpečnost klíčů',
              securityImpact: 'critical',
              selinuxNote:
                'Klíč musí nést kontext cert_t; při kopírování či přesunu z /root vždy spusťte restorecon -Rv.',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_cert',
              name: 'certificate',
              syntax: 'certificate = $dir/cacert.pem',
              defaultValue: '$dir/cacert.pem',
              recommendedValue: '$dir/cacert.pem',
              summary: 'Veřejný kořenový certifikát CA distribuovaný klientům a serverům.',
              explanation:
                'Tento soubor se instaluje do /etc/pki/ca-trust/source/anchors/ na všech systémech, které mají interní autoritě důvěřovat.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_days',
              name: 'default_days',
              syntax: 'default_days = počet_dní',
              defaultValue: '365',
              recommendedValue: '825',
              summary: 'Výchozí doba platnosti nově podepsaných certifikátů ve dnech.',
              explanation:
                'Hodnota 825 dní odpovídá maximální hranici akceptované moderními systémy a prohlížeči (pro interní služby případně kratší, např. 365 dní).',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_md',
              name: 'default_md',
              syntax: 'default_md = sha256',
              defaultValue: 'sha256',
              recommendedValue: 'sha256',
              summary: 'Hašovací algoritmus použitý při podpisu certifikátů a CRL.',
              explanation:
                'Používejte minimálně sha256 (případně sha384/sha512). Certifikáty podepsané starším sha1 moderní klienti i systémové politiky odmítají.',
              category: 'Kryptografie',
              securityImpact: 'warning',
              el10Note:
                'AlmaLinux 10 odstranil SHA1.pmod a odmítá certifikáty podepsané SHA-1 na úrovni @SECLEVEL=2 v OpenSSL.',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_policy',
              name: 'policy',
              syntax: 'policy = policy_anything | policy_match',
              defaultValue: 'policy_match',
              recommendedValue: 'policy_anything',
              summary: 'Určuje sekci pravidel kontroly polí Subject (DN) v žádostech CSR.',
              explanation:
                'Sekce policy_anything vyžaduje pouze vyplněné commonName a nevyžaduje shodu Country/Organization s kořenovým certifikátem CA.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'ca_x509_ext',
              name: 'x509_extensions (CA_default)',
              syntax: 'x509_extensions = usr_cert',
              defaultValue: 'usr_cert',
              recommendedValue: 'usr_cert',
              summary: 'Výchozí profil X.509 rozšíření při podepisování koncových certifikátů příkazem openssl ca.',
              explanation:
                'Kritické bezpečnostní pravidlo: v sekci [ CA_default ] musí být vždy nastaven profil usr_cert (CA:FALSE), nikdy v3_ca! Pokud by zde bylo v3_ca, příkaz openssl ca bez přepínače -extensions by každému koncovému serverovému certifikátu nastavil CA:TRUE. Pro vystavení samotné kořenové CA slouží sekce [ req ] (x509_extensions = v3_ca) a parametr -extensions v3_ca; pro servery připojujte extfile se SAN (-extensions v3_server).',
              category: 'Rozšíření X.509',
              securityImpact: 'critical',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'policy_any_sec',
              name: '[ policy_anything ]',
              syntax: '[ policy_anything ]',
              summary: 'Flexibilní politika schvalování atributů Subject v příchozích žádostech CSR.',
              explanation:
                'Umožňuje podepisovat serverové certifikáty pro různé interní služby bez striktní shody organizace či státu s CA.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'policy_any_c',
              name: 'countryName',
              syntax: 'countryName = optional | match | supplied',
              defaultValue: 'optional',
              recommendedValue: 'optional',
              summary: 'Povoluje nepovinnou položku země (C) v žádosti CSR.',
              explanation:
                'Hodnota optional neblokuje podpis CSR obsahujících pouze CN (např. /CN=app.example.cz).',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'policy_any_o',
              name: 'organizationName',
              syntax: 'organizationName = optional | match | supplied',
              defaultValue: 'optional',
              recommendedValue: 'optional',
              summary: 'Povoluje nepovinný název organizace (O) v žádosti CSR.',
              explanation:
                'Usnadňuje vystavování certifikátů napříč různými týmy nebo interními aplikacemi.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'policy_any_cn',
              name: 'commonName (policy)',
              syntax: 'commonName = supplied',
              defaultValue: 'supplied',
              recommendedValue: 'supplied',
              summary: 'Vyžaduje, aby každá žádost CSR obsahovala alespoň pole Common Name (CN).',
              explanation:
                'Zajišťuje čitelnou identifikaci subjektu certifikátu vedle povinných záznamů subjectAltName.',
              category: 'Certifikační autorita',
              securityImpact: 'info',
              manRef: 'openssl-ca(1)',
            },
            {
              id: 'usr_cert_sec',
              name: '[ usr_cert ]',
              syntax: '[ usr_cert ]',
              summary: 'Bezpečná výchozí sekce rozšíření pro koncové (end-entity) certifikáty vydávané přes openssl ca.',
              explanation:
                'Zabraňuje nechtěnému vydání certifikátu s oprávněním CA:TRUE v případě, že správce při spuštění openssl ca neuvede vlastní -extensions.',
              category: 'Rozšíření X.509',
              securityImpact: 'warning',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'usr_cert_bc',
              name: 'basicConstraints (usr_cert)',
              syntax: 'basicConstraints = CA:FALSE',
              defaultValue: 'CA:FALSE',
              recommendedValue: 'CA:FALSE',
              summary: 'Zaručuje, že koncový certifikát podepsaný přes openssl ca nemůže vystavovat další certifikáty.',
              explanation:
                'Klíčová ochrana PKI: koncový listový certifikát musí vždy nést hodnotu CA:FALSE.',
              category: 'Rozšíření X.509',
              securityImpact: 'critical',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'usr_cert_ski',
              name: 'subjectKeyIdentifier (usr_cert)',
              syntax: 'subjectKeyIdentifier = hash',
              defaultValue: 'hash',
              recommendedValue: 'hash',
              summary: 'Vypočítá identifikátor veřejného klíče koncového certifikátu dle RFC 5280.',
              explanation:
                'Usnadňuje párování certifikátu v řetězci a rychlou identifikaci při rotaci klíčů.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'usr_cert_aki',
              name: 'authorityKeyIdentifier (usr_cert)',
              syntax: 'authorityKeyIdentifier = keyid,issuer',
              defaultValue: 'keyid,issuer',
              recommendedValue: 'keyid,issuer',
              summary: 'Zapisuje identifikátor podepisující CA do vydaného koncového certifikátu.',
              explanation:
                'Umožňuje TLS klientům jednoznačně najít odpovídající kořenovou nebo zprostředkující CA.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'usr_cert_ku',
              name: 'keyUsage (usr_cert)',
              syntax: 'keyUsage = critical, digitalSignature, keyEncipherment',
              recommendedValue: 'critical, digitalSignature, keyEncipherment',
              summary: 'Omezuje použití klíče koncového certifikátu na TLS podpisy a přenos klíčů.',
              explanation:
                'Neobsahuje keyCertSign ani cRLSign, takže certifikát nemůže podepisovat jiné certifikáty ani seznamy odvolání.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'req_sec',
              name: '[ req ]',
              syntax: '[ req ]',
              summary: 'Konfigurační sekce pro příkaz openssl req (tvorba CSR i self-signed kořenové CA).',
              explanation:
                'Ovládá jak generování žádostí o certifikát (CSR), tak vytváření kořenového certifikátu pomocí openssl req -x509.',
              category: 'Žádost CSR & CA root',
              securityImpact: 'info',
              manRef: 'openssl-req(1)',
            },
            {
              id: 'req_dn',
              name: 'distinguished_name',
              syntax: 'distinguished_name = req_distinguished_name',
              defaultValue: 'req_distinguished_name',
              recommendedValue: 'req_distinguished_name',
              summary: 'Odkazuje na sekci definující pole Subject pro interaktivní dotazy openssl req.',
              explanation:
                'Vyžadováno i při neinteraktivním běhu s parametrem -subj, aby příkaz openssl req správně načetl definice atributů.',
              category: 'Žádost CSR & CA root',
              securityImpact: 'info',
              manRef: 'openssl-req(1)',
            },
            {
              id: 'req_x509_ext',
              name: 'x509_extensions (req)',
              syntax: 'x509_extensions = v3_ca',
              defaultValue: 'v3_ca',
              recommendedValue: 'v3_ca',
              summary: 'Výchozí sekce rozšíření při tvorbě self-signed certifikátu přes openssl req -x509.',
              explanation:
                'Na rozdíl od [ CA_default ] (kde musí být usr_cert) zde profil v3_ca správně nastaví CA:TRUE při inicializaci kořenové CA pomocí openssl req -x509 -extensions v3_ca.',
              category: 'Žádost CSR & CA root',
              securityImpact: 'warning',
              manRef: 'openssl-req(1)',
            },
            {
              id: 'req_dn_sec',
              name: '[ req_distinguished_name ]',
              syntax: '[ req_distinguished_name ]',
              summary: 'Definice atributů Subject používaná příkazem openssl req.',
              explanation:
                'Obsahuje výzvy a popis polí zobrazovaných při interaktivním zadávání údajů certifikátu.',
              category: 'Žádost CSR & CA root',
              securityImpact: 'info',
              manRef: 'openssl-req(1)',
            },
            {
              id: 'req_dn_cn',
              name: 'commonName (req)',
              syntax: 'commonName = Common Name',
              defaultValue: 'Common Name',
              recommendedValue: 'Common Name',
              summary: 'Povoluje zadání položky Common Name (CN) v příkazu openssl req.',
              explanation:
                'Při automatizaci zadávejte hodnotu neinteraktivně přes -subj "/CN=..." společně se SAN přes -addext.',
              category: 'Žádost CSR & CA root',
              securityImpact: 'info',
              manRef: 'openssl-req(1)',
            },
            {
              id: 'v3_ca_sec',
              name: '[ v3_ca ]',
              syntax: '[ v3_ca ]',
              summary: 'Profil X.509 rozšíření pro kořenový nebo zprostředkující certifikát CA.',
              explanation:
                'Aktivační profil při generování self-signed kořenové CA pomocí openssl req -x509 -extensions v3_ca.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'v3_ca_ski',
              name: 'subjectKeyIdentifier (v3_ca)',
              syntax: 'subjectKeyIdentifier = hash',
              defaultValue: 'hash',
              recommendedValue: 'hash',
              summary: 'Vypočítá identifikátor veřejného klíče CA vyžadovaný pro sestavení řetězce důvěry.',
              explanation:
                'Pomáhá knihovnám TLS jednoznačně spárovat vydané serverové certifikáty s příslušným kořenovým certifikátem.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'v3_ca_aki',
              name: 'authorityKeyIdentifier (v3_ca)',
              syntax: 'authorityKeyIdentifier = keyid:always,issuer',
              defaultValue: 'keyid:always,issuer',
              recommendedValue: 'keyid:always,issuer',
              summary: 'Odkazuje na identifikátor klíče vydávající autority v řetězci certifikátů.',
              explanation:
                'Umožňuje plynulou rotaci kořenového certifikátu a identifikaci správného vydavatele při ověřování.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'v3_ca_bc',
              name: 'basicConstraints (CA:true)',
              syntax: 'basicConstraints = critical, CA:true',
              defaultValue: 'critical,CA:true',
              recommendedValue: 'critical, CA:true',
              summary: 'Označuje certifikát jako certifikační autoritu oprávněnou podepisovat další certifikáty.',
              explanation:
                'Příznak critical přikazuje ověřujícím klientům toto omezení striktně vynucovat.',
              category: 'Rozšíření X.509',
              securityImpact: 'warning',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'v3_ca_ku',
              name: 'keyUsage (CA)',
              syntax: 'keyUsage = critical, digitalSignature, cRLSign, keyCertSign',
              recommendedValue: 'critical, digitalSignature, cRLSign, keyCertSign',
              summary: 'Vymezuje povolené účely klíče CA na podepisování certifikátů a seznamů odvolání.',
              explanation:
                'Bez bitu keyCertSign moderní TLS klienti odmítnou certifikát CA jako neplatného vydavatele.',
              category: 'Rozšíření X.509',
              securityImpact: 'warning',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'v3_req_sec',
              name: '[ v3_req ]',
              syntax: '[ v3_req ]',
              summary: 'Výchozí sekce rozšíření při vytváření žádosti o certifikát (CSR).',
              explanation:
                'Nastavuje základní omezení koncového certifikátu ještě před připojením seznamu doménových jmen SAN.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'v3_req_bc',
              name: 'basicConstraints (CA:FALSE)',
              syntax: 'basicConstraints = CA:FALSE',
              defaultValue: 'CA:FALSE',
              recommendedValue: 'CA:FALSE',
              summary: 'Zaručuje, že koncový serverový certifikát nemůže vystupovat jako podřízená CA.',
              explanation:
                'Zabraňuje zneužití serverového certifikátu k vystavování dalších falešných certifikátů.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'v3_req_ku',
              name: 'keyUsage (server)',
              syntax: 'keyUsage = nonRepudiation, digitalSignature, keyEncipherment',
              recommendedValue: 'nonRepudiation, digitalSignature, keyEncipherment',
              summary: 'Definuje povolené kryptografické operace klíče v žádosti CSR.',
              explanation:
                'Pokrývá digitální podpisy i přenos klíčů v TLS 1.2/1.3 handshaku.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
          ],
        },
        {
          id: 'openssl-san-ext',
          title: 'SAN profil (san-ext.cnf)',
          description:
            'Externí konfigurační soubor /etc/pki/tls/san-ext.cnf s X.509 v3 rozšířeními předávaný příkazu openssl x509 -req -extfile, který do certifikátu zapisuje povinné položky Subject Alternative Name (DNS i IP).',
          filePath: '/etc/pki/tls/san-ext.cnf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'cert_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Soubor rozšíření pro openssl x509 -req -extfile /etc/pki/tls/san-ext.cnf',
              kind: 'comment',
            },
            {
              code: '[ v3_server ]',
              kind: 'section',
              paramId: 'san_section',
            },
            {
              code: 'basicConstraints = CA:FALSE',
              kind: 'directive',
              paramId: 'san_bc',
            },
            {
              code: 'keyUsage = critical, digitalSignature, keyEncipherment',
              kind: 'directive',
              paramId: 'san_ku',
            },
            {
              code: 'extendedKeyUsage = serverAuth',
              kind: 'directive',
              paramId: 'san_eku',
              badge: 'security',
            },
            {
              code: 'subjectAltName = @alt_names',
              kind: 'directive',
              paramId: 'san_ref',
              badge: 'critical',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '[ alt_names ]',
              kind: 'section',
              paramId: 'san_alt_sec',
            },
            {
              code: 'DNS.1 = {{domain}}',
              kind: 'directive',
              paramId: 'san_dns',
            },
            {
              code: 'IP.1 = {{serverIp}}',
              kind: 'directive',
              paramId: 'san_ip',
            },
          ],
          parameters: [
            {
              id: 'san_section',
              name: '[ v3_server ]',
              syntax: '[ v3_server ]',
              summary: 'Název sekce předávané parametrem -extensions v3_server při podpisu certifikátu.',
              explanation:
                'Oddělený soubor rozšíření zabraňuje nutnosti měnit globální /etc/pki/tls/openssl.cnf pro každou podepisovanou službu.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'san_bc',
              name: 'basicConstraints = CA:FALSE',
              syntax: 'basicConstraints = CA:FALSE',
              recommendedValue: 'CA:FALSE',
              summary: 'Explicitně označuje výsledný serverový certifikát jako koncový list (nikoli CA).',
              explanation:
                'Vyžadováno přísnou validací podle RFC 5280 a moderními TLS implementacemi.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'san_ku',
              name: 'keyUsage (serverový list)',
              syntax: 'keyUsage = critical, digitalSignature, keyEncipherment',
              recommendedValue: 'critical, digitalSignature, keyEncipherment',
              summary: 'Omezuje použití veřejného klíče serveru na podpisy TLS handshaku a výměnu klíčů.',
              explanation:
                'U ECDSA certifikátů postačuje samotné digitalSignature.',
              category: 'Rozšíření X.509',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'san_eku',
              name: 'extendedKeyUsage = serverAuth',
              syntax: 'extendedKeyUsage = serverAuth',
              recommendedValue: 'serverAuth',
              summary: 'Omezuje platnost certifikátu na autentizaci TLS serveru.',
              explanation:
                'Zabraňuje zneužití serverového certifikátu například k podpisu kódu nebo autentizaci klientských identit (pokud nepřidáte clientAuth).',
              category: 'Rozšíření X.509',
              securityImpact: 'warning',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'san_ref',
              name: 'subjectAltName = @alt_names',
              syntax: 'subjectAltName = @alt_names',
              recommendedValue: '@alt_names',
              summary: 'Povinně připojuje seznam domén a IP adres ze sekce [ alt_names ].',
              explanation:
                'Moderní prohlížeče, curl, Go i OpenSSL ověřují hostname výhradně proti subjectAltName (SAN) a starší pole Common Name (CN) v Subject zcela ignorují! Příkaz openssl x509 -req navíc bez -extfile nebo -copy_extensions copy rozšíření ze žádosti CSR nepřenese.',
              category: 'Validace SAN',
              securityImpact: 'critical',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'san_alt_sec',
              name: '[ alt_names ]',
              syntax: '[ alt_names ]',
              summary: 'Sekce obsahující indexované DNS záznamy a IP adresy serveru.',
              explanation:
                'Lze přidat libovolný počet položek DNS.1, DNS.2, IP.1, IP.2.',
              category: 'Validace SAN',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'san_dns',
              name: 'DNS.1',
              syntax: 'DNS.1 = fqdn',
              recommendedValue: '{{domain}}',
              summary: 'Primární FQDN název služby ověřovaný TLS klienty v SAN.',
              explanation:
                'Musí přesně souhlasit s doménou v prohlížeči nebo parametrem curl https://domena.',
              category: 'Validace SAN',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
            {
              id: 'san_ip',
              name: 'IP.1',
              syntax: 'IP.1 = ip-adresa',
              recommendedValue: '{{serverIp}}',
              summary: 'Volitelná IP adresa v SAN umožňující validní TLS spojení i přes přímou IP.',
              explanation:
                'Užitečné v interních laboratořích a při přístupu na server přímo podle IPv4/IPv6 adresy.',
              category: 'Validace SAN',
              securityImpact: 'info',
              manRef: 'x509v3_config(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['openssl', 'ca-certificates', 'policycoreutils-python-utils'],
          packagesEl10: ['openssl', 'ca-certificates', 'policycoreutils-python-utils'],
          commands: [
            {
              label: 'Instalace OpenSSL, systémového truststore a SELinux nástrojů (EL9 i EL10)',
              command: 'dnf install -y openssl ca-certificates policycoreutils-python-utils',
              elVersion: 'both',
            },
          ],
          notes:
            'AlmaLinux 9 (9.9) i AlmaLinux 10 (10.3) využívají OpenSSL 3.5 a jednotné systémové úložiště důvěry /etc/pki/ca-trust/; balíček policycoreutils-python-utils dodává příkaz semanage.',
        },
        etcFiles: [
          {
            path: '/etc/pki/tls/openssl.cnf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'cert_t',
            purpose: 'Systémová konfigurace OpenSSL s profilem crypto-policies a sekcí [ CA_default ]',
          },
          {
            path: '/etc/pki/tls/san-ext.cnf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'cert_t',
            purpose: 'Profil X.509 rozšíření s povinným subjectAltName při podepisování certifikátů',
          },
          {
            path: '/etc/pki/tls/private/server.key',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'cert_t',
            purpose: 'Privátní klíče v /etc/pki/tls/private/ musí mít přísně vlastníka root a mód 0600',
          },
          {
            path: '/etc/pki/ca-trust/source/anchors/',
            owner: 'root',
            mode: '0755',
            selinuxContext: 'cert_t',
            purpose: 'Adresář pro kořenové certifikáty CA zpracovávané příkazem update-ca-trust',
          },
        ],
        syntaxValidation: [
          {
            label: '1. Příprava struktury CA a vygenerování 4096bitového RSA klíče CA (mód 0600)',
            command:
              'install -d -m 0755 {{caDir}}/{certs,crl,newcerts} && install -d -m 0700 {{caDir}}/private && openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 -out {{caDir}}/private/cakey.pem && chmod 0600 {{caDir}}/private/cakey.pem',
          },
          {
            label: '2. Vystavení kořenového certifikátu CA se sekcí v3_ca',
            command:
              'openssl req -x509 -new -nodes -key {{caDir}}/private/cakey.pem -sha256 -days 3650 -extensions v3_ca -subj "/CN=AlmaLinux Internal CA" -out {{caDir}}/cacert.pem',
          },
          {
            label: '3. Generování serverového klíče (0600) a CSR se SAN (-addext)',
            command:
              'openssl req -newkey rsa:2048 -nodes -keyout /etc/pki/tls/private/{{domain}}.key -out /etc/pki/tls/certs/{{domain}}.csr -subj "/CN={{domain}}" -addext "subjectAltName=DNS:{{domain}},IP:{{serverIp}}" && chmod 0600 /etc/pki/tls/private/{{domain}}.key',
          },
          {
            label: '4. Podepsání serverového certifikátu s připojením SAN extfile',
            command:
              'openssl x509 -req -in /etc/pki/tls/certs/{{domain}}.csr -CA {{caDir}}/cacert.pem -CAkey {{caDir}}/private/cakey.pem -CAcreateserial -out /etc/pki/tls/certs/{{domain}}.crt -days 825 -sha256 -extfile /etc/pki/tls/san-ext.cnf -extensions v3_server',
          },
          {
            label: '5. Ověření přítomnosti SAN rozšíření ve vystaveném certifikátu',
            command:
              'openssl x509 -in /etc/pki/tls/certs/{{domain}}.crt -noout -text | grep -A3 "Subject Alternative Name"',
            severity: 'verify',
          },
          {
            label: '6. Přidání kořenové CA do systémového úložiště důvěry AlmaLinuxu',
            command:
              'cp {{caDir}}/cacert.pem /etc/pki/ca-trust/source/anchors/{{caAlias}}.crt && chmod 0644 /etc/pki/ca-trust/source/anchors/{{caAlias}}.crt && update-ca-trust',
            note: 'Na AlmaLinuxu se důvěryhodné certifikáty vkládají do /etc/pki/ca-trust/source/anchors/ a aktualizují příkazem update-ca-trust.',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/pki(/.*)?',
              type: 'cert_t',
              description: 'Výchozí kontext certifikátů, klíčů a truststore čitelný démony httpd_t a ftpd_t',
            },
            {
              path: '{{caDir}}(/.*)?',
              type: 'cert_t',
              description: 'Kořenový adresář interní CA (pokud je uložen mimo /etc/pki)',
            },
          ],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Obnovení výchozího SELinux kontextu cert_t v /etc/pki',
              command: 'restorecon -Rv /etc/pki {{caDir}}',
            },
            {
              label: 'Nastavení cert_t při uložení CA mimo výchozí strom /etc/pki',
              command: "semanage fcontext -a -t cert_t '{{caDir}}(/.*)?' && restorecon -Rv {{caDir}}",
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola práv 0600 a SELinux kontextu cert_t u klíče a certifikátu',
              command:
                'ls -lZ /etc/pki/tls/private/{{domain}}.key /etc/pki/tls/certs/{{domain}}.crt',
              note: 'Soubor přesunutý příkazem mv z /root si nese chybný kontext admin_home_t, proto vždy spusťte restorecon.',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Generování lokální OpenSSL CA a aktualizace systémového úložiště důvěry (update-ca-trust) neotevírá žádný síťový port. Porty 443/tcp či 21/tcp řeší až cílové služby HTTPS a FTPS.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Ověření řetězce důvěry serverového certifikátu proti systémovému balíku',
            command:
              'openssl verify -CAfile /etc/pki/tls/certs/ca-bundle.crt /etc/pki/tls/certs/{{domain}}.crt',
            severity: 'verify',
          },
          {
            label: 'Kontrola zapsané autority v PKCS#11 systémovém úložišti důvěry',
            command: 'trust list | grep -i -A2 "AlmaLinux Internal CA"',
            severity: 'verify',
          },
          {
            label: 'Ověření bezchybného HTTPS spojení bez přepínače -k',
            command: 'curl -Iv https://{{domain}}',
            note: 'Spusťte po nasazení certifikátu na webovém serveru (viz podkapitola HTTPS).',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Přísný zákaz SHA-1 certifikátů v OpenSSL 3.5 a crypto-policies EL10',
          el9Behavior:
            'EL9 ve výchozím DEFAULT také blokuje SHA-1, ale obsahuje volitelnou subpolitiku DEFAULT:SHA1.',
          el10Behavior:
            'AlmaLinux 10 úplně odstraňuje SHA1.pmod a vynucuje sha1_in_certs = 0 v OpenSSL @SECLEVEL=2.',
          impact: 'breaking',
          actionHint:
            'Všechny interní CA i serverové certifikáty podepisujte minimálně pomocí -sha256 nebo -sha384.',
        },
        {
          title: 'Podpora post-kvantových podpisů a životnosti certifikátů',
          el9Behavior:
            'OpenSSL v EL9.9 podporuje tradiční RSA/ECDSA klíče a vyžaduje SAN + platnost max. 825 dní u prohlížečů.',
          el10Behavior:
            'OpenSSL 3.5 v EL10 navíc nativně podporuje algoritmy ML-KEM / ML-DSA podle systémových politik.',
          impact: 'enhancement',
        },
      ],
      officialLinks: [
        {
          title: 'OpenSSL 3.5 — openssl-req(1)',
          url: 'https://docs.openssl.org/3.5/man1/openssl-req/',
          source: 'Man Page',
        },
        {
          title: 'OpenSSL 3.5 — x509v3_config(5)',
          url: 'https://docs.openssl.org/3.5/man5/x509v3_config/',
          source: 'Man Page',
        },
        {
          title: 'Fedora Quick Docs — Using Shared System Certificates',
          url: 'https://docs.fedoraproject.org/en-US/quick-docs/using-shared-system-certificates/',
          source: 'Upstream Docs',
        },
        {
          title: 'RHEL 9 — Using shared system certificates',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/securing_networks/using-shared-system-certificates_securing-networks',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10 — Using shared system certificates',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-using_shared_system_certificates',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'letsencrypt-certbot',
      title: 'Let’s Encrypt (certbot)',
      description:
        'Získání a automatická obnova bezplatných ACME certifikátů z EPEL repozitáře (epel-release + CRB), konfigurace /etc/letsencrypt/cli.ini a /etc/sysconfig/certbot, systemd časovač certbot-renew.timer a odstranění $RENEW_HOOK v EL10 (certbot 5.5.0).',
      variables: [
        {
          key: 'domain',
          label: 'Veřejná doména pro ACME certifikát',
          defaultValue: 'app.example.cz',
          kind: 'domain',
          placeholder: 'app.example.cz',
          hint: 'Veřejně přeložitelné FQDN směrované na tento server.',
        },
        {
          key: 'webService',
          label: 'Reloadovaná systemd služba',
          defaultValue: 'nginx',
          kind: 'identifier',
          placeholder: 'nginx',
          hint: 'Název služby reloadované po obnovení certifikátu (nginx nebo httpd).',
        },
        {
          key: 'httpPort',
          label: 'HTTP port pro ACME HTTP-01 challenge',
          defaultValue: '80',
          kind: 'port',
          placeholder: '80',
          hint: 'Ověření HTTP-01 vyžaduje dostupný TCP port 80 z internetu.',
        },
      ],
      scenarios: [
        {
          id: 'certbot-cli-ini',
          title: 'Globální volby (cli.ini)',
          description:
            'Globální konfigurace /etc/letsencrypt/cli.ini pro klienta certbot z balíčku EPEL včetně typu ECDSA klíče a potlačení interní rotace logů (řízeno přes logrotate).',
          filePath: '/etc/letsencrypt/cli.ini',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# EPEL výchozí nastavení Certbot na AlmaLinuxu 9 / 10',
              kind: 'comment',
            },
            {
              code: 'preconfigured-renewal = True',
              kind: 'directive',
              paramId: 'cli_preconfigured_renewal',
            },
            {
              code: 'max-log-backups = 0',
              kind: 'directive',
              paramId: 'cli_max_log_backups',
            },
            {
              code: 'email = admin@{{domain}}',
              kind: 'directive',
              paramId: 'cli_email',
            },
            {
              code: 'agree-tos = True',
              kind: 'directive',
              paramId: 'cli_agree_tos',
            },
            {
              code: 'key-type = ecdsa',
              kind: 'directive',
              paramId: 'cli_key_type',
              badge: 'security',
            },
            {
              code: 'elliptic-curve = secp256r1',
              kind: 'directive',
              paramId: 'cli_curve',
              badge: 'security',
            },
            {
              code: 'preferred-challenges = http',
              kind: 'directive',
              paramId: 'cli_challenges',
            },
          ],
          parameters: [
            {
              id: 'cli_preconfigured_renewal',
              name: 'preconfigured-renewal',
              syntax: 'preconfigured-renewal = True',
              defaultValue: 'True (v EPEL balíčku)',
              recommendedValue: 'True',
              summary: 'Oznamuje Certbotu, že automatickou obnovu zajišťuje systémový timer certbot-renew.timer.',
              explanation:
                'Brání Certbotu v pokusech vytvářet vlastní cronové úlohy nad rámec nativního systemd časovače z EPEL balíčku.',
              category: 'Automatizace',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
            {
              id: 'cli_max_log_backups',
              name: 'max-log-backups',
              syntax: 'max-log-backups = 0',
              defaultValue: '0 (v EPEL balíčku)',
              recommendedValue: '0',
              summary: 'Vypíná interní rotaci logů v Certbotu ve prospěch /etc/logrotate.d/certbot.',
              explanation:
                'Na AlmaLinuxu s EPEL se o archivaci /var/log/letsencrypt/ stará standardní logrotate, aby nedocházelo ke kolizím.',
              category: 'Logování',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
            {
              id: 'cli_email',
              name: 'email',
              syntax: 'email = adresa@domena',
              recommendedValue: 'admin@{{domain}}',
              summary: 'Kontaktní e-mail předávaný ACME autoritě při registraci účtu.',
              explanation:
                'Slouží pro příjem kritických oznámení o blížící se expiraci certifikátů v případě selhání automatické obnovy.',
              category: 'ACME účet',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
            {
              id: 'cli_agree_tos',
              name: 'agree-tos',
              syntax: 'agree-tos = True | False',
              recommendedValue: 'True',
              summary: 'Automaticky potvrzuje podmínky služby Let’s Encrypt pro neinteraktivní běh.',
              explanation:
                'Umožňuje automatizované nasazení z Ansible či shellových skriptů bez interaktivních dotazů.',
              category: 'ACME účet',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
            {
              id: 'cli_key_type',
              name: 'key-type',
              syntax: 'key-type = ecdsa | rsa',
              defaultValue: 'ecdsa',
              recommendedValue: 'ecdsa',
              summary: 'Volí algoritmus generovaného privátního klíče (moderní výchozí je ECDSA).',
              explanation:
                'Klíče ECDSA nabízejí vysokou bezpečnost při kratších podpisech a rychlejším TLS handshaku než tradiční RSA 2048.',
              category: 'Kryptografie',
              securityImpact: 'warning',
              manRef: 'certbot(1)',
            },
            {
              id: 'cli_curve',
              name: 'elliptic-curve',
              syntax: 'elliptic-curve = secp256r1 | secp384r1',
              defaultValue: 'secp256r1',
              recommendedValue: 'secp256r1',
              summary: 'Určuje eliptickou křivku použitou při key-type = ecdsa.',
              explanation:
                'Křivka secp256r1 (NIST P-256) je široce podporována všemi prohlížeči a splňuje profily DEFAULT i FIPS.',
              category: 'Kryptografie',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
            {
              id: 'cli_challenges',
              name: 'preferred-challenges',
              syntax: 'preferred-challenges = http | dns',
              defaultValue: 'http',
              recommendedValue: 'http',
              summary: 'Preferovaná metoda ACME ověření vlastnictví domény (HTTP-01 přes port 80).',
              explanation:
                'Pro wildcard certifikáty (*.domena) je nutné použít výzvu dns (DNS-01) s podporou API vašeho DNS poskytovatele.',
              category: 'ACME ověření',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
          ],
        },
        {
          id: 'sysconfig-certbot',
          title: 'Hooky obnovy (sysconfig/certbot)',
          description:
            'Soubor proměnných prostředí /etc/sysconfig/certbot načítaný systemd jednotkou certbot-renew.service, který spouští reload webového serveru po úspěšné obnově certifikátu.',
          filePath: '/etc/sysconfig/certbot',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Proměnné prostředí pro certbot-renew.service (AlmaLinux 9 / 10)',
              kind: 'comment',
            },
            {
              code: 'PRE_HOOK=""',
              kind: 'directive',
              paramId: 'sc_pre_hook',
            },
            {
              code: 'POST_HOOK=""',
              kind: 'directive',
              paramId: 'sc_post_hook',
            },
            {
              code: 'DEPLOY_HOOK="--deploy-hook \'systemctl reload {{webService}}\'"',
              kind: 'directive',
              paramId: 'sc_deploy_hook',
              badge: 'el10',
            },
            {
              code: 'CERTBOT_ARGS=""',
              kind: 'directive',
              paramId: 'sc_args',
            },
          ],
          parameters: [
            {
              id: 'sc_pre_hook',
              name: 'PRE_HOOK',
              syntax: 'PRE_HOOK="--pre-hook \'příkaz\'"',
              defaultValue: '""',
              recommendedValue: '""',
              summary: 'Příkaz spuštěný před pokusem o obnovení certifikátu (např. dočasné uvolnění portu 80).',
              explanation:
                'Používá se hlavně v režimu standalone, kdy na portu 80 běží jiná služba, kterou je nutné dočasně zastavit.',
              category: 'Hooky systemd',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
            {
              id: 'sc_post_hook',
              name: 'POST_HOOK',
              syntax: 'POST_HOOK="--post-hook \'příkaz\'"',
              defaultValue: '""',
              recommendedValue: '""',
              summary: 'Příkaz spuštěný po skončení pokusu o obnovu bez ohledu na to, zda byl certifikát obnoven.',
              explanation:
                'Slouží k opětnému spuštění služby zastavené v PRE_HOOK.',
              category: 'Hooky systemd',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
            {
              id: 'sc_deploy_hook',
              name: 'DEPLOY_HOOK',
              syntax: 'DEPLOY_HOOK="--deploy-hook \'příkaz\'"',
              defaultValue: '""',
              recommendedValue: '"--deploy-hook \'systemctl reload {{webService}}\'"',
              summary: 'Příkaz spuštěný výhradně tehdy, když Certbot certifikát skutečně obnovil.',
              explanation:
                'Zajišťuje, že nginx nebo httpd bezvýpadkově načtou nový certifikát ihned po obnově. Ukládejte do DEPLOY_HOOK místo zastaralých proměnných.',
              category: 'Hooky systemd',
              securityImpact: 'warning',
              el10Note:
                'V EPEL 10 (certbot 5.5.0) byla z ExecStart jednotky certbot-renew.service odstraněna proměnná $RENEW_HOOK — vždy používejte výhradně DEPLOY_HOOK!',
              manRef: 'certbot(1)',
            },
            {
              id: 'sc_args',
              name: 'CERTBOT_ARGS',
              syntax: 'CERTBOT_ARGS="dodatečné parametry"',
              defaultValue: '""',
              recommendedValue: '""',
              summary: 'Volitelné další přepínače předané příkazu certbot renew v systemd jednotce.',
              explanation:
                'Vhodné například pro omezení výstupu nebo vlastní konfigurační cestu.',
              category: 'Hooky systemd',
              securityImpact: 'info',
              manRef: 'certbot(1)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: [
            'epel-release',
            'certbot',
            'python3-certbot-nginx',
            'python3-certbot-apache',
          ],
          packagesEl10: [
            'epel-release',
            'certbot',
            'python3-certbot-nginx',
            'python3-certbot-apache',
          ],
          commands: [
            {
              label: 'Povolení repozitáře EPEL a CRB (CRB nutné na EL9 a EL10.0–10.1)',
              command:
                'dnf install -y epel-release && dnf config-manager --set-enabled crb',
              elVersion: 'both',
              note: 'Od AlmaLinux 10.2+ je repozitář CRB zapnutý automaticky v základu.',
            },
            {
              label: 'Instalace Certbotu s pluginem pro Nginx nebo Apache',
              command: 'dnf install -y certbot python3-certbot-nginx',
              elVersion: 'both',
              note: 'Pro Apache nahraďte plugin za python3-certbot-apache.',
            },
          ],
          notes:
            'EPEL 9 dodává certbot 3.1.0, EPEL 10 dodává certbot 5.5.0. Oba systémy používají DNF 4 (4.14 v EL9, 4.20 v EL10).',
        },
        etcFiles: [
          {
            path: '/etc/letsencrypt/cli.ini',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Globální výchozí parametry Certbotu a logování',
          },
          {
            path: '/etc/sysconfig/certbot',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Definice DEPLOY_HOOK pro systemd jednotku certbot-renew.service',
          },
          {
            path: '/etc/letsencrypt/live/',
            owner: 'root',
            mode: '0700',
            selinuxContext: 'cert_t',
            purpose: 'Symlinky na aktivní fullchain.pem a privkey.pem pro webové servery',
          },
        ],
        syntaxValidation: [
          {
            label: 'Neinteraktivní vystavení certifikátu přes plugin Nginx (příp. --apache)',
            command:
              'certbot --nginx -d {{domain}} --non-interactive --agree-tos -m admin@{{domain}}',
          },
          {
            label: 'Simulace automatické obnovy certifikátů bez zásahu do produkce',
            command: 'certbot renew --dry-run',
            severity: 'verify',
          },
          {
            label: 'Kontrola definice jednotky certbot-renew.service a předávaných hooků',
            command: 'systemctl cat certbot-renew.service',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/letsencrypt/live(/.*)?',
              type: 'cert_t',
              description: 'Symlinky aktivních certifikátů čitelné procesy httpd a nginx',
            },
            {
              path: '/etc/letsencrypt/archive(/.*)?',
              type: 'cert_t',
              description: 'Archivované verze certifikátů a privátních klíčů (0600)',
            },
            {
              path: '/var/lib/letsencrypt(/.*)?',
              type: 'cert_t',
              description: 'Dočasné ACME soubory pro ověření domény',
            },
          ],
          booleans: [],
          ports: [
            {
              type: 'http_port_t',
              proto: 'tcp',
              port: '{{httpPort}}',
              note: 'Pro ACME HTTP-01 challenge musí webový server nebo Certbot přijímat HTTP provoz na veřejném portu 80.',
            },
          ],
          commands: [
            {
              label: 'Obnovení SELinux kontextů cert_t v adresářích Let’s Encrypt',
              command: 'restorecon -Rv /etc/letsencrypt /var/lib/letsencrypt',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola záznamů obnovy v logu Certbotu',
              command: 'tail -n 40 /var/log/letsencrypt/letsencrypt.log',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['http', 'https'],
          ports: ['{{httpPort}}/tcp'],
          commands: [
            {
              label: 'Povolení HTTP (ACME HTTP-01) a HTTPS ve firewalld',
              command:
                'firewall-cmd --permanent --add-service=http --add-service=https && firewall-cmd --reload',
            },
            {
              label: 'Otevření zvoleného HTTP portu ve firewalld',
              command:
                'firewall-cmd --permanent --add-port={{httpPort}}/tcp && firewall-cmd --reload',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Aktivace automatického časovače obnovy (běží 2× denně s náhodným zpožděním)',
            command: 'systemctl enable --now certbot-renew.timer',
            severity: 'verify',
          },
          {
            label: 'Kontrola plánovaného času příštího spuštění certbot-renew.timer',
            command: 'systemctl list-timers certbot-renew.timer',
            severity: 'verify',
          },
          {
            label: 'Výpis spravovaných certifikátů a jejich expirací',
            command: 'certbot certificates',
            severity: 'verify',
          },
          {
            label: 'Kontrola žurnálu služby automatické obnovy',
            command: 'journalctl -u certbot-renew.service --since "24 hours ago"',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Odstranění $RENEW_HOOK v certbot 5.5.0 (EPEL 10)',
          el9Behavior:
            'EPEL 9 (certbot 3.1.0) předává v ExecStart jednotky certbot-renew.service proměnné $PRE_HOOK $POST_HOOK $RENEW_HOOK $DEPLOY_HOOK.',
          el10Behavior:
            'EPEL 10 (certbot 5.5.0) proměnnou $RENEW_HOOK z ExecStart odstranil — ponechané nastavení RENEW_HOOK v /etc/sysconfig/certbot se tiše ignoruje.',
          impact: 'breaking',
          actionHint:
            'V /etc/sysconfig/certbot vždy používejte DEPLOY_HOOK="--deploy-hook \'systemctl reload nginx\'" místo zastaralého RENEW_HOOK.',
        },
        {
          title: 'Automaticky aktivovaný repozitář CRB od AlmaLinux 10.2+',
          el9Behavior:
            'Před instalací některých EPEL závislostí je nutné ručně povolit CRB přes dnf config-manager --set-enabled crb.',
          el10Behavior:
            'Od AlmaLinux 10.2+ je CRB zapnutý již v základní instalaci systému.',
          impact: 'enhancement',
        },
      ],
      officialLinks: [
        {
          title: 'Certbot — Oficiální instalační instrukce',
          url: 'https://certbot.eff.org/instructions',
          source: 'Upstream Docs',
        },
        {
          title: 'Certbot User Guide — Obnova a hooky',
          url: 'https://eff-certbot.readthedocs.io/en/stable/using.html',
          source: 'Upstream Docs',
        },
        {
          title: 'AlmaLinux Wiki — Extras & EPEL repozitář',
          url: 'https://wiki.almalinux.org/repos/Extras.html',
          source: 'AlmaLinux Wiki',
        },
        {
          title: 'Fedora EPEL Dokumentace',
          url: 'https://docs.fedoraproject.org/en-US/epel/',
          source: 'Upstream Docs',
        },
        {
          title: 'AlmaLinux 10.2 Release Notes (CRB v základu)',
          url: 'https://wiki.almalinux.org/release-notes/10.2.html',
          source: 'AlmaLinux Wiki',
        },
      ],
    },
    {
      id: 'https-tls',
      title: 'HTTPS: Apache mod_ssl & Nginx TLS',
      description:
        'Konfigurace HTTPS na AlmaLinuxu 9 a 10: Apache mod_ssl (/etc/httpd/conf.d/ssl.conf), Nginx TLS (/etc/nginx/conf.d/ssl.conf), systémová sada šifer PROFILE=SYSTEM, hlavička HSTS, rozdíl http2 on; (Nginx 1.25.1+) vs listen 443 ssl http2; (EL9 1.20.1) a odstranění almalinux-snipolicy.conf a OpenSSL ENGINE v EL10.',
      variables: [
        {
          key: 'domain',
          label: 'Doména HTTPS webu',
          defaultValue: 'app.example.cz',
          kind: 'domain',
          placeholder: 'app.example.cz',
          hint: 'FQDN odpovídající položce SAN v TLS certifikátu.',
        },
        {
          key: 'httpsPort',
          label: 'HTTPS port',
          defaultValue: '443',
          kind: 'port',
          placeholder: '443',
          hint: 'Standardní TLS port je 443 (vlastní port přidejte do http_port_t).',
        },
        {
          key: 'docRoot',
          label: 'Kořenový adresář webu',
          defaultValue: '/var/www/app',
          kind: 'path',
          placeholder: '/var/www/app',
          hint: 'Absolutní cesta se SELinux kontextem httpd_sys_content_t.',
        },
        {
          key: 'certPath',
          label: 'Cesta k TLS certifikátu (.crt / fullchain)',
          defaultValue: '/etc/pki/tls/certs/app.crt',
          kind: 'path',
          placeholder: '/etc/pki/tls/certs/app.crt',
          hint: 'Cesta k veřejnému certifikátu se SELinux typem cert_t.',
        },
        {
          key: 'keyPath',
          label: 'Cesta k privátnímu klíči (.key)',
          defaultValue: '/etc/pki/tls/private/app.key',
          kind: 'path',
          placeholder: '/etc/pki/tls/private/app.key',
          hint: 'Privátní klíč s právy 0600 root:root a SELinux typem cert_t.',
        },
      ],
      scenarios: [
        {
          id: 'apache-mod-ssl',
          title: 'Apache mod_ssl (ssl.conf)',
          description:
            'Konfigurace HTTPS virtuálního hostitele v /etc/httpd/conf.d/ssl.conf na AlmaLinuxu 9 a 10 využívající systémovou kryptografickou politiku PROFILE=SYSTEM a hlavičku HSTS.',
          filePath: '/etc/httpd/conf.d/ssl.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'both',
          lines: [
            {
              code: 'Listen {{httpsPort}} https',
              kind: 'directive',
              paramId: 'modssl_listen',
              badge: 'selinux',
            },
            {
              code: 'SSLCryptoDevice builtin',
              kind: 'directive',
              paramId: 'modssl_crypto_device',
              badge: 'el10',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '<VirtualHost _default_:{{httpsPort}}>',
              kind: 'section',
              paramId: 'modssl_vhost',
            },
            {
              code: '    ServerName {{domain}}:{{httpsPort}}',
              kind: 'directive',
              paramId: 'modssl_servername',
            },
            {
              code: '    DocumentRoot "{{docRoot}}"',
              kind: 'directive',
              paramId: 'modssl_docroot',
              badge: 'selinux',
            },
            {
              code: '    SSLEngine on',
              kind: 'directive',
              paramId: 'modssl_engine',
            },
            {
              code: '    SSLHonorCipherOrder on',
              kind: 'directive',
              paramId: 'modssl_honor_order',
            },
            {
              code: '    SSLCipherSuite PROFILE=SYSTEM',
              kind: 'directive',
              paramId: 'modssl_cipher_suite',
              badge: 'security',
            },
            {
              code: '    SSLProxyCipherSuite PROFILE=SYSTEM',
              kind: 'directive',
              paramId: 'modssl_proxy_cipher',
              badge: 'security',
            },
            {
              code: '    SSLCertificateFile "{{certPath}}"',
              kind: 'directive',
              paramId: 'modssl_cert_file',
              badge: 'selinux',
            },
            {
              code: '    SSLCertificateKeyFile "{{keyPath}}"',
              kind: 'directive',
              paramId: 'modssl_key_file',
              badge: 'critical',
            },
            {
              code: '    Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"',
              kind: 'directive',
              paramId: 'modssl_hsts',
              badge: 'security',
            },
            {
              code: '</VirtualHost>',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'modssl_listen',
              name: 'Listen https',
              syntax: 'Listen port https',
              defaultValue: '443 https',
              recommendedValue: '{{httpsPort}} https',
              summary: 'Zapíná naslouchání HTTPS protokolu na zadaném TCP portu.',
              explanation:
                'Klíčové slovo https explicitně sděluje Apache protokol pro daný port ještě před vyhodnocením bloku VirtualHost.',
              category: 'Síť',
              securityImpact: 'info',
              selinuxNote:
                'Porty 443 a 8443 jsou již zařazeny do typu http_port_t; jiný port přidejte pomocí semanage port -a -t http_port_t -p tcp <PORT>.',
              manRef: 'mod_ssl(3)',
            },
            {
              id: 'modssl_crypto_device',
              name: 'SSLCryptoDevice',
              syntax: 'SSLCryptoDevice builtin',
              defaultValue: 'builtin',
              recommendedValue: 'builtin',
              summary: 'Určuje kryptografický backend pro mod_ssl (výchozí builtin).',
              explanation:
                'Standardní nastavení builtin využívá softwarovou implementaci OpenSSL bez externího ENGINE modulu.',
              category: 'Kryptografie & HSM',
              securityImpact: 'info',
              el10Note:
                'AlmaLinux 10 sestavuje Apache s patchem bez OpenSSL ENGINE API (httpd-2.4.59-no-engine) — vlastní hardwarový ENGINE v SSLCryptoDevice v EL10 selže; HSM a čipové karty se připojují přes PKCS#11 URI a OpenSSL 3 pkcs11-provider.',
              manRef: 'mod_ssl(3)',
            },
            {
              id: 'modssl_vhost',
              name: '<VirtualHost _default_:443>',
              syntax: '<VirtualHost _default_:port> ... </VirtualHost>',
              recommendedValue: '<VirtualHost _default_:{{httpsPort}}>',
              summary: 'Ohraničuje HTTPS virtuálního hostitele naslouchajícího na TLS portu.',
              explanation:
                'Pro více TLS domén na jedné IP adrese (SNI) vytvářejte pojmenované bloky *:443 s vlastním SSLCertificateFile.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'mod_ssl(3)',
            },
            {
              id: 'modssl_servername',
              name: 'ServerName',
              syntax: 'ServerName fqdn:port',
              recommendedValue: '{{domain}}:{{httpsPort}}',
              summary: 'Doménové jméno TLS virtuálního hostitele pro SNI párování.',
              explanation:
                'Musí souhlasit s některou z položek SAN certifikátu uvedeného v SSLCertificateFile.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'modssl_docroot',
              name: 'DocumentRoot',
              syntax: 'DocumentRoot "/cesta"',
              recommendedValue: '"{{docRoot}}"',
              summary: 'Kořenový adresář servírovaný přes šifrované HTTPS spojení.',
              explanation:
                'Sdílí stejná pravidla oprávnění a SELinuxu jako HTTP vhost.',
              category: 'Obsah webu',
              securityImpact: 'info',
              selinuxNote:
                'Statický obsah vyžaduje typ httpd_sys_content_t; v EL10 respektujte sandbox httpd.service (ProtectHome=read-only).',
              manRef: 'httpd.conf(5)',
            },
            {
              id: 'modssl_engine',
              name: 'SSLEngine on',
              syntax: 'SSLEngine on | off',
              defaultValue: 'off',
              recommendedValue: 'on',
              summary: 'Aktivuje vrstvu TLS/SSL pro daný virtuální hostitel.',
              explanation:
                'Bez této direktivy by Apache na portu 443 odpovídal prostým nešifrovaným HTTP protokolem.',
              category: 'TLS nastavení',
              securityImpact: 'warning',
              manRef: 'mod_ssl(3)',
            },
            {
              id: 'modssl_honor_order',
              name: 'SSLHonorCipherOrder on',
              syntax: 'SSLHonorCipherOrder on | off',
              defaultValue: 'on',
              recommendedValue: 'on',
              summary: 'Upřednostňuje pořadí šifrovacích sad zvolené serverem před preferencí klienta.',
              explanation:
                'Vynucuje výběr nejsilnější šifry definované systémovou politikou místo slabší volby starších klientů.',
              category: 'TLS nastavení',
              securityImpact: 'info',
              manRef: 'mod_ssl(3)',
            },
            {
              id: 'modssl_cipher_suite',
              name: 'SSLCipherSuite PROFILE=SYSTEM',
              syntax: 'SSLCipherSuite PROFILE=SYSTEM',
              defaultValue: 'PROFILE=SYSTEM',
              recommendedValue: 'PROFILE=SYSTEM',
              summary: 'Deleguje výběr povolených TLS protokolů a šifer na systémové crypto-policies.',
              explanation:
                'Místo ručního udržování dlouhých řetězců šifer přebírá Apache centrální bezpečnostní profil OS (DEFAULT, FUTURE, FIPS).',
              category: 'Kryptografie',
              securityImpact: 'warning',
              el10Note:
                'AlmaLinux 10 navíc odstranil doplňkový soubor /etc/httpd/conf.d/almalinux-snipolicy.conf (SSLVHostSNIPolicy authonly).',
              manRef: 'update-crypto-policies(8)',
            },
            {
              id: 'modssl_proxy_cipher',
              name: 'SSLProxyCipherSuite PROFILE=SYSTEM',
              syntax: 'SSLProxyCipherSuite PROFILE=SYSTEM',
              defaultValue: 'PROFILE=SYSTEM',
              recommendedValue: 'PROFILE=SYSTEM',
              summary: 'Aplikuje systémové crypto-policies i pro odchozí HTTPS spojení mod_proxy.',
              explanation:
                'Zabraňuje použití zastaralých šifer při komunikaci reverzní proxy Apache s backendy přes TLS.',
              category: 'Kryptografie',
              securityImpact: 'info',
              manRef: 'mod_ssl(3)',
            },
            {
              id: 'modssl_cert_file',
              name: 'SSLCertificateFile',
              syntax: 'SSLCertificateFile "/cesta/cert.crt"',
              recommendedValue: '"{{certPath}}"',
              summary: 'Cesta k veřejnému TLS certifikátu (včetně případných intermediate CA řetězců).',
              explanation:
                'Od Apache 2.4.8+ může tento soubor obsahovat celý řetězec (server + intermediate CA), takže samostatné SSLCertificateChainFile není nutné.',
              category: 'Certifikáty',
              securityImpact: 'warning',
              selinuxNote:
                'Soubor certifikátu musí nést SELinux typ cert_t (automatické pod /etc/pki/ nebo /etc/letsencrypt/).',
              manRef: 'mod_ssl(3)',
            },
            {
              id: 'modssl_key_file',
              name: 'SSLCertificateKeyFile',
              syntax: 'SSLCertificateKeyFile "/cesta/server.key"',
              recommendedValue: '"{{keyPath}}"',
              summary: 'Cesta k privátnímu klíči odpovídajícímu veřejnému certifikátu.',
              explanation:
                'Privátní klíč načítá hlavní proces httpd spouštěný pod rootem před předáním workerům účtu apache. Udržujte na něm výhradní práva 0600 root:root.',
              category: 'Bezpečnost klíčů',
              securityImpact: 'critical',
              selinuxNote:
                'Privátní klíč musí mít typ cert_t, jinak httpd při startu skončí chybou čtení soukromého klíče.',
              manRef: 'mod_ssl(3)',
            },
            {
              id: 'modssl_hsts',
              name: 'Header always set Strict-Transport-Security',
              syntax:
                'Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"',
              recommendedValue:
                '"max-age=31536000; includeSubDomains"',
              summary: 'Vynucuje HSTS hlavičku pro všechny HTTPS odpovědi včetně chyb 4xx/5xx.',
              explanation:
                'Klíčové slovo always zajistí odeslání hlavičky i u chybových stavů. Prohlížeč si zapamatuje, že má k doméně po dobu 1 roku přistupovat výhradně přes HTTPS.',
              category: 'HTTP bezpečnostní hlavičky',
              securityImpact: 'warning',
              manRef: 'mod_headers(3)',
            },
          ],
        },
        {
          id: 'nginx-tls-el10',
          title: 'Nginx 1.26+ / EL10 TLS (http2 on;)',
          description:
            'Moderní TLS server blok v /etc/nginx/conf.d/ssl.conf pro AlmaLinux 10 (nginx 1.26.3) a modulární stream nginx:1.26 na EL9 s oddělenou direktivou http2 on;.',
          filePath: '/etc/nginx/conf.d/ssl.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'el10',
          lines: [
            {
              code: 'server {',
              kind: 'section',
              paramId: 'ngx_server_block',
            },
            {
              code: '    listen {{httpsPort}} ssl;',
              kind: 'directive',
              paramId: 'ngx_listen_ssl',
              badge: 'selinux',
            },
            {
              code: '    listen [::]:{{httpsPort}} ssl;',
              kind: 'directive',
              paramId: 'ngx_listen_ssl_v6',
            },
            {
              code: '    http2 on;',
              kind: 'directive',
              paramId: 'ngx_http2_on',
              badge: 'el10',
            },
            {
              code: '    server_name {{domain}};',
              kind: 'directive',
              paramId: 'ngx_server_name',
            },
            {
              code: '    root {{docRoot}};',
              kind: 'directive',
              paramId: 'ngx_root',
              badge: 'selinux',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '    ssl_certificate "{{certPath}}";',
              kind: 'directive',
              paramId: 'ngx_ssl_cert',
              badge: 'selinux',
            },
            {
              code: '    ssl_certificate_key "{{keyPath}}";',
              kind: 'directive',
              paramId: 'ngx_ssl_key',
              badge: 'critical',
            },
            {
              code: '    ssl_session_cache shared:SSL:1m;',
              kind: 'directive',
              paramId: 'ngx_session_cache',
            },
            {
              code: '    ssl_ciphers PROFILE=SYSTEM;',
              kind: 'directive',
              paramId: 'ngx_ssl_ciphers',
              badge: 'security',
            },
            {
              code: '    ssl_prefer_server_ciphers on;',
              kind: 'directive',
              paramId: 'ngx_prefer_ciphers',
            },
            {
              code: '    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;',
              kind: 'directive',
              paramId: 'ngx_hsts',
              badge: 'security',
            },
            {
              code: '}',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'ngx_server_block',
              name: 'server { ... } (TLS)',
              syntax: 'server { ... }',
              summary: 'Serverový blok vyřizující zabezpečený HTTPS provoz v Nginx.',
              explanation:
                'Doporučujeme doplnit samostatný blok na portu 80 s přesměrováním return 301 https://$host$request_uri;.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx_listen_ssl',
              name: 'listen ssl (IPv4)',
              syntax: 'listen port ssl;',
              recommendedValue: '{{httpsPort}} ssl;',
              summary: 'Zapíná TLS terminaci na zadaném IPv4 portu bez zastaralého příznaku http2.',
              explanation:
                'Od Nginx 1.25.1 se HTTP/2 nezapíná přímo uvnitř listen, ale samostatnou direktivou http2 on;.',
              category: 'Síť',
              securityImpact: 'info',
              selinuxNote:
                'Pro porty mimo 443/8443 zaregistrujte typ http_port_t v SELinuxu.',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx_listen_ssl_v6',
              name: 'listen [::]:port ssl (IPv6)',
              syntax: 'listen [::]:port ssl;',
              recommendedValue: '[::]:{{httpsPort}} ssl;',
              summary: 'Aktivuje HTTPS naslouchání na všech IPv6 rozhraních.',
              explanation:
                'Udržuje soulad mezi IPv4 a IPv6 konfigurací v dual-stack prostředí AlmaLinuxu.',
              category: 'Síť',
              securityImpact: 'info',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx_http2_on',
              name: 'http2 on;',
              syntax: 'http2 on | off;',
              defaultValue: 'off',
              recommendedValue: 'on;',
              summary: 'Samostatná direktiva zapínající HTTP/2 v Nginx 1.25.1+ (EL10 1.26.3 a EL9 stream 1.26).',
              explanation:
                'Nahrazuje starší zápis listen 443 ssl http2;, který v Nginx 1.26.3 vyvolává varování o zastaralosti.',
              category: 'Protokol HTTP/2',
              securityImpact: 'info',
              el10Note:
                'Pozor: Na výchozím EL9 nginx 1.20.1 direktiva http2 on; neexistuje a způsobí chybu nginx -t (viz záložka EL9 scénáře).',
              manRef: 'ngx_http_v2_module(3)',
            },
            {
              id: 'ngx_server_name',
              name: 'server_name',
              syntax: 'server_name fqdn;',
              recommendedValue: '{{domain}};',
              summary: 'Doména odpovídající SNI jménu a SAN položce TLS certifikátu.',
              explanation:
                'Nginx vybere správný pár ssl_certificate a ssl_certificate_key na základě TLS SNI rozšíření.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'ngx_http_core_module(3)',
            },
            {
              id: 'ngx_root',
              name: 'root',
              syntax: 'root /cesta;',
              recommendedValue: '{{docRoot}};',
              summary: 'Kořenový adresář servírovaného HTTPS webu.',
              explanation:
                'Pro statické weby je kombinujte s blokem location / { try_files $uri $uri/ =404; }.',
              category: 'Obsah webu',
              securityImpact: 'info',
              selinuxNote:
                'Adresář musí mít SELinux kontext httpd_sys_content_t.',
              manRef: 'ngx_http_core_module(3)',
            },
            {
              id: 'ngx_ssl_cert',
              name: 'ssl_certificate',
              syntax: 'ssl_certificate "cesta";',
              recommendedValue: '"{{certPath}}";',
              summary: 'Soubor s veřejným certifikátem serveru a řetězcem zprostředkujících CA.',
              explanation:
                'Soubor musí obsahovat nejprve certifikát serveru a bezprostředně za ním případné intermediate CA certifikáty.',
              category: 'Certifikáty',
              securityImpact: 'warning',
              selinuxNote:
                'Soubor musí mít kontext cert_t (pod /etc/pki/ nebo /etc/letsencrypt/).',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx_ssl_key',
              name: 'ssl_certificate_key',
              syntax: 'ssl_certificate_key "cesta";',
              recommendedValue: '"{{keyPath}}";',
              summary: 'Cesta k privátnímu TLS klíči s přísnými právy 0600 root:root.',
              explanation:
                'Klíč načítá master proces Nginx ještě před snížením oprávnění na účet nginx. Práva 0644 by znamenala kritický únik soukromého klíče.',
              category: 'Bezpečnost klíčů',
              securityImpact: 'critical',
              selinuxNote:
                'Po vytvoření či přesunu klíče ověřte přes ls -lZ, že má typ cert_t.',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx_session_cache',
              name: 'ssl_session_cache',
              syntax: 'ssl_session_cache shared:SSL:1m;',
              defaultValue: 'none',
              recommendedValue: 'shared:SSL:1m;',
              summary: 'Sdílená mezipaměť TLS relací mezi všemi pracovními procesy Nginx.',
              explanation:
                '1 MB sdílené paměti pojme přibližně 4000 TLS relací a zrychluje opakovaná připojení klientů.',
              category: 'Výkon TLS',
              securityImpact: 'info',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx_ssl_ciphers',
              name: 'ssl_ciphers PROFILE=SYSTEM;',
              syntax: 'ssl_ciphers PROFILE=SYSTEM;',
              defaultValue: 'HIGH:!aNULL:!MD5',
              recommendedValue: 'PROFILE=SYSTEM;',
              summary: 'Přebírá seznam TLS šifer ze systémové politiky /etc/crypto-policies/config.',
              explanation:
                'Zajišťuje automatický soulad Nginx s politikami DEFAULT, FUTURE nebo FIPS na AlmaLinuxu.',
              category: 'Kryptografie',
              securityImpact: 'warning',
              manRef: 'update-crypto-policies(8)',
            },
            {
              id: 'ngx_prefer_ciphers',
              name: 'ssl_prefer_server_ciphers',
              syntax: 'ssl_prefer_server_ciphers on | off;',
              defaultValue: 'off',
              recommendedValue: 'on;',
              summary: 'Vynucuje preference šifer serveru namísto výběru klienta.',
              explanation:
                'V kombinaci s PROFILE=SYSTEM garantuje výběr preferovaných moderních sad šifer.',
              category: 'Kryptografie',
              securityImpact: 'info',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx_hsts',
              name: 'add_header Strict-Transport-Security ... always',
              syntax:
                'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;',
              recommendedValue:
                '"max-age=31536000; includeSubDomains" always;',
              summary: 'Zapíná HSTS na všech HTTP odpovědích včetně chybových stavů (díky always).',
              explanation:
                'Pozor v Nginx: bez parametru always se hlavička add_header neposílá při stavových kódech 4xx/5xx a vnořený blok location s vlastní direktivou add_header přepisuje hlavičky z nadřazené úrovně.',
              category: 'HTTP bezpečnostní hlavičky',
              securityImpact: 'warning',
              manRef: 'ngx_http_headers_module(3)',
            },
          ],
        },
        {
          id: 'nginx-tls-el9',
          title: 'Nginx 1.20 (výchozí EL9 TLS)',
          description:
            'Konfigurace /etc/nginx/conf.d/ssl.conf pro výchozí nemodulární balíček nginx 1.20.1 na AlmaLinuxu 9, kde se HTTP/2 aktivuje přímo parametrem v direktivě listen.',
          filePath: '/etc/nginx/conf.d/ssl.conf',
          owner: 'root',
          mode: '0644',
          selinuxType: 'httpd_config_t',
          elVersion: 'el9',
          lines: [
            {
              code: 'server {',
              kind: 'section',
              paramId: 'ngx9_server_block',
            },
            {
              code: '    listen {{httpsPort}} ssl http2;',
              kind: 'directive',
              paramId: 'ngx9_listen_ssl_http2',
              badge: 'el10',
            },
            {
              code: '    listen [::]:{{httpsPort}} ssl http2;',
              kind: 'directive',
              paramId: 'ngx9_listen_ssl_http2_v6',
            },
            {
              code: '    server_name {{domain}};',
              kind: 'directive',
              paramId: 'ngx9_server_name',
            },
            {
              code: '    root {{docRoot}};',
              kind: 'directive',
              paramId: 'ngx9_root',
              badge: 'selinux',
            },
            {
              code: '    ssl_certificate "{{certPath}}";',
              kind: 'directive',
              paramId: 'ngx9_ssl_cert',
              badge: 'selinux',
            },
            {
              code: '    ssl_certificate_key "{{keyPath}}";',
              kind: 'directive',
              paramId: 'ngx9_ssl_key',
              badge: 'critical',
            },
            {
              code: '    ssl_ciphers PROFILE=SYSTEM;',
              kind: 'directive',
              paramId: 'ngx9_ssl_ciphers',
              badge: 'security',
            },
            {
              code: '    ssl_prefer_server_ciphers on;',
              kind: 'directive',
              paramId: 'ngx9_prefer_ciphers',
            },
            {
              code: '    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;',
              kind: 'directive',
              paramId: 'ngx9_hsts',
              badge: 'security',
            },
            {
              code: '}',
              kind: 'section',
            },
          ],
          parameters: [
            {
              id: 'ngx9_server_block',
              name: 'server { ... } (EL9 1.20)',
              syntax: 'server { ... }',
              summary: 'Serverový blok pro výchozí nemodulární Nginx 1.20.1 v AlmaLinuxu 9.',
              explanation:
                'Pro verze 1.20 až 1.24 platí klasická kombinovaná syntaxe listen ... ssl http2;.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx9_listen_ssl_http2',
              name: 'listen ssl http2; (IPv4)',
              syntax: 'listen port ssl http2;',
              recommendedValue: '{{httpsPort}} ssl http2;',
              summary: 'Aktivuje HTTPS a HTTP/2 najednou v Nginx 1.20–1.24 na AlmaLinuxu 9.',
              explanation:
                'Ve výchozím nginx 1.20.1 na EL9 je toto jediný platný zápis pro HTTP/2; samostatné http2 on; přibylo až v Nginx 1.25.1.',
              category: 'Protokol HTTP/2',
              securityImpact: 'info',
              el10Note:
                'V Nginx 1.26.3 (EL10 nebo EL9 stream nginx:1.26) je parametr http2 v listen zastaralý — přepište jej na listen 443 ssl; + http2 on;.',
              manRef: 'ngx_http_v2_module(3)',
            },
            {
              id: 'ngx9_listen_ssl_http2_v6',
              name: 'listen [::]:port ssl http2; (IPv6)',
              syntax: 'listen [::]:port ssl http2;',
              recommendedValue: '[::]:{{httpsPort}} ssl http2;',
              summary: 'Zapíná HTTPS a HTTP/2 na IPv6 socketu v Nginx 1.20.1.',
              explanation:
                'Musí používat stejnou sadu příznaků ssl http2 jako IPv4 řádek listen.',
              category: 'Protokol HTTP/2',
              securityImpact: 'info',
              manRef: 'ngx_http_v2_module(3)',
            },
            {
              id: 'ngx9_server_name',
              name: 'server_name',
              syntax: 'server_name fqdn;',
              recommendedValue: '{{domain}};',
              summary: 'Doména tohoto HTTPS virtuálního serveru.',
              explanation:
                'Musí odpovídat záznamu SAN v připojeném TLS certifikátu.',
              category: 'Virtuální hostitel',
              securityImpact: 'info',
              manRef: 'ngx_http_core_module(3)',
            },
            {
              id: 'ngx9_root',
              name: 'root',
              syntax: 'root /cesta;',
              recommendedValue: '{{docRoot}};',
              summary: 'Kořenový adresář webového obsahu.',
              explanation:
                'Statický obsah vyžaduje čitelnost pro uživatele nginx a SELinux kontext httpd_sys_content_t.',
              category: 'Obsah webu',
              securityImpact: 'info',
              selinuxNote:
                'Použijte semanage fcontext -a -t httpd_sys_content_t a restorecon -Rv.',
              manRef: 'ngx_http_core_module(3)',
            },
            {
              id: 'ngx9_ssl_cert',
              name: 'ssl_certificate',
              syntax: 'ssl_certificate "cesta";',
              recommendedValue: '"{{certPath}}";',
              summary: 'Veřejný TLS certifikát včetně intermediate CA řetězce.',
              explanation:
                'Chybějící intermediate CA v souboru způsobuje selhání ověření důvěry u CLI klientů jako curl.',
              category: 'Certifikáty',
              securityImpact: 'warning',
              selinuxNote: 'Musí mít SELinux typ cert_t.',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx9_ssl_key',
              name: 'ssl_certificate_key',
              syntax: 'ssl_certificate_key "cesta";',
              recommendedValue: '"{{keyPath}}";',
              summary: 'Privátní TLS klíč s oprávněním 0600 root:root.',
              explanation:
                'Neodpovídající práva nebo chybějící klíč zabrání startu služby nginx.',
              category: 'Bezpečnost klíčů',
              securityImpact: 'critical',
              selinuxNote: 'Musí nést typ cert_t.',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx9_ssl_ciphers',
              name: 'ssl_ciphers PROFILE=SYSTEM;',
              syntax: 'ssl_ciphers PROFILE=SYSTEM;',
              recommendedValue: 'PROFILE=SYSTEM;',
              summary: 'Navazuje Nginx šifrování na systémové crypto-policies AlmaLinuxu.',
              explanation:
                'Na rozdíl od výchozího upstream řetězce respektuje centrální politiku DEFAULT / FUTURE / FIPS.',
              category: 'Kryptografie',
              securityImpact: 'warning',
              manRef: 'update-crypto-policies(8)',
            },
            {
              id: 'ngx9_prefer_ciphers',
              name: 'ssl_prefer_server_ciphers',
              syntax: 'ssl_prefer_server_ciphers on;',
              recommendedValue: 'on;',
              summary: 'Server určuje výslednou preferovanou TLS šifru.',
              explanation:
                'Zvyšuje kontrolu správce nad vyjednanou sadou šifer u TLS 1.2.',
              category: 'Kryptografie',
              securityImpact: 'info',
              manRef: 'ngx_http_ssl_module(3)',
            },
            {
              id: 'ngx9_hsts',
              name: 'add_header Strict-Transport-Security ... always',
              syntax:
                'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;',
              recommendedValue:
                '"max-age=31536000; includeSubDomains" always;',
              summary: 'Zasílá HSTS hlavičku pro vynucení HTTPS i při chybových kódech.',
              explanation:
                'Klíčové slovo always zaručí přítomnost hlavičky i v odpovědích 4xx a 5xx.',
              category: 'HTTP bezpečnostní hlavičky',
              securityImpact: 'warning',
              manRef: 'ngx_http_headers_module(3)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['httpd', 'mod_ssl', 'nginx', 'policycoreutils-python-utils'],
          packagesEl10: ['httpd', 'mod_ssl', 'nginx', 'policycoreutils-python-utils'],
          commands: [
            {
              label: 'Instalace Apache s TLS modulem mod_ssl a SELinux nástroji (EL9 i EL10)',
              command: 'dnf install -y httpd mod_ssl policycoreutils-python-utils',
              elVersion: 'both',
            },
            {
              label: 'EL9: Přepnutí na novější Nginx 1.26 pro podporu http2 on;',
              command:
                'dnf module enable -y nginx:1.26 && dnf install -y nginx policycoreutils-python-utils',
              elVersion: 'el9',
              note: 'Výchozí EL9 Nginx je 1.20.1; na EL10 se nginx 1.26.3 instaluje přímo přes dnf install -y nginx policycoreutils-python-utils.',
            },
            {
              label: 'EL10: Přímá instalace Nginx 1.26.3 a SELinux nástrojů (DNF 4.20)',
              command: 'dnf install -y nginx policycoreutils-python-utils',
              elVersion: 'el10',
            },
          ],
          notes:
            'Pro Apache stačí doinstalovat mod_ssl, který vytvoří výchozí /etc/httpd/conf.d/ssl.conf; balíček policycoreutils-python-utils zajišťuje příkaz semanage.',
        },
        etcFiles: [
          {
            path: '/etc/httpd/conf.d/ssl.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'Konfigurace HTTPS a mod_ssl v Apache httpd',
          },
          {
            path: '/etc/httpd/conf.d/almalinux-snipolicy.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'EL9 politika SNI (SSLVHostSNIPolicy authonly); v EL10 odstraněna',
          },
          {
            path: '/etc/nginx/conf.d/ssl.conf',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'httpd_config_t',
            purpose: 'Konfigurace HTTPS virtuálního serveru v Nginx',
          },
        ],
        syntaxValidation: [
          {
            label: 'Test syntaxe Apache httpd včetně mod_ssl',
            command: 'apachectl configtest',
            severity: 'verify',
          },
          {
            label: 'Test syntaxe Nginx TLS konfigurace',
            command: 'nginx -t',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '{{docRoot}}(/.*)?',
              type: 'httpd_sys_content_t',
              description: 'Statické soubory webu čitelné v doméně httpd_t',
            },
            {
              path: '/etc/pki/tls/private(/.*)?',
              type: 'cert_t',
              description: 'Privátní TLS klíče čitelné hlavním procesem httpd/nginx',
            },
          ],
          booleans: [
            {
              name: 'httpd_can_network_connect',
              defaultState: 'off',
              recommendedState: 'off',
              purpose:
                'Zapněte na on pouze tehdy, pokud HTTPS server současně funguje jako reverzní proxy k backendu',
            },
          ],
          ports: [
            {
              type: 'http_port_t',
              proto: 'tcp',
              port: '{{httpsPort}}',
              note: 'Porty 443 a 8443 již mají typ http_port_t; vlastní port přidejte pomocí semanage port -a.',
            },
          ],
          commands: [
            {
              label: 'Nastavení oprávnění privátního klíče a obnova kontextu cert_t',
              command:
                'chmod 0600 {{keyPath}} && chown root:root {{keyPath}} && restorecon -Rv {{certPath}} {{keyPath}}',
            },
            {
              label: 'Nastavení SELinux kontextu pro kořenový adresář webu',
              command:
                "semanage fcontext -a -t httpd_sys_content_t '{{docRoot}}(/.*)?' && restorecon -Rv {{docRoot}}",
            },
            {
              label: 'Registrace nestandardního HTTPS portu v SELinuxu (mimo 443/8443)',
              command: 'semanage port -a -t http_port_t -p tcp {{httpsPort}}',
            },
          ],
          troubleshooting: [
            {
              label: 'Ověření práv 0600 a typu cert_t u TLS souborů',
              command: 'ls -lZ {{certPath}} {{keyPath}}',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['https'],
          ports: ['{{httpsPort}}/tcp'],
          commands: [
            {
              label: 'Povolení služby HTTPS (443/tcp) ve firewalld',
              command: 'firewall-cmd --permanent --add-service=https && firewall-cmd --reload',
            },
            {
              label: 'Povolení zvoleného HTTPS portu ve firewalld',
              command:
                'firewall-cmd --permanent --add-port={{httpsPort}}/tcp && firewall-cmd --reload',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Povolení a reload webového serveru (httpd nebo nginx)',
            command: 'systemctl enable --now nginx && systemctl reload nginx',
            note: 'U Apache použijte název jednotky httpd.',
          },
          {
            label: 'Ověření otevřeného TLS socketu',
            command: "ss -tlpn 'sport = :{{httpsPort}}'",
            severity: 'verify',
          },
          {
            label: 'Kontrola TLS handshaku, verze protokolu, šifry a SNI',
            command:
              'openssl s_client -connect {{domain}}:{{httpsPort}} -servername {{domain}} -brief </dev/null',
            severity: 'verify',
          },
          {
            label: 'Ověření HTTP/2 ALPN vyjednávání a hlavičky HSTS přes curl',
            command:
              'curl -I --resolve {{domain}}:{{httpsPort}}:127.0.0.1 https://{{domain}}:{{httpsPort}}/',
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Nginx http2 on; vs listen ... http2 mezi EL9 a EL10',
          el9Behavior:
            'Výchozí nginx 1.20.1 na EL9 vyžaduje listen 443 ssl http2; (direktiva http2 on; končí syntaktickou chybou).',
          el10Behavior:
            'EL10 nginx 1.26.3 (a EL9 stream nginx:1.26) používá listen 443 ssl; + http2 on;.',
          impact: 'breaking',
          actionHint:
            'Při upgradu z výchozího EL9 na EL10 přesuňte http2 na samostatný řádek http2 on;.',
        },
        {
          title: 'Odstranění almalinux-snipolicy.conf a OpenSSL ENGINE v EL10 mod_ssl',
          el9Behavior:
            'mod_ssl v EL9 dodává /etc/httpd/conf.d/almalinux-snipolicy.conf a podporuje starší OpenSSL ENGINE moduly v SSLCryptoDevice.',
          el10Behavior:
            'EL10 soubor almalinux-snipolicy.conf odstraňuje a vypíná podporu OpenSSL ENGINE (SSLCryptoDevice mimo builtin selže).',
          impact: 'breaking',
          actionHint:
            'Pro hardwarové tokeny a HSM v EL10 přejděte na PKCS#11 URI přes OpenSSL 3 pkcs11-provider.',
        },
        {
          title: 'Přísný sandbox jednotky httpd.service v EL10',
          el9Behavior:
            'httpd.service nemá aktivní ProtectHome=read-only ani MemoryDenyWriteExecute=yes.',
          el10Behavior:
            'EL10 httpd.service omezuje zápis pod /home i systémové složky a blokuje spustitelnou paměť.',
          impact: 'security',
        },
      ],
      officialLinks: [
        {
          title: 'Apache 2.4 — mod_ssl Reference',
          url: 'https://httpd.apache.org/docs/2.4/mod/mod_ssl.html',
          source: 'Upstream Docs',
        },
        {
          title: 'Apache 2.4 — SSL/TLS Strong Encryption How-To',
          url: 'https://httpd.apache.org/docs/2.4/ssl/ssl_howto.html',
          source: 'Upstream Docs',
        },
        {
          title: 'Nginx Docs — ngx_http_ssl_module',
          url: 'https://nginx.org/en/docs/http/ngx_http_ssl_module.html',
          source: 'Upstream Docs',
        },
        {
          title: 'Nginx Docs — ngx_http_v2_module',
          url: 'https://nginx.org/en/docs/http/ngx_http_v2_module.html',
          source: 'Upstream Docs',
        },
        {
          title: 'RHEL 10 — Adding TLS encryption to an Nginx web server',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/administer-adding_tls_encryption_to_an_nginx_web_server',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'RHEL 10 — Using HSMs and protecting private keys in Apache',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-using_hsms_protecting_private_keys_in_apache',
          source: 'RHEL 10 Docs',
        },
      ],
    },
    {
      id: 'ftps-vsftpd',
      title: 'FTPS: šifrované FTP (vsftpd)',
      description:
        'Explicitní FTPS (AUTH TLS) v /etc/vsftpd/vsftpd.conf (0600 root:root), vynucení TLS pro přihlášení i datový kanál, zákaz starších verzí TLS, problematika require_ssl_reuse=YES a povinné otevření pasivních portů ve firewalld kvůli nemožnosti inspekce šifrovaného PASV modulem nf_conntrack_ftp.',
      variables: [
        {
          key: 'domain',
          label: 'Doména FTPS serveru (název certifikátu)',
          defaultValue: 'ftp.example.cz',
          kind: 'domain',
          placeholder: 'ftp.example.cz',
          hint: 'Doména použitá v cestách k TLS certifikátu a klíči v /etc/pki/tls/.',
        },
        {
          key: 'pasvMin',
          label: 'Pasivní FTPS port (minimum)',
          defaultValue: '30000',
          kind: 'port',
          placeholder: '30000',
          hint: 'Dolní hranice pasivních datových portů otevíraných ve firewalld.',
        },
        {
          key: 'pasvMax',
          label: 'Pasivní FTPS port (maximum)',
          defaultValue: '30100',
          kind: 'port',
          placeholder: '30100',
          hint: 'Horní hranice pasivních datových portů otevíraných ve firewalld.',
        },
        {
          key: 'ftpsBanner',
          label: 'Uvítací banner FTPS serveru',
          defaultValue: 'AlmaLinux_FTPS',
          kind: 'identifier',
          placeholder: 'AlmaLinux_FTPS',
          hint: 'Identifikátor úvodního pozdravu démona vsftpd (bez citlivých verzí OS).',
        },
      ],
      scenarios: [
        {
          id: 'vsftpd-ftps-conf',
          title: 'Explicitní FTPS (vsftpd.conf)',
          description:
            'Zabezpečená konfigurace /etc/vsftpd/vsftpd.conf s explicitním TLS (AUTH TLS na portu 21), povinným šifrováním dat i hesel, respektováním systémové politiky šifer a statickým rozsahem pasivních portů.',
          filePath: '/etc/vsftpd/vsftpd.conf',
          owner: 'root',
          mode: '0600',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Základní režim démona na AlmaLinuxu (IPv4 + IPv6 dual-stack)',
              kind: 'comment',
            },
            {
              code: 'listen=NO',
              kind: 'directive',
              paramId: 'vs_listen',
              badge: 'critical',
            },
            {
              code: 'listen_ipv6=YES',
              kind: 'directive',
              paramId: 'vs_listen_ipv6',
              badge: 'critical',
            },
            {
              code: 'anonymous_enable=NO',
              kind: 'directive',
              paramId: 'vs_anon',
              badge: 'security',
            },
            {
              code: 'local_enable=YES',
              kind: 'directive',
              paramId: 'vs_local',
            },
            {
              code: 'write_enable=YES',
              kind: 'directive',
              paramId: 'vs_write',
            },
            {
              code: 'chroot_local_user=YES',
              kind: 'directive',
              paramId: 'vs_chroot',
              badge: 'security',
            },
            {
              code: 'pam_service_name=vsftpd',
              kind: 'directive',
              paramId: 'vs_pam_service',
              badge: 'security',
            },
            {
              code: 'userlist_enable=YES',
              kind: 'directive',
              paramId: 'vs_userlist_enable',
              badge: 'security',
            },
            {
              code: 'ftpd_banner={{ftpsBanner}}',
              kind: 'directive',
              paramId: 'vs_banner',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '# Explicitní FTPS (AUTH TLS) napojené na /etc/pki/tls',
              kind: 'comment',
            },
            {
              code: 'ssl_enable=YES',
              kind: 'directive',
              paramId: 'vs_ssl_enable',
              badge: 'security',
            },
            {
              code: 'allow_anon_ssl=NO',
              kind: 'directive',
              paramId: 'vs_allow_anon_ssl',
            },
            {
              code: 'force_local_data_ssl=YES',
              kind: 'directive',
              paramId: 'vs_force_data_ssl',
              badge: 'security',
            },
            {
              code: 'force_local_logins_ssl=YES',
              kind: 'directive',
              paramId: 'vs_force_logins_ssl',
              badge: 'security',
            },
            {
              code: 'ssl_tlsv1=NO',
              kind: 'directive',
              paramId: 'vs_tlsv1',
            },
            {
              code: 'ssl_tlsv1_1=NO',
              kind: 'directive',
              paramId: 'vs_tlsv1_1',
              badge: 'el10',
            },
            {
              code: 'ssl_tlsv1_2=YES',
              kind: 'directive',
              paramId: 'vs_tlsv1_2',
              badge: 'el10',
            },
            {
              code: 'ssl_tlsv1_3=YES',
              kind: 'directive',
              paramId: 'vs_tlsv1_3',
              badge: 'el10',
            },
            {
              code: 'require_ssl_reuse=YES',
              kind: 'directive',
              paramId: 'vs_ssl_reuse',
              badge: 'critical',
            },
            {
              code: 'rsa_cert_file=/etc/pki/tls/certs/{{domain}}.crt',
              kind: 'directive',
              paramId: 'vs_rsa_cert',
              badge: 'selinux',
            },
            {
              code: 'rsa_private_key_file=/etc/pki/tls/private/{{domain}}.key',
              kind: 'directive',
              paramId: 'vs_rsa_key',
              badge: 'critical',
            },
            {
              code: '',
              kind: 'blank',
            },
            {
              code: '# Povinný rozsah pasivních portů pro firewalld',
              kind: 'comment',
            },
            {
              code: 'pasv_enable=YES',
              kind: 'directive',
              paramId: 'vs_pasv_enable',
            },
            {
              code: 'pasv_min_port={{pasvMin}}',
              kind: 'directive',
              paramId: 'vs_pasv_min',
              badge: 'critical',
            },
            {
              code: 'pasv_max_port={{pasvMax}}',
              kind: 'directive',
              paramId: 'vs_pasv_max',
              badge: 'critical',
            },
          ],
          parameters: [
            {
              id: 'vs_listen',
              name: 'listen=NO',
              syntax: 'listen=NO',
              defaultValue: 'NO',
              recommendedValue: 'NO',
              summary: 'Vypíná samostatný IPv4 socket, aby nedošlo ke kolizi s listen_ipv6=YES.',
              explanation:
                'Nastavení listen=YES společně s listen_ipv6=YES shodí službu vsftpd okamžitou chybou 500 OOPS.',
              category: 'Síť',
              securityImpact: 'critical',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_listen_ipv6',
              name: 'listen_ipv6=YES',
              syntax: 'listen_ipv6=YES',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Spouští dual-stack socket obsluhující IPv6 i IPv4 klienty současně.',
              explanation:
                'Standardní síťový režim démona vsftpd na AlmaLinuxu 9 a 10.',
              category: 'Síť',
              securityImpact: 'critical',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_anon',
              name: 'anonymous_enable=NO',
              syntax: 'anonymous_enable=NO',
              defaultValue: 'NO',
              recommendedValue: 'NO',
              summary: 'Zakazuje neautentizovaný anonymní FTP přístup.',
              explanation:
                'Pro šifrovaný přenos firemních dat ponechávejte anonymní účet vždy vypnutý.',
              category: 'Autentizace',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_local',
              name: 'local_enable=YES',
              syntax: 'local_enable=YES',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Povoluje přihlášení lokálních účtů přes PAM.',
              explanation:
                'V kombinaci s vynucením TLS musí klient nejprve přepnout řídicí spojení pomocí AUTH TLS, než pošle uživatelské jméno a heslo.',
              category: 'Autentizace',
              securityImpact: 'info',
              selinuxNote:
                'Vyžaduje zapnutý boolean ftpd_full_access=1 pro přístup lokálních účtů k jejich adresářům.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_write',
              name: 'write_enable=YES',
              syntax: 'write_enable=YES',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Umožňuje nahrávání a správu souborů přihlášeným uživatelům.',
              explanation:
                'Nutné pro příkazy STOR, DELE, MKD a RMD.',
              category: 'Oprávnění',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_chroot',
              name: 'chroot_local_user=YES',
              syntax: 'chroot_local_user=YES',
              defaultValue: 'NO',
              recommendedValue: 'YES',
              summary: 'Uzavře FTP uživatele v jejich domovském adresáři.',
              explanation:
                'Kořen domovského adresáře nesmí být zapisovatelný (chmod a-w); pro zápis vytvořte podsložku upload/.',
              category: 'Izolace (chroot)',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_pam_service',
              name: 'pam_service_name=vsftpd',
              syntax: 'pam_service_name=vsftpd',
              defaultValue: 'ftp (kompilované výchozí v binárce vsftpd)',
              recommendedValue: 'vsftpd',
              summary: 'Určuje název PAM profilu v /etc/pam.d/, kterým se ověřují lokální FTPS účty.',
              explanation:
                'V binárce vsftpd na AlmaLinuxu 9 a 10 je kompilovaná výchozí hodnota pam_service_name nastavena na ftp, ale RPM balíček instaluje pouze soubor /etc/pam.d/vsftpd (nikoli /etc/pam.d/ftp). Bez explicitní direktivy pam_service_name=vsftpd v samostatném /etc/vsftpd/vsftpd.conf selžou všechna lokální přihlášení chybou 530 Login incorrect.',
              category: 'Autentizace',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_userlist_enable',
              name: 'userlist_enable=YES',
              syntax: 'userlist_enable=YES | NO',
              defaultValue: 'NO (kompilované výchozí v binárce vsftpd)',
              recommendedValue: 'YES',
              summary:
                'Aktivuje kontrolu přihlašovaného účtu proti souboru /etc/vsftpd/user_list ještě před heslem.',
              explanation:
                'Samotná binárka vsftpd má v kódu výchozí hodnotu NO, ale výchozí /etc/vsftpd/vsftpd.conf na AlmaLinuxu 9 a 10 tuto volbu zapíná na YES spolu se souborem /etc/vsftpd/user_list (oprávnění 0600). Bez této direktivy v samostatné konfiguraci vsftpd soubor /etc/vsftpd/user_list zcela ignoruje. Ve výchozím režimu (userlist_deny=YES) účty v souboru blokuje ještě před výzvou k heslu; s userlist_deny=NO funguje jako přísný whitelist (viz Kapitola 02).',
              category: 'Řízení přístupu',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_banner',
              name: 'ftpd_banner',
              syntax: 'ftpd_banner=text',
              recommendedValue: '{{ftpsBanner}}',
              summary: 'Vlastní uvítací zpráva nahrazující výchozí řetězec s verzí vsftpd.',
              explanation:
                'Skrytí přesné verze démona snižuje informační výtěžnost pro automatizované skenery.',
              category: 'Hardening',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_ssl_enable',
              name: 'ssl_enable=YES',
              syntax: 'ssl_enable=YES | NO',
              defaultValue: 'NO',
              recommendedValue: 'YES',
              summary: 'Aktivuje podporu explicitního FTPS (AUTH TLS) v démonu vsftpd.',
              explanation:
                'Výchozí chování v AlmaLinux RPM balíčku automaticky napojuje šifry ssl_ciphers na systémové crypto-policies místo zastaralých výchozích voleb upstreamu.',
              category: 'FTPS šifrování',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_allow_anon_ssl',
              name: 'allow_anon_ssl=NO',
              syntax: 'allow_anon_ssl=NO | YES',
              defaultValue: 'NO',
              recommendedValue: 'NO',
              summary: 'Blokuje využití TLS anonymními účty (pokud by byly povoleny).',
              explanation:
                'Anonymní přístup zůstává vypnutý v souladu s anonymous_enable=NO.',
              category: 'FTPS šifrování',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_force_data_ssl',
              name: 'force_local_data_ssl=YES',
              syntax: 'force_local_data_ssl=YES',
              defaultValue: 'YES (při ssl_enable=YES)',
              recommendedValue: 'YES',
              summary: 'Vynucuje šifrování všech přenášených dat i výpisů adresářů.',
              explanation:
                'Bez této volby by mohl klient šifrovat jen přihlášení a přenos souborů vést nešifrovaně.',
              category: 'FTPS šifrování',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_force_logins_ssl',
              name: 'force_local_logins_ssl=YES',
              syntax: 'force_local_logins_ssl=YES',
              defaultValue: 'YES (při ssl_enable=YES)',
              recommendedValue: 'YES',
              summary: 'Odmítne odeslání jména a hesla mimo šifrovanou TLS relaci.',
              explanation:
                'Klient musí nejprve navázat TLS na řídicím portu 21 příkazem AUTH TLS, jinak server přihlášení zamítne.',
              category: 'FTPS šifrování',
              securityImpact: 'warning',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_tlsv1',
              name: 'ssl_tlsv1=NO',
              syntax: 'ssl_tlsv1=NO',
              defaultValue: 'NO',
              recommendedValue: 'NO',
              summary: 'Zakazuje zastaralý a zranitelný protokol TLS 1.0.',
              explanation:
                'Balíček vsftpd v AlmaLinuxu 9 a 10 již ve výchozím nastavení binárky protokol TLS 1.0 vypíná (na rozdíl od staršího upstreamu) a nepovoluje jej ani systémová politika DEFAULT. Explicitní direktiva ssl_tlsv1=NO však zaručuje jeho vypnutí i při migraci starší konfigurace.',
              category: 'Verze TLS',
              securityImpact: 'info',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_tlsv1_1',
              name: 'ssl_tlsv1_1=NO',
              syntax: 'ssl_tlsv1_1=NO | YES',
              defaultValue: 'NO',
              recommendedValue: 'NO',
              summary: 'Zakazuje zastaralý protokol TLS 1.1 (pozor na podtržítko v AlmaLinux RPM).',
              explanation:
                'Na rozdíl od upstream manuálu vsftpd 3.0.5 bez podtržítek používají RPM balíčky AlmaLinux 9 a 10 pojmenování s podtržítkem (ssl_tlsv1_1, ssl_tlsv1_2, ssl_tlsv1_3).',
              category: 'Verze TLS',
              securityImpact: 'info',
              el10Note:
                'Patch vsftpd-3.0.5-use-old-tlsv-options drží podtržítkovou syntaxi ssl_tlsv1_1/1_2/1_3 jak v EL9, tak v EL10.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_tlsv1_2',
              name: 'ssl_tlsv1_2=YES',
              syntax: 'ssl_tlsv1_2=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Povoluje bezpečný protokol TLS 1.2 se šiframi dle crypto-policies.',
              explanation:
                'Zajišťuje širokou kompatibilitu se standardními FTPS klienty.',
              category: 'Verze TLS',
              securityImpact: 'info',
              el10Note:
                'AlmaLinux RPM používá název direktivy ssl_tlsv1_2 s podtržítkem a šifry řídí přes systémové crypto-policies.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_tlsv1_3',
              name: 'ssl_tlsv1_3=YES',
              syntax: 'ssl_tlsv1_3=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Povoluje moderní protokol TLS 1.3 pro nejvyšší bezpečnost a rychlost.',
              explanation:
                'Sady šifer TLS 1.3 se případně dolaďují direktivou ssl_ciphersuites nebo systémově přes crypto-policies.',
              category: 'Verze TLS',
              securityImpact: 'info',
              el10Note:
                'V EL10 využívá TLS 1.3 ve výchozím stavu post-kvantový KEX z profilu DEFAULT (X25519MLKEM768).',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_ssl_reuse',
              name: 'require_ssl_reuse=YES',
              syntax: 'require_ssl_reuse=YES | NO',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Vyžaduje znovupoužití TLS relace mezi řídicím (21) a pasivním datovým spojením.',
              explanation:
                'Chrání datový kanál proti únosu spojení jiným útočníkem. Pokud však některý starší klient nebo skriptovací knihovna (např. standardní Python ftplib.FTP_TLS bez předání TLS relace nebo starší FTP klienti bez podpory SSL session reuse) po přihlášení selže na datovém přenosu chybou 522 SSL connection failed: session reuse required, zvažte bezpečnostní kompromis nastavením na NO.',
              category: 'FTPS šifrování',
              securityImpact: 'critical',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_rsa_cert',
              name: 'rsa_cert_file',
              syntax: 'rsa_cert_file=/cesta/cert.crt',
              recommendedValue: '/etc/pki/tls/certs/{{domain}}.crt',
              summary: 'Cesta k veřejnému certifikátu FTPS serveru.',
              explanation:
                'Navzdory názvu rsa_cert_file načítá i certifikáty s ECDSA klíčem.',
              category: 'Certifikáty',
              securityImpact: 'warning',
              selinuxNote:
                'Certifikát musí mít SELinux kontext cert_t.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_rsa_key',
              name: 'rsa_private_key_file',
              syntax: 'rsa_private_key_file=/cesta/server.key',
              recommendedValue: '/etc/pki/tls/private/{{domain}}.key',
              summary: 'Cesta k privátnímu klíči FTPS serveru (práva 0600 root:root).',
              explanation:
                'Soubor musí být chráněn oprávněním 0600 pod účtem root.',
              category: 'Bezpečnost klíčů',
              securityImpact: 'critical',
              selinuxNote:
                'Privátní klíč v /etc/pki/tls/private/ musí mít typ cert_t, aby jej proces ftpd_t směl při startu otevřít.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_pasv_enable',
              name: 'pasv_enable=YES',
              syntax: 'pasv_enable=YES',
              defaultValue: 'YES',
              recommendedValue: 'YES',
              summary: 'Zapíná pasivní datová spojení pro přenos souborů přes NAT a firewally.',
              explanation:
                'Vyžaduje povolený boolean ftpd_use_passive_mode=1 v SELinuxu.',
              category: 'Pasivní režim',
              securityImpact: 'info',
              selinuxNote:
                'Spusťte setsebool -P ftpd_use_passive_mode 1.',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_pasv_min',
              name: 'pasv_min_port',
              syntax: 'pasv_min_port=číslo',
              recommendedValue: '{{pasvMin}}',
              summary: 'Dolní hranice statického rozsahu pasivních portů povinného pro FTPS.',
              explanation:
                'U nešifrovaného FTP dokáže jaderný helper nf_conntrack_ftp číst příkaz PASV a porty dočasně otevírat. U šifrovaného FTPS je řídicí kanál zašifrovaný TLS, takže conntrack helper čísla portů nevidí — bez explicitního rozsahu a pravidla firewalld všechna datová spojení FTPS zamrznou!',
              category: 'Firewall & PASV',
              securityImpact: 'critical',
              manRef: 'vsftpd.conf(5)',
            },
            {
              id: 'vs_pasv_max',
              name: 'pasv_max_port',
              syntax: 'pasv_max_port=číslo',
              recommendedValue: '{{pasvMax}}',
              summary: 'Horní hranice statického rozsahu pasivních portů otevíraného ve firewalld.',
              explanation:
                'Rozsah pasv_min_port až pasv_max_port musí přesně odpovídat pravidlu firewall-cmd --add-port=.../tcp.',
              category: 'Firewall & PASV',
              securityImpact: 'critical',
              manRef: 'vsftpd.conf(5)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['vsftpd', 'openssl', 'policycoreutils-python-utils'],
          packagesEl10: ['vsftpd', 'openssl', 'policycoreutils-python-utils'],
          commands: [
            {
              label: 'Instalace vsftpd, OpenSSL a SELinux nástrojů (EL9 i EL10)',
              command: 'dnf install -y vsftpd openssl policycoreutils-python-utils',
              elVersion: 'both',
            },
          ],
          notes:
            'Na obou verzích AlmaLinuxu používá vsftpd 3.0.5 shodnou konfiguraci s oprávněními 0600 a přebírá systémové šifry přes crypto-policies.',
        },
        etcFiles: [
          {
            path: '/etc/vsftpd/vsftpd.conf',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'etc_t',
            purpose: 'Hlavní konfigurace vsftpd s explicitním FTPS (přísně 0600)',
          },
          {
            path: '/etc/vsftpd/user_list',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'etc_t',
            purpose: 'Seznam povolených nebo blokovaných FTP účtů (0600)',
          },
          {
            path: '/etc/vsftpd/ftpusers',
            owner: 'root',
            mode: '0600',
            selinuxContext: 'etc_t',
            purpose: 'PAM seznam trvale zakázaných systémových účtů (0600)',
          },
        ],
        syntaxValidation: [
          {
            label: 'Kontrola aktivních direktiv a přísných práv 0600 na /etc/vsftpd/*',
            command:
              "grep -Ev '^(#|$)' /etc/vsftpd/vsftpd.conf && stat -c '%a %U:%G %n' /etc/vsftpd/*",
            severity: 'verify',
          },
          {
            label: 'Ověření spuštění démona po změně konfigurace a kontrola chyb',
            command: 'systemctl restart vsftpd && journalctl -u vsftpd -n 20 --no-pager',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [
            {
              path: '/etc/pki/tls/private(/.*)?',
              type: 'cert_t',
              description: 'Privátní klíč FTPS serveru čitelný procesem ftpd_t',
            },
          ],
          booleans: [
            {
              name: 'ftpd_full_access',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Umožňuje lokálním uživatelům přistupovat přes FTPS k jejich adresářům dle DAC práv',
            },
            {
              name: 'ftpd_use_passive_mode',
              defaultState: 'off',
              recommendedState: 'on',
              purpose:
                'Povoluje démonu ftpd_t naslouchat na neprivilegovaných pasivních datových portech',
            },
          ],
          ports: [
            {
              type: 'ftp_port_t',
              proto: 'tcp',
              port: '21',
              note: 'Řídicí kanál FTP / explicitní FTPS (AUTH TLS).',
            },
          ],
          commands: [
            {
              label: 'Obnova kontextu cert_t na certifikátech a privátních klíčích',
              command: 'restorecon -Rv /etc/pki/tls',
            },
            {
              label: 'Povolení SELinux booleanů pro FTPS lokální uživatele a pasivní porty',
              command: 'setsebool -P ftpd_full_access 1 && setsebool -P ftpd_use_passive_mode 1',
            },
          ],
          troubleshooting: [
            {
              label: 'Kontrola nedávných SELinux AVC zamítnutí',
              command: 'ausearch -m AVC,USER_AVC -ts recent',
            },
          ],
        },
        firewalld: {
          applicable: true,
          services: ['ftp'],
          ports: ['{{pasvMin}}-{{pasvMax}}/tcp'],
          commands: [
            {
              label: 'Otevření řídicího portu 21 a explicitního rozsahu pasivních portů',
              command:
                'firewall-cmd --permanent --add-service=ftp --add-port={{pasvMin}}-{{pasvMax}}/tcp && firewall-cmd --reload',
              note: 'Šifrované spojení AUTH TLS brání modulu nf_conntrack_ftp v inspekci příkazu PASV, proto musí být pasivní porty ve firewalld otevřeny explicitně.',
            },
          ],
        },
        serviceAndDiagnostics: [
          {
            label: 'Povolení a start služby vsftpd',
            command: 'systemctl enable --now vsftpd',
          },
          {
            label: 'Test explicitního FTPS (AUTH TLS) handshaku a certifikátu',
            command: 'openssl s_client -connect {{domain}}:21 -starttls ftp -brief </dev/null',
            severity: 'verify',
          },
          {
            label: 'Ověření přihlášení i pasivního datového kanálu přes curl',
            command: 'curl -v --ssl-reqd --ftp-pasv -u ftpuser ftp://{{domain}}/',
            severity: 'verify',
            note: 'Tento scénář pasv_address nenastavuje; pokud jej na serveru za NATem doplníte a testujete lokálně na 127.0.0.1 (např. s --resolve), přidejte i přepínač --ftp-skip-pasv-ip.',
          },
          {
            label: 'Kontrola naslouchajícího portu 21',
            command: "ss -tlpn 'sport = :21'",
            severity: 'verify',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Podtržítková syntaxe TLS verzí v AlmaLinux RPM balíčcích',
          el9Behavior:
            'vsftpd 3.0.5 v EL9 používá direktivy ssl_tlsv1_1, ssl_tlsv1_2 a ssl_tlsv1_3 s podtržítkem.',
          el10Behavior:
            'EL10 zachovává stejný RPM patch (ssl_tlsv1_1, ssl_tlsv1_2, ssl_tlsv1_3) a přebírá šifry ze systémových crypto-policies.',
          impact: 'info',
        },
        {
          title: 'Vliv systémového PQ profilu a zákazu SHA-1 na FTPS v EL10',
          el9Behavior:
            'DEFAULT politika v EL9 vyjednává klasické ECDHE výměny klíčů TLS 1.2/1.3.',
          el10Behavior:
            'V EL10 vsftpd automaticky odmítá certifikáty podepsané SHA-1 a v TLS 1.3 preferuje post-kvantové sdílení klíčů (pokud není nastaveno DEFAULT:NO-PQ).',
          impact: 'security',
        },
      ],
      officialLinks: [
        {
          title: 'vsftpd.conf(5) — Oficiální manuál direktiv',
          url: 'https://security.appspot.com/vsftpd/vsftpd_conf.html',
          source: 'Man Page',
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
      ],
    },
    {
      id: 'crypto-policies',
      title: 'Systémové crypto-policies',
      description:
        'Centrální řízení TLS, SSH, OpenSSL a GnuTLS algoritmů přes /etc/crypto-policies/config a příkaz update-crypto-policies (DEFAULT, FUTURE, FIPS, LEGACY), vlastní .pmod subpolitiky, odstranění SHA1.pmod a výchozí post-kvantová kryptografie (X25519MLKEM768 / mlkem768x25519-sha256) v AlmaLinux 10.',
      variables: [
        {
          key: 'policyProfile',
          label: 'Základní profil crypto-policies',
          defaultValue: 'FUTURE',
          kind: 'identifier',
          placeholder: 'FUTURE',
          pattern: '^(DEFAULT|FUTURE|FIPS|LEGACY)$',
          hint: 'Povolené profily: DEFAULT, FUTURE, FIPS nebo LEGACY.',
        },
        {
          key: 'subpolicyName',
          label: 'Název vlastní subpolitiky (.pmod)',
          defaultValue: 'STRICT_TLS',
          kind: 'identifier',
          placeholder: 'STRICT_TLS',
          hint: 'Název modulu bez přípony .pmod (např. STRICT_TLS).',
        },
        {
          key: 'domain',
          label: 'Testovaná TLS doména',
          defaultValue: 'app.example.cz',
          kind: 'domain',
          placeholder: 'app.example.cz',
          hint: 'Doména pro kontrolní příkaz openssl s_client.',
        },
        {
          key: 'tlsPort',
          label: 'Testovaný TLS port',
          defaultValue: '443',
          kind: 'port',
          placeholder: '443',
          hint: 'Port služby ověřované pomocí openssl s_client.',
        },
      ],
      scenarios: [
        {
          id: 'crypto-policies-config',
          title: 'Aktivní politika (crypto-policies)',
          description:
            'Soubor /etc/crypto-policies/config uchovávající název aktivního systémového kryptografického profilu. Nikdy jej neupravujte mimo nástroj update-crypto-policies.',
          filePath: '/etc/crypto-policies/config',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Soubor spravuje update-crypto-policies (--set / --show)',
              kind: 'comment',
            },
            {
              code: '# Povolené profily: LEGACY, DEFAULT, FUTURE, FIPS (příp. :SUBPOLITIKA)',
              kind: 'comment',
            },
            {
              code: '{{policyProfile}}',
              kind: 'directive',
              paramId: 'cp_profile_keyword',
              badge: 'security',
            },
          ],
          parameters: [
            {
              id: 'cp_profile_keyword',
              name: 'Profil kryptografické politiky',
              syntax: '<LEGACY|DEFAULT|FUTURE|FIPS>[:MODUL]',
              defaultValue: 'DEFAULT',
              recommendedValue: '{{policyProfile}}',
              summary: 'Globálně určuje minimální sílu TLS, SSH, OpenSSL, GnuTLS a NSS algoritmů.',
              explanation:
                'DEFAULT vyžaduje min. 112bitovou bezpečnost (RSA 2048, TLS 1.2+). FUTURE zvyšuje laťku na 128 bitů (RSA/DH >= 3072). FIPS povoluje pouze certifikované algoritmy (zakazuje např. klíče Ed25519 v OpenSSH). LEGACY dočasně snižuje nároky pro zastaralé systémy (nedoporučeno). Po změně restartujte běžící síťové démony!',
              category: 'Systémová politika',
              securityImpact: 'critical',
              el10Note:
                'V AlmaLinux 10 je modul SHA1.pmod zcela odstraněn (DEFAULT:SHA1 selže chybou) a výchozí DEFAULT zapíná post-kvantové algoritmy (pro vypnutí použijte update-crypto-policies --set DEFAULT:NO-PQ).',
              manRef: 'crypto-policies(7)',
            },
          ],
        },
        {
          id: 'crypto-policies-pmod',
          title: 'Vlastní modul STRICT_TLS.pmod',
          description:
            'Deklarativní modul /etc/crypto-policies/policies/modules/STRICT_TLS.pmod umožňující cíleně zpřísnit vybrané šifry, minimální verzi TLS nebo výměnu klíčů bez psaní celého vlastního profilu.',
          filePath: '/etc/crypto-policies/policies/modules/STRICT_TLS.pmod',
          owner: 'root',
          mode: '0644',
          selinuxType: 'etc_t',
          elVersion: 'both',
          lines: [
            {
              code: '# Vlastní modul aplikovaný příkazem: update-crypto-policies --set DEFAULT:{{subpolicyName}}',
              kind: 'comment',
            },
            {
              code: 'min_tls_version = TLS1.2',
              kind: 'directive',
              paramId: 'pmod_min_tls',
              badge: 'security',
            },
            {
              code: 'cipher = -AES-128-CBC -AES-256-CBC',
              kind: 'directive',
              paramId: 'pmod_cipher',
              badge: 'security',
            },
            {
              code: 'sha1_in_certs = 0',
              kind: 'directive',
              paramId: 'pmod_sha1_certs',
              badge: 'el10',
            },
            {
              code: 'group = -FFDHE-2048',
              kind: 'directive',
              paramId: 'pmod_group',
            },
          ],
          parameters: [
            {
              id: 'pmod_min_tls',
              name: 'min_tls_version',
              syntax: 'min_tls_version = TLS1.2 | TLS1.3',
              defaultValue: 'TLS1.2 (v DEFAULT)',
              recommendedValue: 'TLS1.2',
              summary: 'Stanovuje nejnižší přípustnou verzi TLS napříč systémovými knihovnami.',
              explanation:
                'Nastavení TLS1.3 vynutí výhradně TLS 1.3 ve všech podporovaných službách najednou.',
              category: 'Moduly .pmod',
              securityImpact: 'warning',
              manRef: 'crypto-policies(7)',
            },
            {
              id: 'pmod_cipher',
              name: 'cipher (odebrání CBC)',
              syntax: 'cipher = -AES-128-CBC -AES-256-CBC',
              recommendedValue: '-AES-128-CBC -AES-256-CBC',
              summary: 'Předponou mínus (-) odstraňuje CBC šifry z výsledných back-end politik.',
              explanation:
                'Zůstávají výhradně moderní AEAD šifry (AES-GCM, ChaCha20-Poly1305).',
              category: 'Moduly .pmod',
              securityImpact: 'warning',
              manRef: 'crypto-policies(7)',
            },
            {
              id: 'pmod_sha1_certs',
              name: 'sha1_in_certs = 0',
              syntax: 'sha1_in_certs = 0 | 1',
              defaultValue: '0',
              recommendedValue: '0',
              summary: 'Zakazuje akceptaci certifikátů podepsaných hašem SHA-1.',
              explanation:
                'Vynucuje odmítnutí slabých SHA-1 podpisů v řetězcích TLS certifikátů.',
              category: 'Moduly .pmod',
              securityImpact: 'info',
              el10Note:
                'V AlmaLinux 10 je sha1_in_certs = 0 již natvrdo součástí profilu DEFAULT a modul SHA1.pmod byl úplně odstraněn.',
              manRef: 'crypto-policies(7)',
            },
            {
              id: 'pmod_group',
              name: 'group',
              syntax: 'group = -FFDHE-2048',
              recommendedValue: '-FFDHE-2048',
              summary: 'Odstraňuje vybrané Diffie-Hellmanovy skupiny nebo PQ křivky z výměny klíčů.',
              explanation:
                'Stejným principem pracuje vestavěný systémový modul /usr/share/crypto-policies/policies/modules/NO-PQ.pmod v AlmaLinuxu 10, který pomocí direktiv group = -*MLKEM*, sign = -*MLDSA* -*SLHDSA* a key_exchange = -KEM-ECDH dočasně vypíná post-kvantové algoritmy.',
              category: 'Moduly .pmod',
              securityImpact: 'info',
              manRef: 'update-crypto-policies(8)',
            },
          ],
        },
      ],
      operations: {
        dnfInstall: {
          packagesEl9: ['crypto-policies', 'crypto-policies-scripts'],
          packagesEl10: ['crypto-policies', 'crypto-policies-scripts'],
          commands: [
            {
              label: 'Instalace jádra a skriptů update-crypto-policies (EL9 i EL10)',
              command: 'dnf install -y crypto-policies crypto-policies-scripts',
              elVersion: 'both',
            },
          ],
          notes:
            'Balíček crypto-policies-scripts dodává samotný příkaz update-crypto-policies pro přepínání profilů.',
        },
        etcFiles: [
          {
            path: '/etc/crypto-policies/config',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Aktivní název systémové kryptografické politiky',
          },
          {
            path: '/etc/crypto-policies/back-ends/opensslcnf.config',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Generovaná politika pro OpenSSL načítaná z /etc/pki/tls/openssl.cnf',
          },
          {
            path: '/etc/crypto-policies/back-ends/opensshserver.config',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Generovaná kryptografická politika pro démon sshd',
          },
          {
            path: '/etc/crypto-policies/policies/modules/STRICT_TLS.pmod',
            owner: 'root',
            mode: '0644',
            selinuxContext: 'etc_t',
            purpose: 'Vlastní deklarativní subpolitika pro zpřísnění algoritmů',
          },
        ],
        syntaxValidation: [
          {
            label: 'Zobrazení aktuálně aktivního profilu crypto-policies',
            command: 'update-crypto-policies --show',
            severity: 'verify',
          },
          {
            label: 'Kontrola shody konfigurace s vygenerovanými back-end soubory',
            command: 'update-crypto-policies --is-applied && update-crypto-policies --check',
            severity: 'verify',
          },
        ],
        selinux: {
          contexts: [],
          booleans: [],
          ports: [],
          commands: [
            {
              label: 'Obnovení výchozího SELinux kontextu na souborech politiky',
              command: 'restorecon -Rv /etc/crypto-policies',
            },
          ],
        },
        firewalld: {
          applicable: false,
          notApplicableReason:
            'Systémové kryptografické politiky upravují pouze povolené algoritmy v knihovnách (OpenSSL, GnuTLS, NSS) a konfiguraci démonů; žádné síťové porty neotevírají.',
          services: [],
          ports: [],
          commands: [],
        },
        serviceAndDiagnostics: [
          {
            label: 'Přepnutí na zvolený základní profil',
            command: 'update-crypto-policies --set {{policyProfile}}',
          },
          {
            label: 'Aplikace vlastní subpolitiky nad profilem DEFAULT',
            command: 'update-crypto-policies --set DEFAULT:{{subpolicyName}}',
          },
          {
            label: 'EL10: Vypnutí výchozí post-kvantové kryptografie při problémech s middleboxy',
            command: 'update-crypto-policies --set DEFAULT:NO-PQ',
            elVersion: 'el10',
            severity: 'warning',
            note: 'Deaktivuje hybridní PQ výměnu klíčů (X25519MLKEM768 / mlkem768x25519-sha256) v případě nekompatibility se staršími inspekčními firewally.',
          },
          {
            label: 'Ověření vyjednaného TLS protokolu, šifry a výměny klíčů u služby',
            command:
              'openssl s_client -connect {{domain}}:{{tlsPort}} -servername {{domain}} </dev/null 2>/dev/null | grep -E "Protocol|Cipher|Server Temp Key"',
            severity: 'verify',
            note: 'Po každé změně crypto-policies restartujte běžící démony (httpd, nginx, sshd, vsftpd), aby načetly nové back-endy.',
          },
        ],
      },
      el10Notes: [
        {
          title: 'Úplné odstranění modulu SHA1.pmod v AlmaLinux 10',
          el9Behavior:
            'V EL9 lze pro starší systémy dočasně povolit SHA-1 subpolitikou DEFAULT:SHA1.',
          el10Behavior:
            'EL10 soubor SHA1.pmod úplně odstraňuje (sha1_in_certs = 0), takže příkaz update-crypto-policies --set DEFAULT:SHA1 skončí chybou.',
          impact: 'breaking',
          actionHint:
            'Nahraďte všechny zbývající SHA-1 certifikáty novými s podpisem SHA-256+ ještě před migrací na EL10.',
        },
        {
          title: 'Výchozí post-kvantová kryptografie (PQ) a subpolitika DEFAULT:NO-PQ v EL10',
          el9Behavior:
            'V EL9 je PQ kryptografie volitelná (např. přes DEFAULT:PQ v novějších aktualizacích).',
          el10Behavior:
            'EL10 zapíná hybridní PQ výměnu klíčů již ve výchozím profilu DEFAULT (X25519MLKEM768 v OpenSSL, mlkem768x25519-sha256 v OpenSSH) a ML-DSA podpisy.',
          impact: 'enhancement',
          actionHint:
            'Pokud starší TLS inspekční proxy nezvládají větší PQ ClientHello pakety, přepněte na update-crypto-policies --set DEFAULT:NO-PQ.',
        },
      ],
      officialLinks: [
        {
          title: 'RHEL 9 — Using the system-wide cryptographic policies',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/security_hardening/using-the-system-wide-cryptographic-policies_security-hardening',
          source: 'RHEL 9 Docs',
        },
        {
          title: 'RHEL 10 — Using system-wide cryptographic policies',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-using_system_wide_cryptographic_policies',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'RHEL 10 — Managing system-wide cryptographic policies',
          url: 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/secure-manage_system_wide_cryptographic_policies',
          source: 'RHEL 10 Docs',
        },
        {
          title: 'Upstream — fedora-crypto-policies (GitLab)',
          url: 'https://gitlab.com/redhat-crypto/fedora-crypto-policies',
          source: 'Upstream Docs',
        },
      ],
    },
  ],
};
