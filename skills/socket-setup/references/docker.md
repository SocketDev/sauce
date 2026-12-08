# Dockerfile Integration

Detect Dockerfiles and edit them directly to integrate Socket's firewall and/or patch tools.

## Step 1: Detect Dockerfiles

Find every Dockerfile in the project:

```shell
find . -type f \( -name 'Dockerfile' -o -name 'Dockerfile.*' -o -name '*.Dockerfile' -o -name 'Containerfile' \) -not -path '*/node_modules/*' -not -path '*/.git/*'
```

Read each file that the command lists and record, per file:

- Each `RUN` line that installs dependencies - `npm ci`, `npm install`, `yarn install`, `pnpm install`, `bun install`, `pip install`, `bundle install`, `cargo build`, `go mod download` - along with its line number and ecosystem
- Whether the file already mentions `sfw`
- Whether the file already mentions `socket-patch`

If no Dockerfiles are found or none contain dependency install steps, skip this section.

## Step 2: Read and Edit Dockerfiles

For each Dockerfile that has install steps, read the file and apply edits directly.

**Determine the mode** based on what the user chose in Step 5 (Firewall, Patches, or both).

**For each install line** recorded in Step 1:

- **Firewall mode**: Insert `RUN npm install -g sfw` on a new line before the install step. Prefix the install command with `sfw` (e.g., `RUN npm ci` → `RUN sfw npm ci`).
- **Patch mode**: Follow Other CI/CD Systems in [SKILL.md](../SKILL.md). For npm and Yarn, pin `@socketsecurity/socket-patch` in devDependencies and copy the updated manifests and lockfile into the build stage. Use `npm ci --include=dev`, `yarn install --frozen-lockfile --production=false` (Classic), or `yarn install --immutable` (Yarn 2+). Run the matching scan and apply commands in that stage before building. For production-only installs, use the verified standalone tool after the final install.
- **Both modes**: Apply both sets of changes (sfw install + prefix before, socket-patch after).

**Rules**:

- Only modify stages that have dependency install steps (multi-stage build awareness - check for `FROM` lines to identify stage boundaries)
- Skip lines that already contain `sfw` or `socket-patch` to ensure idempotency
- Use the appropriate package manager runner for socket-patch (see Package Manager Reference in [SKILL.md](../SKILL.md) for local tools and Other CI/CD Systems for production-only installs)

## Step 3: Present Changes for Approval

Before writing the modified Dockerfile, present the proposed changes to the user and explain each edit:

<details><summary>What each mode inserts, with a before/after Dockerfile example</summary>

- **Firewall**: inserts `RUN npm install -g sfw` before the install step, prefixes the install command with `sfw`
- **Patches**: keeps the patch tool available through the install and runs it before the build

Only write the file after the user approves.

**Example** - a Dockerfile before and after (both modes):

Before:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
```

After:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install -g sfw
RUN sfw npm ci --include=dev
RUN ./node_modules/.bin/socket-patch scan
RUN ./node_modules/.bin/socket-patch apply
COPY . .
RUN npm run build
```

</details>
