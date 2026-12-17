import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { heroIdentity } from '../app/utils/analytics.ts'

const source = readFileSync(new URL('../app/pages/index.vue', import.meta.url), 'utf8')
  .match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1]
  .replace(/^import .*$/gm, '')
const script = ts.transpile(source + `
globalThis.hero = {
  startDrag, moveDrag, endDrag, cancelAvatarGesture, lostAvatarCapture,
  startAvatarHover, endAvatarHover, avatarKey, switchAvatarLink, chooseAvatar,
  moodSummaryClick, moodIconClick, moodKeyboard, chooseMood,
  avatarStyle, mood, moodMenu, offset, wink,
  roleIndex, rotateRole, updateTitleHover, leaveHeroFocus, activeFeaturedTooltip, leaveFeaturedTooltip,
  get heroFocused() { return heroFocused },
  set heroFocused(value) { heroFocused = value },
}`, { target: ts.ScriptTarget.ES2022 })

function harness({ heroSize, hidden = false, viewportHeight = 800, viewportWidth = 1200, saved = null, reducedMotion = true } = {}) {
  let now = 0
  let nextTimer = 0
  let mount, unmount
  const timers = new Map()
  const intervals = new Map()
  const listeners = new Map()
  const windowListeners = new Map()
  const observers = []
  const heroElement = heroSize ? { getBoundingClientRect: () => heroSize } : null
  class IntersectionObserver {
    constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this) }
    observe(element) { this.element = element }
    disconnect() { this.disconnected = true }
    emit(ratio) { this.callback([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]) }
  }
  const events = []
  const document = {
    hidden, getElementById: () => null, querySelector: () => heroElement,
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: name => listeners.delete(name),
  }
  const context = vm.createContext({
    avatarArtwork: '', projectEntries: [], document, heroIdentity, IntersectionObserver,
    useAnalytics: () => ({ trackEvent: (...args) => events.push(JSON.parse(JSON.stringify(args))) }),
    ref: value => ({ value }), reactive: value => value,
    computed: fn => ({ get value() { return fn() } }),
    useId: () => 'test', useSeoMeta() {},
    onMounted: fn => { mount = fn }, onBeforeUnmount: fn => { unmount = fn },
    nextTick: fn => fn?.(),
    performance: { now: () => now },
    setTimeout: (fn, delay) => { timers.set(++nextTimer, { at: now + delay, fn }); return nextTimer },
    clearTimeout: id => timers.delete(id),
    setInterval: (fn, delay) => { intervals.set(++nextTimer, { fn, delay }); return nextTimer },
    clearInterval: id => intervals.delete(id),
    localStorage: { getItem: () => saved, setItem() {} },
    window: {
      IntersectionObserver, innerHeight: viewportHeight, innerWidth: viewportWidth,
      matchMedia: () => ({ matches: reducedMotion, addEventListener() {}, removeEventListener() {} }),
      addEventListener: (name, fn) => {
        if (!windowListeners.has(name)) windowListeners.set(name, new Set())
        windowListeners.get(name).add(fn)
      },
      removeEventListener: (name, fn) => {
        windowListeners.get(name)?.delete(fn)
        if (!windowListeners.get(name)?.size) windowListeners.delete(name)
      },
    },
  })
  vm.runInContext(script, context)
  const hero = context.hero
  const summary = {}
  hero.moodMenu.value = { open: false, querySelector: () => summary, querySelectorAll: () => [] }
  function advance(ms) {
    const end = now + ms
    while (true) {
      const due = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
      if (!due) break
      now = due[1].at
      timers.delete(due[0])
      due[1].fn()
    }
    now = end
  }
  return {
    hero, events, advance, mount, unmount, document, timers, intervals, listeners, summary, observers, window: context.window, windowListeners,
    dispatchWindow: name => windowListeners.get(name)?.forEach(fn => fn()),
    named: name => events.filter(([event]) => event === name).map(([, params]) => params),
  }
}
const pointer = (extra = {}) => ({ button: 0, pointerId: 1, pointerType: 'mouse', clientX: 0, clientY: 0, ...extra })
const key = (name, extra = {}) => ({ key: name, code: name, repeat: false, shiftKey: false, preventDefault() {}, ...extra })

for (const input of ['mouse', 'touch', 'pen']) {
  test(`${input} tap winks and emits one click with duration and no coordinates`, () => {
    const h = harness()
    h.hero.startDrag(pointer({ pointerType: input }))
    h.advance(120)
    h.hero.endDrag(pointer({ pointerType: input }))
    h.hero.endDrag(pointer({ pointerType: input }))
    assert.equal(h.hero.wink.value, true)
    assert.deepEqual(h.named('hero_avatar_wink'), [{ ...heroIdentity, avatar_style: '2d', theme_name: 'Color', input_type: input, interaction_duration_ms: 120, interaction_type: 'wink' }])
    assert.equal(h.named('hero_engagement').length, 1)
  })
}

