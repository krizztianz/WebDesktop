# Menambah Aplikasi

Untuk aplikasi baru, lihat [Application SDK v1](APP-SDK.md) dan contoh
starter. Panduan ini juga mencakup API legacy yang tetap didukung.

Panduan ini menunjukkan cara membuat aplikasi WebDesk dari nol sampai muncul di
desktop, start menu, command palette, dan taskbar. UI aplikasi ditulis dengan
Vue SFC biasa; tidak ada boilerplate khusus.

## 1. Struktur minimal

```text
app/desktop/apps/hello/
├─ app.ts       # manifest
└─ HelloApp.vue # komponen
```

Nama folder bebas, tetapi sebaiknya sama dengan `id` aplikasi.

## 2. Manifest (`app.ts`)

```ts
import { defineDesktopApp } from '~/core/define'

export default defineDesktopApp({
  id: 'hello',
  name: 'Hello',
  description: 'My first WebDesk app.',
  icon: { name: 'sparkles', accent: '#8b7bff' },
  component: () => import('./HelloApp.vue'),
  defaultSize: { width: 640, height: 420 },
  minSize: { width: 420, height: 280 },
  showOnDesktop: true,
  category: 'utilities',
  keywords: ['demo', 'contoh', 'hello'],
  order: 70,
})
```

> **Penting:** impor `defineDesktopApp` dari `~/core/define`, bukan dari
> `~/core/registry`. Registry mengimpor manifest secara eager; mengimpor registry
> dari manifest akan membuat circular import.

Manifest ditemukan otomatis melalui `import.meta.glob`, jadi tidak ada daftar
pusat yang perlu diedit.

### Opsi manifest

| Field | Default | Keterangan |
| --- | --- | --- |
| `id` | wajib | Unik, lowercase, angka, dan dash. Menjadi key session. |
| `name` | wajib | Nama yang tampil di launcher dan title bar. |
| `description` | – | Tooltip dan deskripsi di start menu/palette. |
| `icon` | wajib | `{ name, accent? }` dari registry ikon. |
| `component` | wajib | SFC atau `() => import('./X.vue')` (lazy). |
| `componentMode` | inferensi | Fungsi tanpa mode dianggap loader. Gunakan `'eager'` untuk Vue functional component, atau `'lazy'` untuk menyatakan loader secara eksplisit. |
| `defaultSize` | `760×500` | Ukuran awal, otomatis di-clamp ke viewport. |
| `minSize` | `360×240` | Batas minimum resize. |
| `singleton` | `false` | Bila `true`, membuka app memfokuskan window yang ada dan me-merge props. |
| `showOnDesktop` | `false` | Tampilkan ikon di desktop. |
| `showInLauncher` | `true` | Tampilkan di start menu dan command palette. |
| `resizable` | `true` | Handle resize 8 arah dan perubahan ukuran via operasi biasa. Jendela tetap dapat dipindah dan disesuaikan ke viewport. |
| `closable` | `true` | Tombol close di shell. Aplikasi tetap bisa menutup dirinya dengan `win.close()`. |
| `minimizable` | `true` | Minimize lewat kontrol jendela, taskbar, dan **Show the desktop**. |
| `maximizable` | `true` | Tombol maximize dan snap. |
| `category` | `'utilities'` | `system`, `productivity`, `utilities`, `media`, `development`. |
| `keywords` | `[]` | Kata kunci pencarian tambahan. |
| `defaultProps` | `{}` | Props awal untuk komponen. |
| `order` | `1000` | Urutan di launcher/desktop. |
| `version`, `author` | – | Metadata opsional. |

## 3. Komponen (`HelloApp.vue`)

```vue
<script setup lang="ts">
import { onMounted } from 'vue'
import { useWindowContext } from '~/composables/useWindowContext'
import { useDesktop } from '~/composables/useDesktop'

const win = useWindowContext()
const desktop = useDesktop()

onMounted(() => {
  // Opsional: ubah judul window setelah data dimuat.
  win.setTitle('Hello — ready')
})
</script>

<template>
  <div class="app-root app-scroll">
    <div style="padding: 24px; display: grid; gap: 16px">
      <h1 style="margin: 0">Hello, WebDesk!</h1>
      <p class="app-muted" style="margin: 0">
        This is my first WebDesk app.
      </p>

      <div style="display: flex; gap: 8px">
        <button class="ui-button ui-button--primary" @click="desktop.openApp('notes')">
          Open Notes
        </button>
        <button class="ui-button" @click="win.close()">Close</button>
      </div>
    </div>
  </div>
</template>
```

Gunakan kelas global berikut agar tampilan konsisten:

- `app-root` — container flex penuh untuk isi window.
- `app-scroll` — area scroll dengan padding dan scrollbar bertema.
- `app-muted`, `app-faint`, `app-empty`, `ui-divider` — tipografi/empty state.
- `ui-button`, `ui-button--primary`, `ui-button--ghost`, `ui-button--danger`,
  `ui-icon-button`, `ui-kbd` — primitive dari `main.css`.

## 4. API jendela

`useWindowContext()` harus dipanggil di dalam komponen yang di-host oleh
`DesktopWindow`:

