<script setup lang="ts">
import avatarArtwork from '~/assets/artwork/hero-avatar.svg?raw'
import projectEntries from '~/data/projects.json'
import { heroIdentity, type AnalyticsInputType } from '~/utils/analytics'

const { trackEvent } = useAnalytics()

// Featured order is curated independently of the full project listing.
const featuredProjects = ['ability-commerce-website', 'ability-oms-modernization', 'bookt-instamanager']
  .map(slug => projectEntries.find(project => project.slug === slug)!)
const featuredIndex = ref(0)
const featuredProject = computed(() => featuredProjects[featuredIndex.value]!)
const roles = ['Senior UI/UX Designer', 'Father', 'Front-End Developer', 'Husband', 'Product Designer', 'Artist', 'Problem Solver', 'Creative Thinker', 'Always Evolving']
const specialties = [
  { title: "UI/UX Design", icon: "fa-paintbrush", description: "Intuitive, user-centered experiences" },
  { title: "Front-End Development", icon: "fa-code", description: "Responsive, accessible interfaces" },
  { title: "Product Design & Strategy", icon: "fa-lightbulb", description: "Aligning user needs with business goals" },
  { title: "Rapid Prototyping", icon: "fa-rocket", description: "Turning ideas into interactive experiences" },
  { title: "Creative Problem Solving", icon: "fa-wand-magic-sparkles", description: "Simplifying complex workflows" },
]
const roleIndex = ref(0)
let titlesHovered = false
let heroFocused = false
const mood = ref('Color')
const avatarStyle = ref('2d')
const rainbowFamilies = [
  { id: 'red', hue: 1, start: '#E9514D', end: '#F17D7A', build: '#001117' },
  { id: 'orange', hue: 30, start: '#F78C1F', end: '#FAA951', build: '#080D24' },
  { id: 'yellow', hue: 43, start: '#FBCA4B', end: '#FDDC89', build: '#1D0324' },
  { id: 'green', hue: 123, start: '#5AAA5D', end: '#87C389', build: '#1F0419' },
  { id: 'blue', hue: 210, start: '#428FDA', end: '#77AFE5', build: '#1B0A00' },
  { id: 'indigo', hue: 232, start: '#8490CB', end: '#A2ABD9', build: '#200411' },
  { id: 'violet', hue: 288, start: '#B267C5', end: '#CA94D7', build: '#031209' },
]
const rainbowIndex = ref(4)
const previewIndex = ref<number | null>(null)
const rainbowFamily = computed(() => rainbowFamilies[rainbowIndex.value]!)
const previewFamily = computed(() => previewIndex.value === null ? undefined : rainbowFamilies[previewIndex.value])
const hue = computed(() => rainbowFamily.value.hue)
const moodIconAnimating = computed(() => previewIndex.value !== null)
const shuffleIntervals = [100, 130, 170, 220, 280, 350, 550]
let shuffleTimer: ReturnType<typeof setTimeout> | undefined
let pendingFamily: number | undefined
let motionPreference: MediaQueryList | undefined
const menu = ref<HTMLDetailsElement | null>(null)
const moodMenu = ref<HTMLDetailsElement | null>(null)
const avatar = ref<HTMLElement | null>(null)
const wink = ref(false)
const dragging = ref(false)
const offset = reactive({ x: 0, y: 0 })
let avatarGesture: {
  id: number; x: number; y: number; lastX: number; lastY: number
  distance: number; started: number; input: AnalyticsInputType
} | undefined
let hoverStarted: number | undefined
let keyboardMoveTimer: ReturnType<typeof setTimeout> | undefined
let keyboardMoveContext: ReturnType<typeof avatarContext> | undefined
let heroEngaged = false
let heroViewed = false
let heroDisposed = false
let heroViewObserver: IntersectionObserver | undefined

