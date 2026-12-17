import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

test('rotating titles expose one static list and hide automatic changes from screen readers', () => {
  const home = read('app/pages/index.vue')
  const titles = home.match(/<div\s+class="animated-roles"[\s\S]*?<\/ul>/)[0]
  assert.doesNotMatch(titles, /aria-live|aria-atomic|tabindex/)
  assert.match(titles, /@mouseenter="updateTitleHover"/)
  assert.match(titles, /@mouseleave="updateTitleHover"/)
  assert.match(titles, /<span aria-hidden="true" :key="roleIndex"/)
  assert.match(titles, /<ul class="visually-hidden">\s*<li v-for="role in roles" :key="role">\{\{ role \}\}<\/li>/)
  assert.match(home, /@focusin="heroFocused = true"/)
  assert.match(home, /@focusout="leaveHeroFocus"/)
})

test('tooltip hover handlers cover trigger and tooltip, with an invisible gap bridge', () => {
  const home = read('app/pages/index.vue')
  const wrapper = home.match(/<span\s+v-for="\(label, tabIndex\)[\s\S]*?<\/span>/)[0]
  assert.match(wrapper, /@pointerenter=[\s\S]*?@pointerleave="leaveFeaturedTooltip"[\s\S]*?>\s*<button/)
  assert.match(wrapper, /@focus="activeFeaturedTooltip = label"/)
  assert.match(wrapper, /@blur="activeFeaturedTooltip = null"/)
  const css = read('app/assets/css/styles.css')
  assert.match(css, /\.category-tooltip::after\s*\{[^}]*top: 100%;[^}]*height: 8px;/)
  assert.match(css, /\.category-tooltip\[data-visible=true\]\s*\{[^}]*pointer-events: auto;/)
})

test('timeline controls reference corresponding panels and source links retain their visible label', () => {
  const about = read('app/pages/about.vue')
  const controls = [...about.matchAll(/:aria-controls="([^\"]+)"/g)].map(match => match[1])
  assert.deepEqual(controls, ['`career-panel-${milestone.id}`', '`career-panel-${milestone.id}`'])
  assert.match(about, /:id="`career-panel-\$\{milestone.id\}`"/)
  assert.match(about, /:aria-label="`Source: \$\{highlight.source.label\} for \$\{highlight.label\} \(opens in a new tab\)`"/)
})

test('project enlargement accessible name includes its complete visible text and image context', () => {
  const gallery = read('app/components/ProjectGallery.vue')
  assert.match(gallery, /:aria-label="`Click to enlarge \$\{image.label\}`"/)
  assert.match(gallery, /Click to enlarge <span aria-hidden="true">↗<\/span>/)
})
