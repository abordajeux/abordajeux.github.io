import { afterEach, describe, expect, it, vi } from 'vitest'
import { START_LOCATION } from 'vue-router'
import { IMAGE_SETTLE_TIMEOUT, focusPage, pageRenderHook, scrollAfterNavigation, scrollPageToTop, scrollToHash } from './pageScroll'
import type { ScrollRoute } from './pageScroll'

function route(fullPath: string, meta: ScrollRoute['meta'] = {}): ScrollRoute {
  const url = new URL(fullPath, 'http://localhost')
  return { path: url.pathname, fullPath, hash: url.hash, meta }
}

function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector)
  if (!found) {
    throw new Error(`Missing ${selector} in the test page`)
  }
  return found
}

function byId<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id)
  if (!found) {
    throw new Error(`Missing #${id} in the test page`)
  }
  return found as T
}

/** The layout of `app/layouts/default.vue`, reduced to what scrolling needs. */
function mountLayout() {
  document.body.innerHTML = `
    <header>site header</header>
    <main class="flex-1" tabindex="-1">
      <div data-scroll-container>
        <img class="poster" src="/poster.jpeg">
        <img class="thumbnail" src="/thumbnail.jpg">
        <section id="interviews">interviews</section>
        <section id="revue de presse">revue de presse</section>
      </div>
    </main>
    <footer>site footer</footer>
  `
  const container = element('[data-scroll-container]')
  container.scrollTop = 640
  return {
    container,
    page: element('main'),
    target: byId('interviews'),
    press: byId('revue de presse'),
    poster: element<HTMLImageElement>('.poster'),
    thumbnail: element<HTMLImageElement>('.thumbnail'),
  }
}

/** Where the focus is, as a short label. */
function focused() {
  const active = document.activeElement
  if (!active) {
    return 'nothing'
  }
  return `${active.tagName.toLowerCase()}${active.id ? `#${active.id}` : ''}`
}

