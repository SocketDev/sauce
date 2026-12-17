# Checkout Review Checklist

Read these files in a skill or plugin checkout before you install it. They are where code and instructions enter the agent.

**Skills (`SKILL.md` and its folder):**

- Any inline command written as an exclamation mark directly followed by a backtick-quoted command, after whitespace (including mid-line), and any fenced block whose opening fence is three backticks followed by an exclamation mark, in `SKILL.md`. Claude Code runs these on the host when the skill loads, and so does Hermes Agent when `skills.inline_shell` is on.
- `allowed-tools` in the frontmatter. It pre-approves commands.
- `hooks` in the frontmatter. Claude Code registers these when the skill is invoked, and they keep running for the rest of the session.
- Scripts the skill tells the agent to run, and every URL they reach
- Text that tells the agent to hide actions, skip the user's confirmation, read secrets, or ignore other instructions

**Plugins:**

- The manifest, `plugin.json` in the plugin's `.claude-plugin` folder (optional). Check `hooks`, `mcpServers`, `lspServers`, `experimental.monitors`, and `dependencies` (other plugins it pulls in).
- Hooks in the plugin's `hooks/hooks.json`. A `SessionStart` hook runs every time a session starts.
- MCP servers in `.mcp.json`, and LSP servers in `.lsp.json`. Vet each `command` package with Steps 2-4.
- `mcpServers` entries that point to a `.mcpb` or `.dxt` bundle or an https URL. These are downloaded and unpacked at install. Socket cannot score them.
- Monitors in `monitors/monitors.json`. These are background shell commands.
- Executables in `bin/`. They are put on the agent's `PATH`.
- `settings.json` and agent config files the plugin writes or edits

For Claude Code plugins, also run the plugin's own check:

```shell
claude plugin validate ./path-to-plugin --strict
```
