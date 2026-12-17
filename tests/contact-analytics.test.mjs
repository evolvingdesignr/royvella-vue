import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const source = readFileSync(new URL('../app/pages/contact.vue', import.meta.url), 'utf8')
  .match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1]
const script = ts.transpile(source + '\nglobalThis.submit = submitContact', { target: ts.ScriptTarget.ES2022 })

function harness(fetch) {
  const events = []
  const context = vm.createContext({
    useAnalytics: () => ({ trackEvent: (...args) => events.push(JSON.parse(JSON.stringify(args))) }),
    ref: value => ({ value }),
    computed: fn => ({ get value() { return fn() } }),
    useRoute: () => ({ query: {} }),
    useSeoMeta: () => {},
    nextTick: async () => {},
    AbortController, URLSearchParams, setTimeout, clearTimeout, fetch,
    FormData: class { forEach(fn) { fn('private message', 'message') } },
  })
  vm.runInContext(script, context)
  const event = { currentTarget: {
    elements: { namedItem: () => ({ value: 'private content', setCustomValidity() {} }) },
    reportValidity: () => true,
    reset() {},
  } }
  return { events, submit: () => context.submit(event) }
}

for (const [status, errorType] of [[400, 'client'], [429, 'client'], [500, 'server'], [503, 'server']]) {
  test(`HTTP ${status} emits exactly one safe form_error`, async () => {
    const form = harness(async () => ({ ok: false, status }))
    await form.submit()
    assert.deepEqual(form.events, [['form_error', { form_name: 'contact', error_type: errorType, status_code: status }]])
  })
}

test('network failures omit HTTP status and retries can emit a new error', async () => {
  const form = harness(async () => { throw new TypeError('private error details') })
  await form.submit()
  assert.deepEqual(form.events, [['form_error', { form_name: 'contact', error_type: 'network' }]])
  await form.submit()
  assert.equal(form.events.length, 2)
})

test('concurrent submit attempts do not duplicate failure events', async () => {
  let reject
  const form = harness(() => new Promise((_, fail) => { reject = fail }))
  const pending = form.submit()
  await form.submit()
  reject(new Error('private error details'))
  await pending
  assert.equal(form.events.length, 1)
})

test('successful requests preserve generate_lead without form_error', async () => {
  const form = harness(async () => ({ ok: true, status: 200 }))
  await form.submit()
  assert.deepEqual(form.events, [['generate_lead']])
})
