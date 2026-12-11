import React, { useEffect, useState } from 'react';
import type { AuthUser } from '../../types';
import { DEFAULT_HIDDEN, DEFAULT_MATRIX, EDITABLE_ROLES, HiddenMatrix, Permission, PermissionMatrix, PERMISSIONS, ROLE_LABEL, ROLE_PURPOSE, SECTIONS } from '../../shared/rbac';
import { INFO } from '../../content/info';
import { Card } from '../../components/ui';
import { api } from '../../lib/useLive';
import { Banner, Msg } from './common';

const EDITABLE = ['VIEWER', 'OPERATOR', 'ENGINEER'] as const;

export function AdminPermissions({ token }: { token: string; user: AuthUser }) {
  const [saved, setSaved] = useState<PermissionMatrix | null>(null);
  const [m, setM] = useState<PermissionMatrix | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ matrix: PermissionMatrix }>(token, '/api/admin/permissions')
      .then((d) => {
        setSaved(d.matrix);
        setM(JSON.parse(JSON.stringify(d.matrix)));
      })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  }, [token]);

  if (!m || !saved) return <p className="text-[13px] text-[var(--text-2)]">Loading permissions…</p>;
  const dirty = JSON.stringify(m) !== JSON.stringify(saved);
  const toggle = (role: (typeof EDITABLE)[number], p: Permission) =>
    setM({ ...m, [role]: m[role].includes(p) ? m[role].filter((x) => x !== p) : [...m[role], p] });

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const d = await api<{ settings: { matrix: PermissionMatrix } }>(token, '/api/admin/permissions', { method: 'PUT', body: JSON.stringify({ matrix: m }) });
      setSaved(d.settings.matrix);
      setM(JSON.parse(JSON.stringify(d.settings.matrix)));
      setMsg({ ok: true, text: 'Permissions saved. Every signed-in user’s menu and buttons update now; the change is in the audit log.' });
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const groups = ['Pages', 'Data', 'Actions'] as const;

  return (
    <div className="space-y-4">
      <Banner msg={msg} />
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {(['VIEWER', 'OPERATOR', 'ENGINEER', 'ADMIN'] as const).map((r) => (
          <div key={r} className="card p-4">
            <div className="text-[13px] font-semibold">{ROLE_LABEL[r]}</div>
            <p className="text-[12.5px] text-[var(--text-2)] mt-0.5">{ROLE_PURPOSE[r]}.</p>
            <p className="text-[12px] text-[var(--muted)] mt-2 num">
              {r === 'ADMIN' ? 'Everything, always' : `${m[r].length} of ${PERMISSIONS.length} permissions`}
            </p>
          </div>
        ))}
      </section>

      <Card title="What each role may do" info={INFO.access} bodyClass="p-0 overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Permission</th>
              {EDITABLE.map((r) => (
                <th key={r} className="text-center">
                  {ROLE_LABEL[r]}
                </th>
              ))}
              <th className="text-center">Admin</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div className="font-medium">Overview, live values and alerts</div>
                <div className="text-[12px] text-[var(--muted)]">Every signed-in user</div>
              </td>
              {[0, 1, 2, 3].map((i) => (
                <td key={i} className="text-center">
                  <input type="checkbox" checked disabled aria-label="Always allowed" />
                </td>
              ))}
            </tr>
            {groups.map((g) => (
              <React.Fragment key={g}>
                <tr>
                  <td colSpan={5} className="eyebrow bg-[var(--surface-2)]">
                    {g}
                  </td>
                </tr>
                {PERMISSIONS.filter((p) => p.group === g).map((p) => (
                  <tr key={p.key}>
                    <td>
                      <div className="font-medium">{p.label}</div>
                      <div className="text-[12px] text-[var(--muted)]">{p.help}</div>
                    </td>
                    {EDITABLE.map((r) => (
                      <td key={r} className="text-center">
                        <input
                          type="checkbox"
                          aria-label={`${ROLE_LABEL[r]}: ${p.label}`}
                          checked={m[r].includes(p.key)}
                          onChange={() => toggle(r, p.key)}
                          className="w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                    <td className="text-center">
                      <input type="checkbox" checked disabled aria-label={`Admin: ${p.label} (always)`} />
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            ))}
            <tr>
              <td>
                <div className="font-medium">Administration pages</div>
                <div className="text-[12px] text-[var(--muted)]">Users, motor & parameters, permissions, audit log, system & data</div>
              </td>
              {EDITABLE.map((r) => (
                <td key={r} className="text-center">
                  <input type="checkbox" disabled aria-label="Not available" />
                </td>
              ))}
              <td className="text-center">
                <input type="checkbox" checked disabled aria-label="Always" />
              </td>
            </tr>
          </tbody>
        </table>
        <div className="px-4 py-3 border-t border-[var(--border)] flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" disabled={!dirty || busy} onClick={save}>
            {busy ? 'Saving…' : 'Save permissions'}
          </button>
          <button type="button" className="btn" disabled={!dirty} onClick={() => setM(JSON.parse(JSON.stringify(saved)))}>
            Discard changes
          </button>
          <button type="button" className="btn" onClick={() => setM(JSON.parse(JSON.stringify(DEFAULT_MATRIX)))}>
            Use project defaults
          </button>
          <span className="text-[12px] text-[var(--muted)]">The server checks these on every request; the admin column cannot be changed.</span>
        </div>
      </Card>

      <Visibility token={token} />
    </div>
  );
}

/** What each role sees on screen. Ticked = shown. The admin always sees everything. */
function Visibility({ token }: { token: string }) {
  const [saved, setSaved] = useState<HiddenMatrix | null>(null);
  const [h, setH] = useState<HiddenMatrix | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ hidden: HiddenMatrix }>(token, '/api/admin/permissions')
      .then((d) => {
        setSaved(d.hidden);
        setH(JSON.parse(JSON.stringify(d.hidden)));
      })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  }, [token]);

  if (!h || !saved) return null;
  const dirty = JSON.stringify(h) !== JSON.stringify(saved);
  const shown = (r: (typeof EDITABLE_ROLES)[number], k: string) => !(h[r] || []).includes(k);
  const toggle = (r: (typeof EDITABLE_ROLES)[number], k: string) =>
    setH({ ...h, [r]: shown(r, k) ? [...(h[r] || []), k] : h[r].filter((x) => x !== k) });
  const setAll = (r: (typeof EDITABLE_ROLES)[number], on: boolean) => setH({ ...h, [r]: on ? [] : SECTIONS.map((s) => s.key) });

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const d = await api<{ settings: { hidden: HiddenMatrix } }>(token, '/api/admin/visibility', { method: 'PUT', body: JSON.stringify({ hidden: h }) });
      setSaved(d.settings.hidden);
      setH(JSON.parse(JSON.stringify(d.settings.hidden)));
      setMsg({ ok: true, text: 'Saved. Every signed-in user’s screen updates now; the change is in the audit log.' });
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const pages = [...new Set(SECTIONS.map((s) => s.page))];

  return (
    <>
      <Banner msg={msg} />
      <Card title="What each role sees on screen" bodyClass="p-0 overflow-x-auto">
        <p className="px-4 pt-3 pb-2 text-[12.5px] text-[var(--text-2)] border-b border-[var(--border)]">
          Tick a box to show that part of the screen to the role, untick to hide it. A section only shows if the role may also open its page
          (table above). The admin always sees everything, including demo data.
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>Section</th>
              {EDITABLE_ROLES.map((r) => (
                <th key={r} className="text-center">
                  {ROLE_LABEL[r]}
                </th>
              ))}
              <th className="text-center">Admin</th>
            </tr>
            <tr>
              <td className="text-[12px] text-[var(--muted)]">Quick set</td>
              {EDITABLE_ROLES.map((r) => (
                <td key={r} className="text-center whitespace-nowrap">
                  <button type="button" className="text-[12px] text-[var(--accent-ink)] hover:underline cursor-pointer" onClick={() => setAll(r, true)}>
                    All
                  </button>
                  {' · '}
                  <button type="button" className="text-[12px] text-[var(--accent-ink)] hover:underline cursor-pointer" onClick={() => setAll(r, false)}>
                    None
                  </button>
                </td>
              ))}
              <td />
            </tr>
          </thead>
          <tbody>
            {pages.map((pg) => (
              <React.Fragment key={pg}>
                <tr>
                  <td colSpan={EDITABLE_ROLES.length + 2} className="eyebrow bg-[var(--surface-2)]">
                    {pg}
                  </td>
                </tr>
                {SECTIONS.filter((s) => s.page === pg).map((s) => (
                  <tr key={s.key}>
                    <td>
                      <div className="font-medium">{s.label}</div>
                      {s.help && <div className="text-[12px] text-[var(--muted)]">{s.help}</div>}
                    </td>
                    {EDITABLE_ROLES.map((r) => (
                      <td key={r} className="text-center">
                        <input
                          type="checkbox"
                          aria-label={`${ROLE_LABEL[r]} sees ${s.label}`}
                          checked={shown(r, s.key)}
                          onChange={() => toggle(r, s.key)}
                          className="w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                    <td className="text-center">
                      <input type="checkbox" checked disabled aria-label={`Admin sees ${s.label} (always)`} />
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
        <div className="px-4 py-3 border-t border-[var(--border)] flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" disabled={!dirty || busy} onClick={save}>
            {busy ? 'Saving…' : 'Save what each role sees'}
          </button>
          <button type="button" className="btn" disabled={!dirty} onClick={() => setH(JSON.parse(JSON.stringify(saved)))}>
            Discard changes
          </button>
          <button type="button" className="btn" onClick={() => setH(JSON.parse(JSON.stringify(DEFAULT_HIDDEN)))}>
            Use project defaults
          </button>
        </div>
      </Card>
    </>
  );
}