function themeName() { return mood.value === 'ROYGBIV' ? `ROYGBIV ${rainbowFamily.value.id}` : mood.value }
function avatarContext() { return { ...heroIdentity, avatar_style: avatarStyle.value, theme_name: themeName() } }
function inputType(event: MouseEvent | KeyboardEvent): AnalyticsInputType {
  if ('pointerType' in event && ['mouse', 'touch', 'pen'].includes(String(event.pointerType))) return event.pointerType as AnalyticsInputType
  return 'key' in event || event.detail === 0 ? 'keyboard' : 'mouse'
}
function recordHeroView() {
  if (heroViewed || heroDisposed || document.hidden) return
  heroViewed = true
  heroViewObserver?.disconnect()
  heroViewObserver = undefined
  trackEvent('hero_view', avatarContext())
}
function observeHeroView() {
  heroViewObserver?.disconnect()
  heroViewObserver = undefined
  if (heroViewed || heroDisposed || document.hidden || !('IntersectionObserver' in window)) return
  const hero = document.querySelector<HTMLElement>('.hero-section')
  if (!hero) return
  const { width, height } = hero.getBoundingClientRect()
  if (width <= 0 || height <= 0) return
  // Require half the hero area that can fit in the viewport, including tall mobile heroes.
  const threshold = .5 * Math.min(1, window.innerHeight / height) * Math.min(1, window.innerWidth / width)
  const observer = new IntersectionObserver(entries => {
    if (heroViewObserver !== observer) return
    if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= threshold)) recordHeroView()
  }, { threshold })
  heroViewObserver = observer
  observer.observe(hero)
}
function engageHero(first_interaction: 'hero_avatar_wink' | 'hero_avatar_drag' | 'hero_avatar_change' | 'hero_avatar_toggle' | 'hero_avatar_keyboard_move' | 'theme_change' | 'mood_menu_open') {
  if (heroEngaged || heroDisposed || document.hidden) return
  recordHeroView()
  heroEngaged = true
  trackEvent('hero_engagement', { first_interaction, ...avatarContext() })
}
function startAvatarHover(event: PointerEvent) {
  if (event.pointerType === 'mouse' && !dragging.value && !document.hidden) hoverStarted = performance.now()
}
function endAvatarHover(event: PointerEvent) {
  const started = hoverStarted
  hoverStarted = undefined
  if (event.pointerType !== 'mouse' || started === undefined || dragging.value || document.hidden) return
  const duration = performance.now() - started
  if (duration >= 2000) trackEvent('hero_avatar_hover', {
    ...avatarContext(), interaction_type: 'hover', input_type: 'mouse', interaction_duration_ms: Math.round(duration),
  })
}
function cancelAvatarGesture() {
  avatarGesture = undefined
  dragging.value = false
  hoverStarted = undefined
}
function lostAvatarCapture(event: PointerEvent) {
  if (avatarGesture?.id === event.pointerId) cancelAvatarGesture()
}
function cancelHiddenHeroTracking() {
  if (!document.hidden) { observeHeroView(); return }
  heroViewObserver?.disconnect()
  heroViewObserver = undefined
  cancelAvatarGesture()
  clearTimeout(keyboardMoveTimer)
  keyboardMoveContext = undefined
}
function recordMoodOpening(event: MouseEvent | KeyboardEvent) {
  recordHeroView()
  trackEvent('mood_menu_open', { ...avatarContext(), input_type: inputType(event) })
  engageHero('mood_menu_open')
}
function moodSummaryClick(event: MouseEvent) {
  if (moodMenu.value && !moodMenu.value.open) recordMoodOpening(event)
}
function moodIconClick(event: MouseEvent) {
  if (mood.value === 'ROYGBIV') { shuffleHeaderMood(); return }
  if (!moodMenu.value) return
  moodMenu.value.open = !moodMenu.value.open
  if (moodMenu.value.open) recordMoodOpening(event)
}
function switchAvatarLink(event: MouseEvent) {
  const target = avatarStyle.value === '2d' ? '3d' : '2d'
  recordHeroView()
  trackEvent('hero_avatar_toggle', { ...avatarContext(), interaction_type: 'toggle', current_style: avatarStyle.value, target_style: target, input_type: inputType(event) })
  engageHero('hero_avatar_toggle')
  chooseAvatar(target)
}
let touchStart: number | null = null
const featuredTabs = ref<HTMLElement | null>(null)
const activeFeaturedTooltip = ref<string | null>(null)
const featuredTooltipId = useId()
const revealObservers: IntersectionObserver[] = []
let roleTimer: ReturnType<typeof setInterval> | undefined
let winkTimer: ReturnType<typeof setTimeout> | undefined
const artwork = computed(() => avatarArtwork
  .replace('id="eye-left-open"', `id="eye-left-open" style="display:${wink.value ? 'none' : 'inline'}"`)
  .replace('id="eye-left-closed" style="display:none"', `id="eye-left-closed" style="display:${wink.value ? 'inline' : 'none'}"`)
  .replace('id="mouth-normal"', `id="mouth-normal" style="display:${dragging.value ? 'none' : 'inline'}"`)
  .replace('id="mouth-drag-surprised" style="display:none"', `id="mouth-drag-surprised" style="display:${dragging.value ? 'inline' : 'none'}"`))
const tools = [
  { label: 'Figma', artwork: '/assets/brands/figma.svg' },
  { label: 'Adobe XD', artwork: '/assets/brands/adobe-xd.svg' },
  { label: 'Photoshop', artwork: '/assets/brands/photoshop.svg' },
  { label: 'Illustrator', artwork: '/assets/brands/illustrator.svg' },
  { label: 'Sketch', artwork: '/assets/brands/sketch.svg' },
  { label: 'HTML / CSS', artwork: '/assets/brands/html5.svg' },
  { label: 'Bootstrap', artwork: '/assets/brands/bootstrap.svg' },
  { label: 'Angular', artwork: '/assets/brands/angular.svg' },
  { label: 'JavaScript / TypeScript', artwork: '/assets/brands/javascript-typescript.svg' },
  { label: 'Vue.js', artwork: '/assets/brands/vue.svg' },
  { label: 'GitHub', artwork: '/assets/brands/github.svg' },
  { label: 'AI Tools', artwork: '/assets/brands/ai-tools.svg' },
]
// A cosine falloff gives neighboring dock icons a smooth magnification.
const dockStrengths = ref(tools.map(() => 0))
function resetDock() { dockStrengths.value = tools.map(() => 0) }
function moveDock(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || !window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 541px) and (prefers-reduced-motion: no-preference)').matches) {
    resetDock()
    return
  }
  const items = Array.from((event.currentTarget as HTMLElement).children)
  const centers = items.map(item => {
    const bounds = item.getBoundingClientRect()
    return bounds.left + bounds.width / 2
  })
  dockStrengths.value = centers.map((center, i) => {
    const neighbor = centers[i === centers.length - 1 ? i - 1 : i + 1]!
    const gap = Math.abs(center - neighbor) || 68
    const distance = Math.min(2, Math.abs(event.clientX - center) / gap)
    return (1 + Math.cos(Math.PI * distance / 2)) / 2
  })
}

