import { beforeEach, describe, expect, it, vi } from 'vitest'

import { takeTapToken } from '../../../../../../release-kit/payload/scripts/socket-release/brew-publish.mts'
import { commitViaGithubApi } from '../../../../../../release-kit/payload/scripts/socket-release/lib/commit-via-github-api.mts'
import { resolveBrewSeams } from '../../../../../../release-kit/payload/scripts/socket-release/publish-infra/brew/tap.mts'
import { runCapture } from '../../../../../../release-kit/payload/scripts/socket-release/publish-infra/shared.mts'

vi.mock(
  '../../../../../../release-kit/payload/scripts/socket-release/lib/commit-via-github-api.mts',
  () => ({
    commitViaGithubApi: vi.fn(),
  }),
)
vi.mock(
  '../../../../../../release-kit/payload/scripts/socket-release/publish-infra/shared.mts',
  () => ({
    runCapture: vi.fn(),
  }),
)

const tap = 'example/homebrew-tools'
const product = 'example/tools'
const cwd = '/fixture'
const file = {
  content: 'formula',
  message: 'bump',
  path: 'Formula/tools.rb',
  repo: tap,
}

describe('Homebrew release credentials', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(runCapture).mockResolvedValue({
      code: 0,
      stdout: '{"content":"Zm9ybXVsYQ=="}',
    })
  })

  it.each([true, false])(
    'removes the tap token from the child environment with apply=%s',
    apply => {
      const env = { GH_TOKEN: 'source-only', SOCKET_BREW_TAP_TOKEN: 'tap-only' }
      expect(takeTapToken(env, apply)).toBe(apply ? 'tap-only' : undefined)
      expect(env).toEqual({ GH_TOKEN: 'source-only' })
    },
  )

  it('uses the source token for release reads and the tap token for formula reads', async () => {
    const seams = resolveBrewSeams(cwd, 'tap-only')
    await seams.ghApiJson(`repos/${product}/git/ref/tags/v1`)
    await seams.ghReleaseView('v1', product)
    await seams.downloadChecksums('v1', product)
    await seams.readTapFile(tap, file.path)
    expect(vi.mocked(runCapture).mock.calls.map(call => call[3])).toEqual([
      undefined,
      undefined,
      undefined,
      { GH_TOKEN: 'tap-only' },
    ])
  })

  it('reads a public tap with the workflow token on dry runs', async () => {
    await resolveBrewSeams(cwd).readTapFile(tap, file.path)
    expect(vi.mocked(runCapture).mock.calls[0]?.[3]).toBeUndefined()
    expect(commitViaGithubApi).not.toHaveBeenCalled()
  })

  it('treats a missing formula as a new file', async () => {
    vi.mocked(runCapture).mockResolvedValueOnce({
      code: 1,
      stdout: '{"status":"404"}',
    })
    await expect(
      resolveBrewSeams(cwd).readTapFile(tap, file.path),
    ).resolves.toBeUndefined()
  })

  it('stops on an access error instead of planning a new formula', async () => {
    vi.mocked(runCapture).mockResolvedValueOnce({
      code: 1,
      stdout: '{"status":"403"}',
    })
    await expect(
      resolveBrewSeams(cwd).readTapFile(tap, file.path),
    ).rejects.toThrow(/tap access/)
  })

  it('reads the tap default branch and commits with the tap token', async () => {
    vi.mocked(runCapture)
      .mockResolvedValueOnce({ code: 0, stdout: '{"default_branch":"trunk"}' })
      .mockResolvedValueOnce({ code: 0, stdout: '{"object":{"sha":"parent"}}' })
      .mockResolvedValueOnce({ code: 0, stdout: '{"tree":{"sha":"tree"}}' })
    await resolveBrewSeams(cwd, 'tap-only').commitFile(file)
    expect(runCapture).toHaveBeenNthCalledWith(
      2,
      'gh',
      ['api', `repos/${tap}/git/ref/heads/trunk`],
      cwd,
      { GH_TOKEN: 'tap-only' },
    )
    expect(commitViaGithubApi).toHaveBeenCalledWith(
      expect.objectContaining({
        branch: 'trunk',
        token: 'tap-only',
        repo: tap,
        parentSha: 'parent',
        baseTreeSha: 'tree',
      }),
    )
  })

  it.each([0, 1, 2])(
    'stops on a failed tap lookup at step %i even with output',
    async failed => {
      const responses = [
        '{"default_branch":"trunk"}',
        '{"object":{"sha":"parent"}}',
        '{"tree":{"sha":"tree"}}',
      ]
      for (const [index, stdout] of responses.entries()) {
        vi.mocked(runCapture).mockResolvedValueOnce({
          code: index === failed ? 1 : 0,
          stdout,
        })
      }
      await expect(
        resolveBrewSeams(cwd, 'tap-only').commitFile(file),
      ).rejects.toThrow(/could not resolve/)
      expect(runCapture).toHaveBeenCalledTimes(failed + 1)
      expect(commitViaGithubApi).not.toHaveBeenCalled()
    },
  )

  it('stops when the tap default branch is unknown', async () => {
    await expect(
      resolveBrewSeams(cwd, 'tap-only').commitFile(file),
    ).rejects.toThrow(/default branch/)
    expect(commitViaGithubApi).not.toHaveBeenCalled()
  })
})
