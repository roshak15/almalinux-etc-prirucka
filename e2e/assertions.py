"""Domain-specific Playwright & AlmaLinux factual assertions for opaque-box E2E tests."""

from __future__ import annotations

import re
from typing import TYPE_CHECKING

from playwright.sync_api import Locator, Page

from e2e.selectors import FONT_MONO, FONT_SANS, MIN_TAP_HEIGHT_PX

if TYPE_CHECKING:
    from e2e.helpers import ConsoleAndNetworkRecorder

UNRESOLVED_TOKEN_RE = re.compile(r"\{\{[a-zA-Z0-9_-]+\}\}")
DNF5_RE = re.compile(r"\bdnf[\s-]*5\b", re.IGNORECASE)

SENTENCE_BOUNDARY_RE = re.compile(
    r"(?:"
    r"(?<!\bnapř)(?<!\btj)(?<!\btzv)(?<!\btzn)(?<!\bresp)(?<!\bvč)"
    r"(?<!\bapod)(?<!\batd)(?<!\bpozn)(?<!\bč)(?<!\be\.g)(?<!\bi\.e)\.(?=\s|$)|"
    r"\.\)(?=\s+(?:(?-i:[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])|[0-9„\"'(])|$)|"
    r"[!?;\n]"
    r")",
    re.IGNORECASE,
)

NEG_BEFORE_RE = re.compile(
    r"(?<!\w)(?:ne(?!\s*[,—–\-:])|ani|nikdy|"
    r"nepouž[íi]v(?:[aá](?:j[íi]|me|te)?|ej(?:te)?|at)|nepoužij(?:te|eme|ete|e)?|nepoužil[aoi]?|"
    r"neexistuj[eí]|nen[íi]|nem[aá](?:j[íi]|me|te)?|neobsahuj[eí]|nepodporuj[eí]|"
    r"nepřeš(?:el|la|li|lo)|nepřech[aá]z[íi]|"
    r"nedoporučuj(?:e(?:me|te)?|[íi])|nepřidávej(?:te)?|nepřidal[aoi]?|"
    r"neinstaluj(?:te)?|nenainstaloval[aoi]?|nespouštěj(?:te)?|nezapnul[aoi]?|nenastavil[aoi]?|"
    r"nezav[aá]d(?:[íi](?:me|te)?|ěj[íi])|nepřin[aá]š[íi]|neslouž[íi]|"
    r"nesm[íi](?:te|me)?|nelze|neplat[íi]|"
    r"nikoli|nikoliv|bez|žádn(?:[ýáéoěuí](?:ch|m|mi|ho|mu)?|ou)?|vyhněte\s+se|"
    r"not|no(?!\s*[,—–\-:])|never|without|don't|doesn't|didn't|cannot|can't)\b",
    re.IGNORECASE,
)

MYTH_PREFIX_RE = re.compile(
    r"^\s*(?:mýtus|omyl|chybně|nepravda|myth)\s*(?::|\bže\b)",
    re.IGNORECASE,
)

MYTH_BREAK_RE = re.compile(
    r"(?:,\s*(?:ale|avšak|nýbrž|nicméně|ovšem|naopak|pravda|realita|správně)\b|"
    r"\b(?:but|however|instead|ve\s+skutečnosti)\b|\b(?:pravda|realita|správně):)",
    re.IGNORECASE,
)

_PREP_PREFIX = (
    r"(?<!\w)(?:oproti|na\s+rozdíl\s+od|unlike|instead\s+of|rather\s+than|"
    r"(?<!hlavní\s)(?<!výchozí\s)(?<!nové\s)(?<!správné\s)místo|namísto)\s+"
)

LOCAL_PREP_TAIL_RE = re.compile(
    rf"{_PREP_PREFIX}(?P<gap>[^,;.!?():\n]*)$",
    re.IGNORECASE,
)

LOCAL_PREP_PAREN_RE = re.compile(
    rf"{_PREP_PREFIX}(?P<subject>[^,;.!?()\n]*?)\(\s*(?P<inner>[^()\n]*)$",
    re.IGNORECASE,
)

LOCAL_PREP_REL_RE = re.compile(
    rf"{_PREP_PREFIX}"
    r"(?P<subject>(?:[^,;.!?()\n]|\([^()\n]*\))*?),\s*"
    r"(?P<rel>(?:(?:v|ve|na|u|pro|do|z|ze|o|s|se|bez|od|k|ke|po|při|in|on|for|with|from|to)\s+)?"
    r"(?:kter(?:[ýáéo]|ou|ého|ému|ém|ým|ých|ými)|kteř[íi]|kde|jenž|jež|což|němž|níž|nichž|where|which)\b"
    r"[^,;.!?()\n]*)$",
    re.IGNORECASE,
)

