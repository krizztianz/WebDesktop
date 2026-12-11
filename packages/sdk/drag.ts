export interface DragTransfer {
  readonly types: readonly string[]
  setData(type: string, data: string): void
  getData(type: string): string
}

export function createDragChannel<Data>(channel: string, accepts: (data: unknown) => data is Data) {
  if (!/^[a-z0-9][a-z0-9.-]*$/.test(channel)) {
    throw new Error('[webdesk] Invalid drag channel; use a namespaced lowercase key.')
  }
  const type = `application/x-webdesk-${channel}`
  const maxLength = 65536
  return {
    accepts: (transfer: DragTransfer) => transfer.types.includes(type),
    write(transfer: DragTransfer, data: Data): void {
      if (!accepts(data)) throw new Error('[webdesk] Invalid drag payload.')
      const payload = JSON.stringify(data)
      if (!payload || payload.length > maxLength) throw new Error('[webdesk] Invalid drag payload size.')
      transfer.setData(type, payload)
    },
    read(transfer: DragTransfer): Data | null {
      try {
        const payload = transfer.getData(type)
        if (!payload || payload.length > maxLength) return null
        const data: unknown = JSON.parse(payload)
        return accepts(data) ? data : null
      } catch {
        return null
      }
    },
  }
}
