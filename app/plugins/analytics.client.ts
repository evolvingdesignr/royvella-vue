import { injectHead } from '#imports'
import { analyticsAllowed, measurementId } from '~/utils/analytics'

export default defineNuxtPlugin((nuxtApp) => {
  if (!analyticsAllowed(import.meta.env.PROD, window.location.hostname)) return
  if (window.gtag || document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return

  try {
    window.dataLayer = window.dataLayer || []
    window.gtag = function () { window.dataLayer!.push(arguments) }
    window.gtag('js', new Date())

    // Keep automatic history page views aligned with Nuxt's rendered titles.
    injectHead()?.hooks?.hook('dom:rendered', () => {
      try { window.gtag?.('set', { page_title: document.title }) } catch { /* Optional analytics. */ }
    })

    nuxtApp.hook('app:mounted', () => {
      try {
        window.gtag?.('config', measurementId, {
          page_title: document.title,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        })
        const script = document.createElement('script')
        script.async = true
        script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
        document.head.appendChild(script)
      } catch { /* Optional analytics. */ }
    })
  } catch { /* Analytics must not interrupt the site. */ }
})