# Finite/imperative positive verbs (kept strictly separate from infinitives such as
# `použít`/`používat` and English base imperatives like `configure`/`try`, which
# would break valid negations such as "Nelze použít DNF5." or "Do not try apt-get.").
_POSITIVE_FINITE_VERBS_PATTERN = (
    r"použ[íi]v(?:[aá](?:j[íi]|me|te)?|ej(?:te)?)|použij(?:te|eme|ete|e)?|použil[ai]?|"
    r"spoušt[íi](?:te|me)?|spouštěj(?:te)?|spusť(?:te)?|spust[íi](?:te|me)?|"
    r"přid(?:ej(?:te)?|[aá](?:v[aá](?:j[íi]|me|te)?|j[íi]|me|te)?)|přidal[ai]?|"
    r"nastav(?:te|uj(?:e(?:me|te)?|te|[íi])?|[íi](?:te|me)?)?|nastavil[ai]?|"
    r"nainstaluj(?:te|eme|ete|e|[íi])?|nainstaloval[ai]?|instaluj(?:te|eme|ete|e|[íi])?|instaloval[ai]?|"
    r"povol(?:te|uj(?:e(?:me|te)?|te|[íi])?|[íi](?:te|me)?)?|povolil[ai]?|"
    r"uprav(?:te|uj(?:e(?:me|te)?|te|[íi])?|[íi](?:te|me)?)?|"
    r"vytvoř(?:te|[íi](?:te|me)?)?|konfiguruj(?:te|eme|ete|e|[íi])?|"
    r"zvol(?:te|[íi](?:te|me)?)?|zvolil[ai]?|vyber(?:te|e(?:me|te)?|u|ou)?|"
    r"zapn(?:ěte|ete|eme|e|u|ou)|zapnul[ai]?|aktivuj(?:te|eme|ete|e|[íi])?|"
    r"stač[íi]|dej(?:te)?|dá(?:te|me|j[íi])|nap[ií]š(?:te|e(?:me|te)?|u|ou)?|vlož(?:te|[íi](?:te|me)?)?|"
    r"nasaď(?:te)?|nasad[íi](?:te|me)?|nasadil[ai]?|nasazuj(?:te|eme|ete|e|[íi])?|"
    r"zprovozn(?:ěte|ete|eme|[íi](?:te|me)?)|zprovoznil[ai]?|preferuj(?:te|eme|ete|e|[íi])?|"
    r"zav[aá]d(?:[íi](?:me|te)?|ěj[íi])|zaved(?:l[aoi]?|e(?:me|te)?)|"
    r"přin[aá]š[íi]|spravuj(?:e(?:me|te)?|[íi])|říd[íi](?:me|te)?|řeš[íi](?:me|te)?|"
    r"nahrad(?:[íi](?:me|te)?|ěj[íi])|nahraď(?:te)?|nahrazuj[eí]|slouž[íi]|vol(?:te|íme|[íi])|"
    r"lze|můž(?:e(?:me|te)?|ou)|mohou|mus[íi](?:me|te)?|musej[íi]|"
    r"doporučuj(?:e(?:me|te)?|[íi])|zkus(?:te|íme|í)?|"
    r"zad(?:ej(?:te)?|[aá](?:me|te))|otevř(?:ete|e|eme|ou)|"
    r"přeš(?:el|la|li|lo)|přech[aá]z[íi]|přejd(?:e(?:me|te)?|ou)|"
    r"zůst[aá]v[aá](?:j[íi]|me|te)?|zůstan(?:e(?:me|te)?|ou)|"
    r"využ[íi]v[aá](?:j[íi]|me|te)?|vyžaduj[eí]|"
    r"obsahuj[eí]|podporuj[eí]|dod[aá]v[aá](?:j[íi]|me|te)?|nab[íi]z[íi]|běž[íi]|"
    r"existuj[eí]|funguj[eí]|plat[íi]|"
    r"m[aá](?:j[íi]|me|te)?|je|jsou|bude|budou|"
    r"uses|used|has|have|is|are|runs|ships|switched|requires|"
    r"configures|configured|chooses|chose|tries|tried|picks|picked|"
    r"switches|deploys|deployed|prefers|preferred|enables|enabled|installs|installed|"
    r"selects|selected|adopts|adopted|includes|included|utilizes|utilized|"
    r"will\s+(?!not\b|never\b|no\b)(?!(?:simply|still|actually|really|usually|normally)\s+not\b)[a-z]+"
)

POSITIVE_VERB_RE = re.compile(
    rf"\b(?:{_POSITIVE_FINITE_VERBS_PATTERN})\b",
    re.IGNORECASE,
)

_PREP_BLOCKED_TOKEN_RE = re.compile(
    r"^(?:"
    r"toho|tomu|tím|t[eé]|that|this|them|those|these|"
    r"almalinux(?:u|em)?|alma\d*|el\d+|rhel\d*|"
    r"ale|avšak|však|nýbrž|nicméně|ovšem|naopak|proto|takže|tudíž|totiž|také|rovněž|nově|raději|radši|spíše|spíš|"
    r"also|then|therefore|thus|here|zde|tady|"
    r"použ[íi]t|použ[íi]vat|nainstalovat|instalovat|spustit|povolit|přidat|nastavit|"
    r"upravit|vytvořit|konfigurovat|zvolit|vybrat|zapnout|aktivovat|nasadit|"
    r"zprovoznit|preferovat|zadat|otevřít|využ[íi]t|využ[íi]vat|nahradit|zavést|zavádět|"
    r"byl[aoi]?|nen[íi]|nejsou|"
    rf"{_POSITIVE_FINITE_VERBS_PATTERN}|"
    r"will|use|add|run|enable|install|configure|choose|try|pick|switch|deploy|prefer|select|adopt|utilize|include"
    r")$",
    re.IGNORECASE,
)

_PREP_BLOCKED_PHRASE_RE = re.compile(
    r"\b(?:el\s*\d+|rhel\s*\d+|alma\s*\d+|almalinux)\b",
    re.IGNORECASE,
)

_PREP_FLIP_RE = re.compile(
    r"\b(?:ale|avšak|však|nýbrž|nicméně|ovšem|naopak|nově|raději|radši|spíše|spíš|but|however|instead|rather)\b",
    re.IGNORECASE,
)

_ZATIMCO_TARGET_SWITCH_RE = re.compile(
    r"(?:"
    r"\b(?:almalinux(?:u|em)?|alma(?:\s*\d+)?|el\s*\d+|rhel\s*\d+|"
    r"ale|avšak|však|naopak|nicméně|ovšem|but|however|whereas|zde|tady|here|u\s+nás)\b|"
    r"(?:,|—|–|\s+-)\s*(?:nově|tedy|proto|takže|tudíž)\b|"
    r"\ba\s+(?:my|vy|náš|naše|naši|u\s+nás|nově|nyní)\b|"
    r"\band\s+(?:we|you|our|now)\b|"
    r"\s+-\s+"
    r")",
    re.IGNORECASE,
)

_ZATIMCO_CONTRAST_OS_RE = re.compile(
    r"\b(?:fedo(?:r[a-z]*|ře)|debian[a-z]*|ubuntu|centos)\b",
    re.IGNORECASE,
)

_ZATIMCO_ALLOWED_PAREN_RE = re.compile(
    r"\(\s*(?:na\s+rozdíl\s+od|oproti|mimo|unlike|instead\s+of)\s+[^(),.!?;:\n]{1,40}\)",
    re.IGNORECASE,
)

_PAREN_CONTRAST_SWITCH_RE = re.compile(
    r"(?:"
    r"\b(?:almalinux(?:u|em)?|alma(?:\s*\d+)?|el\s*\d+|rhel\s*\d+|"
    r"ale|avšak|však|naopak|nicméně|ovšem|proto|takže|tudíž|zatímco|kdežto|zde|tady|here|"
    r"but|however|whereas)\b|"
    r"(?:,|—|–|\s+-)\s*(?:nově|tedy)\b"
    r")",
    re.IGNORECASE,
)

_REL_CONTRAST_SWITCH_RE = re.compile(
    r"(?:"
    r"\b(?:místo|namísto|u\s+nás|nyní|nově|"
    r"použij(?:te|eme|ete)?|používej(?:te)?|použív(?:áme|áte)|"
    r"zapn(?:ěte|ete|eme)|nainstaluj(?:te|eme|ete)?|instaluj(?:te|eme|ete)?|"
    r"povol(?:te|íme)?|nastav(?:te|íme)?|spusť(?:te)?|přid(?:ej(?:te)?|áme)|"
    r"zvol(?:te|íme)?|vyber(?:te|eme)?|nasaď(?:te)?|zavád(?:íme|íte)|využív(?:áme|áte)|"
    r"use|enable|install|switch)\b|"
    r"\b(?:a|and)\s+(?:my|vy|náš|naše|naši|we|you|our)\b"
    r")",
    re.IGNORECASE,
)

