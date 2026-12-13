# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

The application is a copy of the open-source Cypress Real World App (MIT, `cypress-io/cypress-realworld-app` at commit `0729f68`), a peer-to-peer payment app, brought in without its git history and without its `.github/` and `.circleci/` folders. `README.md` is the upstream one. On top of it sits a BMad Method install (v7.2.1, modules Core Tools, Method and Toolsmith) targeting Claude Code.

The app needs Node 22 or 24, but this machine's default `node` is 20. Node 22 is installed keg-only through Homebrew, so prefix the PATH in every shell that runs `yarn`:

```sh
export PATH=/opt/homebrew/opt/node@22/bin:$PATH
```

Seeded users log in with the password from `SEED_DEFAULT_USER_PASSWORD` in `.env`; list usernames with `yarn list:dev:users`.

## App commands

```sh
yarn install            # postinstall runs husky and patch-package
yarn dev                # Vite frontend on :3000 + Express API on :3001 (ports in .env)
yarn lint               # eslint + prettier --check
yarn types              # tsc --noEmit
yarn test:unit:ci       # Vitest, single run (yarn test:unit watches)
yarn vitest --run src/__tests__/transactions.test.ts   # one test file
yarn test:api           # Cypress API specs; needs the app running
yarn test:headless      # full Cypress run; slow
```

`yarn test` opens the interactive Cypress UI, so do not use it for unattended checks.

## App architecture

- `src/` — React + TypeScript frontend; state lives in XState machines under `src/machines/`.
- `backend/` — Express API, one `*-routes.ts` file per resource, with `database.ts` as the data layer over lowdb.
- `data/database.json` — the whole database, a local JSON file. `yarn dev` and `yarn start` overwrite it from `data/database-seed.json` every time, so data changes do not survive a restart; change the seed if they must.
- Tests: Vitest unit tests in `src/__tests__/` and `src/utils/__tests__/`; Cypress specs in `cypress/tests/{api,ui}`.
- `amplify/`, `src/index.{auth0,okta,cognito,google}.tsx` and `cypress/tests/ui-auth-providers/` are optional third-party auth variants, not used by the default `yarn dev`.

## BMad

BMad was installed but **not set up**: `_bmad/` does not exist yet. Saying `bmad setup` (the `bmad` skill) creates it and asks the project config questions. Most BMad skills resolve `{project-root}` as the nearest folder containing `_bmad/`, so they will offer setup first until that is done.

## Context outside the repo

This is the generic sample repo for a live demo of an agentic SDLC harness. The purpose, the demo journey it must support and the session rules are in `../CLAUDE.md` and the notes beside it, which are outside version control; read them before proposing what to build.

This repo has a GitHub remote, so treat every commit as public: no real employer or client names, internal screens or client-specific patterns — use generic wording such as "a large retail bank".

## BMad layout

- `.claude/skills/` — installed skills, owned by the installer. Do not edit them by hand; they are overwritten on update and hash-tracked in `skills-lock.json` (source `bmad-code-org/BMAD-METHOD`, pinned by commit).
  - `bmad` is the router and installation manager; its `scripts/*.py` do the real work and are run with `uv run`.
  - `bmad-agent-*` are personas (analyst, pm, po, ux-designer, architect, dev). `bmad-build`, `bmad-code-review`, `bmad-walkthrough` and similar are step-file workflows (`workflow.md` + `step-NN-*.md`).
  - `bmod-*` folders are module records (metadata, roster, migrations), never invoked.
- `_bmad/` (after setup) — `config.toml` is setup-owned; never edit it directly.
- `_bmad/custom/` — the only place for customization: `<skill>.toml`, `rules.toml`, `config.toml` are committed team overrides; `*.user.toml` are personal and gitignored. Use the `bmad-customize` skill, which reads each skill's `customize.toml` to see what is overridable.
- `_bmad-output/` — default output folder for BMad artifacts (briefs, PRDs, plans).
- `AGENTS.md` — `bmad-project-context` maintains a rules block there between `<!-- bmad:context -->` markers. If it is created, import it here with `@AGENTS.md` rather than duplicating rules.

## Commands

BMad's installer needs Node >= 22, and this machine's default Node is 20. Run it under a temporary Node 22:

```sh
npx -y -p node@22 -p bmad-method@latest bmad-method status
npx -y -p node@22 -p bmad-method@latest bmad-method update
npx -y -p node@22 -p bmad-method@latest bmad-method install -m method,toolsmith -t claude-code -y
```

`uv` is required by every BMad script (`uv run .claude/skills/bmad/scripts/<name>.py`); the scripts must not be replaced by writing `_bmad/` manually.