test('6px drag threshold and total travel produce one end event, with unchanged bounds', () => {
  const h = harness()
  h.hero.startDrag(pointer())
  h.hero.moveDrag(pointer({ clientX: 3 }))
  assert.equal(h.hero.offset.x, 0)
  h.hero.moveDrag(pointer({ clientX: 6 }))
  assert.equal(h.hero.offset.x, 6)
  h.hero.moveDrag(pointer({ clientX: 6, clientY: 8 }))
  h.hero.moveDrag(pointer())
  assert.equal(h.events.length, 0)
  h.advance(300)
  h.hero.endDrag(pointer())
  h.hero.endDrag(pointer())
  assert.deepEqual(h.named('hero_avatar_drag'), [{ ...heroIdentity, avatar_style: '2d', theme_name: 'Color', input_type: 'mouse', interaction_duration_ms: 300, interaction_type: 'drag', drag_distance_px: 24 }])
  assert.equal(h.named('hero_avatar_wink').length, 0)
  assert.equal(h.hero.wink.value, false)
  h.hero.startDrag(pointer())
  h.hero.moveDrag(pointer({ clientX: 300, clientY: -300 }))
  assert.deepEqual({ ...h.hero.offset }, { x: 80, y: -60 })
})

test('canceled gestures, lost capture, vertical touch scrolling and unrelated releases emit nothing', () => {
  for (const cancel of [h => h.hero.cancelAvatarGesture(), h => h.hero.lostAvatarCapture(pointer())]) {
    const h = harness()
    h.hero.startDrag(pointer())
    h.hero.moveDrag(pointer({ clientX: 10 }))
    cancel(h)
    h.hero.endDrag(pointer())
    assert.equal(h.events.length, 0)
  }
  const h = harness()
  h.hero.startDrag(pointer({ pointerType: 'touch' }))
  h.hero.moveDrag(pointer({ pointerType: 'touch', clientY: 20 }))
  h.hero.endDrag(pointer({ pointerType: 'touch', clientY: 20 }))
  assert.equal(h.events.length, 0)
  h.hero.startDrag(pointer())
  h.hero.endDrag(pointer({ pointerId: 2 }))
  assert.equal(h.events.length, 0)
  h.hero.cancelAvatarGesture()
  h.hero.startDrag(pointer())
  h.hero.endDrag(pointer({ clientX: 20 })) // No move delivered; never mistake this for a tap.
  assert.equal(h.events.length, 0)
})

test('hover requires a full two seconds, fires once on leave, and never engages the hero', () => {
  const h = harness()
  h.hero.startAvatarHover(pointer())
  h.advance(1999.9)
  h.hero.endAvatarHover(pointer())
  assert.equal(h.events.length, 0)
  h.hero.startAvatarHover(pointer())
  h.advance(2100)
  assert.equal(h.events.length, 0)
  h.hero.endAvatarHover(pointer())
  h.hero.endAvatarHover(pointer())
  assert.deepEqual(h.named('hero_avatar_hover'), [{ ...heroIdentity, avatar_style: '2d', theme_name: 'Color', interaction_type: 'hover', input_type: 'mouse', interaction_duration_ms: 2100 }])
  assert.equal(h.named('hero_engagement').length, 0)
})

test('touch, dragging, hidden pages and unmount cancel hover tracking', () => {
  for (const cancel of [
    h => { h.hero.startDrag(pointer()); h.hero.moveDrag(pointer({ clientX: 6 })) },
    h => { h.mount(); h.document.hidden = true; h.listeners.get('visibilitychange')(); h.document.hidden = false },
    h => h.unmount(),
  ]) {
    const h = harness()
    h.hero.startAvatarHover(pointer())
    h.advance(2500)
    cancel(h)
    h.hero.endAvatarHover(pointer())
    assert.equal(h.named('hero_avatar_hover').length, 0)
  }
  const h = harness()
  h.hero.startAvatarHover(pointer({ pointerType: 'touch' }))
  h.advance(3000)
  h.hero.endAvatarHover(pointer({ pointerType: 'touch' }))
  assert.equal(h.events.length, 0)
})