_ZATIMCO_CLASSIFIER = r"(?:(?:distribuce|systém(?:y|ech|u)?|linux)\s+)?"

ZATIMCO_FEDORA_RE = re.compile(
    rf"(?<!\w)(?:zatímco\s+(?:(?:ve?|na|u)\s+)?{_ZATIMCO_CLASSIFIER}fedo(?:r(?:[ayěu]|ou)|ře)|"
    rf"(?:while|whereas)\s+(?:(?:in|on)\s+)?{_ZATIMCO_CLASSIFIER}fedora)\b"
    r"(?P<gap>[^,:;—–\n]*(?:,\s*(?:(?:v|na|u|pro|do|z|o)\s+)?(?:kter(?:[ýáéo]|ou|ého|ému|ém|ým|ých|ými)|kteř[íi]|kde|jenž|jež|což|němž|níž|nichž|where|which)\b[^,:;—–\n]*)?)$",
    re.IGNORECASE,
)

ZATIMCO_DEBIAN_RE = re.compile(
    rf"(?<!\w)(?:zatímco\s+(?:(?:ve?|na|u)\s+)?{_ZATIMCO_CLASSIFIER}(?:debian(?:u|em)?|ubuntu)|"
    rf"(?:while|whereas)\s+(?:(?:in|on)\s+)?{_ZATIMCO_CLASSIFIER}(?:debian|ubuntu))\b"
    r"(?P<gap>[^,:;—–\n]*(?:,\s*(?:(?:v|na|u|pro|do|z|o)\s+)?(?:kter(?:[ýáéo]|ou|ého|ému|ém|ým|ých|ými)|kteř[íi]|kde|jenž|jež|což|němž|níž|nichž|where|which)\b[^,:;—–\n]*)?)$",
    re.IGNORECASE,
)

POLARITY_FLIP_RE = re.compile(
    r"(?:,\s*(?:ale|avšak|nýbrž|nicméně|ovšem|naopak)\b|\b(?:but|however|instead)\b)",
    re.IGNORECASE,
)

_EN_AND_BLOCKED_VERBS = (
    r"(?<!\buse)(?<!\badd)(?<!\brun)(?<!\benable)(?<!\binstall)(?<!\bconfigure)"
    r"(?<!\bchoose)(?<!\btry)(?<!\bpick)(?<!\bswitch)(?<!\bdeploy)(?<!\bprefer)"
    r"(?<!\bselect)(?<!\badopt)(?<!\butilize)(?<!\binclude)"
)

POSITIVE_CLAUSE_BREAK_RE = re.compile(
    r"(?:"
    rf"(?:,|—|–|\s+-\s+|{_EN_AND_BLOCKED_VERBS}\s+and)"
    r"\s*(?:ale|avšak|však|nýbrž|nicméně|ovšem|naopak|proto|takže|tudíž|totiž|raději|radši|spíše|spíš|nově|tedy|"
    r"use|add|run|enable|install|configure|choose|try|pick|switch|deploy|prefer|select|adopt|utilize)\b(?!\s*(?:,|or\b))|"
    r"\b(?:but|however|instead|rather|therefore|thus|proto|takže|tudíž|totiž|raději|radši|spíše|spíš|ale|avšak|však|nýbrž|nicméně|ovšem|naopak)\b|"
    r"\bmísto\s+toho\b|"
    r"\b(?:pravda|realita|správně):|"
    r"(?:—|–|\s+-\s+)|"
    r",\s*[^.!?\n]*\b(?:almalinux(?:u|em)?|alma(?:\s*\d+)?|el\s*9|el\s*10|rhel\s*\d+)\b|"
    rf"\b(?:{_POSITIVE_FINITE_VERBS_PATTERN})\b"
    r")",
    re.IGNORECASE,
)

_NEG_AFTER_CONJUNCTION_RE = re.compile(
    r"(?:\b(?:a|nebo|neboť|aniž|protože|jelikož|poněvadž|přičemž|zatímco|kdežto|"
    r"když|kde|ale|avšak|proto|takže|tudíž|"
    r"and|or|because|since|while|when|whereas|therefore|thus|rather)\b|"
    r"(?:—|–|\s+-)\s*(?:tedy|totiž|nově)\b|"
    r"\bmísto\s+toho\b)",
    re.IGNORECASE,
)

_REL_CLAUSE_NEG_TRAP_RE = re.compile(
    r",\s*(?P<rel_head>(?:(?:v|ve|na|u|pro|do|z|ze|o|s|se|bez|od|k|ke|po|při|in|on|for|with|from|to)\s+)?"
    r"(?:kter(?:[ýáéo]|ou|ého|ému|ém|ým|ých|ými)|kteř[íi]|kde|jenž|jež|což|jehož|jejíž|jejichž|němž|níž|nichž|which|who|where)\b"
    r"[^.;!?\n]*)$",
    re.IGNORECASE,
)

_SUBORDINATE_NEG_TRAP_RE = re.compile(
    r"(?<!\w)(?:když|pokud|jestliže|jestli|zatímco|kdežto|if|when|while|unless)\b[^,.;!?\n—–]*$",
    re.IGNORECASE,
)

_CZ_NEG_MODIFIER = (
    r"(?:\s+(?!(?:a|ani|ale|avšak|však|nýbrž|nicméně|ovšem|nebo|neboť|"
    r"protože|jelikož|poněvadž|přičemž|zatímco|kdežto|když|kde|proto|takže|tudíž|je|jsou)\b)"
    r"[^\s,;.!?():—–]+){0,5}"
)

_EN_NEG_MODIFIER = (
    r"(?:\s+(?!(?:and|or|but|however|instead|because|since|while|when|whereas|"
    r"therefore|thus|is|are|was|were)\b)"
    r"[^\s,;.!?():—–]+){0,4}"
)

