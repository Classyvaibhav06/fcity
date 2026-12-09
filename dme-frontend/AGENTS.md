# AGENTS.md — Daily Mind Education (dme-frontend)

## UI component registries
This project uses the shadcn CLI with three extra registries (see `components.json`):

- `@react-bits` → https://reactbits.dev/r/{name}.json (animated backgrounds, text effects, micro-interactions)
- `@kokonutui` → https://kokonutui.com/r/{name}.json (input/card/agent UI components)
- `@bklit` → https://ui.bklit.com/r/{name}.json (d3 + motion chart primitives)

Install with:
```
npx shadcn@latest add @kokonutui/<component>
npx shadcn@latest add @react-bits/<component>     # e.g. @react-bits/Aurora-JS-TW, @react-bits/SplitText-JS-TW
npx shadcn@latest add @bklit/<component>          # e.g. @bklit/area-chart
```
React Bits items are named `<Component>-<JS|TS>-<CSS|TW>`. We use the `JS-TW` (JavaScript + Tailwind) flavour.

### Kokonut UI setup (follow https://kokonutui.com/setup.md)
- `components.json` has `@kokonutui`. `cn` helper in `src/lib/utils.ts` is installed.
- `npx shadcn@latest mcp init --client opencode` (also run for `claude`, `cursor`, `vscode`, `codex` as needed).
  MCP server: `npx shadcn@latest mcp`. Kokonut also ships `https://kokonutui.com/mcp`.
- Antigravity MCP config written to `~/.gemini/antigravity/mcp_config.json`
  (`mcpServers.shadcn`, `mcpServers.kokonutui`).

### Where things are installed
- shadcn registry components → `src/components/ui/`
- Kokonut UI → `src/components/kokonutui/`
- React Bits → `src/components/reactbits/`
- Bklit charts → `src/components/charts/`

## Rules for Kokonut UI components
- Use the `cn` helper from `@/lib/utils` (already installed).
- Do not change the component's internal logic; adapt props and wrap it instead.
  (Minimal compatibility patches have already been applied to `card-flip` / `smooth-tab`
  inert attributes for React 18.)
- Kokonut components are built on Tailwind. This project loads Tailwind with
  **preflight disabled** (`tailwind.config.js`) so the legacy global stylesheet is
  untouched. Do not enable preflight.
- Place new wrappers in `src/components/ui/`, page-specific usage in the page file.
- Import `lucide-react` icons, not other icon packs.

## Tailwind notes
- **Tailwind v3.4**, not v4. Because the legacy `global.css` is unlayered, Tailwind
  runs with `important: true` so utilities win.
- Registry components target Tailwind v4. `src/tailwind.css` contains small
  compatibility shims (`.bg-linear-to-*`, `.outline-hidden`).
- Path alias `@` → `./src` (vite + tsconfig).

## Styling constraints (important)
- `src/styles/global.css` is a large legacy stylesheet (unlayered) loaded first.
- `src/styles/redesign.css` is the current design system and MUST stay the last import
  in `src/App.jsx` so its token remapping wins.
- `src/tailwind.css` is loaded first in `src/index.jsx`; it only provides tokens/utilities.
- `src/styles/fonts.css` (self-hosted Plus Jakarta Sans + Sora, latin subset) is loaded
  first; Google Fonts `<link>`s in `index.html` were removed. Font files live in `public/fonts`.
- Brand: **DropX Admin palette** — indigo `#6366f1` → violet `#8b5cf6` gradient
  (`--dme-grad`), slate/gray surfaces (`#f9fafb` light, `#0f172a` dark),
  Plus Jakarta Sans + Sora. Source of truth: `C:\Users\Vaibh\Downloads\dropx-admin-v1.0.0\app\globals.css`.
  Semantic tokens: success `#10b981`, warning `#f59e0b`, info `#3b82f6`,
  destructive `#ef4444`, brand-accent `#c2410c`. Chart palette `--chart-1..7`
  lives in `src/tailwind.css` (both light and dark blocks).
- Every new page section must be verified at desktop width and at 390px.
- Never introduce preflight/global resets that override `global.css`.

## Currently used registry components
- Landing page hero (`src/pages/LandingPage.jsx`): React Bits `Aurora`, React Bits `SplitText`,
  Kokonut `GradientButton`, Kokonut `CardFlip`.
- Profile (`src/pages/ProfilePage.jsx`): Kokonut `SmoothTab`.
- Admin dashboard (`src/pages/AdminPanel.jsx`): Bklit `AreaChart` (+ `Area`, `Grid`, `XAxis`,
  `ChartTooltip`) for Payment Analysis. `Filler` was added to the Chart.js registration.
