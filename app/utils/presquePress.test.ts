import { describe, expect, it } from 'vitest'
import { resolveImage } from './assetLinksResolver'
import { videoUrl } from './creditsLoader'
import { loadPresquePress } from './presquePress'

describe('real fixtures', () => {
  it('loads the four 2026 interviews with a non-empty id, title and https link', () => {
    const press = loadPresquePress()
    expect(press).toHaveLength(4)
    for (const video of press) {
      expect(video.id.length).toBeGreaterThan(0)
      expect(video.title.length).toBeGreaterThan(0)
      expect(videoUrl(video).startsWith('https://')).toBe(true)
    }
  })

  it('resolves every thumbnail that is referenced', () => {
    for (const video of loadPresquePress()) {
      if (video.thumbnail) {
        expect(resolveImage(video.thumbnail)).not.toBe('')
      }
    }
  })

  it('gives every link button an icon, a title and an https url', () => {
    for (const video of loadPresquePress()) {
      for (const link of video.links ?? []) {
        expect(link.icon.length).toBeGreaterThan(0)
        expect(link.title.length).toBeGreaterThan(0)
        expect(link.url.startsWith('https://')).toBe(true)
      }
    }
  })
})
