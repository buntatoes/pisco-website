# pisco-website

[![License: All Rights Reserved](https://img.shields.io/badge/License-All%20Rights%20Reserved-black.svg)](LICENSE)

Website repository for [pisco.lol](https://pisco.lol) — a photo gallery and field guide to Pisco, its history, production methods across Peru and Chile, and classic Pisco Sour proportions, deployed on Cloudflare Workers.

## Layout

- `site/`: Static assets (`index.html`, `styles.css`, `app.js`, `data.js`, `404.html`, `favicon.svg`, `_headers`, `assets/`) and Worker entrypoint (`site/worker/index.js`).
- `THIRD_PARTY_NOTICES.txt`: Full attribution, source links, and license details for the Wikimedia Commons photographs in `site/assets/photos/` and `site/assets/og-card.jpg`.
- `wrangler.jsonc`: Cloudflare Workers + Static Assets configuration targeting `pisco.lol` and `www.pisco.lol`.
- `.github/workflows/deploy-site.yml`: Automated Cloudflare Workers deployment workflow.

## Local Development

Preview static assets locally:

```sh
python3 -m http.server 8080 --directory site
```

Or run the Cloudflare Worker + Static Assets runtime with Wrangler:

```sh
npx wrangler@4 dev
```

## Deploy

```sh
npx wrangler@4 deploy
```

Or push to `main` once `CLOUDFLARE_API_TOKEN` is configured in GitHub repository secrets.

## Attribution

Brought to you by, the H Project ([h-lang.dev](https://h-lang.dev)).

Copyright (c) 2026 buntatoes. All rights reserved. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).
