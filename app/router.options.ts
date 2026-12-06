import type { RouterConfig } from 'nuxt/schema'
import { pageRenderHook, scrollAfterNavigation } from '~/utils/pageScroll'

const options = <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    const nuxtApp = useNuxtApp()
    return scrollAfterNavigation(
      to,
      from,
      savedPosition,
      {
        oncePageRendered: (callback) => {
          nuxtApp.hooks.hookOnce(pageRenderHook(nuxtApp._runningTransition), () => {
            requestAnimationFrame(callback)
          })
        },
      },
      () => useRouter().currentRoute.value.fullPath,
      options.scrollBehaviorType ?? 'auto',
    )
  },
}

export default options
