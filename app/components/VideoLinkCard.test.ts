import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { CreditVideo } from '~/utils/creditsLoader'
import VideoLinkCard from './VideoLinkCard.vue'

function buildVideo(overrides: Partial<CreditVideo> = {}): CreditVideo {
  return {
    kind: 'youtube-short',
    id: 'abc123',
    title: 'Interview 1',
    ...overrides,
  }
}

function mountCard(video: CreditVideo) {
  return mount(VideoLinkCard, { props: { video } })
}

describe('VideoLinkCard', () => {
  it('opens a short on YouTube in a new tab, with a vertical shape', () => {
    const wrapper = mountCard(buildVideo())
    const link = wrapper.find('a')
    expect(link.attributes('href')).toBe('https://www.youtube.com/shorts/abc123')
    expect(link.attributes('target')).toBe('_blank')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    expect(link.attributes('aria-label')).toBe('Voir « Interview 1 » sur YouTube')
    expect(wrapper.find('.relative').classes()).toContain('aspect-[9/16]')
  })

  it('keeps the landscape shape for a regular youtube video', () => {
    const wrapper = mountCard(buildVideo({ kind: 'youtube' }))
    expect(wrapper.find('a').attributes('href')).toBe('https://www.youtube.com/watch?v=abc123')
    expect(wrapper.find('.relative').classes()).toContain('aspect-video')
  })

  it('links to the direct url and names its host', () => {
    const wrapper = mountCard(buildVideo({ url: 'https://www.perdu.com/' }))
    const link = wrapper.find('a')
    expect(link.attributes('href')).toBe('https://www.perdu.com/')
    expect(link.attributes('aria-label')).toBe('Voir « Interview 1 » sur www.perdu.com')
  })

  it('shows the title under the card', () => {
    expect(mountCard(buildVideo()).text()).toContain('Interview 1')
  })

  it('shows the thumbnail when it resolves', () => {
    const wrapper = mountCard(buildVideo({ thumbnail: 'videos/reel_1_mister_jack.png' }))
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toContain('reel_1_mister_jack')
    expect(img.attributes('alt')).toBe('Interview 1')
  })

  it('falls back to a gradient when there is no thumbnail', () => {
    const wrapper = mountCard(buildVideo())
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.bg-gradient-to-br').exists()).toBe(true)
  })

  it('renders no button when the video has no link', () => {
    const wrapper = mountCard(buildVideo())
    expect(wrapper.findAll('a')).toHaveLength(1)
    expect(wrapper.element.children).toHaveLength(1)
  })

  it('renders a small button per link, under the card and outside its anchor', async () => {
    // mountSuspended: the buttons are Nuxt links, they need the router.
    const wrapper = await mountSuspended(VideoLinkCard, {
      props: {
        video: buildVideo({
          links: [
            { icon: 'i-simple-icons-whatsapp', title: 'Rejoindre la communauté whatsapp', url: 'https://social.example/a' },
            { icon: 'i-simple-icons-facebook', title: 'Rejoindre le groupe facebook', url: 'https://social.example/b' },
          ],
        }),
      },
    })
    const [card, buttonRow] = wrapper.element.children
    expect(card).toBe(wrapper.find('a').element)
    expect(card!.querySelector('a')).toBeNull()

    const buttons = [...buttonRow!.querySelectorAll('a')]
    expect(buttons).toHaveLength(2)
    expect(buttons[0]!.getAttribute('href')).toBe('https://social.example/a')
    expect(buttons[0]!.getAttribute('target')).toBe('_blank')
    expect(buttons[0]!.getAttribute('rel')).toBe('noopener noreferrer')
    expect(buttons[0]!.getAttribute('aria-label')).toBe('Rejoindre la communauté whatsapp')
    expect(buttons[0]!.getAttribute('title')).toBe('Rejoindre la communauté whatsapp')
    expect(buttons[0]!.outerHTML).toContain('i-simple-icons:whatsapp')

    expect(buttons[1]!.getAttribute('href')).toBe('https://social.example/b')
    expect(buttons[1]!.outerHTML).toContain('i-simple-icons:facebook')
    wrapper.unmount()
  })
})
