# PR Review Map

Paste a GitHub pull request link and get an interactive review: a verdict, a map of how the files connect, a guided tour, and findings with evidence. It runs locally on your machine, and you make the final decision.

![PR Review Map demo: home, verdict, interactive map, tour, verified findings, file checklist, and dark theme](docs/demo.gif)

- **Verdict first.** See how many lines need close reading, skimming, or low-risk review, computed in code rather than guessed by the model.
- **Interactive map & tour.** Explore layers, connections, and a step-by-step guided tour, with smooth jumps to the file checklist.
- **Verified findings.** Every finding quotes the code; a second AI call tries to disprove it, and filtered-out findings stay inspectable. Copy individual comments (with GitHub suggestion blocks), jump straight to the line on GitHub, or export/import `review.json`.
- **Your choice of AI.** Works with any provider that has an OpenAI-compatible API.
- **Built for daily use.** English and Bangla, Light / Dark / System themes, mobile-friendly, and keyboard-accessible.

## Setup

Requires **Node 26**, **pnpm 12**, and C++ build tools for compiling SQLite (`build-essential python3` on Ubuntu, `xcode-select --install` on macOS, Visual Studio Build Tools on Windows).

```sh
pnpm install
pnpm dev
```

Open **http://127.0.0.1:5180** and click **"Open the example review"** to explore without an API key.

To run live reviews:

1. Copy `.env.example` to `.env` and add your AI provider's key under a name that ends in `_API_KEY`.
2. Start a review. The first time, the app asks for the provider's base URL, its key variable and a model. In **Settings** you can add more providers, switch between them, and change or test the model.
3. Public PRs need no GitHub login. Private repos use `GITHUB_TOKEN` or `gh auth login`, and are only sent to a provider you approved for private code in the settings.

## How it works

```mermaid
flowchart LR
    browser[Browser] <--> web[SvelteKit Web]
    web <--> db[(SQLite)]
    db <--> worker[Worker]
    worker -->|bare git fetch| github[GitHub]
    worker -->|redacted code| ai[AI Provider]
```

The web app queues jobs in SQLite and a separate worker runs the review in five steps, caching finished work so retries never pay twice:

1. **Collect:** fetch the merge base and head commits into a temporary bare repo and redact secrets.
2. **Find callers:** search unchanged code for changed symbol names at zero AI cost.
3. **Analyze:** review files in related groups, then run an overview pass.
4. **Verify:** drop unquoted findings in code, then run a fresh-context AI verifier to disprove the rest.
5. **Draw:** build the map, guided tour, and final headline from confirmed findings.

Architecture trade-offs are documented in [DECISIONS.md](DECISIONS.md).

## Security

Pull request content is treated as untrusted data:

- **No PR code is executed:** commits are read from a bare temp repo with git hooks, submodules, and LFS disabled.
- **Scoped AI access:** the model can only read head-commit files through a path-checked, secret-redacting reader (no shell, internet, or GitHub write access).
- **Redaction before storage:** likely secrets are replaced with `[hidden]` before saving or sending to an AI.
- **Locked-down UI & host:** strict CSP, plain-text rendering, `127.0.0.1`-only listener with host-header checks, and keys kept strictly in `.env`.

## Commands

| Command           | What it does                                                          |
| ----------------- | --------------------------------------------------------------------- |
| `pnpm dev`        | Run migrations, web app, and worker locally                           |
| `pnpm start`      | Run the production build (`pnpm build` first)                         |
| `pnpm check`      | Typecheck, lint, unit tests, build, and static demo build             |
| `pnpm test:e2e`   | Playwright browser & accessibility suite (stop `pnpm dev` first)      |
| `pnpm demo:build` | Build a static read-only demo in `apps/web/build-demo`                |
| `pnpm eval`       | Compare models against known PRs ([evals/README.md](evals/README.md)) |

Reviews are stored in `~/.pr-review-map` (override with `DATA_DIR` in `.env`).

## Licence

[MIT](LICENSE). Bundled Bangla font (Noto Sans Bengali) is under the [SIL Open Font License](https://openfontlicense.org).