test('normal capture release after a click does not cancel a mouse hover', () => {
  const h = harness()
  h.hero.startAvatarHover(pointer())
  h.hero.startDrag(pointer())
  h.hero.endDrag(pointer())
  h.hero.lostAvatarCapture(pointer())
  h.advance(2100)
  h.hero.endAvatarHover(pointer())
  assert.equal(h.named('hero_avatar_hover').length, 1)
})

test('style CTA tracks both directions, preserves actual style events, and header changes do not emit CTA events', () => {
  const h = harness()
  h.hero.switchAvatarLink({ detail: 0 })
  h.hero.switchAvatarLink(pointer({ pointerType: 'touch' }))
  assert.deepEqual(h.named('hero_avatar_toggle'), [
    { ...heroIdentity, avatar_style: '2d', interaction_type: 'toggle', current_style: '2d', target_style: '3d', input_type: 'keyboard', theme_name: 'Color' },
    { ...heroIdentity, avatar_style: '3d', interaction_type: 'toggle', current_style: '3d', target_style: '2d', input_type: 'touch', theme_name: 'Color' },
  ])
  h.hero.chooseAvatar('3d')
  h.hero.chooseAvatar('3d')
  assert.deepEqual(h.named('hero_avatar_change'), [{ ...heroIdentity, avatar_style: '3d', theme_name: 'Color', interaction_type: 'change' }, { ...heroIdentity, avatar_style: '2d', theme_name: 'Color', interaction_type: 'change' }, { ...heroIdentity, avatar_style: '3d', theme_name: 'Color', interaction_type: 'change' }])
  assert.equal(h.named('hero_avatar_toggle').length, 2)
  assert.equal(h.named('hero_engagement').length, 1)
})

test('mood menu tracks only intentional opens through summary, icon or arrow keyboard', () => {
  const h = harness()
  h.hero.moodSummaryClick({ detail: 1 })
  h.hero.moodMenu.value.open = true // Native summary default action.
  h.hero.moodSummaryClick({ detail: 1 }) // Closing.
  h.hero.moodMenu.value.open = false
  h.hero.moodIconClick(pointer({ pointerType: 'pen' }))
  h.hero.moodIconClick(pointer({ pointerType: 'pen' })) // Closing.
  h.hero.moodKeyboard(key('ArrowDown', { target: h.summary }))
  h.hero.moodKeyboard(key('ArrowDown', { target: h.summary })) // Already open.
  assert.deepEqual(h.named('mood_menu_open').map(params => params.input_type), ['mouse', 'pen', 'keyboard'])
  h.hero.moodMenu.value.open = false
  h.hero.moodMenu.value.open = true // Programmatic change has no handler.
  assert.equal(h.named('mood_menu_open').length, 3)
  assert.equal(h.named('hero_engagement').length, 1)
})

test('keyboard winks do not duplicate on repeat; Shift+Arrow moves group at 250ms idle', () => {
  const h = harness()
  h.hero.avatarKey(key('Enter'))
  h.hero.avatarKey(key('Enter', { repeat: true }))
  assert.equal(h.named('hero_avatar_wink').length, 1)
  assert.equal(h.named('hero_avatar_wink')[0].input_type, 'keyboard')
  assert.equal(h.hero.wink.value, true)
  h.hero.avatarKey(key('ArrowRight'))
  assert.equal(h.hero.offset.x, 0)
  h.hero.avatarKey(key('ArrowRight', { shiftKey: true }))
  h.advance(200)
  h.hero.avatarKey(key('ArrowRight', { shiftKey: true, repeat: true }))
  h.advance(249)
  assert.equal(h.named('hero_avatar_keyboard_move').length, 0)
  h.advance(1)
  assert.deepEqual(h.named('hero_avatar_keyboard_move'), [{ ...heroIdentity, avatar_style: '2d', theme_name: 'Color', interaction_type: 'keyboard_move', input_type: 'keyboard' }])
  assert.equal(h.hero.offset.x, 16)
  assert.equal(h.named('hero_engagement').length, 1)
})

test('unmount and hiding clean up pending keyboard tracking and listeners', () => {
  for (const cleanup of [h => h.unmount(), h => { h.document.hidden = true; h.listeners.get('visibilitychange')() }]) {
    const h = harness()
    h.mount()
    h.hero.avatarKey(key('ArrowRight', { shiftKey: true }))
    cleanup(h)
    h.advance(1000)
    assert.equal(h.named('hero_avatar_keyboard_move').length, 0)
    assert.equal(h.timers.size, 0)
  }
  const h = harness()
  h.mount()
  h.unmount()
  assert.equal(h.listeners.size, 0)
})

