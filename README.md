# PR Review Map

Paste a GitHub pull request link and get an interactive review: a verdict, a map of the files, a spoken tour and findings with evidence. It runs on your own computer, and you make the final decision.

This is work in progress. So far there is only an empty page.

## Setup

You need Node 26 and pnpm 12.

```sh
pnpm install
pnpm dev
```

Then open http://127.0.0.1:5180.

`pnpm check` runs types, lint, tests and the build. `pnpm start` runs the built app.
