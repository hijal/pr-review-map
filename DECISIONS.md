# Decisions

## Fixed address

The app listens on `127.0.0.1:5180` and refuses any other Host header, so another website can't reach it through the browser. `localhost` redirects there, because SvelteKit accepts form posts from one origin only. The port is set in `apps/web/src/lib/server/address.ts` and in the web app's `start` script.

## Strict content security policy from the start

Inline styles are blocked, so the page can't quietly come to depend on them. Adding this later would mean reworking the markup. The one exception is SvelteKit's own route announcer, allowed by the hash of its exact style.

## TypeScript source in shared packages

`packages/core` exports its `.ts` files directly. Vite and Node can both read them, so there is no build step to keep in sync.

## One schema for every review

`ReviewResult` in `packages/core` checks the shape, the size limits and the links between parts, such as totals, paths and map arrows. Imported files and AI output go through the same checks, so a bad review is refused before it is saved. Checks that need git, such as line numbers and evidence, belong to the collector.
