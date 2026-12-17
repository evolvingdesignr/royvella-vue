import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

test('the icon kit loads after hydration and retains its existing configuration', () => {
  const source = readFileSync(new URL('../app/plugins/icons.client.ts', import.meta.url), 'utf8')
  const hooks = new Map()
  const scripts = []
  vm.runInNewContext(ts.transpile(source.replace('export default ', ''), { target: ts.ScriptTarget.ES2022 }), {
    defineNuxtPlugin: setup => setup({ hook: (name, callback) => hooks.set(name, callback) }),
    document: { createElement: () => ({}), head: { appendChild: script => scripts.push(script) } },
  })
  assert.equal(scripts.length, 0)
  hooks.get('app:mounted')()
  assert.equal(scripts.length, 1)
  assert.equal(scripts[0].src, 'https://kit.fontawesome.com/3f7e6cfc2d.js')
  assert.equal(scripts[0].crossOrigin, 'anonymous')
  assert.equal(scripts[0].defer, true)
})