```ts
const win = useWindowContext()

win.id                 // id window
win.appId              // id aplikasi
win.title.value        // judul reaktif
win.props.value        // props reaktif
win.setTitle('Baru')   // ubah judul
win.setProps({ id: 1 })// merge props
win.close()
win.focus()
win.minimize()
win.toggleMaximize()
```

Props dari manifest atau `openApp` diteruskan sebagai props komponen:

```ts
desktop.openApp('notes', { noteId: 'note-ideas' })
```

```ts
const props = defineProps<{ noteId?: string }>()
```

## 5. Membuka aplikasi lain

```ts
const desktop = useDesktop()

desktop.openApp('terminal')
desktop.openApp('notes', { noteId }, { singleton: false })
desktop.getApp('files')      // metadata app
desktop.hasApp('files')      // cek registrasi
desktop.apps.value           // daftar reaktif semua app
```

Gunakan operasi yang tersedia langsung di facade:

```ts
desktop.minimizeAll()
desktop.arrangeWindows()
desktop.focusWindow(id) // tidak mengembalikan window yang diminimalkan
```

## 6. Ikon

Ikon memakai registry kurasi di `app/core/icons.ts`:

```ts
icon: { name: 'folder', accent: '#f0b429' }
```

Nama yang tersedia antara lain: `sparkles`, `folder`, `folder-open`,
`sticky-note`, `notebook-pen`, `square-terminal`, `settings`, `calculator`,
`search`, `command`, `palette`, `info`, `plus`, `layout-grid`, `monitor`,
`file-text`, `file-code`, `file-image`, `home`, `hard-drive`, `trash`, `cpu`,
`gauge`, `app-window`, `moon`, `sun`, dan lainnya.

Ikon kustom:

```ts
import { registerAppIcon } from '~/core/icons'
import { Sparkles as MyIcon } from '@lucide/vue'

registerAppIcon('my-icon', MyIcon)
```

## 7. Registrasi runtime

Aplikasi yang tidak berada di folder discovery dapat didaftarkan saat runtime:

```ts
import { defineDesktopApp } from '~/core/define'
import { useDesktop } from '~/composables/useDesktop'

const desktop = useDesktop()

desktop.registerApp(
  defineDesktopApp({
    id: 'dynamic',
    name: 'Dynamic App',
    icon: { name: 'sparkles' },
    component: () => import('./DynamicApp.vue'),
  }),
  { override: true }, // opsional
)
```

Registry bersifat reaktif, sehingga desktop, start menu, palette, dan jendela
yang sudah terbuka langsung memakai definisi baru. Registrasi gagal dengan
`Error` bila definisinya tidak valid atau ID sudah terdaftar tanpa `override`.
Override yang tidak valid mempertahankan definisi sebelumnya.

## 8. Command dan event runtime

```ts
import { onScopeDispose } from 'vue'
import { useDesktop } from '~/composables/useDesktop'

const desktop = useDesktop()
const removeCommand = desktop.registerCommand({
  id: 'hello:open-notes',
  label: 'Open Notes',
  group: 'Hello',
  run: () => { desktop.openApp('notes') },
})
const unsubscribe = desktop.on('window:close', ({ appId }) => {
  if (appId === 'hello') removeCommand()
})

onScopeDispose(() => {
  removeCommand()
  unsubscribe()
})
```

`registerCommand()` mengembalikan fungsi untuk menghapus kontribusi. ID
duplikat ditolak kecuali `{ override: true }`; prefix `app:` dan `action:`
dicadangkan untuk command bawaan. Event `window:open` dan `window:close`
menyertakan `id` dan `appId`. Untuk kontribusi yang dimiliki shell, gunakan
owner yang hidup selama shell; contoh di atas mengikuti scope komponen.

## 9. Tips & konvensi

- Simpan state yang perlu bertahan di store sendiri dan gunakan key
  `webdesk:v1:<nama>`.
- Jangan mengakses `localStorage` langsung; gunakan `app/core/storage.ts`.
- Props window harus JSON-serializable karena ikut disimpan di sesi. Bila
  serialisasi gagal, snapshot terakhir tetap tersimpan; jendela tetap berjalan.
- Gunakan `singleton: true` untuk app seperti Settings, dan biarkan `false` untuk
  app yang masuk akal dibuka berkali-kali (Notes, Terminal).
- Sediakan empty state untuk data aplikasi. Shell menampilkan status loading
  untuk komponen lazy dan fallback lokal jika komponen gagal dimuat atau dirender.
- Pastikan UI tetap bisa dipakai pada lebar window minimum yang Anda tetapkan.
- Uji dengan `npm run typecheck` dan buka app di browser.

## 10. Troubleshooting

| Gejala | Penyebab umum |
| --- | --- |
| App tidak muncul | Manifest tidak berada di `app/desktop/apps/*/app.ts`, atau `showInLauncher: false` tanpa `showOnDesktop`. |
| Error circular import | Manifest mengimpor dari `~/core/registry`; gunakan `~/core/define`. |
| Props hilang setelah reload | Props tidak JSON-serializable. |
| `useWindowContext()` melempar error | Komponen dibuka di luar `DesktopWindow` (mis. saat test/preview). |
| Ikon tampil sebagai Sparkles | Nama ikon tidak terdaftar; periksa key atau daftarkan ikon lewat `registerAppIcon`. |
