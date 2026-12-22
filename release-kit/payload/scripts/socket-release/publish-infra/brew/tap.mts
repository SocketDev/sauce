/**
 * @file Tap-repo effects behind `BrewDependencies`: read the current formula
 *   off the tap via the GitHub contents API, commit the bumped formula with a
 *   GitHub-signed API commit (no GPG) DIRECT to the tap's default branch —
 *   never a PR (the version-bump-PR shape is guard-blocked fleet-wide) — and
 *   re-read + parse the committed bytes so success is the registry's answer,
 *   never the click. Every function takes the dependencies so tests drive
 *   fakes; `resolveBrewDependencies()` returns the real `gh`/token-backed
 *   implementations.
 */
/* eslint-disable typescript/no-unsafe-type-assertion -- validated boundaries */

import { commitViaGithubApi } from '../../lib/commit-via-github-api.mts'
import { runCapture } from '../shared.mts'
import { parseFormula } from './formula.mts'
import type { ParsedFormula } from './formula.mts'
import { getGhToken, getGithubToken } from '@socketsecurity/lib/env/github'

export interface BrewReleaseView {
  assets: string[]
  exists: boolean
  isDraft: boolean
}

export interface BrewSeams {
  commitFile(config: {
    content: string
    message: string
    path: string
    repo: string
  }): Promise<void>
  downloadChecksums(tag: string, repo: string): Promise<string | undefined>
  ghApiJson(path: string): Promise<{ body: unknown; code: number }>
  ghReleaseView(tag: string, repo: string): Promise<BrewReleaseView>
  readTapFile(
    repo: string,
    path: string,
  ): Promise<{ content: string; sha: string } | undefined>
}

/**
 * Read + parse the tap's current formula. 404 → undefined (create);
 * unparseable content still returns the raw bytes (the planner treats it as
 * replace-whole-file).
 */
export async function readTapFormula(
  seams: BrewSeams,
  repo: string,
  path: string,
): Promise<{ parsed: ParsedFormula | undefined; raw: string } | undefined> {
  const file = await seams.readTapFile(repo, path)
  if (file === undefined) {
    return undefined
  }
  return { parsed: parseFormula(file.content), raw: file.content }
}

/**
 * Commit the bumped formula direct to the tap default branch, then re-read:
 * the committed bytes must equal what was sent, or the caller reports
 * saved-state unproven.
 */
export async function commitFormula(
  seams: BrewSeams,
  config: {
    content: string
    formulaName: string
    path: string
    repo: string
    version: string
  },
): Promise<{ verified: boolean }> {
  const cfg = { __proto__: null, ...config } as typeof config
  await seams.commitFile({
    content: cfg.content,
    message: `chore: bump ${cfg.formulaName} to ${cfg.version}`,
    path: cfg.path,
    repo: cfg.repo,
  })
  const reread = await seams.readTapFile(cfg.repo, cfg.path)
  return { verified: reread !== undefined && reread.content === cfg.content }
}

/**
 * Use the workflow token for the source release and the App token for the tap.
 */
export function resolveBrewSeams(cwd: string, tapToken?: string): BrewSeams {
  async function ghJson(
    apiPath: string,
    token?: string,
  ): Promise<{ body: unknown; code: number }> {
    const { code, stdout } = await runCapture(
      'gh',
      ['api', apiPath],
      cwd,
      token ? { GH_TOKEN: token } : undefined,
    )
    let body: unknown
    try {
      body = JSON.parse(stdout)
    } catch {
      body = undefined
    }
    return { body, code }
  }
  async function token(): Promise<string> {
    const envToken = tapToken || getGhToken() || getGithubToken()
    if (envToken) {
      return envToken
    }
    const { code, stdout } = await runCapture('gh', ['auth', 'token'], cwd)
    if (code !== 0 || !stdout.trim()) {
      throw new Error(
        'no GitHub token: set GH_TOKEN (CI mints one via the socket-release-app-token composite) or run `gh auth login`.',
      )
    }
    return stdout.trim()
  }
  return {
    commitFile: async cfg => {
      const ghToken = await token()
      const repoRead = await ghJson(`repos/${cfg.repo}`, ghToken)
      const defaultBranch = (
        repoRead.body as { default_branch?: string | undefined } | undefined
      )?.default_branch
      if (repoRead.code !== 0 || !defaultBranch) {
        throw new Error(`could not resolve ${cfg.repo}'s default branch.`)
      }
      const ref = await ghJson(
        `repos/${cfg.repo}/git/ref/heads/${defaultBranch}`,
        ghToken,
      )
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- validated boundary
      const parentSha = (
        ref.body as
          | { object?: { sha?: string | undefined } | undefined }
          | undefined
      )?.object?.sha
      if (ref.code !== 0 || !parentSha) {
        throw new Error(`could not resolve ${cfg.repo}'s default branch head.`)
      }
      const commitRead = await ghJson(
        `repos/${cfg.repo}/git/commits/${parentSha}`,
        ghToken,
      )
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- validated boundary
      const baseTreeSha = (
        commitRead.body as
          | { tree?: { sha?: string | undefined } | undefined }
          | undefined
      )?.tree?.sha
      if (commitRead.code !== 0 || !baseTreeSha) {
        throw new Error(`could not resolve ${cfg.repo}'s HEAD tree.`)
      }
      await commitViaGithubApi({
        baseTreeSha,
        branch: defaultBranch,
        files: [{ content: cfg.content, path: cfg.path }],
        message: cfg.message,
        parentSha,
        repo: cfg.repo,
        token: ghToken,
      })
    },
    downloadChecksums: async (tag, repo) => {
      const { code, stdout } = await runCapture(
        'gh',
        [
          'release',
          'download',
          tag,
          '--repo',
          repo,
          '--pattern',
          'checksums.txt',
          '--output',
          '-',
        ],
        cwd,
      )
      return code === 0 ? stdout : undefined
    },
    ghApiJson: ghJson,
    ghReleaseView: async (tag, repo) => {
      const { code, stdout } = await runCapture(
        'gh',
        ['release', 'view', tag, '--repo', repo, '--json', 'isDraft,assets'],
        cwd,
      )
      if (code !== 0) {
        return { __proto__: null, assets: [], exists: false, isDraft: false }
      }
      try {
        const parsed = JSON.parse(stdout) as {
          assets?: Array<{ name?: string | undefined }> | undefined
          isDraft?: boolean | undefined
        }
        return {
          __proto__: null,
          assets: (parsed.assets ?? [])
            .map(a => a.name)
            .filter((n): n is string => typeof n === 'string'),
          exists: true,
          isDraft: parsed.isDraft === true,
        }
      } catch {
        return { __proto__: null, assets: [], exists: false, isDraft: false }
      }
    },
    readTapFile: async (repo, filePath) => {
      const { body, code } = await ghJson(
        `repos/${repo}/contents/${filePath}`,
        tapToken,
      )
      const doc = body as
        | { content?: string; sha?: string; status?: string | number }
        | undefined
      if (code !== 0 && String(doc?.status) === '404') {
        return undefined
      }
      if (code !== 0 || typeof doc?.content !== 'string') {
        throw new Error(`Could not read ${repo}/${filePath}. Check tap access.`)
      }
      return {
        __proto__: null,
        content: Buffer.from(doc.content, 'base64').toString('utf8'),
        sha: doc.sha ?? '',
      }
    },
  }
}

/* eslint-enable typescript/no-unsafe-type-assertion */
