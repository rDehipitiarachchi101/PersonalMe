import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Each project is one Markdown file in src/content/projects/.
// The frontmatter (between the --- lines) is the card and the page header;
// the Markdown body below it is the write-up on the project's own page.
// Astro checks every file's frontmatter against this schema at build time,
// so a missing title or a misspelled field fails loudly instead of silently.
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    tools: z.array(z.string()).min(1),
    // Listed first, whatever its date. The line under "Projects" describes this one.
    pinned: z.boolean().default(false),
    // In-progress projects are listed before finished ones.
    status: z.enum(['done', 'in-progress']).default('done'),
    // Shown in the page header: what I did, who with, and when.
    role: z.string(),
    team: z.string(),
    when: z.string(),
    // Optional line linking a project to a larger effort, e.g. a lab study.
    context: z.string().optional(),
    // Optional link for the context line on the project's page, e.g. the lab's site.
    contextUrl: z.url().optional(),
    // A file in public/videos/, e.g. "/videos/lean-tracker.mp4".
    video: z
      .string()
      .regex(/^\/videos\/.+\.(mp4|webm)$/, 'Put demo videos in public/videos/')
      .optional(),
    // Screenshots in public/screenshots/ (phone or desktop), shown in a row with captions.
    screenshots: z
      .array(
        z.object({
          src: z
            .string()
            .regex(/^\/screenshots\/.+\.(webp|png|jpg)$/, 'Put screenshots in public/screenshots/'),
          // The image's pixel size: keeps its shape (phone or desktop) before it loads.
          width: z.number().int().positive(),
          height: z.number().int().positive(),
          alt: z.string(),
          caption: z.string(),
          // Also show this one on the homepage card's panel.
          card: z.boolean().default(false),
        }),
      )
      .max(6)
      .default([]),
    // Optional chapters that replace the screenshot row: a few lines of text beside
    // the screenshots they're about, listed by their src from the list above.
    story: z
      .array(
        z.object({
          title: z.string(),
          text: z.string(),
          points: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
          shots: z.array(z.string()).min(1).max(2),
          // Put a wide shot beside the text too, if it's still readable at half size.
          beside: z.boolean().default(false),
        }),
      )
      .default([]),
    // The panel behind the screenshots: a muted color from the app itself.
    panelColor: z
      .string()
      .regex(/^#[0-9a-f]{6}$/, 'Use a six-digit hex color, e.g. #c9d1b8')
      .optional(),
    // Results worth a glance, in one line at the top of the page. Only numbers that show how
    // well it works or how it was built; team size and the like belong in the text.
    stats: z
      .array(z.object({ value: z.string(), label: z.string() }))
      .max(4)
      .default([]),
    // An award, shown highlighted after the context line, e.g. "Won Best App".
    award: z.string().optional(),
    // News coverage, shown as "Featured on <label>" on the card and a link on the page.
    press: z.object({ label: z.string(), url: z.url() }).optional(),
    // A YouTube recording (keep its ?t= start time). Linked on the card, played on the page.
    youtube: z
      .object({
        label: z.string(),
        url: z.url().regex(/youtu\.?be/, 'Use a youtube.com or youtu.be link'),
      })
      .optional(),
    demoUrl: z.url().optional(),
    codeUrl: z.url().optional(),
  }),
});

export const collections = { projects };