function finishFeaturedSwipe(event: TouchEvent) {
  const start = touchStart
  touchStart = null
  const end = event.changedTouches[0]?.clientX
  if (start === null || end === undefined) return
  const distance = start - end
  if (Math.abs(distance) > 50) changeFeaturedProject(distance > 0 ? 1 : -1)
}
function leaveFeaturedTooltip(event: PointerEvent) {
  if (event.pointerType === 'mouse' && !(event.currentTarget as HTMLElement).contains(document.activeElement)) {
    activeFeaturedTooltip.value = null
  }
}
function dismissFeaturedTooltip(event: KeyboardEvent) {
  if (event.key === 'Escape') activeFeaturedTooltip.value = null
}
function updateTitleHover(event: MouseEvent) {
  titlesHovered = event.type === 'mouseenter'
}
function rotateRole() {
  if (!document.hidden && !titlesHovered && !heroFocused) {
    roleIndex.value = (roleIndex.value + 1) % roles.length
  }
}
function leaveHeroFocus(event: FocusEvent) {
  heroFocused = (event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)
}
function changeFeaturedProject(delta: number) {
  featuredIndex.value = (featuredIndex.value + delta + featuredProjects.length) % featuredProjects.length
}
function cancelMoodShuffle() {
  clearTimeout(shuffleTimer)
  shuffleTimer = undefined
  previewIndex.value = null
  pendingFamily = undefined
}
function finishMoodShuffle() {
  const next = pendingFamily
  if (next === undefined) return
  cancelMoodShuffle()
  rainbowIndex.value = next
  mood.value = 'ROYGBIV'
  trackEvent('theme_change', avatarContext())
  savePreferences()
}
function chooseMood(value: string) {
  if (value === 'ROYGBIV') {
    shuffleHeaderMood()
    return
  }
  cancelMoodShuffle()
  recordHeroView()
  if (mood.value !== value) trackEvent('theme_change', { ...avatarContext(), theme_name: value })
  mood.value = value
  engageHero('theme_change')
  if (moodMenu.value) moodMenu.value.open = false
  savePreferences()
}
function chooseAvatar(value: string) {
  const changed = avatarStyle.value !== value
  if (changed) {
    recordHeroView()
    trackEvent('hero_avatar_change', { ...avatarContext(), avatar_style: value, interaction_type: 'change' })
  }
  avatarStyle.value = value
  if (changed) {
    hoverStarted = undefined
    engageHero('hero_avatar_change')
  }
  if (moodMenu.value) moodMenu.value.open = false
  savePreferences()
}
function savePreferences() {
  try { localStorage.setItem('royvella-vue-preferences', JSON.stringify({ mood: mood.value, hue: hue.value, family: rainbowFamily.value.id, avatarStyle: avatarStyle.value })) } catch { /* Storage is optional. */ }
}
function animateWink() {
  if (dragging.value) return
  wink.value = true
  clearTimeout(winkTimer)
  winkTimer = setTimeout(() => { wink.value = false }, 450)
}
function startDrag(event: PointerEvent) {
  if (event.button !== 0 || avatarGesture) return
  avatarGesture = {
    id: event.pointerId, x: event.clientX - offset.x, y: event.clientY - offset.y,
    lastX: event.clientX, lastY: event.clientY, distance: 0,
    started: performance.now(), input: inputType(event),
  }
  avatar.value?.setPointerCapture(event.pointerId)
}
function moveDrag(event: PointerEvent) {
  if (!avatarGesture || avatarGesture.id !== event.pointerId) return
  measurePointerTravel(event)
  const x = event.clientX - avatarGesture.x
  const y = event.clientY - avatarGesture.y
  if (!dragging.value && Math.hypot(x - offset.x, y - offset.y) < 6) return
  // Keep touch scrolling available when the gesture is predominantly vertical.
  if (!dragging.value && event.pointerType === 'touch' && Math.abs(y - offset.y) > Math.abs(x - offset.x)) { avatarGesture = undefined; return }
  hoverStarted = undefined
  dragging.value = true
  offset.x = Math.max(-80, Math.min(80, x))
  offset.y = Math.max(-60, Math.min(60, y))
}
function measurePointerTravel(event: PointerEvent) {
  if (!avatarGesture) return
  avatarGesture.distance += Math.hypot(event.clientX - avatarGesture.lastX, event.clientY - avatarGesture.lastY)
  avatarGesture.lastX = event.clientX
  avatarGesture.lastY = event.clientY
}
function endDrag(event: PointerEvent) {
  if (!avatarGesture || avatarGesture.id !== event.pointerId) return
  measurePointerTravel(event)
  const gesture = avatarGesture
  const moved = dragging.value
  avatarGesture = undefined
  dragging.value = false
  // A displaced release without a delivered move is not a tap or a completed drag.
  if (!moved && Math.hypot(event.clientX - gesture.x - offset.x, event.clientY - gesture.y - offset.y) >= 6) return
  recordHeroView()
  const parameters = {
    ...avatarContext(), input_type: gesture.input,
    interaction_duration_ms: Math.max(0, Math.round(performance.now() - gesture.started)),
  }
  if (moved) {
    trackEvent('hero_avatar_drag', { ...parameters, interaction_type: 'drag', drag_distance_px: Math.round(gesture.distance) })
    engageHero('hero_avatar_drag')
  } else {
    animateWink()
    trackEvent('hero_avatar_wink', { ...parameters, interaction_type: 'wink' })
    engageHero('hero_avatar_wink')
  }
}
function avatarKey(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ' || event.code === 'Space') {
    event.preventDefault()
    if (!event.repeat && !dragging.value) {
      animateWink()
      recordHeroView()
      trackEvent('hero_avatar_wink', { ...avatarContext(), interaction_type: 'wink', input_type: 'keyboard', interaction_duration_ms: 0 })
      engageHero('hero_avatar_wink')
    }
  }
  if (event.shiftKey && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
    event.preventDefault()
    if (event.key === 'ArrowRight') {
      offset.x = Math.min(80, offset.x + 8)
    } else if (event.key === 'ArrowLeft') {
      offset.x = Math.max(-80, offset.x - 8)
    } else if (event.key === 'ArrowDown') {
      offset.y = Math.min(60, offset.y + 8)
    } else {
      offset.y = Math.max(-60, offset.y - 8)
    }
    keyboardMoveContext ??= avatarContext()
    engageHero('hero_avatar_keyboard_move')
    clearTimeout(keyboardMoveTimer)
    keyboardMoveTimer = setTimeout(() => {
      if (keyboardMoveContext) trackEvent('hero_avatar_keyboard_move', { ...keyboardMoveContext, interaction_type: 'keyboard_move', input_type: 'keyboard' })
      keyboardMoveContext = undefined
    }, 250)
  }
}

