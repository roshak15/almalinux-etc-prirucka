export type ChapterCategory = 'services' | 'system';

export type ElVersionTag = 'el9' | 'el10' | 'both';

export type LabVariableKind =
  | 'domain'
  | 'ip'
  | 'cidr'
  | 'port'
  | 'path'
  | 'identifier';

export interface LabVariable {
  /** Key used inside {{varKey}} template tokens across the parent SubTopic */
  key: string;
  label: string;
  defaultValue: string;
  kind: LabVariableKind;
  placeholder?: string;
  /** Optional Czech guidance shown below input and referenced if pattern fails */
  hint?: string;
  /** Optional regex string (without delimiters) for non-blocking validation warning */
  pattern?: string;
}

export type ConfigLineKind = 'directive' | 'comment' | 'section' | 'blank';

export type LineBadge = 'selinux' | 'security' | 'el10' | 'critical';

export interface ConfigLine {
  /** Raw line text; may contain {{varKey}} tokens matching parent SubTopic.variables[].key */
  code: string;
  /** Visual line classification; defaults to directive/blank/comment heuristics if omitted */
  kind?: ConfigLineKind;
  /** Matches ParameterDoc.id inside parent ConfigScenario.parameters */
  paramId?: string;
  badge?: LineBadge;
}

export type SecurityImpact = 'info' | 'warning' | 'critical';

export interface ParameterDoc {
  id: string;
  name: string;
  syntax: string;
  defaultValue?: string;
  /** May contain {{varKey}} tokens matching parent SubTopic.variables[].key */
  recommendedValue?: string;
  /** Concise 1-sentence Czech summary for table/card scanning */
  summary: string;
  /** Detailed sysadmin rationale & edge cases in Czech */
  explanation: string;
  category?: string;
  securityImpact?: SecurityImpact;
  selinuxNote?: string;
  el10Note?: string;
  manRef?: string;
}

export interface ConfigScenario {
  id: string;
  title: string;
  description: string;
  /** Exact AlmaLinux /etc path (never Debian/Ubuntu) */
  filePath: string;
  owner: string;
  mode: string;
  selinuxType?: string;
  elVersion?: ElVersionTag;
  lines: ConfigLine[];
  parameters: ParameterDoc[];
}

export interface CommandItem {
  label: string;
  /** CLI command; may contain {{varKey}} tokens matching parent SubTopic.variables[].key */
  command: string;
  elVersion?: ElVersionTag;
  note?: string;
  severity?: 'normal' | 'warning' | 'verify';
}

export interface EtcFileSpec {
  path: string;
  owner: string;
  mode: string;
  selinuxContext?: string;
  purpose: string;
}

export interface SelinuxContextSpec {
  /** File/directory path regex; may contain {{varKey}} tokens */
  path: string;
  type: string;
  description: string;
}

export interface SelinuxBooleanSpec {
  name: string;
  defaultState: 'on' | 'off';
  recommendedState: 'on' | 'off';
  purpose: string;
}

export interface SelinuxPortSpec {
  type: string;
  proto: 'tcp' | 'udp';
  /** Port number or {{varKey}} token */
  port: string;
  note?: string;
}

export interface SelinuxSpec {
  contexts: SelinuxContextSpec[];
  booleans: SelinuxBooleanSpec[];
  ports: SelinuxPortSpec[];
  commands: CommandItem[];
  troubleshooting?: CommandItem[];
}

export interface FirewalldSpec {
  applicable: boolean;
  notApplicableReason?: string;
  services: string[];
  /** Port specs, e.g. ['{{port}}/tcp', '9090/tcp'] */
  ports: string[];
  commands: CommandItem[];
}

export interface OperationalBlock {
  dnfInstall: {
    packagesEl9: string[];
    packagesEl10?: string[];
    commands: CommandItem[];
    notes?: string;
  };
  etcFiles: EtcFileSpec[];
  syntaxValidation: CommandItem[];
  selinux: SelinuxSpec;
  firewalld: FirewalldSpec;
  serviceAndDiagnostics: CommandItem[];
}

export interface El10Delta {
  title: string;
  el9Behavior: string;
  el10Behavior: string;
  impact: 'breaking' | 'enhancement' | 'security' | 'info';
  actionHint?: string;
}

export interface OfficialLink {
  title: string;
  url: string;
  source:
    | 'AlmaLinux Wiki'
    | 'RHEL 9 Docs'
    | 'RHEL 10 Docs'
    | 'Upstream Docs'
    | 'Man Page';
}

export interface SubTopic {
  id: string;
  title: string;
  description: string;
  variables: LabVariable[];
  scenarios: ConfigScenario[];
  operations: OperationalBlock;
  el10Notes: El10Delta[];
  officialLinks: OfficialLink[];
}

export interface Chapter {
  id: string;
  number: number;
  slug: string;
  category: ChapterCategory;
  title: string;
  subtitle: string;
  summary: string;
  keyPaths: string[];
  defaultPorts: string[];
  subtopics: SubTopic[];
}

export type SearchEntryKind =
  | 'chapter'
  | 'subtopic'
  | 'etc-path'
  | 'directive'
  | 'port'
  | 'selinux'
  | 'el10';

export interface SearchTarget {
  chapterSlug: string;
  subtopicId: string;
  scenarioId?: string;
  paramId?: string;
  sectionAnchor?: 'viewer' | 'params' | 'ops' | 'el10';
}

export interface SearchEntry {
  id: string;
  kind: SearchEntryKind;
  title: string;
  subtitle: string;
  badge: string;
  /** Diacritic-stripped lowercase searchable string */
  searchText: string;
  target: SearchTarget;
}
