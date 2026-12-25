# Decisions

## Fixed address

The app listens on `127.0.0.1:5180` and refuses any other Host header, so another website can't reach it through the browser. `localhost` redirects there, because SvelteKit accepts form posts from one origin only. The port is set in `apps/web/src/lib/server/address.ts` and in the web app's `start` script.

## Strict content security policy from the start

Inline styles are blocked, so the page can't quietly come to depend on them. Adding this later would mean reworking the markup. The one exception is SvelteKit's own route announcer, allowed by the hash of its exact style.

## TypeScript source in shared packages

`packages/core` exports its `.ts` files directly. Vite and Node can both read them, so there is no build step to keep in sync.

## One schema for every review

`ReviewResult` in `packages/core` checks the shape, the size limits and the links between parts, such as totals, paths and map arrows. Imported files and AI output go through the same checks, so a bad review is refused before it is saved. Checks that need git, such as line numbers and evidence, belong to the collector.

## SQLite

One person uses the app on one computer, so a single file is enough and there is nothing to start. WAL mode lets the web app and the future worker use it together. `pnpm dev` and `pnpm start` run the migrations once before anything else opens the file.

## Pages use the same API

Importing and deleting go through `/api/reviews`, so there is one place that checks the input. Imports must be sent as `application/json`, which another website can't do without the browser asking the app first.

## Ticks are saved one at a time

The page sends only what changed, such as one file marked as read. Two open tabs then don't undo each other's ticks, which would happen if each sent its whole list.

## Language in a cookie

Addresses stay the same in every language, so a link to a review doesn't depend on who opens it. English is the default.

## The tour uses only voices on this computer

Some browser voices, such as Google's in Chrome, work by sending the text to a server. The tour could describe private code, so it skips those voices and moves on by timer when there is no local one.

## A small map instead of a graph library

The boxes are normal HTML buttons in a grid, so they work with a keyboard and on a phone. Only the lines are SVG, and they are hidden on small screens. The same links are always listed as text.

## Reading a pull request without checking it out

The two commits are fetched into a bare temporary folder and read with git commands, so no file from the pull request is ever written as a real file or run. Hooks, submodules, LFS and the user's own git settings are turned off. The folder is removed when the work ends, also after an error.

## Hiding too much rather than too little

Secrets are replaced before text is stored or sent to an AI. Pattern matching can't find every secret, and it sometimes hides a harmless value. A harmless value is the better mistake. Code could be hidden the same way, so a file with something that looks like a private key counts as not fully read.

## A separate worker with a queue in SQLite

Reviews run in their own process, so closing the browser or an error in a review doesn't stop the app. The worker holds a job for 30 seconds at a time and keeps renewing that. If it crashes, the job becomes free and is tried again, at most three times. The queue is a table, so there is no Redis to install. It runs up to three reviews at once, and the others wait in line. They all count towards the same request limits.

## Several providers, one model at a time

Many providers share the OpenAI format, so one adapter with a base URL and a key covers them all, and a new provider needs no code. It uses plain `fetch`, because the app needs only two requests from the API and an SDK would add a lot for that. No provider is built in. Several can be saved, each with its own key and model, and new reviews use the active one. One model does the whole review, which keeps the setup short. A review keeps the provider it was started with, so switching never sends its code somewhere else.

The app has no price list. It counts the cost only when the provider sends it, so the monthly limit can't protect against the others. The request limits always apply.

## OpenCode is left out

Its free models work only inside the OpenCode app, and other apps get an error without a paid plan. Pretending to be that app would be wrong, so it isn't offered.

## Code decides, the AI describes

Totals, line numbers, the risk of a file with a high finding and the final decision come from code. A finding is dropped when its quoted lines aren't in the file, so a made-up quote never reaches the page. The dropped ones are saved with the reason.

## The model sees text with the secrets already removed

Git only says which lines changed. The lines themselves come from the same reader that hides secrets, so a secret that starts outside the shown lines is still hidden, and line numbers match the file.

## Every error says what to do next

A busy model, a reached limit, a wrong key and ended free use look alike as status codes, so the adapters read the error itself. Waiting for a known reset doesn't count as a failed attempt. A limit that ends within a minute is waited out in place, because stopping would start the same step again. A busy model does, because failed requests also use up the free daily limit.

## Finished groups are saved

Each group of files is saved as soon as its review is done and deleted when the whole review is ready. A retry or "Continue" doesn't pay for the same work twice.

## Keys stay in .env

The settings store only the name of a key's variable. That name must end in `_API_KEY`, so a typing mistake can't send the GitHub token to an AI provider. The file is read again for each use, so a new key works without a restart.

## A second AI call checks the findings

The reviewer can be sure and still wrong. The verifier starts without the first conversation and is asked to disprove each finding, which works better than asking a model to doubt itself. Only confirmed findings are shown. Uncertain ones are listed under gaps, and a missing answer counts as uncertain.

## Code finds the callers, not the AI

Some models never use the file reader, so they miss code that a change breaks elsewhere. The app takes the names of the changed functions, looks for them in unchanged code and shows the matching lines to the reviewer. This costs no AI requests. It matches names, not meaning, so it skips very common ones and may show an unrelated function with the same name.

## The headline is written after the check

The title and reason come with the map, once wrong findings are gone. Otherwise the headline could warn about a problem that was dropped. A map that points to missing files or boxes is sent back once. If it is still wrong, the review is saved without a map.

## A review keeps its commit

Commits are fetched by id, so a push during a review changes nothing. The page then says that the review is out of date. GitHub is asked at most once every five minutes, with an ETag, and the saved review opens without internet.

## The same review isn't paid for twice

A finished review is opened again when the commits, `REVIEW.md`, language, prompts and model are the same. "Review again" makes a new one.

## Progress is read from the database

The worker is a separate process, so the server looks for changes every second and sends them as server-sent events. If the connection drops, the page checks every three seconds.

## A person scores the model comparison

A finding near a known problem may still describe something else, so the line number only suggests a match and a person confirms it. Every run also gets one wrong finding on purpose, added after the reviewer's last answer, to see if the real verifier drops it. The models never see the list of known problems.

## The demo has its own routes

The demo is built from a separate small set of routes, so the API, settings and database code can't end up in it. It uses the same review components, without the parts that save. Filters live in the address, which isn't known during the build, so the page shows the verdict first and the rest once it has loaded.

## Only an invented project in the demo

The demo review is about a made-up project, so it contains nobody else's code and needs no attribution.

## Code colours without HTML from the highlighter

Shiki runs on the server and only says which part of the code is a keyword, a string and so on. The page prints those parts as plain text with its own classes, so it needs no `{@html}` and no inline styles. Code that is very long or slow to read is shown without colours, so a hostile review can't hold up the page.

## The Bangla font comes with the app

Many computers have no good Bangla font, and loading one from another website would tell that site when the app is used. Only Bangla letters use it, so an English page doesn't download it.
