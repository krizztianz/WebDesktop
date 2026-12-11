# WebDesk Application SDK v1

`@webdesk/sdk` adalah package workspace untuk aplikasi Vue yang di-host oleh
WebDesk. Kontrak ditandai dengan `SDK_API_VERSION`. Import lama `~/core/define`,
`useDesktop()`, dan `useWindowContext()` tetap tersedia. Aplikasi baru dapat
memakai SDK tanpa mengakses store Pinia. Entry point `/host` dipakai renderer.

## Mulai dari starter

Salin `app.ts` dan `StarterApp.vue` dari [`examples/sdk-starter`](../examples/sdk-starter)
ke `app/desktop/apps/sdk-starter/`, lalu jalankan `npm run dev`. Buka
**SDK Starter** dari Start Menu. Coba **Edit greeting**, tutup dan buka ulang
jendelanya, lalu cari **Show starter greeting** di Command Palette.

## Props bertipe

Manifest dapat mendeklarasikan `parseProps`. Parser menerima props yang telah
digabung dengan defaults atau dengan props singleton yang sudah ada. Kembalikan
object untuk nilai valid atau `null` jika ditolak. Parser harus sinkron,
tanpa efek samping, dan mampu menerima kembali hasilnya sendiri.

```ts
import { defineDesktopApp, SDK_API_VERSION, useWebDesk } from '@webdesk/sdk'

const report = defineDesktopApp({
  id: 'report',
  name: 'Report',
  sdkVersion: SDK_API_VERSION,
  icon: { name: 'file-text' },
  component: () => import('./Report.vue'),
  parseProps: value => typeof value.reportId === 'string'
    ? { reportId: value.reportId }
    : null,
})

// Di setup komponen aplikasi yang di-host:
const desktop = useWebDesk()
desktop.openApp(report, { reportId: 'monthly' }) // report harus terdaftar
desktop.openApp('notes', { noteId: 'note-ideas' }) // ID dinamis/legacy
```

`openApp()` mengembalikan ID jendela atau `null` bila aplikasi tidak terdaftar
atau props ditolak. Parser yang melempar juga dianggap menolak. Patch tidak
valid tidak mengubah state. Hidrasi mencoba defaults bila props tersimpan
ditolak dan melewati jendela bila defaults juga ditolak.

## Scope dan layanan

Panggil `useWebDesk()` saat setup dalam aplikasi yang di-host. Gunakan
`onMounted()` Vue untuk pekerjaan yang membutuhkan DOM.
`visibility.value` bernilai `active`, `inactive`, atau `minimized`.
Minimize tidak melepas komponen. Menutup jendela, mengganti definisi app,
atau melepas renderer membersihkan scope.

| API | Perilaku |
| --- | --- |
| `window` | ID, judul/props reaktif, dan operasi untuk jendela sendiri. |
| `registerCommand(command)` | Kontribusi Command Palette per jendela; ID lokal harus unik dalam instance. Mengembalikan disposer. |
| `notify(message)` | Notifikasi teks, ditutup pengguna atau lewat disposer; maksimal empat tampil. |
| `dialogs.confirm(message)` | Promise boolean; batal, Escape, atau disposal menghasilkan `false`. |
| `dialogs.prompt(message, initialValue?)` | Promise string atau `null` ketika batal. Dialog diproses FIFO. |
| `settings.read/write/remove` | JSON per ID aplikasi, bersama antarjendela app. `read` mengembalikan `unknown` atau `undefined` jika key tidak ada. |
| `onDispose(cleanup)` | Register cleanup satu kali. Disposer yang dikembalikan bisa menjalankannya lebih awal. |
| `clipboard.readText/writeText` | Membutuhkan `clipboard:read` atau `clipboard:write` di manifest dan otorisasi browser. |

Command, notifikasi, dan dialog otomatis dibersihkan. Pengaturan bertahan
setelah jendela ditutup atau plugin dilepas. Key pengaturan memakai huruf kecil,
angka, titik, dan tanda hubung. Namespace fisik `webdesk:v1:app:<appId>:<key>`;
I/O memakai storage best-effort. Pemanggilan layanan yang sudah dilepas
ditolak dengan `WebDeskSdkError` berkode `closed`; Clipboard juga dapat menolak
dengan `permission-denied` atau `unavailable`. Deklarasi izin membatasi SDK;
aplikasi dan plugin tepercaya tetap berbagi origin.

## Kontribusi plugin lokal

Host dapat memasang modul tepercaya dengan
`useDesktop().installPlugin(defineDesktopPlugin({ id, sdkVersion: 1, apps, commands }))`.
Daftarkan starter lewat discovery **atau** plugin agar ID tidak bertabrakan.
Instalasi yang gagal membatalkan kontribusi yang telah ditambahkan.
Disposer uninstall menghapus command dan app milik plugin serta menutup
jendela app tersebut. Panggil disposer saat scope instalasi berakhir.

## Drag-and-drop dan filesystem

`createDragChannel('app-id.item', isItem)` menyediakan format drag JSON:
panggil `accepts()` saat dragover dan `read()` saat drop. Payload kosong,
rusak, terlalu besar, atau gagal validator menghasilkan `null`. Channel
memisahkan format data, bukan batas kepercayaan.

`VirtualFileSystem` mendefinisikan API asinkron berkas biner dan direktori.
Lihat [ADR-003](adr/003-sdk-v1-platform-services.md) untuk desain adapter.
Files bawaan tetap menggunakan workspace demo.
