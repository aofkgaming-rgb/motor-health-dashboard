# MHM dashboard: design-system rules

These are the rules for working on this codebase, including turning Figma designs into code through the Figma MCP server. Reuse what is listed here before adding anything new.

## 1. Token definitions

All design tokens are CSS custom properties in one place: `src/index.css`, in the `:root` block. There is no token build step: no Style Dictionary and no JSON tokens. Tailwind v4 reads them as arbitrary values (`bg-[var(--surface)]`).

```css
:root {
  --canvas: #f3f4f6;      /* page background (L0) */
  --surface: #ffffff;     /* cards (L1) */
  --surface-2: #f8f9fb;   /* inset rows, table headers */
  --rail: #111827;        /* dark sidebar */
  --border: rgba(15,23,42,.10);   --border-strong: rgba(15,23,42,.18);
  --text: #0f172a;  --text-2: #475569;  --muted: #64748b;
  --accent: #2a78d6;  --accent-ink: #1c5cab;  --accent-soft: #e8f1fc;
  --series-1: #2a78d6; --series-2: #eb6834; --series-3: #1baf7a;   /* chart lines */
  --good / --warn / --crit / --none  (+ -soft, --warn-ink)          /* status only */
  --radius: 8px;  --shadow: 0 1px 2px rgba(15,23,42,.05);
}
```

Rules:
- Map Figma colour styles or variables to these tokens. Don't paste raw hex values into components. The exceptions are the sign-in page styles (`.ether-*`) and the error text colour `#9b2222`.
- Status colours (`--good/--warn/--crit/--none`) mean health state only. Always pair them with an icon and a word (`SeverityBadge`). Never use them as a chart series colour.
- Use one accent (`--accent`). Use `--accent-ink` for text, links and filled buttons, because it meets 4.5:1 contrast on white.
- Type: system font stack, set on `body`. Sizes are written in px through Tailwind (`text-[13px]`). Body text is 13 to 14 px, card titles 13 px semibold, page titles 15 to 22 px. Use the `.num` class for every number shown, so digits are tabular.
- Spacing follows Tailwind's 4 px scale (`p-4`, `gap-3`). Card padding is `p-4` or `p-5`, and page sections are separated with `space-y-4`.
- Radius: cards use 8 px (`--radius`), sign-in surfaces use 10 to 16 px.

## 2. Component library

Shared components live in `src/components/`:

| File | Exports | Use for |
|---|---|---|
| `ui.tsx` | `Card`, `InfoButton`, `InfoBlock`, `SeverityBadge`, `severityColor`, `EmptyNote`, `KeyValue` | Every page section, ⓘ explanations, status pills, empty states, label–value lists |
| `TrendChart.tsx` | `TrendChart`, `Legend`, `Series` | Every time-series chart (hand-written SVG, no chart library) |
| `Shell.tsx` | `Shell` | Sidebar, top bar, account menu, demo banner |
| `LoginScreen.tsx` | `LoginScreen` | Sign-in page |
| `pages/admin/common.tsx` | `Banner`, `Field`, `api` helpers | Admin forms |

```tsx
<Card title="Operating point" info={INFO.operating} action={<button className="btn">View</button>}>
  <KeyValue rows={[['Speed', `${fmt(rpm, 0)} rpm`]]} />
</Card>
```

- Components are function components with typed props, no class components and no Storybook. The help text lives in `src/content/info.ts` (`INFO.*`).
- Global component classes are in `src/index.css` under `@layer components`: `.card`, `.card-head`, `.card-title`, `.eyebrow`, `.btn`, `.btn-primary`, `.btn-danger`, `.seg` (segmented control), `.field` (input), `.table`. Use these before writing new Tailwind combinations.
- Visibility: wrap any new section in `sees(user, '<key>')` from `src/lib/access.ts`, and register the key in `SECTIONS` in `src/shared/rbac.ts`. The admin can then hide it per role. Grey help notes get the class `help`, so the "ⓘ explanations and help notes" switch hides them.

## 3. Frameworks and libraries