function closeHeaderMenu(panel: HTMLDetailsElement | null, restoreFocus = false) {
  if (!panel) return
  panel.open = false
  if (restoreFocus) panel.querySelector<HTMLElement>('summary')?.focus()
}
function leaveHeaderMenu(event: FocusEvent, panel: HTMLDetailsElement | null) {
  if (panel && !panel.contains(event.relatedTarget as Node | null)) closeHeaderMenu(panel)
}
function shuffleHeaderMood() {
  if (moodIconAnimating.value) return
  engageHero('theme_change')
  const candidates = rainbowFamilies.map((_, i) => i).filter(i => mood.value !== 'ROYGBIV' || i !== rainbowIndex.value)
  pendingFamily = candidates[Math.floor(Math.random() * candidates.length)]!
  if (moodMenu.value) moodMenu.value.open = false
  if (motionPreference?.matches) {
    finishMoodShuffle()
    return
  }
  const first = mood.value === 'ROYGBIV' ? (rainbowIndex.value + 1) % rainbowFamilies.length : 0
  let step = 0
  function preview() {
    previewIndex.value = (first + step) % rainbowFamilies.length
    shuffleTimer = setTimeout(() => {
      step++
      if (step === shuffleIntervals.length) finishMoodShuffle()
      else preview()
    }, shuffleIntervals[step])
  }
  preview()
}
function updateMoodMotion() {
  if (motionPreference?.matches) finishMoodShuffle()
}
function focusMoodTrigger() { moodMenu.value?.querySelector<HTMLElement>('summary')?.focus() }
function moodKeyboard(event: KeyboardEvent) {
  const panel = moodMenu.value
  if (!panel) return
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('.mood-options button'))
  const options = buttons.slice(0, 4)
  if (event.target === panel.querySelector('summary') && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault()
    if (!panel.open) recordMoodOpening(event)
    panel.open = true
    nextTick(() => options[event.key === 'ArrowDown' ? 0 : options.length - 1]?.focus())
    return
  }
  const index = options.indexOf(event.target as HTMLButtonElement)
  if (index < 0 || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  let next: number
  if (event.key === 'Home') {
    next = 0
  } else if (event.key === 'End') {
    next = options.length - 1
  } else {
    const direction = event.key === 'ArrowDown' ? 1 : -1
    next = (index + direction + options.length) % options.length
  }
  options[next]?.focus()
}
function handleOutsidePointer(event: PointerEvent) {
  const target = event.target as Node
  if (!featuredTabs.value?.contains(target)) activeFeaturedTooltip.value = null
  for (const panel of [menu.value, moodMenu.value]) if (panel && !panel.contains(target)) panel.open = false
}
onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionPreference.addEventListener('change', updateMoodMotion)
  try {
    const saved = JSON.parse(localStorage.getItem('royvella-vue-preferences') || 'null')
    if (saved && ['Color', 'Light', 'Dark', 'ROYGBIV'].includes(saved.mood)) mood.value = saved.mood
    if (saved && ['2d', '3d'].includes(saved.avatarStyle)) avatarStyle.value = saved.avatarStyle
    if (saved) {
      const family = rainbowFamilies.findIndex(value => value.id === saved.family)
      // Migrate hue-only preferences to the nearest palette family.
      const savedHue = Number.isFinite(saved.hue) ? ((saved.hue % 360) + 360) % 360 : 210
      const distance = (hue: number) => Math.min(Math.abs(hue - savedHue), 360 - Math.abs(hue - savedHue))
      if (family >= 0) {
        rainbowIndex.value = family
      } else {
        let closest = 0
        for (const [index, palette] of rainbowFamilies.entries()) {
          if (distance(palette.hue) < distance(rainbowFamilies[closest]!.hue)) {
            closest = index
          }
        }
        rainbowIndex.value = closest
      }
    }
  } catch { /* Use defaults if storage is unavailable. */ }
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    roleTimer = setInterval(rotateRole, 2500)
  }

  if ('IntersectionObserver' in window && !motionPreference.matches) {
    for (const [id, className] of [['about', 'about-revealed'], ['work', 'featured-revealed'], ['lab', 'lab-revealed']] as const) {
      const section = document.getElementById(id)
      if (!section) continue
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          section.classList.add(className)
          observer.disconnect()
        }
      }, { threshold: .12 })
      revealObservers.push(observer)
      observer.observe(section)
    }
  }
  observeHeroView()
  window.addEventListener('resize', observeHeroView)
  document.addEventListener('visibilitychange', cancelHiddenHeroTracking)
  document.addEventListener('pointerdown', handleOutsidePointer)
  document.addEventListener('keydown', dismissFeaturedTooltip)
  window.addEventListener('blur', resetDock)
  window.addEventListener('resize', resetDock)
  window.addEventListener('scroll', resetDock, { passive: true })
})
onBeforeUnmount(() => {
  heroDisposed = true
  heroViewObserver?.disconnect()
  window.removeEventListener('resize', observeHeroView)
  revealObservers.forEach(observer => observer.disconnect())
  cancelMoodShuffle()
  motionPreference?.removeEventListener('change', updateMoodMotion)
  clearInterval(roleTimer)
  clearTimeout(winkTimer)
  clearTimeout(keyboardMoveTimer)
  keyboardMoveContext = undefined
  cancelAvatarGesture()
  document.removeEventListener('visibilitychange', cancelHiddenHeroTracking)
  document.removeEventListener('pointerdown', handleOutsidePointer)
  document.removeEventListener('keydown', dismissFeaturedTooltip)
  window.removeEventListener('blur', resetDock)
  window.removeEventListener('resize', resetDock)
  window.removeEventListener('scroll', resetDock)
})
useSeoMeta({ title: 'Roy Vella | Selected Work', description: 'UI/UX design and front-end development portfolio of Roy Vella.' })
</script>

