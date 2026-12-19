import { defineCollection } from "astro:content";
import { docsLoader, i18nLoader } from "@astrojs/starlight/loaders";
import { docsSchema, i18nSchema } from "@astrojs/starlight/schema";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

export const collections = {
  // `records` names the spec records behind a page; `MarkdownContent.astro` lists them with titles read from `spec/` (D-29).
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({ extend: z.object({ records: z.array(z.string().regex(/^(ADR|INV|BEH)-QD-\d{3}$/)).optional() }) }),
  }),
  // Never declared without `src/content/i18n/en.json`: the collection alone adds a warning (plan 02, trial C1).
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
  blog: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
    schema: z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      author: z.string().default("Mohammad AL Mechkor"),
      tags: z.array(z.string()).optional(),
      draft: z.boolean().optional(),
    }),
  }),
};