NEG_AFTER_RE = re.compile(
    r"(?<!\w)(?:nen[íi]|nejsou|neexistuj[eí]|"
    r"nepouž[íi]v(?:[aá](?:j[íi]|me|te)?|ej(?:te)?)|nepoužij(?:te|eme|ete|e)?|"
    r"neplat[íi]|chyb[íi]|nefunguj[eí]|neběž[íi]|neslouž[íi]|nezav[aá]d[íi]|"
    rf"(?:(?:je|jsou){_CZ_NEG_MODIFIER}\s+)?"
    r"(?:nedostupn[ýáéoěíiy]?|nepodporov[aá]n[ýáéoayi]?|zak[aá]z[aá]n[ýáéoayi]?)|"
    rf"(?:(?:is|are|was|were){_EN_NEG_MODIFIER}\s+)?not\s+(?:used|present|shipped|included|available|supported|installed|enabled|recommended)|"
    r"(?:will|can|cannot|should|must|may|might)\s+not\s+(?:be\s+)?(?:used|present|shipped|included|available|supported|installed|enabled|recommended)|"
    r"(?:does|do|did)\s+not\s+exist|"
    rf"(?:is|are|was|were){_EN_NEG_MODIFIER}\s+absent)\b",
    re.IGNORECASE,
)

_CLI_ARG = (
    r"(?:\"[^\"\n]*\"|'[^'\n]*'|"
    r"[^\s\"';&|]+(?:(?:\"[^\"\n]*\"|'[^'\n]*')[^\s\"';&|]*)*)"
)
_GPASSWD_PREFIX_OPT = (
    rf"(?:\s+-(?:R|Q)(?:\s+{_CLI_ARG}|{_CLI_ARG})|"
    rf"\s+--(?:root|prefix)(?:={_CLI_ARG}|\s+{_CLI_ARG}))"
)
_ADDUSER_SHORT_VAL_OPTS = r"u|g|G|c|d|s|f|e|k|K|m|o|p|R|b|Z|P"
_ADDUSER_LONG_VAL_OPTS = (
    r"home|shell|uid|gid|gecos|comment|skel|expiredate|inactive|ingroup|"
    r"firstuid|lastuid|firstgid|lastgid|conf|root|prefix|base-dir|selinux-user"
)
_SUDO_SAFE_TARGET = (
    r"(?![ \t]+(?:wheel|admins?|root|staff|ops|users|sysadmins?|devops|"
    r"[\"'`„“][^\"'`”“\s]+[\"'`”“]|%\S+))"
)

DEBIAN_LEAK_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("/etc/apache2", re.compile(r"/etc/apache2\b", re.IGNORECASE)),
    ("sites-available", re.compile(r"\bsites-available\b", re.IGNORECASE)),
    ("sites-enabled", re.compile(r"\bsites-enabled\b", re.IGNORECASE)),
    ("a2ensite", re.compile(r"\ba2ensite\b", re.IGNORECASE)),
    ("a2enmod", re.compile(r"\ba2enmod\b", re.IGNORECASE)),
    ("www-data", re.compile(r"\bwww-data\b", re.IGNORECASE)),
    ("ufw", re.compile(r"\bufw\b", re.IGNORECASE)),
    ("apparmor", re.compile(r"\bapparmor(?:[_-]\w+)?\b", re.IGNORECASE)),
    ("aa-status", re.compile(r"\baa-status\b", re.IGNORECASE)),
    ("update-ca-certificates", re.compile(r"\bupdate-ca-certificates\b", re.IGNORECASE)),
    (
        "/usr/local/share/ca-certificates",
        re.compile(r"/usr/local/share/ca-certificates\b", re.IGNORECASE),
    ),
    ("netplan", re.compile(r"\bnetplan\b", re.IGNORECASE)),
    (
        "/etc/network/interfaces",
        re.compile(r"/etc/network/interfaces(?:\.d)?\b", re.IGNORECASE),
    ),
    ("/etc/apt", re.compile(r"/etc/apt\b", re.IGNORECASE)),
    ("apt-get", re.compile(r"\bapt-get\b", re.IGNORECASE)),
    (
        "apt <subcommand>",
        re.compile(
            r"\bapt"
            rf"(?:\s+(?:"
            rf"-[otca]\s+(?!-){_CLI_ARG}|"
            rf"--(?:option|target-release|config-file|architecture)\s+(?!-){_CLI_ARG}|"
            rf"-{{1,2}}[a-zA-Z0-9][a-zA-Z0-9-]*(?:={_CLI_ARG})?"
            rf"))*"
            r"\s+(?:install|reinstall|update|upgrade|full-upgrade|dist-upgrade|remove|purge|autoremove|autopurge|edit-sources|satisfy|policy|depends|rdepends)\b",
            re.IGNORECASE,
        ),
    ),
    ("apt-cache", re.compile(r"\bapt-cache\b", re.IGNORECASE)),
    ("update-initramfs", re.compile(r"\bupdate-initramfs\b", re.IGNORECASE)),
    ("/etc/mdadm/mdadm.conf", re.compile(r"/etc/mdadm/mdadm\.conf\b", re.IGNORECASE)),
    (
        "sudo group",
        re.compile(
            r"\b(?:groups?|skupin(?:a|y|ě|e|u|o|ou|ám|ách|ami)?)[ \t]+[\"'`„“”‚‘’«»‹›()\[\]]{0,3}\bsudo\b[\"'`„“”‚‘’«»‹›()\[\]]{0,3}|"
            r"[\"'`„“”‚‘’«»‹›()\[\]]{1,3}\bsudo\b[\"'`„“”‚‘’«»‹›()\[\]]{1,3}[ \t]+(?:groups?|skupin(?:a|y|ě|e|u|o|ou|ám|ách|ami)?)\b|"
            rf"\bsudo\b[ \t]+(?:groups?|skupin(?:a|y|ě|e|u|o|ou|ám|ách|ami)?)\b{_SUDO_SAFE_TARGET}",
            re.IGNORECASE,
        ),
    ),
    (
        "usermod -G sudo",
        re.compile(
            r"\b(?:usermod|useradd|adduser)(?=\s)[^\n;&|]*?\s(?:-[a-zA-Z]*G\s*|--(?:groups|gid|ingroup)(?:=|\s+))[\"'`]?(?:[a-zA-Z0-9_.-]+,)*sudo(?![a-zA-Z0-9_.-])",
            re.IGNORECASE,
        ),
    ),
    (
        "gpasswd ... sudo",
        re.compile(
            rf"\bgpasswd(?=\s)[^\n;&|]*?\s(?:-[a-zA-Z]*[aMAd]\s*[^\s;&|]+|--(?:add|members|administrators|delete)(?:=|\s+)[^\s;&|]+){_GPASSWD_PREFIX_OPT}*\s+[\"'`]?sudo(?![a-zA-Z0-9_.-])|"
            rf"\bgpasswd(?=\s){_GPASSWD_PREFIX_OPT}*\s+[\"'`]?sudo(?![a-zA-Z0-9_.-])[\"'`]?{_GPASSWD_PREFIX_OPT}*\s+(?:-[a-zA-Z]*[aMAd]|--(?:add|members|administrators|delete))\b",
            re.IGNORECASE,
        ),
    ),
    (
        "adduser ... sudo",
        re.compile(
            rf"\badduser\s+(?:(?:"
            rf"-(?:{_ADDUSER_SHORT_VAL_OPTS})\s+(?!-){_CLI_ARG}|"
            rf"--(?:{_ADDUSER_LONG_VAL_OPTS})\s+(?!-){_CLI_ARG}|"
            rf"(?!-(?:{_ADDUSER_SHORT_VAL_OPTS})\s|--(?:{_ADDUSER_LONG_VAL_OPTS})\s)"
            rf"-{{1,2}}[a-zA-Z0-9][a-zA-Z0-9-]*(?:={_CLI_ARG}|\s+(?:\"[^\"\n]*\"|'[^'\n]*'|/[^\s;&|]*|\d+))?"
            rf")\s+)*[a-zA-Z0-9_.-]+\s+[\"'`]?sudo(?![a-zA-Z0-9_.-])",
            re.IGNORECASE,
        ),
    ),
    ("%sudo", re.compile(r"(?<!\w)%sudo\b", re.IGNORECASE)),
)

