export default defineNuxtPlugin((nuxtApp) => {
  // The kit replaces icon elements with SVGs, so load it after Vue hydrates.
  nuxtApp.hook('app:mounted', () => {
    const script = document.createElement('script')
    script.src = 'https://kit.fontawesome.com/3f7e6cfc2d.js'
    script.crossOrigin = 'anonymous'
    script.defer = true
    document.head.appendChild(script)
  })
})
