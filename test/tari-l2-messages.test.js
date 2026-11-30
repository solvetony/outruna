import test from 'node:test'
import assert from 'node:assert/strict'
import { tariL2Messages } from '../src/tari/l2/messages.js'

test('Ootle L2 messages cover every supported language with the English key set', () => {
  const reference = Object.keys(tariL2Messages.en).sort()
  assert.ok(reference.length >= 30)
  for (const locale of ['en', 'de', 'es', 'ru', 'zh', 'hi', 'bn']) {
    assert.deepEqual(Object.keys(tariL2Messages[locale]).sort(), reference, `${locale} key set`)
    for (const [key, text] of Object.entries(tariL2Messages[locale])) {
      assert.equal(typeof text, 'string', `${locale}.${key}`)
      assert.ok(text.length > 0, `${locale}.${key} is empty`)
    }
  }
})