BAD_DOC_URL_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "Broken AlmaLinux Nginx wiki URL (NginxSeriesA04.html instead of NginxSeriesA04P1.html)",
        re.compile(r"NginxSeriesA04\.html\b", re.IGNORECASE),
    ),
    (
        "Broken Certbot query-string or subpath URL (certbot.eff.org/instructions?...)",
        re.compile(
            r"certbot\.eff\.org/instructions(?:/?\?[^\s\"'<>#]+|/[^\s\"'<>?#.,;:)\]][^\s\"'<>#]*)",
            re.IGNORECASE,
        ),
    ),
)


def _ctx_prefix(context: str) -> str:
    return f"[{context}] " if context else ""


def _snippet(text: str, start: int, end: int, radius: int = 45) -> str:
    lo = max(0, start - radius)
    hi = min(len(text), end + radius)
    return text[lo:hi].replace("\n", " ").strip()


_FILLER_ADVERBS = frozenset({
    "se", "si", "zde", "tady", "tu", "tam", "nově", "nyní", "dnes",
    "už", "již", "stále", "vždy", "výhradně", "raději", "radši",
    "spíše", "spíš", "také", "rovněž", "tedy", "však", "proto",
    "here", "now", "always", "only", "simply", "actually", "still", "also",
    "to", "toto", "tohle", "ten", "ta", "tento", "tato",
})

_PREPOSITIONS = frozenset({
    "v", "ve", "na", "u", "pro", "do", "k", "ke", "s", "se", "z", "ze",
    "o", "po", "při", "za", "před", "nad", "pod", "mezi", "bez",
    "in", "on", "at", "for", "to", "from", "with", "under", "within",
})

_LOCATIVE_NO_OBJECT_WORDS = frozenset({
    "almalinux", "almalinuxu", "almalinuxem", "alma", "rhel", "centos",
    "fedora", "fedory", "fedoře", "debian", "debianu", "ubuntu",
    "linux", "linuxu", "systém", "systému", "verze", "verzi", "verzích",
    "server", "serveru", "konfigurace", "konfiguraci", "instalace", "instalaci",
    "produkce", "produkci", "provoz", "provozu", "praxe", "praxi",
    "případ", "případě", "nás", "novém", "nové", "novou", "výchozím", "výchozí",
    "čisté", "plné", "základní", "této", "tomto", "aktuální", "aktuálním",
    "9", "10", "el9", "el10", "rhel9", "rhel10",
})

_DISTRO_NUMERAL_RE = re.compile(r"(?:el|rhel|alma)?\d+", re.IGNORECASE)
_PAIRED_DASH_SPAN_RE = re.compile(r"(?:—|–)([^—–\n]{1,80})(?:—|–)")


def _strip_closed_parens(text: str) -> str:
    """Replace balanced closed `(...)` spans with a space while keeping unclosed `(`."""
    out: list[str] = []
    open_positions: list[int] = []
    for ch in text:
        if ch == "(":
            open_positions.append(len(out))
            out.append(ch)
        elif ch == ")" and open_positions:
            start = open_positions.pop()
            del out[start:]
            out.append(" ")
        else:
            out.append(ch)
    return "".join(out)


def _prep_tokens_valid(
    raw_text: str,
    max_words: int,
    *,
    min_words: int = 0,
) -> bool:
    if _PREP_BLOCKED_PHRASE_RE.search(raw_text) is not None:
        return False
    tokens = [
        tok
        for tok in (t.strip("`\"'“”„‚‘’«»‹›[]()") for t in raw_text.split())
        if tok
    ]
    if len(tokens) < min_words or len(tokens) > max_words:
        return False
    return not any(_PREP_BLOCKED_TOKEN_RE.match(tok) for tok in tokens)


def _last_subclause(text: str, *, split_paren: bool = False) -> str:
    cleaned = _strip_closed_parens(text)
    sub = re.split(r"(?:,|—|–|\s+-\s+)", cleaned)[-1]
    if split_paren:
        open_idx = sub.rfind("(")
        if open_idx != -1:
            sub = sub[open_idx + 1 :]
    return sub


def _has_contrasted_object(obj_zone: str) -> bool:
    tokens = [
        t.strip("`\"'“”„‚‘’«»‹›[]().,:;!?").lower()
        for t in obj_zone.split()
    ]
    tokens = [t for t in tokens if t]
    while tokens and tokens[0] in _FILLER_ADVERBS:
        tokens.pop(0)
    if not tokens:
        return False
    if tokens[0] in _PREPOSITIONS:
        rest = tokens[1:]
        while rest and (
            rest[0] in _LOCATIVE_NO_OBJECT_WORDS or _DISTRO_NUMERAL_RE.fullmatch(rest[0])
        ):
            rest.pop(0)
        while rest and rest[0] in _FILLER_ADVERBS:
            rest.pop(0)
        return bool(rest)
    non_distro = [
        t
        for t in tokens
        if t not in _LOCATIVE_NO_OBJECT_WORDS and not _DISTRO_NUMERAL_RE.fullmatch(t)
    ]
    return bool(non_distro)


def _prep_before_allows_contrast(before_prep: str) -> bool:
    sub = _last_subclause(before_prep, split_paren=False)
    verbs = list(POSITIVE_VERB_RE.finditer(sub))
    if not verbs:
        return _PREP_FLIP_RE.search(sub) is None
    last_verb = verbs[-1]
    between_verb_and_prep = sub[last_verb.end() :]
    obj_zone = between_verb_and_prep.split("(", 1)[0]
    if "(" not in between_verb_and_prep and _PREP_FLIP_RE.search(obj_zone) is not None:
        return False
    return _has_contrasted_object(obj_zone)