- **UI:** React 19 with TypeScript, a single-page app with hash routing in `App.tsx`.
- **Styling:** Tailwind CSS v4 through `@tailwindcss/vite` (`@import "tailwindcss"` at the top of `index.css`, no `tailwind.config`).
- **Icons:** `lucide-react`.
- **Build:** Vite 6 for the client and esbuild for the server (`server.ts` → `dist/server.cjs`). Run `npm run build`, then `npm start`. Check types with `npx tsc --noEmit`.
- **Server:** Node with Express and `ws` (WebSocket for live rows), data in JSON files under `DATA_DIR`. It is hosted on Render (`render.yaml`).

## 4. Asset management

- There are no image assets or `public/` folder. The favicon is an inline SVG data URI in `index.html`, and the brand mark and sign-in rings are inline SVG in `LoginScreen.tsx`.
- Add a new image as inline SVG where possible. Otherwise put it in `public/` and reference it as `/name.svg`. Vite serves `public/` as-is, with no CDN.
- If a Figma image or icon download returns a localhost URL, use it directly. Don't add a new icon package.

## 5. Icon system

- Use `lucide-react` only. Import by name: `import { ShieldCheck, Mail } from 'lucide-react'`.
- Sizes: 14 to 16 px inline with text, 18 to 20 px in the sidebar.
- Add `aria-hidden="true"` when text sits next to the icon. Icon-only buttons need an `aria-label`.
- Icons already in use: AlertOctagon, AlertTriangle, ArrowRight, CalendarRange, CheckCheck, CheckCircle2, CircleDashed, Download, Eye, FileSpreadsheet, FlaskConical, Info, KeyRound, LogOut, Mail, MinusCircle, Pencil, Plus, ShieldCheck, Trash2, Upload, UserRound, UserX, Wrench, X.

## 6. Styling approach

- Utility-first Tailwind in JSX, plus the global component classes above. No CSS Modules or styled-components.
- `src/index.css` is the only stylesheet: tokens, base styles, components, the `.help` hide rule (`html[data-help='off'] .help`) and the sign-in `.ether-*` styles.
- Responsive design is mobile-first with Tailwind breakpoints (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`). Layouts must work from 375 px to 1440 px without the page scrolling sideways.
- Motion: only `transform`, `opacity` and colour transitions, 120 to 200 ms. Long decorative motion (sign-in rings) must stop under `prefers-reduced-motion`.
- Accessibility baseline (WCAG 2.1 AA): 4.5:1 for text, 3:1 for input borders and focus rings, a visible label on every input, 44 px tap targets on the sign-in page, a `focus-visible` outline in `--accent`, `role="alert"` for errors and `aria-invalid` on bad fields.

## 7. Project structure

```
server.ts                 Express API, WebSocket, demo generator, per-role filtering
server/                   auth.ts (users, sessions, audit), config.ts (settings), …
src/App.tsx               routing, page permission gate, help switch
src/components/           shared UI (above)
src/pages/                Overview, Parameters, EdgeAi, Alerts, History, Maintenance, Device
src/pages/admin/          Users, MotorParams, Permissions, Audit, System
src/lib/                  access (can/sees), format, params, useLive, useHistory
src/shared/               contract.ts (telemetry schema, MOTOR), rbac.ts (roles, permissions, SECTIONS), settings.ts
src/content/info.ts       all ⓘ help text
```

- Pages get `user`, `config`, `state` and the live rows as props from `App.tsx`. They fetch more with `api(token, url)` from `useLive.ts`.
- Roles: Viewer, Operator, Engineer and Admin. What a role may do is set in `DEFAULT_MATRIX`, and what it sees in `DEFAULT_HIDDEN` (both in `rbac.ts`). The admin can change both in Permissions. The server checks permissions on every request.

## Figma → code checklist

1. Call `get_design_context` for the node, then map its colours, type and radii to the tokens above.
2. Build from `Card`, `.btn`, `.field`, `.seg`, `KeyValue` and `SeverityBadge` first. Add a component to `ui.tsx` only if it repeats.
3. Use lucide icons, not exported icon images.
4. Register any new section in `SECTIONS` and wrap it in `sees()`.
5. Run `npx tsc --noEmit` and `npm run build`, then check the screen at 375 px and 1440 px.
