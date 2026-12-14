# Security audit — quinocycle-website

**Date:** 14 December 2026 · **Scope:** this repository (Astro static site for
www.quinocycle.com.my, deployed to GitHub Pages) at commit `9440b02`, including
all 61 commits of history, the build pipeline, dependencies, and a passive look
at the live site.

**Method:** five parallel reviewers, one per layer (secrets and repo hygiene,
dependencies, CI/CD, application code, hosting/HTTP). Every finding below was
re-checked against the code before being listed.

## Summary

No secrets, no exploitable vulnerability, and nothing a site visitor can abuse
were found. The site has no server code, no login, no form backend and no
third-party scripts. The real weaknesses were an end-of-life framework with
known advisories, a deploy pipeline with more privilege than it needs, and
missing defence-in-depth (no CSP, unescaped structured data).

| Severity | Found | Fixed in this PR | Accepted (with reason) | Needs owner action |
|---|---|---|---|---|
| High | 1 | 1 | 0 | 0 |
| Medium | 7 | 5 | 0 | 2 |
| Low | 17 | 14 | 2 | 1 |
| Info | 9 | 1 | 2 | 6 |

Not in scope: the OpenCart shop (shop.quinocycle.com), the ERP platform, DNS
and email records, and GitHub/Cloudflare account settings (not reachable from
the audit environment — listed under owner actions).

## Findings

Status: **Fixed** = changed in this PR · **Owner** = needs a setting changed
outside the repo · **Accepted** = left as is, with the reason.

### Dependencies

| ID | Sev | Finding | Status |
|---|---|---|---|
| D1 | High | Astro 4.16.19 is an end-of-life line with 20 open advisories (one rated critical: RCE through AVIF image optimisation, GHSA-26w7-cxv4-gfx2). None is reachable today — the site uses no image optimisation, SSR, server islands or MDX — but no fix will ever ship for 4.x. | **Fixed** — upgraded to Astro 7.5.1 |
| D2 | Medium | 8 build-time packages with advisories (devalue, js-yaml, postcss, source-map-js, nanoid, browserslist, baseline-browser-mapping, postcss-selector-parser). | **Fixed** — `npm audit fix` |
| D3 | Medium | vite 5, esbuild 0.21, sharp 0.33, zod 3 and @astrojs/sitemap 3.2.1 advisories (dev-server or unused at build), only fixable with the Astro major upgrade. | **Fixed** with D1 |
| D4 | Low | `package.json` had no `"private": true` (an accidental `npm publish` would upload the site source) and no `engines`. | **Fixed** |
| D5 | Low | `css-what` (via `svgo`, via Astro) — 4 moderate advisories, build-time SVG optimisation only, no compatible fix upstream yet. | **Accepted** — Dependabot will pick up the fix |

`npm audit`: 15 vulnerable packages (1 critical, 11 high, 3 moderate) before →
4 moderate (D5) after.

### CI/CD

| ID | Sev | Finding | Status |
|---|---|---|---|
| C1 | Medium | `master` is unprotected and every push deploys to production. The one ruleset ("Q RULE") is disabled and targets no branch. | **Owner** |
| C2 | Medium | All four GitHub Actions referenced by mutable tags (`@v4`), in a job that can publish the site. | **Fixed** — pinned to commit SHAs |
| C3 | Medium | Build ran on end-of-life Node 20; actions used the retiring node20 runtime. | **Fixed** — Node 22, current action versions |
| C4 | Low | The build job (which runs 450 third-party packages) held `pages: write` and `id-token: write`; checkout left the token on disk; install scripts ran in CI. | **Fixed** — per-job permissions, `persist-credentials: false`, `npm ci --ignore-scripts` |
| C5 | Low | No Dependabot config, no `SECURITY.md`, no build check on pull requests, no job timeouts. | **Fixed** |
| C6 | Low | The nightly cron redeploys with no content change (all scheduled posts are already live). GitHub also auto-disables schedules after 60 days without repo activity. | **Accepted** — kept, because scheduled posts depend on it; remove the `schedule:` block if drip-publishing is finished |
| C7 | Info | Five stale `claude/*` branches and open PR #1 carry an older workflow. | **Owner** — delete or merge |

