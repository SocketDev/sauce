# Scan Codebase for Install/Build Locations

Before configuring automation, scan the project to find ALL places where dependencies are installed and builds happen:

| Location                        | What to Look For                              |
| ------------------------------- | --------------------------------------------- |
| `package.json` scripts          | `install`, `postinstall`, `build`, `prebuild` |
| CI configs (all formats)        | install steps, build steps                    |
| `Makefile` / `Justfile`         | install and build targets                     |
| `Dockerfile` / `docker-compose` | `RUN install`, `RUN build` layers             |
| Shell scripts (`*.sh`)          | install/build commands                        |
| `pyproject.toml` / `setup.py`   | build system config                           |
| `Cargo.toml`                    | build scripts                                 |

For each location, record the file path, the install command, and where to insert `socket-patch scan` and `socket-patch apply` (after install, before build).

Present findings to the user before making changes.

# Package Manager Reference

For npm and Yarn, install the locked `@socketsecurity/socket-patch` dependency first. Run the local binary from the project root.

| Package Manager | Run socket-patch                                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| npm             | `./node_modules/.bin/socket-patch scan` then `./node_modules/.bin/socket-patch apply`                                                                       |
| pnpm            | `pnpm dlx @socketsecurity/socket-patch scan` then `pnpm dlx @socketsecurity/socket-patch apply`                                                             |
| yarn            | `yarn run socket-patch scan` then `yarn run socket-patch apply`                                                                                             |
| bun             | `bunx @socketsecurity/socket-patch scan` then `bunx @socketsecurity/socket-patch apply`                                                                     |
| deno            | `deno run npm:@socketsecurity/socket-patch scan` then `deno run npm:@socketsecurity/socket-patch apply`                                                     |
| Python          | `pipx run socket-patch scan && pipx run socket-patch apply` (if pipx available), else `pip install socket-patch && socket-patch scan && socket-patch apply` |
| Standalone      | Use a trusted, checksum-verified release then `socket-patch scan && socket-patch apply`                                                                     |
| GitHub Actions  | `SocketDev/action@v1` with `mode: patch` (preferred - handles scan+apply automatically)                                                                     |

The npm and yarn rows run the locked tool, so the project needs `@socketsecurity/socket-patch` pinned in devDependencies (with the lockfile committed) and installed first: `npm ci --include=dev` for npm, and for Yarn the install in Other CI/CD Systems below. The other runners in the table are for a one-off local run. For GitLab, Bitbucket, Docker and other CI, do not fetch the tool at run time: pin it, commit the lockfile, and run the locked `./node_modules/.bin/socket-patch` as the sections below show.

# GitHub Actions (Preferred for GitHub repos)

Use `SocketDev/action@v1` with `mode: patch`:

```yaml
- uses: SocketDev/action@v1
  with:
    mode: patch
    # patch-ecosystems: npm,pypi  (optional: limit to specific ecosystems)
    # patch-dry-run: false        (optional: dry run mode)
```

Place after `actions/checkout`, before install steps. No `socket-token` is needed for patch mode.

# GitLab CI

For npm, pin `@socketsecurity/socket-patch` in devDependencies and commit the lockfile. Run the locked binary after install.

```yaml
before_script:
  - npm ci --include=dev
  - ./node_modules/.bin/socket-patch scan
  - ./node_modules/.bin/socket-patch apply
```

# Bitbucket Pipelines

For npm, pin `@socketsecurity/socket-patch` in devDependencies and commit the lockfile. Run the locked binary after install.

```yaml
script:
  - npm ci --include=dev
  - ./node_modules/.bin/socket-patch scan
  - ./node_modules/.bin/socket-patch apply
```

# Other CI/CD Systems (Jenkins, CircleCI, Travis, Azure, etc.)

For npm and Yarn, pin `@socketsecurity/socket-patch` in the build workspace’s devDependencies and commit the lockfile. Use one install that includes dev tools. Never fetch the tool at run time with an unpinned runner or an install script piped into a shell.

- **npm**: Run `npm ci --include=dev`, then `./node_modules/.bin/socket-patch scan` and `./node_modules/.bin/socket-patch apply` from the project root. `node_modules/.bin` is not on `PATH` in CI shells, so call the binary by path.
- **Yarn Classic**: Run `yarn install --frozen-lockfile --production=false`.
- **Yarn 2+**: Run `yarn install --immutable` without a production-only focus.

For either Yarn version, run `yarn run socket-patch scan` and `yarn run socket-patch apply` in the build workspace. For other ecosystems, install dependencies and use the matching commands in the Package Manager Reference.

Apply patches before building. A fresh install can replace patched files. If a job must omit dev tools, put a verified standalone release on `PATH` and run `socket-patch scan` and `socket-patch apply` after the final install.

# Local Development (npm Projects)

Run `socket-patch setup` to add a postinstall hook to `package.json`:

```shell
socket-patch setup
```

This auto-adds a postinstall hook to your `package.json` scripts that runs `socket-patch scan && socket-patch apply` every time `npm install` runs.

# Dockerfile Patterns

For npm, pin `@socketsecurity/socket-patch` in devDependencies and commit the lockfile. Install it in the build stage, then run the locked binary:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --include=dev
RUN ./node_modules/.bin/socket-patch scan
RUN ./node_modules/.bin/socket-patch apply
COPY . .
RUN npm run build
```

# Makefile Patterns

Add a patch target that runs after install. Adapt commands to match the project's package manager:

```makefile
install:
 npm ci
 socket-patch scan
 socket-patch apply

build: install
 npm run build
```

# Generic Fallback

If the project uses an unusual build system, use the locked `socket-patch` binary where the build supports it, otherwise a trusted, checksum-verified release:

- **Interpreted projects** (Python, Ruby): add `socket-patch scan && socket-patch apply` after `pip install` / `bundle install`
- **Compiled projects** (Rust, Go, Java): add `socket-patch scan && socket-patch apply` after dependency fetch, before compile
- **Containers**: add `RUN socket-patch scan` and `RUN socket-patch apply` layers after the install layer
