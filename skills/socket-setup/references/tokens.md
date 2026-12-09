# API Token Configuration

Different Socket features use different tokens. For local use, prefer browser sign-in (`/socket-connect` and `socket login`) over API tokens. Use API tokens for CI and other environments that cannot open a browser.

## Token Types

| Token               | Environment Variable           | Used By                               | Required For                                               |
| ------------------- | ------------------------------ | ------------------------------------- | ---------------------------------------------------------- |
| CLI API Token       | `SOCKET_CLI_API_TOKEN`         | Socket CLI (`socket` commands), CI/CD | Enterprise scans, `socket fix`, `socket organization list` |
| Security API Key    | `SOCKET_SECURITY_API_KEY`      | Batch PURL API (`api.socket.dev`)     | Package inspection, license auditing                       |
| GitHub Action Token | `socket-token` (GitHub secret) | `SocketDev/action@v1`                 | Enterprise firewall mode in GitHub Actions                 |

## Creating Tokens

1. Sign in to the Socket dashboard: <https://socket.dev/auth/login>
2. Navigate to your organization's API tokens page: `https://socket.dev/dashboard/org/{ORG}/settings/integrations/api-tokens`
3. Create a new token with the appropriate scope
4. Copy the token value - it is only shown once

## Setting Tokens per CI System

| CI System           | How to Set Secrets                                                            |
| ------------------- | ----------------------------------------------------------------------------- |
| GitHub Actions      | Repository Settings → Secrets and variables → Actions → New repository secret |
| GitLab CI           | Settings → CI/CD → Variables → Add variable (masked, protected)               |
| Bitbucket Pipelines | Repository settings → Repository variables                                    |
| CircleCI            | Project Settings → Environment Variables                                      |
| Jenkins             | Credentials → Add Credentials → Secret text                                   |
| Azure Pipelines     | Pipelines → Library → Variable groups                                         |

## Local Development

For local development, authenticate using one of:

- **Browser sign-in (recommended)**: `/socket-connect` for the agent's Socket MCP tools, and `socket login` for the CLI. The MCP sign-in never needs a pasted token; `socket login` needs one only on CLI releases without browser login, including the current npm release.
- **Environment variable**: Set `SOCKET_CLI_API_TOKEN` in your shell profile or `.env.local`
- **Per-project**: Add `SOCKET_SECURITY_API_KEY` to `.env.local` (ensure `.env.local` is in `.gitignore`)

**Never commit API tokens to version control.** Use `socket login` locally and environment variables / secrets in CI.
