---
title: Technical SEO for a 48-page website
description: A social image per post generated at build time, hreflang across different slugs, modification dates and a favicon Google would accept.
date: 2026-12-08
draft: false
kind: SEO
order: 14
stack: [Astro, satori, "@astrojs/sitemap", JSON-LD, Google Search Console, Bing Webmaster Tools]
result: 48 URLs in the sitemap with lastmod and hreflang, one og:image per post, descriptions under 160 characters and the site verified on Google and Bing.
---

## Context

The foundation was good: `canonical`, `hreflang` with `x-default`, `Person` and `BlogPosting`
JSON-LD, sitemap and RSS in two languages, 6 KB of compressed HTML and TTFB under 100 ms. The
audit found the details that separate "correct" from "polished".

## What I changed

**A social image per post.** Every page shared the same `og:image`. On LinkedIn, the main
channel, every case study and postmortem looked the same. It is now generated at build time with
`satori`: title and brand, 1200x630, also used as the JSON-LD `image`.

**Hreflang across different slugs.** `@astrojs/sitemap` pairs languages by path, and `/casos/`
does not match `/en/cases/`: 14 URLs had no alternates in the sitemap. A `serialize` function adds
the pairs.

**Modification dates.** An optional `updated` frontmatter field feeds `dateModified`,
`article:modified_time` and the sitemap `lastmod`.

**Details:**

- The 404 without `canonical` or `og:url`.
- `/index.html` redirects to the trailing-slash URL.
- 13 descriptions trimmed under 160 characters.
- `favicon.ico` and `apple-touch-icon`.

**The favicon Google would not accept.** The `.ico` contained 16, 32 and 48 px, but the link
declared only `32x32`. Google requires 48 px or a multiple: all three sizes are now declared and a
192 px one was added.

## Measuring

- Domain verified in **Search Console** (TXT) and **Bing Webmaster Tools**, with the sitemap
  submitted.
- After moving the site to Workers, checked again: verifications, `robots.txt` with `Sitemap:`,
  all 48 URLs returning 200 with their canonical, and the `www` and `http` redirects.

## What I learned

- Technical SEO is mostly consistency: HTML, sitemap and structured data saying the same thing.
- The platform where content gets shared matters most. For a technical profile that is LinkedIn,
  and its preview matters more than a Lighthouse point.
