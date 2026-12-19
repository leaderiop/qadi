/**
 * The island's design tokens: two colour sets, the spacing scale and the type sizes.
 *
 * The dark set is the dock's palette from `@qadi/devtools`'s `theme.ts`, value for value, plus
 * the one boundary token the UI contract adds; the light set is the contract's own. Both are
 * closed records over `TokenName`, so a token added to the union is a compile error until both
 * sets state it, and a stylesheet reads each through its name rather than from a string index.
 * Everything is in `px`: a `rem` would follow the host page's root size (ADR-QD-242).
 */

/** Every colour token, named as the stylesheet's `--qd-<name>` custom property. */
export const TOKEN_NAMES = [
  "surface",
  "raised",
  "border",
  "border-strong",
  "text",
  "muted",
  "accent",
  "on-accent",
  "allow",
  "allow-tint",
  "deny",
  "deny-solid",
  "on-deny-solid",
  "warn",
  "warn-tint",
  "select",
  "continue",
  "halo",
  "shadow",
] as const;

export type TokenName = (typeof TOKEN_NAMES)[number];

/** One colour set: a value per token. */
export type TokenSet = Readonly<Record<TokenName, string>>;

/** The dark set: `@qadi/devtools`'s `theme.ts` values, kept. */
export const DARK: TokenSet = Object.freeze({
  surface: "#14161a",
  raised: "#1c1f26",
  border: "#2a2f39",
  "border-strong": "#6b7383",
  text: "#e6e8ec",
  muted: "#8b93a3",
  accent: "#4ea1ff",
  "on-accent": "#14161a",
  allow: "#3fb950",
  "allow-tint": "rgba(63,185,80,0.16)",
  deny: "#f47067",
  "deny-solid": "#8b1a1a",
  "on-deny-solid": "#f0f3f6",
  warn: "#e3a008",
  "warn-tint": "rgba(227,160,8,0.12)",
  select: "rgba(78,161,255,0.12)",
  continue: "rgba(78,161,255,0.06)",
  halo: "var(--qd-surface)",
  shadow: "0 8px 24px rgba(0,0,0,0.5)",
});

export const LIGHT: TokenSet = Object.freeze({
  surface: "#f7f8fa",
  raised: "#eceff3",
  border: "#c3c9d4",
  "border-strong": "#707887",
  text: "#14161a",
  muted: "#4a5262",
  accent: "#0b57c9",
  "on-accent": "#ffffff",
  allow: "#17692f",
  "allow-tint": "rgba(23,105,47,0.12)",
  deny: "#b3261e",
  "deny-solid": "#b3261e",
  "on-deny-solid": "#ffffff",
  warn: "#7a5200",
  "warn-tint": "rgba(122,82,0,0.12)",
  select: "rgba(11,87,201,0.12)",
  continue: "rgba(11,87,201,0.06)",
  halo: "var(--qd-surface)",
  shadow: "0 8px 24px rgba(0,0,0,0.18)",
});

/** The one spacing scale, every step a multiple of 4. */
export const SPACING = Object.freeze({
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
});

/** The three type sizes. */
export const TYPE_SIZE = Object.freeze({ body: 12, label: 11, heading: 14 });

/** A system monospace stack: a webfont does not register inside a shadow root. */
export const FONT_FAMILY =
  'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
