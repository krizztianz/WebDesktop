import { desktopStorage } from '~/adapters/browserStorage'

export { isPlainRecord } from '@webdesk/kernel'

export const {
  read: readStorage,
  write: writeStorage,
  remove: removeStorage,
} = desktopStorage
