import { START_LOCATION } from 'vue-router'

/**
 * The element the page content scrolls in (see `app/layouts/default.vue`). The window itself never
 * moves on this site, which is why Vue Router's `window.scrollTo()` has no effect on it.
 */
export const SCROLL_CONTAINER_SELECTOR = '[data-scroll-container]'

/** For how long a hash target is kept in view while the images above it are still loading. */
export const IMAGE_SETTLE_TIMEOUT = 5000

/** The hooks Nuxt fires at the end of a page change. */
export type PageRenderHook = 'page:loading:end' | 'page:transition:finish'

export interface PageRenderHooks {
  /** Runs `callback` once the page of the navigation in progress is in the DOM. */
  oncePageRendered(callback: () => void): void
}

/** What scrolling needs to know about a route (a Vue Router `RouteLocation`). */
export interface ScrollRoute {
  path: string
  fullPath: string
  hash: string
  meta: {
    /** A route may opt out of scrolling with `definePageMeta({ scrollToTop: false })`. */
    scrollToTop?: unknown
  }
}

/** The window position Vue Router saved for a history entry. */
export type SavedPosition = { left: number, top: number } | null | undefined

type ScrollResult = { left: number, top: number } | false | undefined

/** Same timing as Nuxt's own scroll behaviour: a page that transitions waits for it to be over. */
export function pageRenderHook(transitioning: unknown): PageRenderHook {
  return transitioning ? 'page:transition:finish' : 'page:loading:end'
}

/** What stops the images of the latest hash jump from moving its target, see `scrollToHash`. */
let stopKeepingTargetInView: (() => void) | undefined

/**
 * Scrolls the element targeted by `#hash` into view. Returns false when there is no such element.
 *
 * The call is repeated while images are still loading: an image above the target that has no
 * intrinsic dimensions pushes the target down once it is rendered.
 */
export function scrollToHash(hash: string, behavior: ScrollBehavior = 'auto'): boolean {
  stopKeepingTargetInView?.()
  const target = findHashTarget(hash)
  if (!target) {
    return false
  }

  const scroll = () => target.scrollIntoView({ block: 'start', behavior })
  scroll()

  const loadingImages = Array.from(document.querySelectorAll('img')).filter(image => !image.complete)
  if (loadingImages.length === 0) {
    return true
  }

  document.addEventListener('load', keepTargetInView, true)
  // From then on, the visitor decides where to look
  document.addEventListener('wheel', stop, { passive: true })
  document.addEventListener('touchmove', stop, { passive: true })
  document.addEventListener('keydown', stop)
  const timer = setTimeout(stop, IMAGE_SETTLE_TIMEOUT)
  stopKeepingTargetInView = stop

  function stop() {
    clearTimeout(timer)
    document.removeEventListener('load', keepTargetInView, true)
    document.removeEventListener('wheel', stop)
    document.removeEventListener('touchmove', stop)
    document.removeEventListener('keydown', stop)
    stopKeepingTargetInView = undefined
  }
  function keepTargetInView(event: Event) {
    if (event.target instanceof HTMLImageElement) {
      scroll()
    }
    if (loadingImages.every(image => image.complete)) {
      stop()
    }
  }
  return true
}

/** Scrolls the page content back to the top. */
export function scrollPageToTop(): void {
  const container = document.querySelector<HTMLElement>(SCROLL_CONTAINER_SELECTOR)
  if (!container) {
    return
  }
  container.scrollTop = 0
  container.scrollLeft = 0
}

/** Moves the keyboard and screen reader focus to the page, without scrolling. */
export function focusPage(): void {
  // The page landmark is where keyboard and screen reader users continue from
  const page = document.querySelector(SCROLL_CONTAINER_SELECTOR)?.closest<HTMLElement>('main')
  page?.focus({ preventScroll: true })
}

/**
 * Decides what to scroll after a navigation, for `scrollBehavior` in `app/router.options.ts`.
 *
 * The window is left to Nuxt's defaults: the saved position on back/forward, the top of the page
 * otherwise, nothing at all for a route that sets `scrollToTop: false`. The page content itself
 * scrolls inside the layout, so it is handled here:
 *
 * - a hash scrolls its target into view, as soon as it is in the DOM;
 * - a page change brings the content back to the top, unless a hash says otherwise, and focuses
 *   the page. The very first page load never moves the focus: it belongs to the visitor.
 */
export async function scrollAfterNavigation(
  to: ScrollRoute,
  from: ScrollRoute,
  savedPosition: SavedPosition,
  hooks: PageRenderHooks,
  currentFullPath: () => string,
  hashBehavior: ScrollBehavior = 'auto',
): Promise<ScrollResult> {
  // `/presque/2026` and `/presque/2026/` are the same page: GitHub Pages redirects from one to the other
  const pageChanged = to.path.replace(/\/$/, '') !== from.path.replace(/\/$/, '')
  const arrivedOnNewPage = pageChanged && from !== START_LOCATION
  if (pageChanged && scrollToTopDisabled(to, from)) {
    return false
  }

  const jumpToHash = () => (to.hash ? scrollToHash(to.hash, hashBehavior) : false)
  const endOfHashNavigation = () => {
    if (arrivedOnNewPage) {
      focusPage()
    }
    return savedPosition || false
  }
  const endOfPageChange = () => {
    scrollPageToTop()
    if (arrivedOnNewPage) {
      focusPage()
    }
    return savedPosition || { left: 0, top: 0 }
  }

  if (jumpToHash()) {
    return endOfHashNavigation()
  }

  if (!pageChanged && !to.hash) {
    // Already on the page: only leaving a hash goes back to the top
    if (!from.hash) {
      return false
    }
    scrollPageToTop()
    return { left: 0, top: 0 }
  }

  // The page, or the element it links to, is not in the DOM yet
  await new Promise<void>(resolve => hooks.oncePageRendered(resolve))
  if (currentFullPath() !== to.fullPath) {
    // The visitor navigated again in the meantime: that navigation decides
    return false
  }
  if (jumpToHash()) {
    return endOfHashNavigation()
  }
  if (!pageChanged) {
    return false
  }
  return endOfPageChange()
}

function findHashTarget(hash: string): HTMLElement | null {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)))
  } catch {
    // A hash that cannot be decoded cannot match an element either
    return null
  }
}

function scrollToTopDisabled(to: ScrollRoute, from: ScrollRoute): boolean {
  const { scrollToTop } = to.meta
  return (typeof scrollToTop === 'function' ? scrollToTop(to, from) : scrollToTop) === false
}
