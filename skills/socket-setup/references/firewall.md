# Firewall Setup

## Installing sfw per Package Manager

| Package Manager | Install sfw                                                   |
| --------------- | ------------------------------------------------------------- |
| npm             | `npm install -g sfw`                                          |
| pnpm            | `pnpm add -g sfw`                                             |
| bun             | `bun add -g sfw`                                              |
| Standalone      | Install a verified `sfw` release for the runner’s OS and CPU. |

For runners without npm, pin the binary version and verify its SHA-256 against a trusted release checksum before adding it to `PATH`. Stop if the checksum is missing or differs.

## GitHub Actions

- Use SocketDev/action@v1
- Free tier: mode: firewall-free (no socket-token needed)
- Enterprise: mode: firewall, socket-token: ${{ secrets.SOCKET_API_KEY }}
- Insert after actions/checkout, before install steps
- Prefix install commands with sfw (sfw npm install, sfw pip install, etc.)
- Guide user to set up GitHub secret if enterprise
- If GitHub: also offer to install the Socket Security GitHub App
  (github.com/apps/socket-security) for automatic PR scanning

## GitLab CI

- Add a `before_script` or dedicated stage to install `sfw`
- Install via npm: `npm install -g sfw`
- Or use the verified standalone release above.

- Prefix install commands with sfw (`sfw npm install`, `sfw pip install`, etc.)
- Enterprise: set `SOCKET_CLI_API_TOKEN` as CI/CD variable in GitLab settings

## Bitbucket Pipelines

- Install the verified standalone release in a pipeline step.

- Prefix install commands with sfw
- Enterprise: set `SOCKET_CLI_API_TOKEN` as repository variable

## Generic CI/CD

- Install the verified standalone release for the runner.

- Or install via npm: `npm install -g sfw`
- Prefix install commands with sfw
- Set `SOCKET_CLI_API_TOKEN` as env var for enterprise

## Local Development

- `npm install -g sfw` (or standalone binary as above)
- Usage: `sfw npm install`, `sfw pip install`, etc.
