import type { Size } from '@webdesk/kernel'
import { TASKBAR_HEIGHT } from '~/core/constants'

export function readWorkspace(): Size {
  if (typeof window === 'undefined') return { width: 1440, height: 840 }
  return {
    width: Math.max(1, window.innerWidth),
    height: Math.max(1, window.innerHeight - TASKBAR_HEIGHT),
  }
}
