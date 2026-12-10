import { describe, expect, it } from 'vitest'
import { defineDesktopApp } from '~/core/define'
import { getApp, registerApp, useAppRegistry } from '~/core/registry'
import type { DesktopAppDefinition } from '~/core/types'

const manifest = {
  id: 'registry-test',
  name: 'Registry Test',
  icon: { name: 'sparkles' },
  component: { render: () => null },
}

describe('application registry', () => {
  it('discovers all built-ins in launcher order with Calculator off the desktop', () => {
    const { apps } = useAppRegistry()
    const builtIns = apps.value.filter((app) => app.id !== manifest.id && app.id !== 'eager-functional')
    expect(builtIns.map((app) => app.id)).toEqual([
      'welcome', 'files', 'notes', 'terminal', 'settings', 'calculator',
    ])
    expect(getApp('calculator')).toMatchObject({
      showInLauncher: true,
      showOnDesktop: false,
    })
  })

  it('rejects invalid manifest IDs in the manifest helper', () => {
    expect(() => defineDesktopApp({ ...manifest, id: 'Invalid Id' })).toThrow('Invalid app id')
  })

  it('updates the reactive list, rejects a duplicate, and supports explicit override', () => {
    const { apps } = useAppRegistry()
    const registered = registerApp({ ...manifest, order: -1 })
    expect(apps.value[0]).toBe(registered)
    expect(registered).toMatchObject({
      category: 'utilities',
      singleton: false,
      resizable: true,
    })
    expect(() => registerApp(manifest)).toThrow('already registered')
    expect(getApp(manifest.id)).toBe(registered)

    const replacement = registerApp(
      { ...manifest, name: 'Replacement' },
      { override: true },
    )
    expect(apps.value.filter((app) => app.id === manifest.id)).toEqual([replacement])
    expect(apps.value.at(-1)).toBe(replacement)
    expect(() => registerApp({ ...manifest, minSize: { width: Number.NaN, height: 100 } }, {
      override: true,
    })).toThrow('minSize')
    expect(getApp(manifest.id)).toBe(replacement)
  })

  it('rejects malformed runtime definitions before publishing them', () => {
    const { apps } = useAppRegistry()
    const previous = apps.value
    for (const patch of [
      { name: ' ' },
      { icon: { name: '' } },
      { component: null },
      { component: {} },
      { componentMode: 'lazy', component: { render: () => null } },
      { defaultProps: [] },
      { order: Number.POSITIVE_INFINITY },
    ]) {
      expect(() => registerApp({ ...manifest, id: 'malformed', ...patch } as DesktopAppDefinition))
        .toThrow('[webdesk]')
      expect(getApp('malformed')).toBeUndefined()
      expect(apps.value).toBe(previous)
    }
  })

  it('keeps explicitly eager functional components intact', () => {
    const component = () => 'Eager component'
    const registered = registerApp({
      ...manifest,
      id: 'eager-functional',
      component,
      componentMode: 'eager',
    })
    expect(registered.component).toBe(component)
  })
})
