/**
 * Role-based access control (RBAC) — shared by server and dashboard.
 *
 * The server is the only place permissions are enforced. The dashboard reads the same
 * list only to decide which menu items and buttons to show.
 *
 * ADMIN always has every permission and cannot be restricted (so the admin can never
 * lock themselves out). The VIEWER, OPERATOR and ENGINEER columns are editable by the admin
 * in Administration → Permissions, without a code change.
 */

export type Role = 'VIEWER' | 'OPERATOR' | 'ENGINEER' | 'ADMIN';
export const ROLES: Role[] = ['VIEWER', 'OPERATOR', 'ENGINEER', 'ADMIN'];

export const ROLE_LABEL: Record<Role, string> = {
  VIEWER: 'Viewer',
  OPERATOR: 'Operator',
  ENGINEER: 'Engineer',
  ADMIN: 'Admin',
};

export const ROLE_PURPOSE: Record<Role, string> = {
  VIEWER: 'Guest. Looks at the live dashboard, read-only',
  OPERATOR: 'Watches the motor and reacts to alarms',
  ENGINEER: 'Diagnoses faults, studies trends and exports data',
  ADMIN: 'Manages the system, the motor profile, users and permissions',
};

export type Permission =
  | 'page.parameters'
  | 'page.ai'
  | 'page.history'
  | 'page.device'
  | 'page.maintenance'
  | 'history.long'
  | 'export.data'
  | 'alerts.ack'
  | 'maintenance.edit'
  | 'demo.control'
  | 'thresholds.edit';

export const PERMISSIONS: { key: Permission; label: string; help: string; group: 'Pages' | 'Data' | 'Actions' }[] = [
  { key: 'page.parameters', label: 'Parameters page', help: 'Detailed view of each health parameter', group: 'Pages' },
  { key: 'page.ai', label: 'Edge AI page', help: 'Model output, tree agreement and prediction log', group: 'Pages' },
  { key: 'page.history', label: 'History & export page', help: 'Trend charts and the data table', group: 'Pages' },
  { key: 'page.maintenance', label: 'Maintenance page', help: 'Maintenance records (view)', group: 'Pages' },
  { key: 'page.device', label: 'Device page', help: 'Device status, sensors, wiring and packet format', group: 'Pages' },
  { key: 'history.long', label: '7-day and 30-day trends', help: 'Without this, charts are limited to 24 hours', group: 'Data' },
  { key: 'export.data', label: 'Export data (CSV / Excel)', help: 'One-day and date-range exports', group: 'Data' },
  { key: 'alerts.ack', label: 'Acknowledge alerts', help: 'Mark an alert as seen and add a note', group: 'Actions' },
  { key: 'maintenance.edit', label: 'Add and edit maintenance', help: 'Record, change or delete maintenance entries', group: 'Actions' },
  { key: 'demo.control', label: 'Control the demo', help: 'Start, stop and change the demo scenario', group: 'Actions' },
  { key: 'thresholds.edit', label: 'Change alarm thresholds', help: 'Baseline z-score and absolute limits', group: 'Actions' },
];

export const ALL_PERMISSIONS: Permission[] = PERMISSIONS.map((p) => p.key);

export type PermissionMatrix = Record<Exclude<Role, 'ADMIN'>, Permission[]>;

/** Project default: least privilege. The admin can change it at any time. */
export const DEFAULT_MATRIX: PermissionMatrix = {
  // Guest access: can look at every page, cannot change or export anything.
  VIEWER: ['page.parameters', 'page.ai', 'page.history', 'page.device', 'page.maintenance', 'history.long'],
  OPERATOR: ['page.parameters', 'page.maintenance', 'alerts.ack'],
  ENGINEER: [
    'page.parameters',
    'page.ai',
    'page.history',
    'page.device',
    'page.maintenance',
    'history.long',
    'export.data',
    'alerts.ack',
    'maintenance.edit',
    'demo.control',
  ],
};

export function permissionsFor(role: Role, matrix: PermissionMatrix): Permission[] {
  if (role === 'ADMIN') return [...ALL_PERMISSIONS];
  return (matrix[role] || []).filter((p) => ALL_PERMISSIONS.includes(p));
}

