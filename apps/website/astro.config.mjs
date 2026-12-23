import { defineConfig, fontProviders } from "astro/config";
import starlight from "@astrojs/starlight";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import starlightLlmsTxt from "starlight-llms-txt";
import { workspaceRoot } from "../../scripts/lib/website-facts.mjs";
import { llmsDetails } from "./src/data/llms-details.js";

// Fontsource 5.3.0's own latin `unicode-range`, the same on every Latin face below.
const LATIN = (
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
).split(",");
const face = (pkg, weight) => ({
  src: [`@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff2`],
  weight,
  style: "normal",
  unicodeRange: LATIN,
});

export default defineConfig({
  site: "https://qadi.dev",
  // The only WebP the site serves is the devtools captures: flat colour and text, so lossless is sharper and smaller.
  image: { service: { entrypoint: "astro/assets/services/sharp", config: { webp: { lossless: true } } } },
  // The brand faces, served from the site's own origin from the installed `@fontsource` files; nothing is fetched at
  // build or by a reader (SUX-04, SUX-05). CSS reads each face through its variable, never its name, which Astro hashes.
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Marcellus",
      cssVariable: "--font-marcellus",
      fallbacks: ["serif"],
      options: { variants: [face("marcellus", 400)] },
    },
    {
      provider: fontProviders.local(),
      name: "IBM Plex Sans",
      cssVariable: "--font-plex-sans",
      fallbacks: ["sans-serif"],
      options: { variants: [face("ibm-plex-sans", 400), face("ibm-plex-sans", 500), face("ibm-plex-sans", 600)] },
    },
    {
      provider: fontProviders.local(),
      name: "IBM Plex Mono",
      cssVariable: "--font-plex-mono",
      fallbacks: ["monospace"],
      options: { variants: [face("ibm-plex-mono", 400), face("ibm-plex-mono", 500), face("ibm-plex-mono", 600)] },
    },
    {
      provider: fontProviders.local(),
      name: "IBM Plex Sans Arabic",
      cssVariable: "--font-plex-arabic",
      fallbacks: ["sans-serif"],
      options: {
        variants: [
          {
            src: ["@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-500-normal.woff2"],
            weight: 500,
            style: "normal",
            // The four letters of the wordmark and the zero-width non-joiner.
            unicodeRange: ["U+0627", "U+0636", "U+0642", "U+064A", "U+200C"],
          },
        ],
      },
    },
  ],
  integrations: [
    sitemap(),
    starlight({
      title: "Qadi",
      description: "Effect-native authorization for TypeScript.",
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/leaderiop/qadi" }],
      // The header mark, the same file the standalone pages link (D-17).
      favicon: "/favicon.svg",
      // `docs/404.md` is the 404: Starlight's own `/404` route would collide with the catch-all that lists that entry.
      disable404Route: true,
      // `llms.txt`, `llms-full.txt` and `llms-small.txt`, built from the docs; the release state and the page list ride in
      // `details`, derived from the same facts as the page chrome (D-41, D-42).
      // The 404 is in the docs collection; demoted, so no file opens with "Page not found".
      plugins: [starlightLlmsTxt({ details: llmsDetails(workspaceRoot(process.cwd())), demote: ["404"] })],
      customCss: ["./src/styles/starlight.css"],
      routeMiddleware: "./src/route-middleware.ts",
      // One face for every code block, docs and blog: the variable the `<Font>` line in `HeadMeta.astro` defines.
      expressiveCode: {
        // The site is dark only, but Starlight still sets `data-theme="light"` from the system setting, so a switching
        // code theme would paint light-theme (near-black) tokens on the dark frame. Neither switch is left on.
        useStarlightDarkModeSwitch: false,
        useDarkModeMediaQuery: false,
        styleOverrides: {
          codeFontFamily: "var(--font-plex-mono)",
          // A diff is history, not a verdict: an inserted line is Verdict Teal and a deleted one neutral, never green or red (S9).
          // The "Copied!" tooltip is not a verdict, so it takes Verdict Teal with Ink text, never a green.
          frames: { tooltipSuccessBackground: "#00c0c2", tooltipSuccessForeground: "#0c1016" },
          textMarkers: {
            insBackground: "#00c0c21a",
            insBorderColor: "#00c0c2",
            insDiffIndicatorColor: "#1ad1d1",
            delBackground: "#ffffff0a",
            delBorderColor: "#7d8086",
            delDiffIndicatorColor: "#95989f",
          },
        },
      },
      components: {
        Head: "./src/components/Head.astro",
        Header: "./src/components/Header.astro",
        ThemeSelect: "./src/components/ThemeSelect.astro",
        MobileMenuFooter: "./src/components/MobileMenuFooter.astro",
        PageTitle: "./src/components/PageTitle.astro",
        MarkdownContent: "./src/components/MarkdownContent.astro",
      },
      sidebar: [
        {
          label: "Getting Started",
          items: [
            { label: "Quickstart", slug: "docs" },
            { label: "The example app", slug: "docs/walkthrough" },
            { label: "Devtools showcase", slug: "docs/devtools-showcase" },
          ],
        },
        {
          label: "Concepts",
          collapsed: true,
          // The teaching order, so Starlight's prev/next is a reading path (D-18).
          items: [
            { slug: "docs/concepts/tokens-permissions" },
            { slug: "docs/concepts/roles" },
            { slug: "docs/concepts/policy-adt" },
            { slug: "docs/concepts/matchers" },
            { slug: "docs/concepts/evaluation" },
            { slug: "docs/concepts/enforcement" },
            { slug: "docs/concepts/services-resolvers" },
            { slug: "docs/concepts/field-visibility" },
            { slug: "docs/concepts/rule-tables" },
            { slug: "docs/concepts/obligations" },
            { slug: "docs/concepts/witness-guard" },
            { slug: "docs/concepts/decision-lifecycle" },
            { slug: "docs/concepts/explanation-simplification" },
            { slug: "docs/concepts/predicates" },
            { slug: "docs/concepts/subject-sets" },
            { slug: "docs/concepts/actions-history" },
            { slug: "docs/concepts/signatures" },
            { slug: "docs/concepts/security-labels" },
            { slug: "docs/concepts/custom-predicates" },
            { slug: "docs/concepts/hydration-reactivity" },
          ],
        },
        {
          label: "Guides",
          collapsed: true,
          items: [
            { label: "Error handling", slug: "docs/guides/error-handling" },
            { label: "Testing", slug: "docs/guides/testing" },
            { label: "Persisting policies", slug: "docs/guides/persisting-policies" },
            { label: "Multi-tenancy", slug: "docs/guides/multi-tenancy" },
            { label: "Performance and caching", slug: "docs/guides/performance" },
            { label: "Migrating from hand-rolled checks", slug: "docs/guides/migrating-from-hand-rolled-checks" },
            { label: "Migrating from CASL", slug: "docs/guides/migrating-from-casl" },
            { label: "Migrating from OPA", slug: "docs/guides/migrating-from-opa" },
            { label: "FAQ", slug: "docs/guides/faq" },
          ],
        },
        {
          label: "Packages",
          collapsed: true,
          items: [
            {
              label: "@qadi/core",
              items: [
                { label: "Overview", slug: "docs/packages/core" },
                { label: "Wiring services & resolvers", slug: "docs/packages/core/services" },
                { label: "Advanced policy features", slug: "docs/packages/core/advanced" },
              ],
            },
            {
              label: "@qadi/audit",
              items: [
                { label: "Overview", slug: "docs/packages/audit" },
                { label: "Capabilities", slug: "docs/packages/audit/capabilities" },
                { label: "E-signatures", slug: "docs/packages/audit/signatures" },
              ],
            },
            {
              label: "@qadi/react",
              items: [
                { label: "Overview", slug: "docs/packages/react" },
                { label: "Hooks & Can/Cannot", slug: "docs/packages/react/hooks" },
                { label: "Server-render hydration", slug: "docs/packages/react/hydration" },
              ],
            },
            { label: "@qadi/effect-ui", slug: "docs/packages/effect-ui" },
            { label: "@qadi/http", slug: "docs/packages/http" },
            { label: "@qadi/devtools", slug: "docs/packages/devtools" },
            { label: "@qadi/devtools-ui", slug: "docs/packages/devtools-ui" },
            { label: "@qadi/cli", slug: "docs/packages/cli" },
            { label: "@qadi/testing", slug: "docs/packages/testing" },
            { label: "@qadi/promise", slug: "docs/packages/promise" },
            { label: "@qadi/predicate-sql", slug: "docs/packages/predicate-sql" },
            { label: "@qadi/predicate-prisma", slug: "docs/packages/predicate-prisma" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "API Reference", slug: "docs/reference/api" },
            { label: "Upgrading", slug: "docs/reference/upgrading" },
            { label: "Access control models", slug: "docs/reference/models" },
            { label: "Glossary", slug: "docs/reference/glossary" },
          ],
        },
      ],
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // One Effect instance across the page and the worker graph; `@qadi/core` resolves through its
    // `exports` map to `lib/`, so the playground shows what ships (PLAY-01, PLAY-05).
    resolve: { dedupe: ["effect"] },
    worker: { format: "es" },
    build: {
      // The playground's CSP allows no inline script, so no script chunk may be inlined; every other asset keeps
      // Vite's default 4 KB limit (`undefined`) (PLAY-01).
      assetsInlineLimit: (file) => (file.endsWith(".js") ? false : undefined),
    },
  },
});
