import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { findExcludedArtwork } from '../scripts/validate-creative-gallery.mjs'

const exclusions = JSON.parse(await readFile(new URL('../app/data/creative-gallery-exclusions.json', import.meta.url)))

test('all five historical records are rejected if restored from a gallery snapshot', () => {
  for (const excluded of exclusions) {
    const record = { id: excluded.id, title: excluded.title, category: 'drawings-sketches', type: 'image', src: `/creative/drawings/${excluded.assetStem}.webp` }
    assert.ok(findExcludedArtwork([record], exclusions).length > 0, excluded.title)
  }
})

test('renamed records remain excluded by title, asset reference, or original source', () => {
  for (const excluded of exclusions) {
    assert.ok(findExcludedArtwork([{ id: 'renamed', title: excluded.title.replace(/—/g, '-') }], exclusions).length)
    assert.ok(findExcludedArtwork([{ id: 'renamed', title: 'Different title', src: `/creative/drawings/${excluded.assetStem}-v2.webp` }], exclusions).length)
    assert.ok(findExcludedArtwork([{ id: 'renamed', sourceFile: excluded.sourceFiles[0] }], exclusions).length)
  }
})

test('orphaned excluded assets are rejected and unrelated artwork is allowed', () => {
  assert.equal(findExcludedArtwork([], exclusions, ['muppet-character-thumb.webp']).length, 1)
  assert.deepEqual(findExcludedArtwork([{ id: 'roys-art-000', title: 'Adam — Character Development', src: '/creative/drawings/roys-art-000-psd.webp' }], exclusions, ['slims-bbq.webp']), [])
})

test('the current rendered catalog contains no excluded records', async () => {
  const catalog = JSON.parse(await readFile(new URL('../app/data/creative-gallery.json', import.meta.url)))
  assert.deepEqual(findExcludedArtwork(catalog, exclusions), [])
})

test('temporary archive preserves unique records and ordering separately from the rendered catalog', async () => {
  const archive = JSON.parse(await readFile(new URL('../app/data/creative-gallery-archive.json', import.meta.url)))
  const catalog = JSON.parse(await readFile(new URL('../app/data/creative-gallery.json', import.meta.url)))
  const archivedIds = archive.items.map(item => item.id)
  assert.equal(new Set(archivedIds).size, archivedIds.length)
  assert.equal(new Set(archive.originalOrder).size, archive.originalOrder.length)
  for (const id of archivedIds) {
    assert.ok(archive.originalOrder.includes(id), `Missing restoration position: ${id}`)
    assert.ok(!catalog.some(item => item.id === id), `Archived artwork is still published: ${id}`)
  }
  assert.deepEqual(findExcludedArtwork(archive.items, exclusions), [])
})

test('temporarily archived artwork retains its full-size and thumbnail assets', async () => {
  const archive = JSON.parse(await readFile(new URL('../app/data/creative-gallery-archive.json', import.meta.url)))
  const { access } = await import('node:fs/promises')
  for (const item of archive.items) {
    assert.ok(item.title && item.alt && item.src && item.thumbnail, `Incomplete archived artwork: ${item.id}`)
    for (const asset of [item.src, item.thumbnail]) {
      await access(new URL(`../public${asset}`, import.meta.url))
    }
  }
})
