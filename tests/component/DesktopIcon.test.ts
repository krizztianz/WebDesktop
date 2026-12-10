// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import DesktopIcon from '~/components/desktop/DesktopIcon.vue'

it('selects on single click and opens on double click or keyboard activation', async () => {
  const icon = mount(DesktopIcon, {
    props: {
      app: {
        id: 'notes',
        name: 'Notes',
        icon: { name: 'sticky-note' },
        component: { render: () => null },
      },
    },
  })

  try {
    const button = icon.get('button[aria-label="Open Notes"]')
    await button.trigger('click')
    expect(icon.emitted('select')).toHaveLength(1)
    expect(icon.emitted('open')).toBeUndefined()

    await button.trigger('dblclick')
    await button.trigger('keydown', { key: 'Enter' })
    await button.trigger('keydown', { key: ' ' })
    expect(icon.emitted('open')).toHaveLength(3)
  } finally {
    icon.unmount()
  }
})
