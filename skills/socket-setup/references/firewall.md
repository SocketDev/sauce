# Firewall Setup

## Installing sfw per Package Manager

| Package Manager | Install sfw                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| npm             | `npm install -g sfw`                                                                                                |
| pnpm            | `pnpm add -g sfw`                                                                                                   |
| bun             | `bun add -g sfw`                                                                                                    |
| Standalone      | `curl -fsSL https://socket.dev/download/sfw/latest/{platform} -o /usr/local/bin/sfw && chmod +x /usr/local/bin/sfw` |

Replace `{platform}` with `linux-x64`, `darwin-arm64`, etc. as appropriate.

All Socket tools (sfw, socket-patch, socket CLI) are npm packages. The standalone curl method remains available for CI environments that may not have npm.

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
- Or install standalone binary:

  ```bash
  curl -fsSL https://socket.dev/download/sfw/latest/linux-x64 -o /usr/local/bin/sfw && chmod +x /usr/local/bin/sfw
  ```

- Prefix install commands with sfw (`sfw npm install`, `sfw pip install`, etc.)
- Enterprise: set `SOCKET_CLI_API_TOKEN` as CI/CD variable in GitLab settings

## Bitbucket Pipelines

- Add pipe step to install `sfw` binary:

  ```bash
  curl -fsSL https://socket.dev/download/sfw/latest/linux-x64 -o /usr/local/bin/sfw && chmod +x /usr/local/bin/sfw
  ```

- Prefix install commands with sfw
- Enterprise: set `SOCKET_CLI_API_TOKEN` as repository variable

## Generic CI/CD

- Download `sfw` binary:

  ```bash
  # Linux x64
  curl -fsSL https://socket.dev/download/sfw/latest/linux-x64 -o /usr/local/bin/sfw && chmod +x /usr/local/bin/sfw
  # macOS arm64
  curl -fsSL https://socket.dev/download/sfw/latest/darwin-arm64 -o /usr/local/bin/sfw && chmod +x /usr/local/bin/sfw
  ```

- Or install via npm: `npm install -g sfw`
- Prefix install commands with sfw
- Set `SOCKET_CLI_API_TOKEN` as env var for enterprise

## Local Development

- `npm install -g sfw` (or standalone binary as above)
- Usage: `sfw npm install`, `sfw pip install`, etc.
