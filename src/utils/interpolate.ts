import type { ConfigLine, LabVariable } from '../types/content';

const TEMPLATE_TOKEN_REGEX = /\{\{([a-zA-Z0-9_-]+)\}\}/g;
const IPV4_REGEX =
  /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const HEXTET_REGEX = /^[0-9a-fA-F]{1,4}$/;
const IPV6_CHARS_REGEX = /^[0-9a-fA-F:.]+$/;
const PORT_REGEX = /^[1-9]\d{0,4}$/;
const PREFIX_INT_REGEX = /^(?:0|[1-9]\d*)$/;
const DOMAIN_LABEL_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const IDENTIFIER_REGEX = /^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/;

export function interpolateTemplate(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(TEMPLATE_TOKEN_REGEX, (match, key: string) => {
    const value = Object.hasOwn(values, key) ? values[key] : undefined;
    return value !== undefined ? value : match;
  });
}

export function extractTemplateTokens(template: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];

  for (const match of template.matchAll(TEMPLATE_TOKEN_REGEX)) {
    const key = match[1];
    if (key && !seen.has(key)) {
      seen.add(key);
      tokens.push(key);
    }
  }

  return tokens;
}

export function buildPlainConfigText(
  lines: ConfigLine[],
  values: Record<string, string>,
): string {
  return lines
    .map((line) => interpolateTemplate(line.code, values))
    .join('\n');
}

export function normalizeCzech(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isValidIpv4(ip: string): boolean {
  return IPV4_REGEX.test(ip);
}

function isValidIpv6(ip: string): boolean {
  if (!ip || !IPV6_CHARS_REGEX.test(ip)) {
    return false;
  }

  const doubleColonParts = ip.split('::');
  if (doubleColonParts.length > 2) {
    return false;
  }

  if (doubleColonParts.length === 2) {
    const left = doubleColonParts[0] ?? '';
    const right = doubleColonParts[1] ?? '';
    const leftGroups = left === '' ? [] : left.split(':');
    const rightGroups = right === '' ? [] : right.split(':');

    let rightHextetCount = rightGroups.length;
    const lastRight = rightGroups[rightGroups.length - 1];
    if (lastRight !== undefined && lastRight.includes('.')) {
      rightGroups.pop();
      if (!isValidIpv4(lastRight)) {
        return false;
      }
      rightHextetCount = rightGroups.length + 2;
    }

    if (
      !leftGroups.every((group) => HEXTET_REGEX.test(group)) ||
      !rightGroups.every((group) => HEXTET_REGEX.test(group))
    ) {
      return false;
    }

    return leftGroups.length + rightHextetCount < 8;
  }

  const groups = ip.split(':');
  const lastGroup = groups[groups.length - 1];
  if (lastGroup !== undefined && lastGroup.includes('.')) {
    groups.pop();
    if (!isValidIpv4(lastGroup)) {
      return false;
    }
    return (
      groups.length === 6 && groups.every((group) => HEXTET_REGEX.test(group))
    );
  }

  return (
    groups.length === 8 && groups.every((group) => HEXTET_REGEX.test(group))
  );
}

function validateByKind(
  kind: LabVariable['kind'],
  value: string,
): string | null {
  switch (kind) {
    case 'port': {
      if (!PORT_REGEX.test(value)) {
        return 'Port musí být celé číslo v rozsahu 1–65535.';
      }
      const port = Number(value);
      if (port < 1 || port > 65535) {
        return 'Port musí být celé číslo v rozsahu 1–65535.';
      }
      return null;
    }

    case 'ip': {
      if (!isValidIpv4(value) && !isValidIpv6(value)) {
        return 'Zadejte platnou IPv4 nebo IPv6 adresu (např. 192.168.10.20 nebo 2001:db8::1).';
      }
      return null;
    }

    case 'cidr': {
      const parts = value.split('/');
      if (parts.length !== 2) {
        return 'Zadejte platný CIDR zápis s prefixem, např. 192.168.10.0/24.';
      }
      const addr = parts[0] ?? '';
      const prefixStr = parts[1] ?? '';
      if (!PREFIX_INT_REGEX.test(prefixStr)) {
        return 'Prefix masky musí být nezáporné celé číslo.';
      }
      const prefix = Number(prefixStr);
      if (isValidIpv4(addr)) {
        return prefix >= 0 && prefix <= 32
          ? null
          : 'Prefix IPv4 CIDR musí být v rozsahu /0 až /32.';
      }
      if (isValidIpv6(addr)) {
        return prefix >= 0 && prefix <= 128
          ? null
          : 'Prefix IPv6 CIDR musí být v rozsahu /0 až /128.';
      }
      return 'Neplatná síťová adresa v CIDR zápisu.';
    }

    case 'domain': {
      if (
        value.length > 253 ||
        /\s/.test(value) ||
        value.includes('/') ||
        value.includes(':') ||
        value.startsWith('.') ||
        value.endsWith('.') ||
        value.includes('..')
      ) {
        return 'Zadejte platný název hostitele nebo FQDN (např. app.example.cz).';
      }
      const labels = value.split('.');
      if (!labels.every((label) => DOMAIN_LABEL_REGEX.test(label))) {
        return 'Každá část domény smí obsahovat jen písmena, číslice a pomlčku uvnitř.';
      }
      const lastLabel = labels[labels.length - 1];
      if (!lastLabel || /^\d+$/.test(lastLabel)) {
        return 'Doménové jméno nesmí končit čistě číselnou částí.';
      }
      return null;
    }

    case 'path': {
      if (!value.startsWith('/')) {
        return 'Absolutní cesta musí začínat znakem /.';
      }
      if (/\s/.test(value) || value.includes('\0')) {
        return 'Cesta nesmí obsahovat mezery ani řídicí znak NUL.';
      }
      return null;
    }

    case 'identifier': {
      if (!IDENTIFIER_REGEX.test(value)) {
        return 'Identifikátor musí začínat písmenem nebo _ a obsahovat jen znaky a-z, A-Z, 0-9, _ nebo -.';
      }
      return null;
    }

    default:
      return null;
  }
}

export function validateVariable(
  variable: LabVariable,
  value: string,
): string | null {
  if (value.trim() === '') {
    return 'Hodnota nesmí být prázdná.';
  }

  const kindError = validateByKind(variable.kind, value);
  if (kindError !== null) {
    return kindError;
  }

  if (variable.pattern) {
    try {
      const regex = new RegExp(variable.pattern);
      if (!regex.test(value)) {
        return variable.hint
          ? `Hodnota neodpovídá očekávanému formátu (${variable.hint}).`
          : 'Hodnota neodpovídá požadovanému vzoru.';
      }
    } catch {
      return null;
    }
  }

  return null;
}
