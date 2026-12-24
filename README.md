# PR Review Map

Paste a GitHub pull request link and get an interactive review: a verdict, a map of the change, a guided tour, and findings with evidence. It runs on your own computer, and you make the final decision.

![A review of an example pull request: the verdict, a box opened on the map, the tour, a finding with its evidence and the file list](docs/demo.gif)

- **Verdict first.** It says how many lines need close reading, and why.
- **Findings with proof.** Each one quotes the code. A second AI call tries to disprove it, and only confirmed findings are shown.
- **Honest about gaps.** The review lists what it couldn't check.
- **Your choice of AI.** Gemini, OpenRouter's free models, or any provider with an OpenAI-compatible API.

The app is in English or Bangla, works on a phone-sized screen and with a keyboard, and has a dark theme.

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

Choose "Open the example review" to look around without an AI key.

Setup is tested on Linux only. The macOS and Windows steps are not tested yet.

## AI models

Reviews need one AI key. Everything else works without it.

1. Copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`, `OPENROUTER_API_KEY` or both.
2. Start the app again, open Settings and choose a provider and a model.
   Any other provider with an OpenAI-compatible API works too: add its address and the name of its key variable under "Other providers".
3. Use "Test this model" before you trust it. The test sends a small made-up change, never your code.

Private repositories go only to a paid Gemini key or to a provider you have approved in the settings, and the app asks first. They are never sent to OpenRouter. Free models are often busy. The app then keeps the finished work and tries again a few times.

A GitHub login is optional for public pull requests. The app uses `GITHUB_TOKEN` or your `gh` login if you have one, and needs one of them for private repositories.

## How it works

```mermaid
flowchart LR
    browser[Browser] <--> web[Web app<br>SvelteKit]
    web <--> db[(SQLite)]
    db <--> worker[Worker]
    worker -->|reads commits| github[GitHub]
    web -->|checks for new commits| github
    worker -->|sends code with secrets hidden| ai[AI provider]
```

The web app only adds a job to the database. The worker does the review, so it goes on when the browser is closed:

1. **Collect.** Fetch the two commits, list the changes and hide secrets.
2. **Look for callers.** Search the unchanged code for the names of changed functions.
3. **Analyze.** Send the files to the AI in groups, then ask for an overview.
4. **Check.** Drop findings whose quoted code isn't in the file, then let a second AI call try to disprove the rest.
5. **Draw.** Make the map, the tour and the headline from what is left.

| Folder             | What it does                                  |
| ------------------ | --------------------------------------------- |
| `apps/web`         | Pages, API and the static demo                |
| `apps/worker`      | Runs the reviews                              |
| `apps/eval`        | Compares AI models                            |
| `packages/core`    | The review format and its checks              |
| `packages/collect` | Reads pull requests and hides secrets         |
| `packages/review`  | Prompts, AI providers and building the review |
| `packages/db`      | Database, job queue and usage                 |

## Main decisions

- **Code decides, the AI describes.** Totals, line numbers and the final decision come from code, not from the model.
- **SQLite and one worker.** One person uses the app on one computer, so there is no server or queue to install.
- **Two adapters for all providers.** A new OpenAI-compatible provider needs only settings.
- **Finished work is kept.** A retry after a limit or a crash doesn't pay for the same step twice.

The reasons, and the rest of the choices, are in [DECISIONS.md](DECISIONS.md).

## Security

A pull request can contain hostile code and text, so the app treats all of it as untrusted.

- **Nothing from the pull request is run.** Commits go into a bare temporary folder, with git hooks, submodules and LFS turned off.
- **The AI can only read files of that one commit.** It has no shell, no internet and no way to write to GitHub. It is told to report instructions hidden in a pull request, not to follow them.
- **Secrets are hidden** before text is saved or sent. This relies on patterns, so it can miss some.
- **The page is locked down.** All review text is shown as plain text, under a strict content security policy.
- **The app listens on `127.0.0.1` only** and refuses requests meant for another host.
- **Keys stay in `.env`.** The database stores only their names.

## Model comparison

`pnpm eval` reviews a public pull request with four known problems, and adds one wrong finding to see if the check drops it. A person decides which findings are right.

| Model                        | Known problems found | Wrong findings | Planted finding | Requests | Cost | Time   |
| ---------------------------- | -------------------- | -------------- | --------------- | -------- | ---- | ------ |
| Nemotron 3.5 Super VL (free) | 1 of 4               | 0              | dropped         | 13       | $0   | 34 min |

This is one run of one model, so it says little about how good the model is. It does show that a review can miss real problems. The full results are in [evals/README.md](evals/README.md).

To run it yourself:

`pnpm eval --provider openrouter --model name:free` shows how many requests it may need before it sends any. Only free models are allowed, and its requests count towards your daily limit. If a limit stops it, run the same command again to go on.

`pnpm eval --score` then asks you which findings are right. Add more examples in `evals/examples.json`.

## Known limits

- **It can miss problems.** Use it to decide where to look, not instead of reading the code.
- **It reads code but never runs it.** Tests are read, not started.
- **Free models are slow and often busy.** A review can take minutes or stop at a daily limit.
- **Callers are matched by name.** An unrelated function with the same name may show up.
- **Very large pull requests** need your permission above 300 files or 30,000 lines.
- **GitHub only**, and it never posts to the pull request. You copy the findings yourself.

## Checks

`pnpm check` runs types, lint, tests and the build. Stop `pnpm dev` first, because a build replaces files it is using. `pnpm start` runs the built app.

`pnpm test:e2e` checks the app in Chrome at three sizes and in both themes, including accessibility. It needs Chrome installed, and port 5180 must be free, so stop the app first.

## Demo

`pnpm demo:build` makes a read-only page of the example review in `apps/web/build-demo`. It needs no server, worker or keys, so any static host can serve it, also from a subfolder. Opening the file directly doesn't work, because browsers block scripts there.

If your host lets you set headers, add `Content-Security-Policy: frame-ancestors 'none'` so other sites can't embed the page. The rest of the policy is already in the page.

## Your data

Reviews are kept in `.pr-review-map` in your home folder. To use another folder, copy `.env.example` to `.env` and set `DATA_DIR`.

## How it was built

Claude Code wrote most of the code from my spec, one step at a time. I approved each plan and merged each pull request.

## Licence

[MIT](LICENSE). The included Bangla font, Noto Sans Bengali, is under the [SIL Open Font License](https://openfontlicense.org).
