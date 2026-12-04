/**
 * The newsroom's one stylesheet, inlined as a single `<style>` in every document.
 *
 * The tokens are CSS custom properties on `:root` and a decision's state is styled through its
 * `data-state` attribute, so what a reader of the markup sees is what the page shows. There are
 * no transitions, shimmer or spinners: Pending is static text, which also satisfies
 * `prefers-reduced-motion` without a query. System font stacks only, no download.
 */
export const styles = `
:root {
  --paper: #fbfaf8; --surface: #ffffff; --wash: #f3f1ec; --rule: #d9d4cc;
  --accent: #2f5d8a; --accent-strong: #24496c; --ink: #101418; --muted: #6b6560;
  --allow: #1f7a4d; --pending: #7a6d22; --error: #a4303f;
  --xs: 4px; --sm: 8px; --md: 16px; --lg: 24px; --xl: 32px; --xxl: 48px; --xxxl: 64px;
  --sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, monospace;
}
* { box-sizing: border-box; }
html { background: var(--paper); }
body { margin: 0; color: var(--ink); font: 400 16px/1.5 var(--sans); overflow-wrap: anywhere; }
a { color: var(--accent); }
a[aria-current="page"] { text-decoration: underline 2px; text-underline-offset: 4px; }
h1 { margin: var(--lg) 0 var(--md); font-size: 24px; font-weight: 600; line-height: 1.2; }
h2 { margin: var(--lg) 0 var(--sm); font-size: 20px; font-weight: 600; line-height: 1.2; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.skip { position: absolute; left: var(--md); top: -64px; background: var(--surface); padding: var(--sm) var(--md); }
.skip:focus { top: var(--sm); }
.page { max-width: 1100px; margin: 0 auto; padding: 0 var(--md) var(--xxxl); }
.nav { display: flex; gap: var(--md); padding: var(--md) 0 var(--sm); font-size: 13px; }
.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sm); margin-bottom: var(--xxl); padding: var(--sm) var(--md); background: var(--surface); border: 1px solid var(--rule); font-size: 13px; }
.muted { color: var(--muted); font-size: 13px; }
.mono { font-family: var(--mono); font-size: 13px; }
button { min-height: 32px; padding: var(--sm) var(--md); font: inherit; font-size: 13px; color: var(--ink); background: var(--surface); border: 1px solid var(--rule); border-radius: 3px; cursor: pointer; }
button:disabled { color: var(--muted); cursor: default; }
button:not(:disabled):hover { background: var(--wash); }
button[data-testid="publish-button"] { min-height: 40px; color: #fff; background: var(--accent); border-color: var(--accent); }
button[data-testid="publish-button"]:not(:disabled):hover { background: var(--accent-strong); border-color: var(--accent-strong); }
select { min-height: 32px; font: inherit; font-size: 13px; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sm); min-height: 40px; }
.chip { display: inline-block; padding: 0 var(--xs); font: 600 13px/1.5 var(--mono); color: var(--accent); background: var(--surface); border: 1px solid var(--accent); border-radius: 3px; }
.badge { display: inline-block; padding: 0 var(--xs); font: 600 13px/1.5 var(--mono); color: #fff; border-radius: 3px; }
[data-state="Allowed"].badge { background: var(--allow); }
[data-state="Pending"].badge, [data-state="Rechecking"].badge { background: var(--pending); }
[data-state="Denied"] { color: var(--muted); }
[data-state="Failed"] { color: var(--error); }
[role="alert"] { color: var(--error); }
.withheld { padding: var(--md); background: var(--wash); border: 1px solid var(--rule); }
.withheld h2 { margin-top: 0; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
caption { text-align: left; }
th, td { padding: var(--sm); text-align: left; border-bottom: 1px solid var(--rule); }
th { position: sticky; top: 0; background: var(--wash); font-weight: 600; }
td.edit { min-width: 96px; }
.edit-slot { display: inline-flex; align-items: center; min-width: 96px; min-height: 32px; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: var(--xs) var(--md); margin: 0; font-size: 13px; }
dt { color: var(--muted); }
dd { margin: 0; }
@media (max-width: 640px) {
  /* Only here: the wrapper must scroll sideways, which makes it the sticky header's scroll container, so it gets a
     bounded height and scrolls its rows too, and the header sticks to its top. */
  .table-wrap { overflow: auto; max-height: 70vh; }
  .toolbar { flex-direction: column; align-items: stretch; }
}
@media (min-width: 641px) {
  .page { padding-left: var(--xl); padding-right: var(--xl); }
}
`;