test('theme selections preserve one change event and hero engagement resets per visit', () => {
  const h = harness()
  h.mount()
  assert.equal(h.events.length, 0)
  h.hero.chooseMood('Dark')
  h.hero.chooseMood('Dark')
  assert.deepEqual(h.named('theme_change'), [{ ...heroIdentity, avatar_style: '2d', theme_name: 'Dark' }])
  assert.deepEqual(h.named('hero_engagement'), [{ ...heroIdentity, first_interaction: 'theme_change', avatar_style: '2d', theme_name: 'Dark' }])
  h.hero.chooseMood('ROYGBIV')
  assert.equal(h.named('theme_change').length, 2)
  assert.match(h.named('theme_change')[1].theme_name, /^ROYGBIV /)
  assert.equal(h.named('hero_engagement').length, 1)
  const nextVisit = harness()
  nextVisit.hero.avatarKey(key('Enter'))
  assert.equal(nextVisit.named('hero_engagement').length, 1)
})

test('hero view fires at 50% once, disconnects, and resets on a new homepage visit', () => {
  const options = { heroSize: { width: 1000, height: 600 } }
  const h = harness(options)
  assert.equal(h.events.length, 0) // Setup / SSR cannot emit a view.
  h.mount()
  const observer = h.observers[0]
  assert.equal(observer.options.threshold, .5)
  observer.emit(.49)
  assert.equal(h.events.length, 0)
  observer.emit(.5)
  observer.emit(0)
  observer.emit(1)
  assert.deepEqual(h.events, [['hero_view', { ...heroIdentity, avatar_style: '2d', theme_name: 'Color' }]])
  assert.equal(observer.disconnected, true)
  h.unmount()
  const nextVisit = harness(options)
  nextVisit.mount()
  nextVisit.observers[0].emit(.5)
  assert.equal(nextVisit.named('hero_view').length, 1)
})

test('tall mobile hero qualifies using half the viewport area and adapts on resize', () => {
  const h = harness({ heroSize: { width: 390, height: 1600 }, viewportHeight: 800, viewportWidth: 390 })
  h.mount()
  assert.equal(h.observers[0].options.threshold, .25)
  h.observers[0].emit(.24)
  assert.equal(h.events.length, 0)
  h.window.innerHeight = 600
  h.dispatchWindow('resize')
  assert.equal(h.observers[0].disconnected, true)
  assert.equal(h.observers[1].options.threshold, .1875)
  h.observers[0].emit(1)
  assert.equal(h.events.length, 0)
  h.observers[1].emit(.1875)
  assert.equal(h.named('hero_view').length, 1)
})

test('hidden tabs wait for fresh visibility; unmount cancels queued observer callbacks', () => {
  const options = { heroSize: { width: 1000, height: 600 } }
  const hidden = harness({ ...options, hidden: true })
  hidden.mount()
  assert.equal(hidden.observers.length, 0)
  hidden.document.hidden = false
  hidden.listeners.get('visibilitychange')()
  hidden.document.hidden = true
  hidden.observers[0].emit(1)
  assert.equal(hidden.events.length, 0)
  hidden.listeners.get('visibilitychange')()
  hidden.document.hidden = false
  hidden.listeners.get('visibilitychange')()
  hidden.observers[1].emit(.5)
  assert.equal(hidden.named('hero_view').length, 1)
  const h = harness(options)
  h.mount()
  h.unmount()
  h.observers[0].emit(1)
  assert.equal(h.events.length, 0)
  assert.equal(h.observers[0].disconnected, true)
  assert.equal(h.listeners.size, 0)
  assert.equal(h.windowListeners.size, 0)
})

test('each intentional first interaction records hero view before interaction and engagement', () => {
  for (const action of [
    h => h.hero.avatarKey(key('Enter')),
    h => { h.hero.startDrag(pointer()); h.hero.moveDrag(pointer({ clientX: 10 })); h.hero.endDrag(pointer({ clientX: 10 })) },
    h => h.hero.switchAvatarLink({ detail: 0 }),
    h => h.hero.chooseAvatar('3d'),
    h => h.hero.chooseMood('Dark'),
    h => h.hero.moodSummaryClick({ detail: 0 }),
    h => h.hero.avatarKey(key('ArrowRight', { shiftKey: true })),
  ]) {
    const h = harness({ heroSize: { width: 1000, height: 600 } })
    h.mount()
    h.observers[0].emit(.1)
    action(h)
    h.advance(300)
    h.observers[0].emit(1)
    assert.equal(h.events[0][0], 'hero_view')
    assert.equal(h.named('hero_view').length, 1)
    assert.equal(h.named('hero_engagement').length, 1)
    for (const [, params] of h.events) {
      assert.equal(params.hero_variant, 'original')
      assert.equal(params.avatar_name, 'roy')
    }
  }
})

