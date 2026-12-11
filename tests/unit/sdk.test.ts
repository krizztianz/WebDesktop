import { createDragChannel, defineDesktopPlugin, validateVirtualPath } from '@webdesk/sdk'
import { expect, it } from 'vitest'

it('round trips matching drag data and rejects foreign, malformed, or oversized payloads', () => {
  const channel = createDragChannel('notes.note', (value): value is string => typeof value === 'string')
  const values = new Map<string, string>()
  const transfer = {
    get types() { return [...values.keys()] },
    getData: (key: string) => values.get(key) ?? '',
    setData: (key: string, value: string) => { values.set(key, value) },
  }
  expect(channel.accepts(transfer)).toBe(false)
  expect(channel.read(transfer)).toBeNull()
  channel.write(transfer, 'note-ideas')
  expect(channel.accepts(transfer)).toBe(true)
  expect(channel.read(transfer)).toBe('note-ideas')
  const [key] = transfer.types
  values.set(key!, '{"not":"a note"}')
  expect(channel.read(transfer)).toBeNull()
  values.set(key!, '{')
  expect(channel.read(transfer)).toBeNull()
  expect(() => channel.write(transfer, 'x'.repeat(65536))).toThrow('payload size')
})

it('defines only SDK v1 plugins and rejects unsafe virtual paths', () => {
  expect(defineDesktopPlugin({ id: 'starter', sdkVersion: 1 }).id).toBe('starter')
  expect(() => defineDesktopPlugin({ id: 'Bad Id', sdkVersion: 1 })).toThrow('plugin manifest')
  expect(validateVirtualPath('')).toBe('')
  expect(validateVirtualPath('notes/readme.md')).toBe('notes/readme.md')
  for (const path of ['../secret', '/absolute', 'a/./b', 'x//y', 'a\\b', 'C:/temp', 'bad\0name']) {
    expect(() => validateVirtualPath(path)).toThrow('Invalid virtual path')
  }
})
