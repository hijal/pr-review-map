# PR Review Map

Paste a GitHub pull request link and get an interactive review: a verdict, a map of the files, a spoken tour and findings with evidence. It runs on your own computer, and you make the final decision.

This is work in progress. So far you can import a `review.json` file and read the review: the verdict, a map of the change, a guided tour, the findings and a file checklist that remembers what you have read. The home page has an example to try. You can also paste a pull request link: the app reads the change, but the AI review itself isn't built yet.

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

`pnpm check` runs types, lint, tests and the build. `pnpm start` runs the built app.

`pnpm test:e2e` checks the app in Chrome at three sizes and in both themes, including accessibility. It needs Chrome installed, and port 5180 must be free, so stop the app first.

Reviews are kept in `.pr-review-map` in your home folder. To use another folder, copy `.env.example` to `.env` and set `DATA_DIR`.
