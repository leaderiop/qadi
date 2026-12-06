import { defineConfig } from "vite";

/**
 * The page is built by Vite and served by `vite preview` under a strict style policy.
 *
 * A strict style policy refuses every inline `<style>` and every `style` attribute string, so a dock that
 * styles itself by either would render bare here. The island adopts one constructed stylesheet, and its
 * dynamic geometry goes through the CSSOM, which this policy does not govern; the e2e shows both. The
 * header is never relaxed to make the page render: a page that needs it relaxed is the finding.
 */
const PORT = 3231;

export default defineConfig({
  build: { outDir: "dist" },
  preview: {
    host: "127.0.0.1",
    port: PORT,
    strictPort: true,
    headers: { "Content-Security-Policy": "style-src 'self'; script-src 'self'" },
  },
});