def _rel_clause_is_trapped(prefix_to_neg: str) -> bool:
    rel_match = _REL_CLAUSE_NEG_TRAP_RE.search(prefix_to_neg)
    if rel_match is None:
        return False
    rel_head = rel_match.group("rel_head")
    if "," not in rel_head:
        return True
    # Allow internal enumeration commas (`v RHEL, CentOS`) only when no finite verb
    # already closed the relative clause before the comma.
    parts = rel_head.split(",")
    for part in parts[:-1]:
        if POSITIVE_VERB_RE.search(part) is not None:
            return False
    return True


def _rel_body_valid(rel: str) -> bool:
    if (
        _PAREN_CONTRAST_SWITCH_RE.search(rel) is not None
        or _REL_CONTRAST_SWITCH_RE.search(rel) is not None
    ):
        return False
    verbs = list(POSITIVE_VERB_RE.finditer(rel))
    if len(verbs) >= 2:
        for prev, curr in zip(verbs, verbs[1:]):
            bridge = rel[prev.end() : curr.start()]
            if not re.fullmatch(r"\s*(?:a|and|nebo|or)\s*", bridge, re.IGNORECASE):
                return False
    return True


def _zatimco_gap_valid(gap: str) -> bool:
    cleaned = _ZATIMCO_ALLOWED_PAREN_RE.sub(" ", gap)
    if _ZATIMCO_TARGET_SWITCH_RE.search(cleaned) is not None:
        return False
    for conj_match in re.finditer(r"\b(?:a|and)\b", cleaned, re.IGNORECASE):
        tail = cleaned[conj_match.end() :]
        if _ZATIMCO_CONTRAST_OS_RE.search(tail) is None:
            if POSITIVE_VERB_RE.search(tail) is not None:
                return False
    return True


def _strip_neutral_paired_dashes(text: str) -> str:
    def _repl(match: re.Match[str]) -> str:
        inner = match.group(1)
        if (
            POSITIVE_VERB_RE.search(inner) is None
            and POLARITY_FLIP_RE.search(inner) is None
        ):
            return " "
        return match.group(0)

    return _PAIRED_DASH_SPAN_RE.sub(_repl, text)


def _is_negated_in_clause(
    text: str,
    start: int,
    end: int,
    *,
    allow_zatimco_debian: bool = False,
) -> bool:
    """Evaluate clause-local negation around a match, rejecting polarity flips."""
    before_raw = text[max(0, start - 350) : start]
    before_boundaries = list(SENTENCE_BOUNDARY_RE.finditer(before_raw))
    before_clause = (
        before_raw[before_boundaries[-1].end() :] if before_boundaries else before_raw
    )

    after_raw = text[end : min(len(text), end + 150)]
    after_boundary = SENTENCE_BOUNDARY_RE.search(after_raw)
    after_clause = after_raw[: after_boundary.start()] if after_boundary else after_raw

    myth_match = MYTH_PREFIX_RE.match(before_clause)
    if myth_match is not None:
        between_myth = before_clause[myth_match.end() :]
        myth_break = MYTH_BREAK_RE.search(between_myth)
        if myth_break is None:
            return True
        before_clause = between_myth[myth_break.end() :]

    zatimco_match = ZATIMCO_FEDORA_RE.search(before_clause)
    if zatimco_match is None and allow_zatimco_debian:
        zatimco_match = ZATIMCO_DEBIAN_RE.search(before_clause)
    if zatimco_match is not None:
        if _zatimco_gap_valid(zatimco_match.group("gap")):
            return True

    prep_match = LOCAL_PREP_TAIL_RE.search(before_clause)
    if prep_match is not None:
        gap = prep_match.group("gap")
        if _prep_tokens_valid(gap, max_words=2) and _prep_before_allows_contrast(
            before_clause[: prep_match.start()]
        ):
            return True

    paren_match = LOCAL_PREP_PAREN_RE.search(before_clause)
    if paren_match is not None:
        subj = paren_match.group("subject")
        inner = paren_match.group("inner")
        if (
            _prep_tokens_valid(subj, max_words=3, min_words=1)
            and _prep_before_allows_contrast(before_clause[: paren_match.start()])
            and _PAREN_CONTRAST_SWITCH_RE.search(inner) is None
        ):
            return True

    rel_match = LOCAL_PREP_REL_RE.search(before_clause)
    if rel_match is not None:
        subj = rel_match.group("subject")
        rel = rel_match.group("rel")
        if (
            _prep_tokens_valid(subj, max_words=3, min_words=1)
            and _prep_before_allows_contrast(before_clause[: rel_match.start()])
            and _rel_body_valid(rel)
        ):
            return True

    before_clause_clean = _strip_closed_parens(before_clause)
    neg_matches = list(NEG_BEFORE_RE.finditer(before_clause_clean))
    if neg_matches:
        last_neg = neg_matches[-1]
        prefix_to_neg = before_clause_clean[: last_neg.start()]
        between = before_clause_clean[last_neg.end() :]
        trapped_in_rel = bool("," in between and _rel_clause_is_trapped(prefix_to_neg))
        trapped_in_sub = bool(
            "," in between and _SUBORDINATE_NEG_TRAP_RE.search(prefix_to_neg) is not None
        )
        bez_colon_leak = bool(
            last_neg.group(0).lower() in ("bez", "without") and ":" in between
        )
        between_check = _strip_neutral_paired_dashes(between)
        if (
            not trapped_in_rel
            and not trapped_in_sub
            and not bez_colon_leak
            and POSITIVE_CLAUSE_BREAK_RE.search(between_check) is None
        ):
            return True

    after_neg = NEG_AFTER_RE.search(after_clause)
    if after_neg is not None:
        between_after = after_clause[: after_neg.start()]
        before_sub = _last_subclause(before_clause)
        post_neg = after_clause[after_neg.end() :]
        has_post_flip = False
        post_break = re.search(
            r"(?:,\s*(?:ale|avšak|však|nýbrž|nicméně|ovšem|naopak)\b|(?:—|–|\s+-\s+))",
            post_neg,
            re.IGNORECASE,
        )
        if post_break is not None:
            flip_tail = post_neg[post_break.start() :]
            if (
                _ZATIMCO_CONTRAST_OS_RE.search(flip_tail) is None
                and re.search(r"\b(?:místo|namísto|instead)\b", flip_tail, re.IGNORECASE)
                is None
                and (
                    re.search(
                        r"\b(?:almalinux(?:u|em)?|alma(?:\s*\d+)?|el\s*\d+|rhel\s*\d+)\b",
                        flip_tail,
                        re.IGNORECASE,
                    )
                    is not None
                    or (
                        re.search(
                            r"\b(?:ale|avšak|však|nicméně|ovšem|naopak|but|however)\b",
                            flip_tail,
                            re.IGNORECASE,
                        )
                        is not None
                        and (
                            POSITIVE_VERB_RE.search(flip_tail) is not None
                            or re.search(r"\b(?:ano|yes)\b", flip_tail, re.IGNORECASE)
                            is not None
                        )
                    )
                )
            ):
                has_post_flip = True

        if (
            "," not in between_after
            and "—" not in between_after
            and "–" not in between_after
            and re.search(r"\s+-\s+", between_after) is None
            and not has_post_flip
            and POSITIVE_VERB_RE.search(before_sub) is None
            and POLARITY_FLIP_RE.search(between_after) is None
            and POSITIVE_VERB_RE.search(between_after) is None
            and _NEG_AFTER_CONJUNCTION_RE.search(between_after) is None
        ):
            return True

    return False


