// A throwaway repository that the skill and output tests build from: a
// skills tree with nested, hidden, and private entries, and a populated root
// .mcp.json that no generator may touch.

import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { safeDeleteSync } from '@socketsecurity/lib-stable/fs/safe'

export const ROOT_MCP_JSON = `${JSON.stringify(
  {
    mcpServers: {
      linear: { type: 'http', url: 'https://mcp.linear.app/mcp' },
    },
  },
  null,
  2,
)}\n`

export interface SkillOptions {
  description?: string | undefined
  metadata?: Record<string, string> | undefined
  extra?: string | undefined
}

export function skillMd(name: string, options: SkillOptions = {}): string {
  const { description = `The ${name} skill.`, metadata, extra = '' } = options
  const meta = metadata
    ? `metadata:\n${Object.entries(metadata)
        .map(([k, v]) => `  ${k}: ${v}\n`)
        .join('')}`
    : ''
  return `---\nname: ${name}\ndescription: ${description}\n${extra}${meta}---\n\n# ${name}\n`
}

export function writeFile(
  root: string,
  rel: string,
  content: string | Buffer,
): void {
  const full = path.join(root, ...rel.split('/'))
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
}

export function writeSkill(
  root: string,
  relDir: string,
  options: SkillOptions = {},
): void {
  writeFile(
    root,
    `skills/${relDir}/SKILL.md`,
    skillMd(path.posix.basename(relDir), options),
  )
}

export function makeFixture(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'skills-fixture-'))
  writeSkill(root, 'socket-connect', { metadata: { category: 'setup' } })
  writeSkill(root, 'alpha', {
    metadata: { category: 'analysis', requires: 'socket-connect' },
  })
  writeSkill(root, 'alpha-sub', { metadata: { category: 'fix' } })
  writeFile(root, 'skills/alpha-sub/references/sub.md', '# Sub\n')
  writeFile(root, 'skills/alpha/references/notes.md', '# Notes\n')
  writeFile(root, 'skills/alpha/_draft.md', '# Draft\n')
  writeFile(root, 'skills/alpha/.DS_Store', 'junk')
  writeSkill(root, 'beta', { metadata: { category: 'setup' } })
  writeFile(root, 'skills/_shared/docs/x.md', '# Shared\n')
  writeFile(root, 'skills/no-skill-md/README.md', '# none\n')
  writeSkill(root, '.hidden')
  writeSkill(root, '_private')
  writeFile(root, '.mcp.json', ROOT_MCP_JSON)
  return root
}

export function withFixture(fn: (root: string) => void): void {
  const root = makeFixture()
  try {
    fn(root)
  } finally {
    safeDeleteSync(root)
  }
}
