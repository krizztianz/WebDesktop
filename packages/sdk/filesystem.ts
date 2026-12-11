/** An app-scoped, asynchronous namespace. Hosts must enforce the namespace in their adapter. */
export interface VirtualFileSystem {
  list(path?: string): Promise<readonly VirtualEntry[]>
  read(path: string): Promise<Uint8Array>
  write(path: string, data: Uint8Array): Promise<void>
  createDirectory(path: string): Promise<void>
  remove(path: string): Promise<void>
}

export interface VirtualEntry {
  readonly name: string
  readonly kind: 'file' | 'directory'
}

export type VirtualFileErrorCode = 'invalid-path' | 'not-found' | 'wrong-kind' | 'not-empty' | 'quota' | 'unavailable'

/** The empty path names the root; mutations must reject it. */
export function validateVirtualPath(path: string): string {
  if (path === '') return path
  if (path.includes('\\') || path.includes('\0') || path.includes(':') ||
    path.split('/').some(part => part === '' || part === '.' || part === '..')) {
    throw new Error('[webdesk] Invalid virtual path.')
  }
  return path
}