def assert_no_runtime_errors(
    recorder: ConsoleAndNetworkRecorder,
    context: str = "",
) -> None:
    """Assert zero pageerrors, console.errors, request failures, or HTTP >= 400 responses."""
    if recorder.has_errors():
        raise AssertionError(
            f"{_ctx_prefix(context)}Runtime console/network errors detected:\n"
            f"{recorder.format_summary()}"
        )


def assert_no_horizontal_overflow(page: Page, label: str = "") -> None:
    """Verify no root scroll overflow AND no clipped visual child overflow outside scrollboxes."""
    result = page.evaluate(
        """async () => {
            const nav = document.querySelector('nav[data-testid="sidebar-nav"]');
            if (nav && typeof nav.getAnimations === 'function') {
                const anims = nav.getAnimations();
                if (anims.length > 0) {
                    await Promise.race([
                        Promise.allSettled(anims.map((a) => a.finished)),
                        new Promise((resolve) => setTimeout(resolve, 300)),
                    ]);
                }
            }

            const innerWidth = window.innerWidth;
            const docScrollWidth = document.documentElement.scrollWidth;
            const bodyScrollWidth = document.body ? document.body.scrollWidth : 0;
            const offenders = [];

            for (const el of document.querySelectorAll('*')) {
                const tag = el.tagName;
                if (
                    tag === 'HTML' ||
                    tag === 'BODY' ||
                    tag === 'SCRIPT' ||
                    tag === 'STYLE' ||
                    tag === 'NOSCRIPT'
                ) {
                    continue;
                }
                if (el.closest('.sr-only, .skip-link') || el.closest('dialog:not([open])')) {
                    continue;
                }
                const st = getComputedStyle(el);
                if (typeof el.checkVisibility === 'function') {
                    if (!el.checkVisibility({ checkVisibilityCSS: true })) continue;
                } else {
                    if (st.display === 'none' || st.visibility === 'hidden') continue;
                }

                const closedDrawer = el.closest('nav[data-testid="sidebar-nav"]');
                if (closedDrawer) {
                    const navSt = closedDrawer === el ? st : getComputedStyle(closedDrawer);
                    if (navSt.position === 'fixed' && !closedDrawer.classList.contains('is-open')) {
                        continue;
                    }
                }

                const rect = el.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) continue;

                let insideScrollbox = false;
                let anc = el.parentElement;
                while (anc && anc !== document.body && anc !== document.documentElement) {
                    const ox = getComputedStyle(anc).overflowX;
                    if (ox === 'auto' || ox === 'scroll') {
                        insideScrollbox = true;
                        break;
                    }
                    anc = anc.parentElement;
                }
                if (insideScrollbox) continue;

                if (rect.right > innerWidth + 1.0 || rect.left < -1.0) {
                    offenders.push({
                        tag: tag.toLowerCase(),
                        id: el.id || '',
                        testid: el.getAttribute('data-testid') || '',
                        className: typeof el.className === 'string' ? el.className : '',
                        left: Number(rect.left.toFixed(2)),
                        right: Number(rect.right.toFixed(2)),
                        width: Number(rect.width.toFixed(2)),
                        text: (el.innerText || '').trim().slice(0, 50),
                    });
                    if (offenders.length >= 10) break;
                }
            }

            return { innerWidth, docScrollWidth, bodyScrollWidth, offenders };
        }"""
    )

    inner_w = result["innerWidth"]
    doc_w = result["docScrollWidth"]
    body_w = result["bodyScrollWidth"]
    offenders = result["offenders"]
    prefix = _ctx_prefix(label)

    errors: list[str] = []
    if doc_w > inner_w:
        errors.append(
            f"document.documentElement.scrollWidth ({doc_w}) > window.innerWidth ({inner_w})"
        )
    if body_w > inner_w:
        errors.append(
            f"document.body.scrollWidth ({body_w}) > window.innerWidth ({inner_w})"
        )
    if offenders:
        details_list: list[str] = []
        for o in offenders:
            bounds: list[str] = []
            if o["left"] < -1.0:
                bounds.append(f"left={o['left']}px < 0px")
            if o["right"] > inner_w + 1.0:
                bounds.append(f"right={o['right']}px > {inner_w}px")
            bounds_str = ", ".join(bounds) or f"left={o['left']}px right={o['right']}px"
            details_list.append(
                f"<{o['tag']} testid={o['testid']!r} class={o['className']!r} "
                f"{bounds_str} text={o['text']!r}>"
            )
        details = "; ".join(details_list)
        errors.append(f"Clipped/overflowing visible elements: {details}")

    if errors:
        raise AssertionError(f"{prefix}Horizontal overflow detected: " + " | ".join(errors))


def _primary_font_family(font_family_css: str) -> str:
    return font_family_css.split(",", 1)[0].strip().strip("'\"").lower()