<template>
  <div
    class="home-page"
    :data-mood="mood"
    :data-avatar-style="avatarStyle"
    :data-rainbow="mood === 'ROYGBIV' ? rainbowFamily.id : undefined"
    :data-rainbow-preview="previewFamily?.id"
    :style="{
      '--mood-hue': hue,
      '--rainbow-start': rainbowFamily.start,
      '--rainbow-end': rainbowFamily.end,
      '--rainbow-build': (previewFamily || rainbowFamily).build,
      '--shuffle-hero-start': previewFamily?.start,
      '--shuffle-hero-end': previewFamily?.end,
    }"
  >
    <header
      class="home-header d-flex align-items-center"
    >
      <a class="skip-link" href="#main-content">Skip to content</a>
      <NuxtLink href="/" class="rv-brand d-flex align-items-center" aria-label="Roy Vella home"><img class="rv-logo-image" src="/assets/branding/logo-rv-horizontal-white.svg" alt="" width="124" height="21"></NuxtLink>
      <nav
        class="desktop-nav ms-auto"
        aria-label="Main navigation"
      >
        <NuxtLink href="/work">Work</NuxtLink>
        <NuxtLink href="/about">About</NuxtLink>
        <NuxtLink href="/lab">Lab</NuxtLink>
      </nav>
      <NuxtLink class="talk-button" href="/contact" @click="trackEvent('contact_click', { link_location: 'index_1' })">Let’s Talk →</NuxtLink>
      <details
        ref="moodMenu"
        class="mood-selector"
        @keydown.esc.prevent="closeHeaderMenu(moodMenu, true)"
        @keydown="moodKeyboard"
        @focusout="leaveHeaderMenu($event, moodMenu)"
      >
        <summary @click="moodSummaryClick" class="mood-pill" aria-controls="header-mood-options" :data-shuffling="moodIconAnimating">
          <button type="button" class="mood-icon-button d-grid flex-shrink-0 p-0 border-0 bg-transparent rounded-circle" :aria-label="mood === 'ROYGBIV' ? 'Shuffle ROYGBIV colors' : 'Open color themes'" :aria-disabled="moodIconAnimating" @click.stop.prevent="moodIconClick">
            <img class="mood-trigger-icon d-block flex-shrink-0 object-fit-contain" src="/assets/icons/change-mood-icon.png" alt="" width="18" height="18">
          </button>
          <span>Change Mood</span><span class="mood-chevron" aria-hidden="true"></span>
        </summary>
        <div
          id="header-mood-options"
          class="mood-options"
          role="group"
          aria-label="Change mood"
        >
          <span class="mood-section-label">COLOR THEME</span>
          <button
            v-for="option in ['ROYGBIV', 'Color', 'Light', 'Dark']"
            :key="option"
            type="button"
            :aria-pressed="mood === option"
            :aria-disabled="option === 'ROYGBIV' && moodIconAnimating"
            @click="chooseMood(option); focusMoodTrigger()"
          >
            <span class="mood-option-name d-flex align-items-center">
              <span class="mood-option-art text-center" aria-hidden="true">
                <img v-if="option === 'ROYGBIV'" class="mood-option-icon d-block object-fit-contain" src="/assets/icons/roygbiv-icon.png" alt="" width="22" height="22">
                <template v-else>{{ option === 'Color' ? '🎨' : option === 'Light' ? '☀' : '☾' }}</template>
              </span>
              {{ option === 'Color' ? 'Default' : option }}
            </span>
            <span aria-hidden="true">{{ mood === option ? '✓' : '' }}</span>
          </button>
          <span class="mood-section-label mood-avatar-heading">AVATAR STYLE</span>
          <button
            v-for="style in ['2d', '3d']"
            :key="style"
            type="button"
            class="mood-avatar-option"
            :aria-pressed="avatarStyle === style"
            @click="chooseAvatar(style); focusMoodTrigger()"
          >
            <span>{{ style === '2d' ? '2D Illustration' : '3D Character' }}</span>
            <span aria-hidden="true">{{ avatarStyle === style ? '✓' : '' }}</span>
          </button>
        </div>
      </details>
      <details
        ref="menu"
        class="mobile-nav"
        @keydown.esc.prevent="closeHeaderMenu(menu, true)"
      >
        <summary class="home-menu-toggle" aria-label="Menu"><i class="fa-sharp fa-light fa-bars" aria-hidden="true"></i></summary>
        <nav class="d-flex flex-column gap-0" aria-label="Mobile navigation">
          <a href="/work">Work</a>
          <a href="/about">About</a>
          <a href="/lab">Lab</a>
          <a href="/contact" @click="trackEvent('contact_click', { link_location: 'index_2' })">Let’s Talk →</a>
        </nav>
      </details>
    </header>
    <main
      id="main-content"
      class="homepage"
      tabindex="-1"
    >
      <section
        class="hero-section"
        aria-labelledby="hero-title"
        @focusin="heroFocused = true"
        @focusout="leaveHeroFocus"
      >
        <div
          class="home-container"
        >
          <div
            class="hero-grid"
          >
            <div
              class="hero-intro"
            >
              <h1 id="hero-title"><span>I DESIGN.</span><span>I <em>BUILD</em>.</span><span>I EVOLVE.</span></h1>
              <span class="hero-divider" aria-hidden="true"></span>
              <p class="hero-support"><span>A DESIGNER WHO CODES.</span><span>A DEVELOPER WHO UNDERSTANDS DESIGN.</span></p>
            </div>
            <div
              class="hero-avatar-stage"
            >
              <div
                ref="avatar"
                class="hero-avatar"
                :class="{ 'is-dragging': dragging }"
                :style="{ '--avatar-drag-x': `${offset.x}px`, '--avatar-drag-y': `${offset.y}px` }"
                role="button"
                tabindex="0"
                aria-label="Roy’s avatar. Press Enter or Space to wink. Hold Shift and use arrow keys to move, or drag."
                @pointerdown="startDrag"
                @pointermove="moveDrag"
                @pointerup="endDrag"
                @pointercancel="cancelAvatarGesture"
                @lostpointercapture="lostAvatarCapture"
                @pointerenter="startAvatarHover"
                @pointerleave="endAvatarHover"
                @keydown="avatarKey"
              >
                <div
                  class="hero-avatar-svg"
                  aria-hidden="true"
                  v-html="artwork"
                >

                </div>
              </div>
              <span
                class="avatar-interaction-hint"
              >
                <span class="avatar-instruction-desktop">{{ avatarStyle === '3d' ? 'See my ' : "Don't click. Don't drag. Wanna see " }}</span>
                <span class="avatar-instruction-mobile">{{ avatarStyle === '3d' ? 'See ' : "Don't click or drag me // Wanna see " }}</span>
                <button type="button" class="avatar-style-link fw-bold" @click="switchAvatarLink">{{ avatarStyle === '3d' ? 'rv2D' : 'rv3D' }}</button>
                <span class="avatar-instruction-desktop">{{ avatarStyle === '3d' ? ' mood' : '?' }}</span>
                <span class="avatar-instruction-mobile"> ?</span>
              </span>
            </div>
            <div
              class="animated-roles"
              @mouseenter="updateTitleHover"
              @mouseleave="updateTitleHover"
            >
              <span class="roles-label fw-bold">MORE THAN A TITLE.</span>
              <span class="roles-subtitle fw-light fst-italic">The many sides of me.</span>
              <span aria-hidden="true" :key="roleIndex" class="animated-role d-block w-100 fw-bold text-uppercase" :data-long="roles[roleIndex]!.length > 18">{{ roles[roleIndex] }}</span>
              <ul class="visually-hidden">
                <li v-for="role in roles" :key="role">{{ role }}</li>
              </ul>
            </div>
          </div>
        </div>
        <div
          class="hero-avatar-3d-anchor"
          role="img"
          aria-label="Illustrated 3D portrait of Roy Vella"
        >
          <img src="/assets/avatars/hero-avatar-3d.svg" alt="" width="1024" height="496">
        </div>
        <svg
          class="hero-wave hero-wave-mobile"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path class="hero-wave-tablet-path" d="M0 40 Q720 160 1440 40 L1440 160 L0 160 Z"/>
          <path class="hero-wave-phone-path" d="M0 8 Q720 274 1440 8 L1440 160 L0 160 Z"/>
        </svg>
        <svg class="hero-wave hero-wave-desktop" viewBox="0 0 600 125" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26 C160 42 190 112 300 112 C410 112 440 42 600 26 L600 125 L0 125Z"/></svg>
      </section>
      <section
        id="work"
        class="featured-content home-container"
        aria-label="Featured projects"
      >
        <div
          class="featured-toolbar d-flex justify-content-between"
        >
          <div
            ref="featuredTabs"
            class="category-tabs d-flex flex-nowrap"
            role="group"
            aria-label="Content categories"
          >
            <button type="button" class="selected" aria-pressed="true" aria-controls="featured-results">FEATURED</button>
            <span
              v-for="(label, tabIndex) in ['CASE STUDIES', 'NEW', 'TIPS & LABS']"
              :key="label"
              class="position-relative d-inline-flex flex-shrink-0"
              @pointerenter="$event.pointerType === 'mouse' && (activeFeaturedTooltip = label)"
              @pointerleave="leaveFeaturedTooltip"
            >
              <button
                type="button"
                aria-disabled="true"
                :aria-describedby="`${featuredTooltipId}-${tabIndex}`"
                @focus="activeFeaturedTooltip = label"
                @blur="activeFeaturedTooltip = null"
                @click.prevent="activeFeaturedTooltip = label"
              >{{ label }}</button>
              <span :id="`${featuredTooltipId}-${tabIndex}`" class="category-tooltip" role="tooltip" :data-visible="activeFeaturedTooltip === label">Coming Soon</span>
            </span>
          </div>
        </div>
        <div
          id="featured-results"
          class="featured-project"
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured projects"
          tabindex="0"
          @keydown.left.prevent="changeFeaturedProject(-1)"
          @keydown.right.prevent="changeFeaturedProject(1)"
          @touchstart.passive="touchStart = $event.touches[0]?.clientX ?? null"
          @touchend.passive="finishFeaturedSwipe"
          @touchcancel.passive="touchStart = null"
        >
          <NuxtLink class="featured-art" :href="`/work/${featuredProject.slug}`" :aria-label="`View ${featuredProject.title}`"><img :src="featuredProject.cover" :alt="featuredProject.title" width="800" height="600"></NuxtLink>
          <div
            class="featured-copy"
          >
            <div
              class="featured-copy-header d-flex align-items-center justify-content-between"
            >
              <p class="section-label red">• FEATURED WORK</p>
              <div
                class="featured-controls d-flex align-items-center"
              >
                <span class="project-count">{{ String(featuredIndex + 1).padStart(2, '0') }} / {{ String(featuredProjects.length).padStart(2, '0') }}</span>
                <div
                  class="carousel-progress d-flex"
                  aria-label="Choose project"
                >
                  <button v-for="(item, i) in featuredProjects" :key="item.id" type="button" :aria-label="`Show ${item.title}`" :aria-pressed="featuredIndex === i" @click="featuredIndex = i"></button>
                </div>
                <div
                  class="carousel-arrows d-flex"
                >
                  <button type="button" :disabled="featuredProjects.length < 2" aria-label="Previous project" @click="changeFeaturedProject(-1)"><i class="fa-sharp fa-regular fa-angle-left" aria-hidden="true"></i></button>
                  <button type="button" :disabled="featuredProjects.length < 2" aria-label="Next project" @click="changeFeaturedProject(1)"><i class="fa-sharp fa-regular fa-angle-right" aria-hidden="true"></i></button>
                </div>
              </div>
            </div>
            <h2>REAL PROJECTS.<br>REAL <em>IMPACT<span>.</span></em></h2>
            <div
              aria-live="polite"
              aria-atomic="true"
            >
              <h3>{{ featuredProject.title }}</h3>
              <span class="visually-hidden">Featured projects, {{ featuredIndex + 1 }} of {{ featuredProjects.length }}.</span>
              <p>{{ featuredProject.cardSubtitle }}</p>
            </div>
            <div
              class="company-tags d-flex flex-wrap gap-2"
            >
              <span v-for="tag in [featuredProject.company, ...featuredProject.disciplines.slice(0, 2)]" :key="tag" class="badge rounded-pill border bg-white fw-semibold text-uppercase">{{ tag }}</span>
            </div>
            <div
              class="d-flex align-items-center flex-wrap row-gap-3 column-gap-4"
            >
              <NuxtLink class="btn btn-dark rounded-pill border-0 fw-bold text-nowrap" :href="`/work/${featuredProject.slug}`">VIEW PROJECT →</NuxtLink>
              <NuxtLink class="all-work-link" href="/work">VIEW ALL WORK ↗</NuxtLink>
            </div>
          </div>
        </div>
      </section>
      <section
        class="tools-section home-container home-divided"
        aria-labelledby="tools-title"
      >
        <div>
          <p class="section-label">TOOLS &amp; SKILLS</p>
          <h2 id="tools-title">WHAT I USE<br>TO <em>CREATE<span>.</span></em></h2>
          <p class="home-copy">I design, develop and experiment with the tools that bring ideas to life.</p>
        </div>
        <ul
          class="tools-grid tools-dock list-unstyled m-0"
          @pointermove="moveDock"
          @pointerleave="resetDock"
          @pointercancel="resetDock"
        >
          <li
            v-for="(tool, i) in tools"
            :key="tool.label"
            :style="{ zIndex: dockStrengths[i] ? 1 + Math.round(dockStrengths[i]! * 10) : undefined }"
          >
            <div
              class="app-icon"
              :style="{ '--dock-strength': dockStrengths[i] }"
            >
              <img :src="tool.artwork" alt="" width="56" height="56" loading="lazy">
            </div>
            <span>{{ tool.label }}</span>
          </li>
        </ul>
      </section>
      <section
        id="lab"
        class="lab-section home-container home-divided"
        aria-labelledby="lab-title"
      >
        <div>
          <p class="section-label">THE LAB</p>
          <h2 id="lab-title">IDEAS. PROTOTYPES.<br><em>EXPERIMENTS<span>.</span></em></h2>
          <p class="home-copy">A space to explore new technologies, test ideas, and share what I learn.</p>
          <NuxtLink class="outline-link" href="/lab">EXPLORE THE LAB →</NuxtLink>
        </div>
        <div
          class="lab-cards"
        >
          <article
            class="lab-card"
          >
            <a
              class="lab-prototype-link"
              href="https://stackblitz.com/edit/stackblitz-starters-etwcqscq?file=package.json"
              @click="trackEvent('lab_interaction', { experiment_name: 'Fahrneys Pens personalization' })"
              target="_blank"
              rel="noopener noreferrer"
              aria-labelledby="lab-pen-title lab-pen-cta"
            >
              <div
                class="lab-card-art lab-prototype-art position-relative"
              >
                <img src="/images/lab/farneys-pens-stackblitz.png" alt="Angular code in StackBlitz beside the live Fahrney's Pens personalization demo." width="1241" height="640" loading="lazy">
                <span class="lab-media-category">Interactive Demo</span>
              </div>
              <h3 id="lab-pen-title">Ability | Fahrney's Pen Personalization Demo</h3>
              <p class="lab-card-category">Angular / TypeScript</p>
              <p>An interactive experiment exploring custom engraving, font selection, and real-time text previews.</p>
              <span id="lab-pen-cta" class="coming-soon">View Live Prototype <span aria-hidden="true">↗</span><span class="visually-hidden"> (opens in a new tab)</span></span>
            </a>
          </article>
          <article
            class="lab-card"
          >
            <NuxtLink
              class="lab-prototype-link h-auto"
              href="/work?category=motion-3d&amp;media=rockon"
              aria-labelledby="lab-motion-title"
            >
              <div
                class="lab-card-art lab-prototype-art position-relative lab-motion-art"
              >
                <img src="/creative/motion/rockon-poster.jpg" alt="RockOn! animation" loading="lazy">
                <span class="lab-media-category">Motion / 3D</span>
              </div>
              <h3 id="lab-motion-title">RockOn!</h3>
              <p>Animated promotional banner created for GuitarWorld.com.</p>
            </NuxtLink>
            <NuxtLink id="lab-motion-cta" class="coming-soon lab-prototype-link h-auto" href="/work?category=motion-3d">View Motion / 3D <span aria-hidden="true">↗</span></NuxtLink>
          </article>
          <article
            class="lab-card"
          >
            <div
              class="lab-card-art lavender"
            >
              <i class="fa-sharp fa-solid fa-flask-gear" aria-hidden="true"></i>
            </div>
            <h3>Something's Brewing</h3>
            <p>Experiments, happy accidents, and whatever comes next. Exploring new UI/UX ideas, interactive prototypes, animations, games, and creative coding.</p>
            <span class="coming-soon">Coming Soon</span>
          </article>
        </div>
      </section>
      <section
        id="about"
        class="about-section home-container home-divided"
        aria-labelledby="about-title"
      >
        <div>
          <p class="section-label">ABOUT</p>
          <h2 id="about-title">A CREATIVE MIND<br>WITH A <strong>DEVELOPER’S TOUCH</strong>.</h2>
          <p class="home-copy">I’m a Senior UI/UX Designer and Front-End Developer with experience spanning startups, enterprise software and e-commerce. I enjoy simplifying complex workflows, solving real-world problems and bringing ideas to life through thoughtful design and hands-on development.</p>
          <div
            class="about-actions d-flex align-items-center flex-wrap row-gap-3 column-gap-4"
          >
            <NuxtLink class="btn btn-dark rounded-pill border-0 fw-bold text-nowrap d-inline-flex align-items-center" href="/about">MORE ABOUT ME →</NuxtLink>
            <a class="all-work-link" href="https://www.linkedin.com/in/roy-vella" target="_blank" rel="noopener noreferrer">LINKEDIN ↗<span class="visually-hidden"> (opens in a new tab)</span></a>
          </div>
        </div>
        <ul
          class="about-skills list-unstyled"
        >
          <li v-for="specialty in specialties" :key="specialty.title">
            <div class="specialty-heading d-flex align-items-center">
              <i class="fa-sharp fa-light" :class="specialty.icon" aria-hidden="true"></i>
              <h3>{{ specialty.title }}</h3>
            </div>
            <p class="specialty-description">{{ specialty.description }}</p>
          </li>
        </ul>
        <img class="about-avatar" src="/assets/avatars/about-avatar.png" alt="Full-body illustrated Roy in a black shirt, jeans and red sneakers" width="167" height="288" loading="lazy">
      </section>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
/* Reserve two lines so title rotation never moves the surrounding content. */
.home-page .animated-role {
  min-height: 2.3em;
  overflow-wrap: anywhere;
}

.home-page .tools-grid {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.home-page .tools-grid li > span {
  overflow-wrap: anywhere;
}

@media (min-width: 1250px) {
  .home-page .tools-grid {
    grid-template-columns: repeat(12, minmax(0, 1fr));
  }
}

@media (max-width: 540px) {
  .home-page .tools-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .home-page[data-avatar-style='2d'] .animated-role {
    min-height: calc(var(--mobile-role-size) * 2.3);
  }
}
</style>
