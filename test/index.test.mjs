import test from 'node:test'
import assert from 'node:assert/strict'

import { apply, name, inject, plugin } from '../index.js'

/** A minimal host context that records prompt sections and warnings. */
function fakeHost({ section = true } = {}) {
  const sections = []
  const warnings = []
  const ctx = {
    logger: {
      warn: (message) => warnings.push(message),
      debug: () => {},
    },
  }
  if (section) {
    ctx.systemPrompt = {
      section(entry) {
        sections.push(entry)
        return () => {}
      },
    }
  }
  return { ctx, sections, warnings }
}

test('exports a mountable plugin', () => {
  assert.equal(name, 'dsh-think-twice')
  assert.deepEqual(inject, ['systemPrompt'])
  assert.equal(plugin.apply, apply)
  assert.equal(typeof apply, 'function')
})

test('installs one workflow section with the built-in Chinese prompt', () => {
  const { ctx, sections, warnings } = fakeHost()
  apply(ctx, {})

  assert.equal(warnings.length, 0)
  assert.equal(sections.length, 1)

  const [section] = sections
  assert.equal(section.name, 'dsh-think-twice:workflow')
  assert.equal(section.order, 700)
  assert.equal(section.interpolate, false)
  assert.ok(section.text.includes('ask_user_question'), 'prompt points at the question card tool')
  assert.ok(section.text.includes('开工'), 'prompt waits for a go-ahead')
  assert.ok(section.text.includes('方案'), 'prompt requires an implementation plan')
  assert.ok(section.text.includes('中文'), 'prompt requires thinking in Chinese')
  assert.ok(section.text.includes('简单任务'), 'prompt exempts trivial tasks')
})

test('config can replace the text and move the section', () => {
  const { ctx, sections } = fakeHost()
  apply(ctx, { text: '自定义工作流 {{not interpolated}}', order: 501 })

  assert.equal(sections.length, 1)
  assert.equal(sections[0].text, '自定义工作流 {{not interpolated}}')
  assert.equal(sections[0].order, 501)
})

test('an empty config object is valid', () => {
  const { ctx, sections, warnings } = fakeHost()
  apply(ctx, undefined)
  apply(ctx, {})
  assert.equal(sections.length, 2)
  assert.equal(warnings.length, 0)
})

test('bad config values fall back instead of throwing', () => {
  const { ctx, sections, warnings } = fakeHost()
  apply(ctx, { enabled: 'yes', order: 'high', text: '   ', extra: 1 })

  assert.equal(sections.length, 1)
  assert.equal(sections[0].order, 700)
  assert.ok(warnings.length >= 3)
})

test('disabled by config', () => {
  const { ctx, sections } = fakeHost()
  apply(ctx, { enabled: false })
  assert.equal(sections.length, 0)
})

test('a host without systemPrompt.section() stays quiet apart from a warning', () => {
  const { ctx, warnings } = fakeHost({ section: false })
  assert.doesNotThrow(() => apply(ctx, {}))
  assert.equal(warnings.length, 1)
  assert.ok(warnings[0].includes('systemPrompt.section'))
})

test('a registration failure is reported, not thrown', () => {
  const warnings = []
  const ctx = {
    logger: { warn: (message) => warnings.push(message), debug: () => {} },
    systemPrompt: {
      section() {
        throw new Error('duplicate section')
      },
    },
  }
  assert.doesNotThrow(() => apply(ctx, {}))
  assert.equal(warnings.length, 1)
  assert.ok(warnings[0].includes('duplicate section'))
})