def assert_loaded_fonts(page: Page, context: str = "") -> None:
    """Verify bundled IBM Plex Sans & IBM Plex Mono fonts are primary and loaded with zero errors."""
    state = page.evaluate(
        """async ([fontSans, fontMono]) => {
            await document.fonts.ready;
            const faces = Array.from(document.fonts).map((f) => ({
                family: f.family.replace(/^['"]|['"]$/g, ''),
                weight: f.weight,
                status: f.status,
            }));
            const errorFaces = faces.filter((f) => f.status === 'error');
            const loadedFamilies = [...new Set(
                faces.filter((f) => f.status === 'loaded').map((f) => f.family)
            )];
            const bodyFontFamily = getComputedStyle(document.body).fontFamily || '';

            const monoSelector = 'code, pre, [data-testid="ops-command-code"], .config-line-text, .config-line-btn';
            const monoSamples = [];
            for (const el of document.querySelectorAll(monoSelector)) {
                if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkVisibilityCSS: true })) {
                    continue;
                }
                const st = getComputedStyle(el);
                if (st.display === 'none' || st.visibility === 'hidden') continue;
                monoSamples.push({
                    tag: el.tagName.toLowerCase(),
                    fontFamily: st.fontFamily || '',
                });
                if (monoSamples.length >= 5) break;
            }

            return {
                errorFaces,
                loadedFamilies,
                checkSansCzech: document.fonts.check(`16px '${fontSans}'`, 'Příliš žluťoučký kůň'),
                checkMonoAscii: document.fonts.check(`14px '${fontMono}'`, '/etc/httpd/conf/httpd.conf'),
                bodyFontFamily,
                monoSamples,
            };
        }""",
        [FONT_SANS, FONT_MONO],
    )

    prefix = _ctx_prefix(context)
    if state["errorFaces"]:
        raise AssertionError(
            f"{prefix}Font faces failed to load: {state['errorFaces']!r}"
        )
    if FONT_SANS not in state["loadedFamilies"]:
        raise AssertionError(
            f"{prefix}Expected {FONT_SANS!r} in loaded font families, got {state['loadedFamilies']!r}"
        )
    if FONT_MONO not in state["loadedFamilies"]:
        raise AssertionError(
            f"{prefix}Expected {FONT_MONO!r} in loaded font families, got {state['loadedFamilies']!r}"
        )
    if not state["checkSansCzech"]:
        raise AssertionError(
            f"{prefix}document.fonts.check failed for Czech glyphs with {FONT_SANS!r}"
        )
    if not state["checkMonoAscii"]:
        raise AssertionError(
            f"{prefix}document.fonts.check failed for ASCII config text with {FONT_MONO!r}"
        )
    if _primary_font_family(state["bodyFontFamily"]) != FONT_SANS.lower():
        raise AssertionError(
            f"{prefix}Expected primary font {FONT_SANS!r} on body computed fontFamily, got {state['bodyFontFamily']!r}"
        )
    for sample in state["monoSamples"]:
        if _primary_font_family(sample["fontFamily"]) != FONT_MONO.lower():
            raise AssertionError(
                f"{prefix}Expected primary font {FONT_MONO!r} on <{sample['tag']}>, got {sample['fontFamily']!r}"
            )


def assert_min_tap_height(
    locator: Locator,
    min_px: float = float(MIN_TAP_HEIGHT_PX),
    context: str = "",
) -> None:
    """Assert matched locator has >= 1 visible element and all visible ones meet `min_px` height."""
    prefix = _ctx_prefix(context)
    count = locator.count()
    if count == 0:
        raise AssertionError(f"{prefix}No elements matched locator for tap-height check")

    checked = 0
    failures: list[str] = []
    for idx in range(count):
        item = locator.nth(idx)
        if not item.is_visible():
            continue
        checked += 1
        box = item.bounding_box()
        if box is None:
            failures.append(f"index {idx}: bounding_box() returned None")
            continue
        if box["height"] < min_px - 0.5:
            text_preview = item.inner_text().strip().replace("\n", " ")[:40]
            failures.append(
                f"index {idx} ({text_preview!r}): height {box['height']:.2f}px < {min_px:.1f}px"
            )

    if checked == 0:
        raise AssertionError(
            f"{prefix}Matched {count} elements for tap-height check, but 0 were visible"
        )
    if failures:
        raise AssertionError(
            f"{prefix}Tap height violation(s) (< {min_px:.1f}px): " + "; ".join(failures)
        )


def assert_no_unresolved_tokens(text: str, context: str = "") -> None:
    """Fail if any unresolved `{{varKey}}` template placeholder remains in rendered text."""
    matches = UNRESOLVED_TOKEN_RE.findall(text)
    if matches:
        unique = sorted(set(matches))
        first = UNRESOLVED_TOKEN_RE.search(text)
        excerpt = _snippet(text, first.start(), first.end()) if first else ""
        raise AssertionError(
            f"{_ctx_prefix(context)}Unresolved template token(s) found: {unique!r} "
            f"(excerpt: {excerpt!r})"
        )


def assert_no_debian_leaks(
    text: str,
    context: str = "",
    *,
    strict: bool = False,
) -> None:
    """Fail on Debian/Ubuntu paths, tools, or `sudo` group conventions.

    When `strict=True` (use for `/etc` config files, file paths, and CLI commands),
    ANY match fails unconditionally. When `strict=False` (explanatory prose),
    explicit clause-local warnings/comparisons (`nikoli ...`, `bez ...`) are allowed
    while positive leaks and polarity-flipped statements fail.
    """
    violations: list[str] = []
    for label, pattern in DEBIAN_LEAK_PATTERNS:
        for match in pattern.finditer(text):
            if not strict and _is_negated_in_clause(
                text,
                match.start(),
                match.end(),
                allow_zatimco_debian=True,
            ):
                continue
            violations.append(
                f"{label} ({match.group(0)!r}) in {_snippet(text, match.start(), match.end())!r}"
            )

    if violations:
        raise AssertionError(
            f"{_ctx_prefix(context)}Debian/Ubuntu convention leak(s) detected: "
            + "; ".join(violations)
        )


def assert_no_dnf5_myth(text: str, context: str = "") -> None:
    """Fail on claims that AlmaLinux 9/10 uses DNF5 while permitting explicit negations."""
    violations: list[str] = []
    for match in DNF5_RE.finditer(text):
        if _is_negated_in_clause(text, match.start(), match.end()):
            continue
        violations.append(
            f"{match.group(0)!r} in {_snippet(text, match.start(), match.end())!r}"
        )

    if violations:
        raise AssertionError(
            f"{_ctx_prefix(context)}Unsupported EL10 DNF5 claim detected (AlmaLinux 10 ships DNF 4): "
            + "; ".join(violations)
        )


def assert_no_bad_doc_urls(text: str, context: str = "") -> None:
    """Fail on known 404 documentation URLs in visible text or `href` attributes."""
    violations: list[str] = []
    for reason, pattern in BAD_DOC_URL_PATTERNS:
        for match in pattern.finditer(text):
            violations.append(f"{reason}: {match.group(0)!r}")

    if violations:
        raise AssertionError(
            f"{_ctx_prefix(context)}Broken documentation URL(s) detected: "
            + "; ".join(violations)
        )
