---
name: origin-publish
description:
  Publish a repository's commits to Cursor Origin, Cursor's git host -
  tell an Origin-created repo from a GitHub mirror, check what the remotes
  point at, authenticate, push without clobbering an existing origin remote,
  and confirm the push landed. Use when the user wants code, a branch, or a
  tag on Origin, or asks to push to origin when the remote is origin.cursor.com.
metadata:
  category: release
---

# Publish on Origin

Origin is Cursor's git host (`origin.cursor.com`), in early beta. It speaks
ordinary git, so publishing is a push - the work is knowing where the push
actually goes. Origin is not part of the socket-release kit and has no
registry publish step; this skill covers getting commits onto it, nothing else.

Origin's behavior is Cursor's to change. Check the current Origin docs
(<https://cursor.com/docs/origin/git>) when a step below does not match what
git or the `origin` CLI reports, and trust the tool output over this file.

## When to Use

- The user asks to push, publish, or put a branch or tag on Origin
- A remote URL contains `origin.cursor.com`
- The user wants a repo created on Origin, or an existing one pushed there
- A push to an Origin remote was rejected or went somewhere unexpected
- GitHub is unreachable and the user wants to keep working against the Origin copy

## Step 1: Find out which kind of repo this is

```bash
git remote -v
git branch --show-current
```

Two kinds of Origin repo behave differently:

| Kind                    | Where `git push` goes                                 |
| ----------------------- | ----------------------------------------------------- |
| Created on Origin       | Origin itself. Pull requests live on Origin.          |
| Mirror of a GitHub repo | GitHub. Origin updates after GitHub accepts the push. |

For a mirror, GitHub stays the source of truth, so a normal push does not
"publish on Origin" - it publishes on GitHub and Origin follows. Tell the user
that before pushing if they expected the commits to land on Origin first.

If the remote URL does not match either (for example `origin` points at
github.com and the user only said "origin"), stop and ask which they mean.
The word is also git's default remote name.

## Step 2: Check the remotes before changing them

Never rewrite an existing remote. Read it first:

```bash
git remote get-url origin
```

- No `origin` remote: `git remote add origin https://origin.cursor.com/<owner>/<repo>.git`
- `origin` already points somewhere else (usually GitHub): leave it alone and
  add the Origin URL under another name, such as `cursor-origin`. Changing
  `origin` repoints every later push and pull in that clone, so that is the
  user's call.
- A mirrored repo's Origin-only workflow needs `origin` to point at Origin; if
  it does not, report that rather than repointing it.

To send one push to both GitHub and Origin, add each URL as a push URL on the
same remote, GitHub first:

```bash
git remote set-url --add --push origin <github-url>
git remote set-url --add --push origin https://origin.cursor.com/<owner>/<repo>.git
```

Cursor's docs recommend the GitHub mirror, not dual push URLs, when the user
wants a full copy of GitHub history on Origin. The mirror is set up in the
Origin web UI (**Sync from GitHub**), which is the user's step.

## Step 3: Authenticate

HTTPS and the Origin CLI: the user installs the `origin` CLI from Cursor's
docs and signs in with `origin auth login`. That is a browser sign-in as the
user - run it only when they ask, and let them complete it.

SSH: the key must be registered on the user's Origin account
(`origin ssh-key add <public-key-file>`). On the first connection, compare the
host key fingerprint ssh prints against the one in Cursor's docs before
answering yes, and answer no on a mismatch. A `REMOTE HOST IDENTIFICATION HAS
CHANGED` warning that Cursor has not announced means stop; do not edit
`known_hosts`.

Never put a credential in a remote URL.

## Step 4: Push

Confirm what will go out, then push the branch:

```bash
git status --short
git log --oneline @{upstream}..HEAD 2>/dev/null || git log --oneline -5
git push -u <remote> <branch>
```

- Never force-push. If the push is rejected as non-fast-forward, fetch, show
  the user the divergence, and let them choose.
- A first push of a new repo created on Origin is `git push -u origin main`.
- Push a tag by name (`git push <remote> vX.Y.Z`), not with `--tags`.

### When GitHub is down (mirrored repos only)

Origin-only work uses branches named `origin/<name>` (the exact name `origin`
is reserved), which never sync to or from GitHub. Create the branch with an
explicit name so git does not check out the remote-tracking ref:

```bash
git branch origin/my-state HEAD
origin push local --dry-run
```

Preview with `--dry-run` first. `git push origin origin/my-state` still sends
that branch to GitHub; only `origin push local` keeps it on Origin. Do not
pass `--remote` to `origin push local`.

## Step 5: Confirm it landed

```bash
git ls-remote <remote> refs/heads/<branch>
git rev-parse HEAD
```

The two hashes should match. For a mirror, give GitHub's acceptance a moment
before checking Origin; a mismatch right after the push is not a failure yet.

Report which remote received the push, the branch or tag, and the commit hash.

## Gates

These are the user's decisions - ask, do not decide:

- Creating a repository on Origin, or turning on **Sync from GitHub**. Moving
  code to a second host is a data-policy question for the team, not a
  convenience.
- Repointing or removing an existing remote.
- Choosing team or personal ownership, and visibility (team repos are Internal
  or Private; personal repos are private).
- Any force-push, branch deletion, or tag deletion.

## Tips

- Open pull requests where the repo lives: Origin pull requests for a repo
  created on Origin, GitHub pull requests for a mirror. Origin-hosted pull
  requests are not copied to GitHub.
- `git remote -v` before every push is cheap and catches the wrong-host
  mistake that "push to origin" invites.
- If the user's Cursor plan does not include Origin, the CLI or web UI says so;
  relay that and send them to Cursor's pricing page for current plan details.
