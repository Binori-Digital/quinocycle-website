import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Scheduled blog posts (drip publishing).
// Each markdown file in src/content/posts/ carries a `date` (YYYY-MM-DD, MYT).
// A post is only built — page, blog index card, sitemap entry — once that date
// arrives. The GitHub Actions workflow rebuilds the site every night just after
// midnight MYT, so each post goes live automatically on its day.
// To preview unpublished posts locally: PREVIEW_ALL=1 npm run build

// Frontmatter text ends up in <meta> tags, JSON-LD and page markup. Posts go live
// on a schedule, so reject angle brackets (no markup) and only allow hero images
// that live under /images/ on this site — a bad value fails the build instead of
// being published.
const text = z.string().refine((s) => !/[<>]/.test(s), { message: 'must not contain < or >' });
const localImage = z.string().regex(/^\/images\/[\w\-./]+$/, 'must be a path under /images/');

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: text,
    description: text,                 // meta description + blog-index excerpt
    category: text,                    // must match a category in blog/index.astro
    img: localImage,                   // hero image path under /images/
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // go-live date (MYT)
    readTime: text,                    // e.g. "8 min"
    lang: z.enum(['en', 'ms', 'zh', 'ko', 'ja']).default('en'),
    keywords: z.array(text).default([]),
    directAnswer: text,                // 40–60 word AEO answer, rendered at #direct-answer
    faqs: z.array(z.object({ q: text, a: text })).default([]),
  }),
});

export const collections = { posts };

// Shared helper: "today" in Malaysia time (UTC+8), as YYYY-MM-DD.
export const todayMYT = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);

// True when a post should be visible in this build.
export const isLive = (date: string) => process.env.PREVIEW_ALL === '1' || date <= todayMYT();
