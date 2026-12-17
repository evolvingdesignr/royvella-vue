import test from 'node:test'
import assert from 'node:assert/strict'
import { analyticsAllowed, trackEvent } from '../app/utils/analytics.ts'

test('analytics requires production and an exact approved hostname', () => {
  for (const hostname of ['royvella.com', 'www.royvella.com']) {
    assert.equal(analyticsAllowed(true, hostname), true)
    assert.equal(analyticsAllowed(false, hostname), false)
  }
  for (const hostname of ['localhost', 'localhost:3000', '127.0.0.1', '192.168.1.20', '10.0.0.1', '::1', 'deploy-preview-1--royvella.netlify.app', 'staging.royvella.com', 'royvella.netlify.app', 'royvella.com.example.com', '']) {
    assert.equal(analyticsAllowed(true, hostname), false)
  }
})

test('custom events are harmless during server rendering', () => {
  assert.doesNotThrow(() => trackEvent('generate_lead'))
})