test('restored preferences decorate hero view without engaging or changing the avatar', () => {
  const h = harness({ heroSize: { width: 1000, height: 600 }, saved: JSON.stringify({ mood: 'Dark', avatarStyle: '3d' }) })
  h.mount()
  assert.equal(h.events.length, 0)
  h.observers[0].emit(.5)
  assert.deepEqual(h.events, [['hero_view', { ...heroIdentity, avatar_style: '3d', theme_name: 'Dark' }]])
})


test('intentional interaction provides a view fallback when IntersectionObserver is unavailable', () => {
  const h = harness({ heroSize: { width: 1000, height: 600 } })
  delete h.window.IntersectionObserver
  h.mount()
  assert.equal(h.observers.length, 0)
  h.hero.avatarKey(key('Enter'))
  assert.equal(h.events[0][0], 'hero_view')
  assert.equal(h.named('hero_view').length, 1)
})


test('Space winks once without scrolling or duplicate repeat events', () => {
  const h = harness()
  let prevented = 0
  const space = key(' ', { code: 'Space', preventDefault: () => prevented++ })
  h.hero.avatarKey(space)
  h.hero.avatarKey({ ...space, repeat: true })
  assert.equal(prevented, 2)
  assert.equal(h.hero.wink.value, true)
  assert.equal(h.named('hero_avatar_wink').length, 1)
  assert.deepEqual(h.named('hero_avatar_wink')[0], {
    ...heroIdentity, avatar_style: '2d', theme_name: 'Color',
    interaction_type: 'wink', input_type: 'keyboard', interaction_duration_ms: 0,
  })
  h.advance(450)
  assert.equal(h.hero.wink.value, false)
  h.hero.avatarKey(key(' ', { code: '' }))
  assert.equal(h.named('hero_avatar_wink').length, 2)
})

test('role rotation retains timing and pauses for hover, hero focus, and hidden documents', () => {
  const h = harness({ reducedMotion: false })
  h.mount()
  assert.equal(h.intervals.size, 1)
  const interval = [...h.intervals.values()][0]
  assert.equal(interval.delay, 2500)
  interval.fn()
  assert.equal(h.hero.roleIndex.value, 1)
  h.hero.updateTitleHover({ type: 'mouseenter' })
  interval.fn()
  assert.equal(h.hero.roleIndex.value, 1)
  h.hero.heroFocused = true
  h.hero.updateTitleHover({ type: 'mouseleave' })
  interval.fn()
  assert.equal(h.hero.roleIndex.value, 1)
  const inside = {}
  const hero = { contains: target => target === inside }
  h.hero.leaveHeroFocus({ currentTarget: hero, relatedTarget: inside })
  interval.fn()
  assert.equal(h.hero.roleIndex.value, 1)
  h.hero.leaveHeroFocus({ currentTarget: hero, relatedTarget: null })
  interval.fn()
  assert.equal(h.hero.roleIndex.value, 2)
  h.document.hidden = true
  interval.fn()
  assert.equal(h.hero.roleIndex.value, 2)
  h.document.hidden = false
  interval.fn()
  assert.equal(h.hero.roleIndex.value, 3)
  h.unmount()
  assert.equal(h.intervals.size, 0)
  const reduced = harness()
  reduced.mount()
  assert.equal(reduced.intervals.size, 0)
  reduced.unmount()
})

test('tooltips preserve focused triggers on pointer leave and Escape dismisses without reopening', () => {
  const h = harness()
  h.mount()
  const trigger = {}
  const wrapper = { contains: target => target === trigger }
  h.document.activeElement = trigger
  h.hero.activeFeaturedTooltip.value = 'NEW'
  h.hero.leaveFeaturedTooltip({ pointerType: 'mouse', currentTarget: wrapper })
  assert.equal(h.hero.activeFeaturedTooltip.value, 'NEW')
  h.listeners.get('keydown')({ key: 'Escape' })
  assert.equal(h.hero.activeFeaturedTooltip.value, null)
  h.hero.leaveFeaturedTooltip({ pointerType: 'mouse', currentTarget: wrapper })
  assert.equal(h.hero.activeFeaturedTooltip.value, null)
  h.hero.activeFeaturedTooltip.value = 'NEW'
  h.document.activeElement = null
  h.hero.leaveFeaturedTooltip({ pointerType: 'mouse', currentTarget: wrapper })
  assert.equal(h.hero.activeFeaturedTooltip.value, null)
  h.unmount()
  assert.equal(h.listeners.has('keydown'), false)
})
