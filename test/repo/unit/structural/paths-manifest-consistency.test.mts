import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import * as path from 'node:path'
import { REPO_ROOT } from '../../../../scripts/repo/paths.mts'
import { discoverSkills } from '../../../../scripts/repo/lib/skills.mts'

function loadJSON(relPath: string): Record<string, any> {
  return JSON.parse(readFileSync(path.join(REPO_ROOT, relPath), 'utf-8'))
}

const skills = discoverSkills(REPO_ROOT)

describe('Manifest Consistency', () => {
  it('keeps the tooling package private and unversioned', () => {
    const packageJson = loadJSON('package.json')
    expect(packageJson['private']).toBe(true)
    expect(packageJson['version']).toBe('0.0.0')
  })

  describe('README.md', () => {
    const readme = readFileSync(path.join(REPO_ROOT, 'README.md'), 'utf-8')

    it('links every skill', () => {
      for (const skill of skills) {
        expect(readme, skill.name).toContain(`skills/${skill.name}/SKILL.md`)
      }
    })

    it('lists every skill name in the skills table', () => {
      for (const skill of skills) {
        expect(
          new RegExp(`\\|\\s*\`${skill.name}\`\\s*\\|`).test(readme),
          `README.md table does not list skill '${skill.name}'`,
        ).toBe(true)
      }
    })
  })
})