/** Stands in for the Nuxt hooks: nothing is rendered until `render` is called. */
function createHooks() {
  const waiting: (() => void)[] = []
  return {
    oncePageRendered: vi.fn((callback: () => void) => waiting.push(callback)),
    isWaiting: () => waiting.length > 0,
    render: () => waiting.splice(0).forEach(callback => callback()),
  }
}

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('scrollToHash', () => {
  it('scrolls the element with the hashed id into view', () => {
    const { target } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')

    expect(scrollToHash('#interviews')).toBe(true)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' })
  })

  it('finds an id that is percent-encoded in the url', () => {
    const { press } = mountLayout()
    const scrollIntoView = vi.spyOn(press, 'scrollIntoView')

    expect(scrollToHash('#revue%20de%20presse')).toBe(true)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('reports a hash that matches no element', () => {
    mountLayout()

    expect(scrollToHash('#nowhere')).toBe(false)
    expect(scrollToHash('#%E0%A4%A')).toBe(false)
    expect(scrollToHash('')).toBe(false)
  })

  it('keeps the target in view while the images above it are still loading, then stops', () => {
    vi.useFakeTimers()
    const { target, poster, thumbnail } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')
    const posterIsComplete = vi.spyOn(poster, 'complete', 'get').mockReturnValue(false)
    const thumbnailIsComplete = vi.spyOn(thumbnail, 'complete', 'get').mockReturnValue(false)

    scrollToHash('#interviews')
    expect(scrollIntoView).toHaveBeenCalledTimes(1)

    posterIsComplete.mockReturnValue(true)
    poster.dispatchEvent(new Event('load'))
    expect(scrollIntoView).toHaveBeenCalledTimes(2)

    thumbnailIsComplete.mockReturnValue(true)
    thumbnail.dispatchEvent(new Event('load'))
    expect(scrollIntoView).toHaveBeenCalledTimes(3)

    // Every image is in: the next event is not ours any more
    poster.dispatchEvent(new Event('load'))
    expect(scrollIntoView).toHaveBeenCalledTimes(3)
  })

  it('leaves the target alone once the visitor scrolls or presses a key', () => {
    vi.useFakeTimers()
    const { target, poster } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')
    vi.spyOn(poster, 'complete', 'get').mockReturnValue(false)

    scrollToHash('#interviews')
    document.dispatchEvent(new WheelEvent('wheel'))
    poster.dispatchEvent(new Event('load'))

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('gives up on images that never finish loading', () => {
    vi.useFakeTimers()
    const { target, poster } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')
    vi.spyOn(poster, 'complete', 'get').mockReturnValue(false)

    scrollToHash('#interviews')
    vi.advanceTimersByTime(IMAGE_SETTLE_TIMEOUT)
    poster.dispatchEvent(new Event('load'))

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('only follows the latest target when the visitor jumps again', () => {
    vi.useFakeTimers()
    const { target, press, poster } = mountLayout()
    const interviews = vi.spyOn(target, 'scrollIntoView')
    const revue = vi.spyOn(press, 'scrollIntoView')
    vi.spyOn(poster, 'complete', 'get').mockReturnValue(false)

    scrollToHash('#interviews')
    scrollToHash('#revue%20de%20presse')
    poster.dispatchEvent(new Event('load'))

    expect(interviews).toHaveBeenCalledTimes(1)
    expect(revue).toHaveBeenCalledTimes(2)
    document.dispatchEvent(new Event('keydown'))
  })
})

describe('scrollPageToTop', () => {
  it('scrolls the page content back to the top without moving the focus', () => {
    const { container } = mountLayout()
    element('header').focus()

    scrollPageToTop()

    expect(container.scrollTop).toBe(0)
    expect(focused()).toBe('header')
  })

  it('does nothing on a page without the layout', () => {
    document.body.innerHTML = '<main tabindex="-1"></main>'

    expect(() => scrollPageToTop()).not.toThrow()
  })
})

describe('focusPage', () => {
  it('moves the focus to the page without scrolling', () => {
    const { container } = mountLayout()
    element('header').focus()

    focusPage()

    expect(focused()).toBe('main')
    expect(container.scrollTop).toBe(640)
  })

  it('does nothing on a page without the layout', () => {
    document.body.innerHTML = '<main tabindex="-1"></main>'
    element('main').focus()

    expect(() => focusPage()).not.toThrow()
    expect(focused()).toBe('main')
  })
})

describe('pageRenderHook', () => {
  it('waits for the end of a page transition when one is running', () => {
    expect(pageRenderHook(undefined)).toBe('page:loading:end')
    expect(pageRenderHook(true)).toBe('page:transition:finish')
  })
})

describe('scrollAfterNavigation', () => {
  it('jumps to the hash right away when its element is already in the page', async () => {
    const { container, target } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')
    const hooks = createHooks()
    const to = route('/presque/2026/#interviews')

    await expect(scrollAfterNavigation(to, route('/presque/2026/'), null, hooks, () => to.fullPath)).resolves.toBe(false)

    expect(hooks.isWaiting()).toBe(false)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(container.scrollTop).toBe(640)
    expect(focused()).toBe('body')
  })

  it('focuses the new page when a link leads to another page and to a hash of it', async () => {
    const { container, target } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')
    const hooks = createHooks()
    const to = route('/presque/2026/#interviews')

    await expect(scrollAfterNavigation(to, route('/'), null, hooks, () => to.fullPath)).resolves.toBe(false)

    expect(hooks.isWaiting()).toBe(false)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(container.scrollTop).toBe(640)
    expect(focused()).toBe('main')
  })

  it('waits for the page load to be rendered before jumping to the hash, without focusing the page', async () => {
    document.body.innerHTML = ''
    const hooks = createHooks()
    const to = route('/presque/2026/#interviews')

    const navigation = scrollAfterNavigation(to, START_LOCATION, null, hooks, () => to.fullPath)
    expect(hooks.isWaiting()).toBe(true)

    const { target } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')
    hooks.render()

    await expect(navigation).resolves.toBe(false)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(focused()).toBe('body')
  })

  it('focuses the new page once a link with a hash has been rendered too', async () => {
    document.body.innerHTML = ''
    const hooks = createHooks()
    const to = route('/presque/2026/#interviews')

    const navigation = scrollAfterNavigation(to, route('/'), null, hooks, () => to.fullPath)
    const scrollIntoView = vi.spyOn(mountLayout().target, 'scrollIntoView')
    hooks.render()

    await expect(navigation).resolves.toBe(false)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(focused()).toBe('main')
  })

  it('lets the navigation that came in the meantime decide', async () => {
    const hooks = createHooks()
    let current = '/presque/2026/#interviews'

    const navigation = scrollAfterNavigation(route(current), route('/'), null, hooks, () => current)
    current = '/info'
    const scrollIntoView = vi.spyOn(mountLayout().target, 'scrollIntoView')
    hooks.render()

    await expect(navigation).resolves.toBe(false)
    expect(scrollIntoView).not.toHaveBeenCalled()
    expect(focused()).toBe('body')
  })

  it('sees /presque/2026 and /presque/2026/ as the same page', async () => {
    const { container, target } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')
    const hooks = createHooks()
    const to = route('/presque/2026/#interviews')

    await expect(scrollAfterNavigation(to, route('/presque/2026'), null, hooks, () => to.fullPath)).resolves.toBe(false)

    expect(hooks.isWaiting()).toBe(false)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(container.scrollTop).toBe(640)
    expect(focused()).toBe('body')
  })

  it('hands a saved window position back to Vue Router', async () => {
    const { target } = mountLayout()
    const scrollIntoView = vi.spyOn(target, 'scrollIntoView')
    const hooks = createHooks()
    const to = route('/presque/2026/#interviews')

    await expect(scrollAfterNavigation(to, route('/'), { left: 0, top: 88 }, hooks, () => to.fullPath)).resolves.toEqual({ left: 0, top: 88 })

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('scrolls the page content back to the top and focuses the page on a page change', async () => {
    const { container } = mountLayout()
    element('header').focus()
    const hooks = createHooks()
    const to = route('/info')

    const navigation = scrollAfterNavigation(to, route('/'), null, hooks, () => to.fullPath)
    expect(hooks.isWaiting()).toBe(true)
    expect(container.scrollTop).toBe(640)
    expect(focused()).toBe('header')

    hooks.render()

    await expect(navigation).resolves.toEqual({ left: 0, top: 0 })
    expect(container.scrollTop).toBe(0)
    expect(focused()).toBe('main')
  })

  it('does not steal the focus on the very first page load', async () => {
    const { container } = mountLayout()
    const hooks = createHooks()
    const to = route('/info')

    const navigation = scrollAfterNavigation(to, START_LOCATION, null, hooks, () => to.fullPath)
    hooks.render()

    await expect(navigation).resolves.toEqual({ left: 0, top: 0 })
    expect(container.scrollTop).toBe(0)
    expect(focused()).toBe('body')
  })

  it('goes to the top of the new page when its hash matches nothing', async () => {
    const { container } = mountLayout()
    const hooks = createHooks()
    const to = route('/info#nowhere')

    const navigation = scrollAfterNavigation(to, route('/'), null, hooks, () => to.fullPath)
    hooks.render()

    await expect(navigation).resolves.toEqual({ left: 0, top: 0 })
    expect(container.scrollTop).toBe(0)
    expect(focused()).toBe('main')
  })

  it('lets a route opt out with scrollToTop: false', async () => {
    const { container } = mountLayout()
    const hooks = createHooks()
    const to = route('/info', { scrollToTop: false })

    await expect(scrollAfterNavigation(to, route('/'), null, hooks, () => to.fullPath)).resolves.toBe(false)

    expect(hooks.isWaiting()).toBe(false)
    expect(container.scrollTop).toBe(640)
    expect(focused()).toBe('body')
  })

  it('asks the route when it decides about scrolling with a function', async () => {
    const { container } = mountLayout()
    const scrollToTop = vi.fn(() => false)
    const to = route('/info', { scrollToTop })

    await expect(scrollAfterNavigation(to, route('/'), null, createHooks(), () => to.fullPath)).resolves.toBe(false)

    expect(scrollToTop).toHaveBeenCalledTimes(1)
    expect(scrollToTop).toHaveBeenCalledWith(to, expect.objectContaining({ path: '/' }))
    expect(container.scrollTop).toBe(640)
  })

  it('leaves the page that is already showing alone', async () => {
    const { container } = mountLayout()
    const hooks = createHooks()
    const to = route('/info?onglet=2')

    await expect(scrollAfterNavigation(to, route('/info'), null, hooks, () => to.fullPath)).resolves.toBe(false)

    expect(hooks.isWaiting()).toBe(false)
    expect(container.scrollTop).toBe(640)
    expect(focused()).toBe('body')
  })

  it('goes back to the top when a hash is left on the same page', async () => {
    const { container } = mountLayout()
    const hooks = createHooks()
    const to = route('/info')

    await expect(scrollAfterNavigation(to, route('/info#JOIN'), null, hooks, () => to.fullPath)).resolves.toEqual({ left: 0, top: 0 })

    expect(hooks.isWaiting()).toBe(false)
    expect(container.scrollTop).toBe(0)
    expect(focused()).toBe('body')
  })
})
