import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    cover: z.string(),
    featured: z.boolean().default(false),
    readingTime: z.string(),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    year: z.string(),
    role: z.string(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    cover: z.string(),
    accent: z.enum(['lime', 'cobalt', 'coral', 'sky']).default('lime'),
    order: z.number(),
    status: z.string(),
    demo: z
      .object({
        label: z.string(),
        href: z.string(),
      })
      .optional(),
    metrics: z
      .array(
        z.object({
          value: z.string(),
          label: z.string(),
        }),
      )
      .default([]),
  }),
});

export const collections = { blog, projects };
