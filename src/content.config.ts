import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

const pages = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    image: z
      .object({
        src: z.string(),
        alt: z.string(),
      })
      .optional(),
  }),
})

const blog = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    duration: z.string().optional(),
    cover: z
      .string()
      .optional()
      .transform((val) => {
        if (!val)
          return undefined
        return {
          src: val,
          alt: '',
        }
      }),
    date: z
      .string()
      .or(z.date())
      .transform((val: string | number | Date) =>
        new Date(val).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
      ),
    draft: z.boolean().default(false).optional(),
    lang: z.string().default('en-US').optional(),
    tag: z.string().optional(),
    redirect: z.string().optional(),
    video: z.boolean().default(false).optional(),
    canonical: z.string().optional(),
  }),
})

export const collections = { pages, blog }
