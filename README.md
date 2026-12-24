# PR Review Map

Paste a GitHub pull request link and get an interactive review: a verdict, a map of the files, a spoken tour and findings with evidence. It runs on your own computer, and you make the final decision.

This is work in progress. So far you can import a `review.json` file and read the review: the verdict, a map of the change, a guided tour, the findings and a file checklist that remembers what you have read. The home page has an example to try. You can also paste a pull request link and let an AI model of your choice review it. A second AI call then tries to disprove each finding, and only the confirmed ones are shown.

## Setup

You need Node 26 and pnpm 12. SQLite is compiled during the install, so you also need build tools:

- Ubuntu: `sudo apt install build-essential python3`
- macOS: `xcode-select --install`
- Windows: Visual Studio Build Tools with the C++ workload

```sh
pnpm install
pnpm dev
```

Then open http://127.0.0.1:5180.

## AI models

Reviews need one AI key. Everything else works without it.

1. Copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`, `OPENROUTER_API_KEY` or both.
2. Start the app again, open Settings and choose a provider and a model.
   Any other provider with an OpenAI-compatible API works too: add its address and the name of its key variable under "Other providers".
3. Use "Test this model" before you trust it. The test sends a small made-up change, never your code.

Private repositories go only to a paid Gemini key or to a provider you have approved in the settings, and the app asks first. They are never sent to OpenRouter. Free models are often busy. The app then keeps the finished work and tries again a few times.

## Checks

`pnpm check` runs types, lint, tests and the build. `pnpm start` runs the built app.

`pnpm test:e2e` checks the app in Chrome at three sizes and in both themes, including accessibility. It needs Chrome installed, and port 5180 must be free, so stop the app first.

## Demo

`pnpm demo:build` makes a read-only page of the example review in `apps/web/build-demo`. It needs no server, worker or keys, so any static host can serve it, also from a subfolder. Opening the file directly doesn't work, because browsers block scripts there.

If your host lets you set headers, add `Content-Security-Policy: frame-ancestors 'none'` so other sites can't embed the page. The rest of the policy is already in the page.

## Comparing models

`pnpm eval --provider openrouter --model name:free` reviews a public pull request with four known problems, and shows how many requests it may need before it sends any. Only free models are allowed, and its requests count towards your daily limit. If a limit stops it, run the same command again to go on.

`pnpm eval --score` then asks you which findings are right. The results are in [evals/README.md](evals/README.md). Add more examples in `evals/examples.json`.

## Your data

Reviews are kept in `.pr-review-map` in your home folder. To use another folder, copy `.env.example` to `.env` and set `DATA_DIR`.

## Licence

[MIT](LICENSE)