### Application code

| ID | Sev | Finding | Status |
|---|---|---|---|
| A1 | Medium | No Content-Security-Policy or referrer policy anywhere. | **Fixed** — meta CSP + referrer policy in `Layout.astro` (see H1 for what a meta tag cannot do) |
| A2 | Low | 627 JSON-LD blocks emitted with `set:html={JSON.stringify(...)}`. A `</script>` in a post title or FAQ answer would break out of the block and run as markup. Posts publish on a schedule with no review step. | **Fixed** — shared `jsonLd()` helper escapes `<`, `>`, `&` |
| A3 | Low | Post frontmatter validated only as "any string"; `img` accepted any URL. | **Fixed** — schema rejects `<`/`>` and requires `/images/...` paths; a bad post now fails the build |
| A4 | Low | Cart rows in `shop.astro` and `used-carton-boxes.astro` built with `innerHTML` from product names. Safe with today's catalogue; becomes stored XSS if the catalogue sync from the shop is ever automated. | **Fixed** — values are escaped |
| A5 | Low | Homepage FAQ rendered through `set:html` although it contains no markup. | **Fixed** |
| A6 | Low | Contact form had no `method`: if the script failed to load, the browser would submit name, phone and message as a GET query string (browser history, access logs). | **Fixed** — `method="post"` |
| A7 | Low | 15 `target="_blank"` links without `rel="noopener noreferrer"`; 3 `window.open` calls without `noopener`. | **Fixed** |
| A8 | Info | Three area pages (`kotak-pindah-rumah/bangi`, `cyberjaya`, `klang`) still use `set:html` for FAQ answers that contain hard-coded links. | **Accepted** — literals in the same file |
| A9 | Info | CSP still allows inline scripts and styles (`'unsafe-inline'`): three pages use inline scripts and 144 elements use `style=`. | **Accepted** — tightening needs those refactored first |
| A10 | Info | The privacy page says the site uses analytics cookies; no analytics code exists in the repo. | **Owner** — correct the policy, or confirm where analytics is injected |

### Secrets and repository hygiene

| ID | Sev | Finding | Status |
|---|---|---|---|
| S1 | — | **No secrets** in the working tree or in any of the 61 commits (pattern scan for Google, OpenAI, GitHub, AWS, Slack, private keys, credentialed URLs). | Clean |
| S2 | Low | `.claude/settings.local.json` committed to a public repo: reveals the local Windows username and home path, another project's folder name, and pre-approves `npm install` of any package for anyone who clones the repo. | **Fixed** — removed and ignored. It stays in git history (low sensitivity; rewriting history is optional) |
| S3 | Low | `.gitignore` gaps (`.env.*` variants, key files, backups). | **Fixed** |
| S4 | Low | Stray files in `src/pages/blog/`: `index.astro.backup`, `_test_write.txt`, `new_posts.txt`; dead `generate-sitemap.js` that would publish a second, stale sitemap if run. | **Fixed** — removed |
| S5 | Low | `generate-images.mjs` sent the Gemini API key in the URL and wrote third-party responses straight into `public/` without checking they are images. | **Fixed** — key sent as a header; content-type and file signature checked |
| S6 | Info | A commit message shows a `.git-credentials` file exists in the local working folder. It was never committed. | **Owner** — move to Git Credential Manager; rotate the token if it is a classic PAT |
| S7 | Info | 28 unreferenced images are published. Used-box file names look like the companies the cartons came from, which may reveal supplier relationships. Product PNGs carry ~40 KB of Photoshop metadata each (no GPS, names or paths). | **Owner** — business decision |
| S8 | Info | `PRD.md` (planning document) is public. No credentials or pricing in it. | **Owner** — move if unwanted |

### Hosting and transport