// ---------------------------------------------------------------------------
// What each role sees on screen (sections). The admin turns each one on or off
// per role in Administration → Permissions. The admin always sees everything.
// Stored as a list of HIDDEN sections, so a section added later is visible by default.
// ---------------------------------------------------------------------------
export type EditableRole = Exclude<Role, 'ADMIN'>;
export const EDITABLE_ROLES: EditableRole[] = ['VIEWER', 'OPERATOR', 'ENGINEER'];

export const SECTIONS: { key: string; page: string; label: string; help?: string }[] = [
  { key: 'all.demo', page: 'Everywhere', label: 'Demo data', help: 'Off: this role never gets demo data or any demo label, only real measurements' },
  { key: 'all.help', page: 'Everywhere', label: 'ⓘ explanations and help notes', help: 'The ⓘ buttons and the small grey notes' },
  { key: 'ov.model', page: 'Overview', label: 'Model output' },
  { key: 'ov.baseline', page: 'Overview', label: 'Baseline deviation' },
  { key: 'ov.operating', page: 'Overview', label: 'Operating point (speed, temperature, current)' },
  { key: 'ov.maint', page: 'Overview', label: 'Maintenance card' },
  { key: 'ov.tiles', page: 'Overview', label: 'Parameter tiles' },
  { key: 'ov.z', page: 'Overview', label: 'z value on each parameter tile' },
  { key: 'ov.alerts', page: 'Overview', label: 'Recent alerts' },
  { key: 'par.trend', page: 'Parameters', label: 'Trend chart' },
  { key: 'par.days', page: 'Parameters', label: 'Day by day' },
  { key: 'par.z', page: 'Parameters', label: 'Deviation from healthy baseline (z-score)' },
  { key: 'par.about', page: 'Parameters', label: 'About (what the parameter means)' },
  { key: 'ai.latest', page: 'Edge AI', label: 'Latest prediction' },
  { key: 'ai.status', page: 'Edge AI', label: 'Model status' },
  { key: 'ai.inputs', page: 'Edge AI', label: 'Model inputs in the latest row' },
  { key: 'ai.share', page: 'Edge AI', label: 'Class share' },
  { key: 'ai.changes', page: 'Edge AI', label: 'Prediction changes' },
  { key: 'ai.how', page: 'Edge AI', label: 'How the health decision is made' },
  { key: 'mt.last', page: 'Maintenance', label: 'Last maintenance' },
  { key: 'mt.next', page: 'Maintenance', label: 'Next due' },
  { key: 'mt.motor', page: 'Maintenance', label: 'Motor' },
  { key: 'mt.records', page: 'Maintenance', label: 'Maintenance records' },
  { key: 'hi.charts', page: 'History', label: 'Trend charts' },
  { key: 'hi.table', page: 'History', label: 'Latest rows table' },
  { key: 'hi.columns', page: 'History', label: 'CSV columns' },
  { key: 'dev.status', page: 'Device', label: 'Device' },
  { key: 'dev.sensors', page: 'Device', label: 'Sensors (as reported by the device)' },
  { key: 'dev.ingestion', page: 'Device', label: 'Server ingestion' },
  { key: 'dev.motor', page: 'Device', label: 'Motor' },
  { key: 'dev.acq', page: 'Device', label: 'Acquisition' },
  { key: 'dev.wiring', page: 'Device', label: 'Wiring' },
  { key: 'dev.packet', page: 'Device', label: 'Packet format sent by Board B' },
  { key: 'dev.serverdata', page: 'Device', label: 'Server data' },
];
export const SECTION_KEYS = SECTIONS.map((s) => s.key);

export type HiddenMatrix = Record<EditableRole, string[]>;

/** Project default: demo data is for the admin only; the Viewer sees no technical detail. */
export const DEFAULT_HIDDEN: HiddenMatrix = {
  VIEWER: ['all.demo', 'all.help', 'par.z', 'par.about', 'dev.sensors', 'dev.ingestion', 'dev.acq', 'dev.wiring', 'dev.packet', 'dev.serverdata'],
  OPERATOR: ['all.demo'],
  ENGINEER: ['all.demo'],
};

export function hiddenFor(role: Role, hidden: HiddenMatrix | undefined): string[] {
  if (role === 'ADMIN' || !hidden) return [];
  return (hidden[role] || []).filter((k) => SECTION_KEYS.includes(k));
}
