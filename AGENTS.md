# AGENTS.md

Rules for people and agents who change this repository.

## Tooling

- Use the Node version in `.node-version` and `pnpm` from the repository root. Do not use `npx`, `pnpm dlx`, or `corepack`.
- `pnpm install` installs dependencies and points `core.hooksPath` at `.git-hooks/`.
- `pnpm run check` runs formatting, lint, the type check, the path and release-kit checks, `generate:check`, and a content scan of tracked files.
- `pnpm test` runs the Vitest suite under `test/repo/`. `pnpm run cover` runs it with coverage. `pnpm run test:fuzz-harnesses` runs the fuzz harnesses.
- `pnpm run type` type-checks the repository and the release-kit.
- `pnpm run fix` applies lint fixes and formatting.

## Socket deployments

- Local runs talk to production unless `SOCKET_MCP_URL` or `SOCKET_CLI_API_BASE_URL` is set, in the environment or in a gitignored `.env.local` (see `.env.example`). The API tests and the Socket CLI read them. Generation ignores them, so committed files always name production.
- Never commit the address of a deployment other than production, and never name one in a file, commit, issue, or pull request. The scans in `pnpm run check` and `pre-commit` reject `socket.dev` hosts other than the public ones and any host set in those variables.

## Generated artifacts

- `pnpm run generate` inlines shared sections into the skills and rebuilds the `README.md` skills table. `skills/_shared/docs/agent-sign-in.md` is hand-maintained: keep its table in step with how each agent connects to the Socket MCP server.

## Skills

- Each skill is `skills/<name>/SKILL.md`, directly under `skills/`: some agents load skills from only that one level, so discovery rejects a nested `SKILL.md`. Its frontmatter `metadata` sets `category` (the README table group) and `requires` (comma-separated skills it needs, such as `socket-connect` for skills that use the MCP server). Every script finds skills through `scripts/repo/lib/skills.mts`.
- Text that more than one skill needs lives once in `skills/_shared/docs/<name>.md` and is inlined between `<!-- BEGIN_SECTION:<name>.md -->` and `<!-- END_SECTION:<name>.md -->` markers.

## Commits

- Use Conventional Commits: `<type>(<scope>): <description>`, lowercase. The `commit-msg` hook enforces this.
- Do not add AI attribution lines or trailers to commits or pull requests.
- Keep pull requests small: one logical change each.

## Content

- This repository is public. Do not commit secrets, tokens, personal home paths, or customer names. The `pre-commit` hook and `pnpm run check` scan for secrets and personal home paths.
- Default to no code comments. Write comments that describe the present state of the code.
- Name test fixtures with fictional names.
