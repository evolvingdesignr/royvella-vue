<script setup lang="ts">
const { trackEvent } = useAnalytics()
const mobileMenu = ref<HTMLDetailsElement | null>(null)
function closeMenu(restoreFocus = false) {
  if (!mobileMenu.value) return
  mobileMenu.value.open = false
  if (restoreFocus) mobileMenu.value.querySelector('summary')?.focus()
}
function outsideMenu(event: PointerEvent) {
  if (!mobileMenu.value?.contains(event.target as Node)) closeMenu()
}
onMounted(() => document.addEventListener('pointerdown', outsideMenu))
onBeforeUnmount(() => document.removeEventListener('pointerdown', outsideMenu))
</script>

<template>
  <header class="site-header d-flex align-items-center justify-content-between">
    <a class="skip-link" href="#main-content">Skip to content</a>
    <NuxtLink href="/" class="rv-brand d-flex align-items-center" aria-label="Roy Vella home">
      <img class="rv-logo-image" src="/assets/branding/logo-rv-horizontal-black.svg" alt="" width="124" height="21">
    </NuxtLink>
    <div class="inner-header-actions align-items-center ms-auto">
      <nav class="d-flex align-items-center" aria-label="Main navigation">
        <NuxtLink href="/work">Work</NuxtLink>
        <NuxtLink href="/lab">Lab</NuxtLink>
        <NuxtLink href="/about">About</NuxtLink>
      </nav>
      <NuxtLink class="flex-shrink-0 btn btn-outline-dark rounded-pill px-4 py-2 fw-bold text-nowrap" href="/contact" @click="trackEvent('contact_click', { link_location: 'SiteHeader_1' })">Let’s Talk →</NuxtLink>
      <NuxtLink href="/about" class="mini-avatar mini-avatar-header" aria-label="About Roy">
        <img src="/assets/avatars/roy-avatar-mini.webp" alt="" width="32" height="32">
      </NuxtLink>
    </div>
    <details ref="mobileMenu" class="mobile-nav inner-mobile-nav" @keydown.esc.prevent="closeMenu(true)">
      <summary aria-label="Menu"><span class="inner-menu-label">Menu</span><span class="inner-menu-icon"><i class="fa-sharp fa-light fa-bars" aria-hidden="true"></i></span></summary>
      <nav class="d-flex flex-column gap-0" aria-label="Mobile navigation">
        <a href="/work">Work</a>
        <a href="/lab">Lab</a>
        <a href="/about">About</a>
        <a href="/contact" @click="trackEvent('contact_click', { link_location: 'SiteHeader_2' })">Let’s Talk →</a>
      </nav>
    </details>
  </header>
</template>
