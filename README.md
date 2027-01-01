# Statistics for Cut

Receives one anonymous report per run from the game and shows them on a page with charts, behind a password. It runs on Cloudflare (a Worker with a D1 database). What is counted, and what is not, is in [privacy.html](../privacy.html).

Nothing is counted until the address of a receiver is filled in as `WHERE` in [src/count.js](../src/count.js).

## Setting it up

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/FWeynschenk/cut/tree/main/stats)

1. Press the button and sign in to Cloudflare.
2. Choose a password of at least 12 characters for `PASSWORD`. Keep it to yourself.
3. Open the address you get (it ends in `workers.dev`) and sign in with that password.
4. Put the address, without a slash at the end, in `WHERE` in `src/count.js`.

Or from this folder: `npm install`, `npx wrangler deploy`, `npx wrangler secret put PASSWORD`.

## Trying it here

Put `PASSWORD="something-long-enough"` in `.dev.vars` and run `npx wrangler dev`. Reports are only accepted from the address in `GAME` (see `wrangler.jsonc`).

## How it protects itself

- Only reports from the game's own site are accepted, and only fields and words that are known. Everything else is refused.
- At most 20 reports a minute from one address and 5000 a day in total. Addresses are not stored.
- Reports older than a year are deleted every night.
- Somebody who wants to can still send made-up reports: the game runs in the browser, so that cannot be ruled out.
