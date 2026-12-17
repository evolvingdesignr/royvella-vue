import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { computed, reactive, ref } from 'vue'

function setupComponent(filename, props, exposed, imports = {}) {
  const source = readFileSync(new URL(`../app/components/${filename}`, import.meta.url), 'utf8')
    .match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1]
    .replace(/^import .*$/gm, '')
    .replaceAll('import.meta.client', 'false')
  const context = vm.createContext({
    ...imports, computed, reactive, ref,
    defineProps: () => props,
    withDefaults: value => value,
    defineEmits: () => () => {},
    watch() {}, onMounted() {}, onBeforeUnmount() {},
  })
  vm.runInContext(ts.transpile(`${source}\nglobalThis.state = { ${exposed} }`, {
    target: ts.ScriptTarget.ES2022,
  }), context)
  return context.state
}

test('project gallery preserves section order and original image indices', () => {
  const props = reactive({ items: [
    { src: '/one', section: 'First' },
    { src: '/two', section: 'Second' },
    { src: '/three', section: 'First' },
  ] })
  const gallery = setupComponent('ProjectGallery.vue', props, 'groups, image, move')
  assert.deepEqual(JSON.parse(JSON.stringify(gallery.groups.value)).map(group => [group.title, group.items.map(item => item.index)]), [
    ['First', [0, 2]], ['Second', [1]],
  ])
  gallery.move(-1)
  assert.equal(gallery.image.value.src, '/three')
  gallery.move(1)
  assert.equal(gallery.image.value.src, '/one')
})

test('creative gallery selection respects controlled IDs, categories, and wraparound', () => {
  const props = reactive({ category: 'drawings-sketches', mediaId: undefined })
  const creativeEntries = [
    { id: 'first', category: 'drawings-sketches' },
    { id: 'motion', category: 'motion-3d' },
    { id: 'last', category: 'drawings-sketches' },
  ]
  const gallery = setupComponent('CreativeGallery.vue', props, 'selected, position, changeMedia, moveMedia', { creativeEntries })
  assert.equal(gallery.selected.value, undefined)
  gallery.changeMedia('first')
  assert.equal(gallery.position.value, 0)
  gallery.moveMedia(-1)
  assert.equal(gallery.selected.value.id, 'last')
  gallery.moveMedia(1)
  assert.equal(gallery.selected.value.id, 'first')
  props.mediaId = 'last'
  gallery.changeMedia('first')
  assert.equal(gallery.selected.value.id, 'last')
  props.mediaId = null
  assert.equal(gallery.position.value, -1)
  props.mediaId = 'motion'
  props.category = 'motion-3d'
  assert.equal(gallery.selected.value.id, 'motion')
})
