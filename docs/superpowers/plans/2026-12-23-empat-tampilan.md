# Empat tampilan E+E: pembagian kerja

23 Desember 2026. Pengguna meminta seluruh mockup dibangun, dengan satu sesi untuk setiap tampilan. Desainnya sudah disetujui lewat mockup. Dokumen ini berisi hal yang harus sama di keempat sesi.

**Acuan:** mockup dalam gaya Hitam putih (`?gaya=hp`), [desain ulang](../specs/2026-12-22-app-redesign-design.md) (baca "Keputusan 23 Desember" dulu), dan aturan bisnis di [desain 16 Desember](../specs/2026-12-16-nextjs-supabase-rewrite-design.md).

## Siapa memegang apa

| Sesi | Alamat | Berkas miliknya | Acuan |
|---|---|---|---|
| **web** | `/` | `src/app/(web)/`, `src/components/web/`, `src/styles/web.css`, `src/lib/web-data.ts`, `public/assets/web/` | `mockup/web/` |
| **app** | `/home`, `/stores`, `/menu`, `/bag`, `/checkout`, `/orders`, `/me`, `/card`, `/join`, `/privacy` | `src/app/(site)/`, `src/components/{home,menu,checkout,orders,member,site}/`, `src/content/home.ts`, `src/styles/{app,member}.css`, `src/styles/prototype/`, `public/assets/app/`, dan `src/lib/` untuk pelanggan (bag, menu, checkout, order, orders, catalogue, member-data, rewards, dan sejenisnya) | `mockup/` |
| **staff** | `/staff` | `src/app/(staff)/`, `src/components/office/{Board,StockButton,StampDesk,Scanner}.tsx` | `mockup/office/#pesanan`, `#stamp`, `#masuk-staf` |
| **office** | `/office` | `src/app/(office)/`, komponen lain di `src/components/office/` kecuali yang dipakai bersama | `mockup/office/#laporan`, `#semua-pesanan`, `#katalog`, `#promo`, `#pengaturan`, `#masuk-manajemen` |

**Dipakai bersama.** Boleh diubah hanya bila perlu, dengan suntingan kecil di bagian sendiri, tanpa mengubah nama atau bentuk yang dipakai sesi lain:
- `src/styles/office.css`, `src/lib/office-data.ts`, `src/lib/office-text.ts`, `tests/db/office.test.ts`: tiap berkas sudah terbagi per bagian. Aturan CSS baru ditulis di bagian halamannya sendiri.
- `src/components/office/{Shell,LoginForm,ui}.tsx`, `src/lib/{auth,office,staff-login,schemas,site-data,file-data,promos,pricing,dates,money,toast}.ts`, `src/components/site/LiveRefresh.tsx`, `tests/demo/`.

**Jangan diubah tanpa bertanya ke sesi utama:** `src/lib/hosts.ts`, `src/proxy.ts`, `src/content/brand.ts`, `src/styles/{brand.css,font.ts}`, `next.config.ts`, `package.json`, `tsconfig.json`, `supabase/`, `mockup/`, `public/assets/{card,promo}/`, dan logonya.

## Aturan kerja

- Keempat sesi bekerja di folder yang sama. Sentuh hanya berkas milik sendiri. **Jangan commit, jangan ganti branch, jangan `git stash`, `reset`, `checkout`, atau `restore`**: banyak pekerjaan di folder ini belum di-commit.
- Berkas bersama disunting dengan alat Edit, tidak pernah ditulis ulang utuh atau diubah dengan skrip.
- Baca panduan terkait di `node_modules/next/dist/docs/app/` sebelum menulis kode Next.js.
- Tanpa dependency baru. Mode berkas (tanpa `NEXT_PUBLIC_SUPABASE_URL`) harus tetap jalan.
- Tidak ada angka karangan: jarak outlet, nomor telepon, dan alamat tidak ditampilkan selama datanya belum ada.
- Logo hanya dari `src/content/brand.ts`. Tidak ada luwak di luar gambar kartu stamp. Tidak ada nama atau istilah Chagee di `src/`.
- Teks terkecil 13px, isian 16px, area ketuk minimal 44px, fokus terlihat, animasi mati saat `prefers-reduced-motion`. Tidak ada gulir samping.
- Bahasa: web dan aplikasi HP berbahasa Inggris, staf dan manajemen berbahasa Indonesia.
- Tautan ke bagian lain memakai `<a href={siteUrl('app')}>` dari `src/lib/hosts.ts`, bukan `<Link>`.

## Menjalankan dan mengetes

- **Satu demo untuk semua sesi:** `http://localhost:3100`, data contoh, perubahan kode langsung tampil. Akun ada di awal `tests/demo/seed.ts`. Jangan menyalakan demo lain, karena memori komputer terbatas. Kalau alamat itu tidak menjawab, nyalakan sekali di latar: `PORT=3100 DEMO_API_PORT=54331 npm run demo`. Port 3000 bukan milik kita, jangan disentuh.
- Di demo, staf, manajemen, dan member berbagi satu login per alamat. Pakai `http://app.localhost:3100`, `http://staff.localhost:3100`, dan `http://office.localhost:3100` supaya login tiap bagian tidak saling menimpa.
- Mockup: `http://localhost:4173/?gaya=hp`, `/web/?gaya=hp`, `/office/?gaya=hp` (konfigurasi `mockup` di `.claude/launch.json`).
- Tes: `npm test`, `npx tsc --noEmit`, `npx eslint <berkas sendiri>`. `npm run test:db` hanya bila mengubah data atau aksi server. Kesalahan di berkas sesi lain atau di `.next*/` bukan milikmu.
- **Jangan jalankan `npm run build`.** Sesi utama melakukannya sekali di akhir.
- Selesai berarti: setiap layar di acuan sudah ada dan dibandingkan berdampingan dengan mockup-nya, dicoba di demo pada lebar yang disebut di tugasnya, dan tes lolos.

## Hasil pemeriksaan gabungan, 23 Desember 2026

- Tes: 242 unit, 102 database, eslint, dan tipe bersih. `npm run build` berhasil, tanpa alamat demo di hasilnya.
- Build dengan `NEXT_PUBLIC_ROOT_DOMAIN` dicoba di empat alamat: tiap alamat hanya membuka bagiannya, dan sisanya dialihkan.
- 101 layar dibuka sebagai tamu, member, staf, dan manajemen pada lebar 320 sampai 1920: tidak ada yang meluap, gambar rusak, atau error.
- Dicoba dari ujung ke ujung: pesan, promo, bayar, diproses staf, selesai, poin, dan laporan. Promo, harga, dan item habis yang diubah di back office langsung terlihat di aplikasi, dan promo serta harga juga di web.
- Isi variabel lingkungan sebelum `npm run build`, bukan hanya saat menjalankan: tanpa alamat Supabase, halaman member dan staf dibuat sebagai halaman tetap untuk mode berkas.
- Belum dicoba: Supabase, Midtrans, dan pengiriman kode yang asli, kamera, serta HP sungguhan.