| ID | Sev | Finding | Status |
|---|---|---|---|
| H1 | Medium | Clickjacking protection (`frame-ancestors` / `X-Frame-Options`), HSTS, `X-Content-Type-Options` and `Permissions-Policy` can only be sent as real response headers, which GitHub Pages cannot do. The live `robots.txt` suggests Cloudflare sits in front of the site, where they can be added. Live headers could not be read from the audit environment. | **Owner** |
| H2 | Low | 20 JSON-LD references pointed at the bare domain `quinocycle.com.my`, which did not respond during the audit. | **Fixed** in source (→ `www`); **Owner** to check the apex DNS record |
| H3 | Low | Custom-domain takeover hardening: the domain is not known to be verified at the GitHub account level. | **Owner** |
| H4 | Info | No `security.txt`. | **Fixed** — `/.well-known/security.txt` |
| H5 | Info | The live `robots.txt` is not the repo's file: an edge setting replaces it and blocks ~40 AI crawlers (GPTBot, ClaudeBot, Google-Extended…). Not a vulnerability, but repo changes to `robots.txt` have no effect, and it works against the traffic goal for AI search. | **Owner** — confirm it is intentional |

## What changed in this PR

1. **Framework upgrade:** Astro 4.16 → 7.5.1, `@astrojs/sitemap` 3.2.1 → 3.7.8.
   The retired `@astrojs/tailwind` integration is replaced by Tailwind 3 as a
   PostCSS plugin (same Tailwind version, same config). Content collection moved
   to `src/content.config.ts` (loader API). Two mismatched heading tags that the
   new compiler rejects were corrected.
2. **Pipeline:** actions pinned to SHAs, per-job permissions, Node 22,
   `npm ci --ignore-scripts`, build check on pull requests, timeouts, Dependabot.
3. **Application hardening:** CSP and referrer policy, JSON-LD escaping helper,
   stricter post schema, escaped cart rendering, link and form fixes.
4. **Hygiene:** local settings, backups and dead scripts removed; `.gitignore`
   extended; `SECURITY.md` and `security.txt` added.

### How it was verified

- Clean `npm ci --ignore-scripts` + `astro build`: 252 pages, no errors.
- All 251 pages of the new build compared in a headless browser against the
  Astro 4 build: visible text, links, meta tags, element count and parsed
  JSON-LD are identical on 250 pages. The one difference is a typographic quote
  direction in one Markdown table (`blog/pindah-rumah-checklist-30-hari`).
- Full-page screenshots of 25 pages at 1280 px: differences within rendering
  noise (≤ 0.11 % of pixels).
- 962 JSON-LD blocks parse as valid JSON.
- Seven key pages loaded under the new CSP with no console errors; cart add and
  remove work on both shop pages, and a product name containing
  `<img onerror=…>` renders as text.

**Not verified:** mobile-width screenshots, Google Fonts loading under the CSP
(the audit environment has no access to Google's servers; the policy allows
both font origins), and the GitHub Actions run itself — check the first deploy,
and that `/.well-known/security.txt` is served.

## Owner actions (cannot be done from the repo)

1. **Protect `master`** (C1): enable the ruleset for the default branch —
   require a pull request and the "Build" check, block force-pushes and deletion.
   Restrict the `github-pages` environment to `master`.
2. **Add response headers at the CDN** (H1): `Strict-Transport-Security`,
   `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
   `Permissions-Policy: geolocation=(), camera=(), microphone=()`. Confirm
   "Enforce HTTPS" in GitHub Pages and, on Cloudflare, SSL mode "Full (strict)"
   and "Always Use HTTPS". Check with `curl -sI https://www.quinocycle.com.my/`.
3. **Verify the domain in GitHub** (H3): Settings → Pages → Verified domains.
   Check the apex `quinocycle.com.my` record resolves and redirects to `www` (H2).
4. **Turn on** Dependabot alerts, secret scanning and push protection (free for
   public repos).
5. **Local credentials** (S6): replace the `.git-credentials` file with Git
   Credential Manager; rotate the token.
6. **Decide** on S7 (supplier names in image file names), S8 (`PRD.md`), A10
   (privacy policy wording), H5 (AI-crawler blocking) and C6/C7 (cron, stale
   branches).
7. **DNS/email** (not audited): CAA records, and SPF/DMARC for `quinocycle.com.my`.
