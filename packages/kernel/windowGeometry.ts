import type { Rect, Size } from './windowTypes.ts'

export const MIN_WINDOW_WIDTH = 360
export const MIN_WINDOW_HEIGHT = 240
export const WINDOW_MARGIN = 12

export function fitWindowRect(rect: Rect, workspace: Size, minimum: Size, margin = 0): Rect {
  const marginX = Math.min(margin, Math.floor((workspace.width - 1) / 2))
  const marginY = Math.min(margin, Math.floor((workspace.height - 1) / 2))
  const availableWidth = workspace.width - marginX * 2
  const availableHeight = workspace.height - marginY * 2
  const width = Math.min(Math.max(Math.round(rect.width), Math.ceil(minimum.width)), availableWidth)
  const height = Math.min(Math.max(Math.round(rect.height), Math.ceil(minimum.height)), availableHeight)
  const x = Math.min(Math.max(Math.round(rect.x), marginX), workspace.width - width - marginX)
  const y = Math.min(Math.max(Math.round(rect.y), marginY), workspace.height - height - marginY)

  if (x === rect.x && y === rect.y && width === rect.width && height === rect.height) return rect
  return { x, y, width, height }
}

export function isFiniteRect(rect: unknown): rect is Rect {
  if (typeof rect !== 'object' || rect === null) return false
  return 'x' in rect && Number.isFinite(rect.x)
    && 'y' in rect && Number.isFinite(rect.y)
    && 'width' in rect && Number.isFinite(rect.width)
    && 'height' in rect && Number.isFinite(rect.height)
}
