# Desain: E+E Members Club, ditulis ulang dengan Next.js + Supabase

Tanggal: 16 Desember 2026
Status: draf, menunggu persetujuan

Tanda di dokumen ini:
- **[Keputusan E+E]**: dipilih oleh pemilik project dalam percakapan.
- **[Usulan]**: keputusan perancang, boleh dikoreksi.

---

## 1. Maksud dan alasan

E+E Members Club adalah website kedai kopi E+E: menu dengan foto produk, pesan online untuk diambil sendiri (self-pickup), dan membership (pass member, poin, kartu stamp) yang berlaku di semua outlet. Ada juga panel staff untuk pesanan, katalog, meja stamp, dan analitik.

Saat ini semuanya prototipe. Satu file `js/app.js` (330 KB) dirakit dari sekitar 90 tambalan versi (v17–v94). Datanya disimpan di localStorage browser atau di pengganti database lokal (`js/platform/local-demo-backend.js`). Login staff memakai PIN yang tertulis di kode, dan member masuk hanya dengan mengetik nomor HP.

Tujuannya: membuka website ini untuk pelanggan sungguhan, dengan data member, poin, kartu stamp, dan pesanan yang tersimpan aman di database, berlaku di semua outlet dan perangkat, dan dibayar lewat payment gateway.

## 2. Tujuan, bukan tujuan, anti-tujuan

**Tujuan**
- Semua fitur prototipe yang masih aktif ikut di peluncuran pertama **[Keputusan E+E: semua sekaligus]**, kecuali yang disebut di bagian 9 sebagai dimatikan.
- Data tersimpan di Supabase (Postgres). Aturan uang dan poin dijalankan di server dan dikunci di database, bukan di browser.
- Login sungguhan untuk member dan staff.
- Pembayaran online lewat payment gateway, dengan status lunas yang masuk otomatis **[Keputusan E+E]**.
- Tampilan untuk pelanggan sama dengan prototipe sekarang: foto, tipografi, animasi, dan susunan halaman.

**Bukan tujuan**
- Mendesain ulang tampilan.
- Memindahkan data demo dari localStorage. Data itu bukan data pelanggan asli **[Usulan]**.
- Aplikasi mobile native. Website tetap responsif dan nyaman di HP.
- Integrasi dengan mesin kasir (POS) outlet.
- Hal-hal berikut tidak dibangun di peluncuran ini (lihat bagian 16):
  - pajak terpisah di checkout;
  - pemindahan stamp dari kartu kertas;
  - OTP lewat WhatsApp;
  - hadiah milestone dan comeback.

**Anti-tujuan** (gagal walaupun secara teknis jalan)
- Pelanggan bisa menambah poin, stamp, atau mengubah harga dan total dari browser.
- Satu struk atau satu pembayaran tercatat dua kali, sehingga poin atau stamp dobel.
- Pesanan ditandai lunas tanpa konfirmasi dari payment gateway.
- Tampilan berubah terasa "template", sehingga kehilangan karakter editorial hitam-putih E+E.
- Member bisa melihat data member lain.

## 3. Batasan

- Stack ditentukan pemilik: Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), Zod, Vitest **[Keputusan E+E]**. Versi dinaikkan ke yang terbaru (lihat bagian 6).
- Akun Supabase pemilik sudah memakai 2 project aktif (xinban, hora-ketang). Paket gratis dibatasi 2 project aktif, jadi E+E perlu paket Pro atau organisasi Supabase terpisah. Untuk toko yang melayani pelanggan, Pro memang dianjurkan: project tidak dihentikan sementara dan ada backup harian.
- Pelanggan dan outlet ada di Indonesia (Jakarta, Tangerang, Depok). Region Supabase dan hosting: Singapura (`ap-southeast-1`).
- Mata uang Rupiah, bilangan bulat tanpa desimal.
- Foto produk dan aset sudah ada di `assets/` (webp/png, nama file berupa hash). Font ada di `assets/fonts/`.
- Folder project belum memakai git.

## 4. Pendekatan yang dipertimbangkan

**A. Tulis ulang penuh dengan Next.js + React (dipilih)** **[Keputusan E+E]**
Setiap halaman dibuat ulang sebagai komponen React. CSS prototipe dibawa apa adanya supaya tampilan sama, dan Tailwind dipakai untuk halaman staff. Harga, total, poin, stamp, dan status pesanan dihitung di server (API Next.js dengan validasi Zod), dan aturan penting dikunci di database.
- Kelebihan: kode bersih, bisa dites, dan aman untuk alur uang.
- Kekurangan: pekerjaan paling besar sebelum rilis.

**B. Next.js membungkus `app.js` lama, hanya penyimpanan data yang diganti**
Rilis lebih cepat dan tampilan pasti sama. Tapi kode tambalan tetap dipakai, harga dan poin masih dihitung di browser lalu harus dihitung ulang di server, dan React baru dipakai jauh di belakang.
- Ditolak: alur pembayaran akan berjalan di atas kode lama yang tidak dites.

**C. Tulis ulang sekaligus desain ulang tampilan dengan Tailwind**
- Dicoret: tampilan sekarang sudah dirancang matang, dan cara ini akan mengubahnya.

Keputusan lain dalam percakapan:
- Peluncuran pertama berisi semua fitur, bukan membership dulu **[Keputusan E+E]**.
- Pembayaran memakai payment gateway, bukan QRIS statis yang dicek staff **[Keputusan E+E]**. Bayar di kasir saat mengambil pesanan tetap tersedia **[Usulan]**.

## 5. Gambaran sistem

```
Browser (pelanggan / staff)
   │  halaman React (Next.js App Router)
   ▼
Next.js di Vercel ─── Server Components: baca katalog, halaman member
   │                └─ Route Handlers / Server Actions: semua penulisan, divalidasi Zod
   │                └─ /api/payments/midtrans/notify: webhook pembayaran
   ▼
Supabase (Singapura)
   ├─ Auth: member (nomor HP + OTP), staff (email + password)
   ├─ Postgres: tabel + Row Level Security + fungsi database untuk poin, stamp, status pesanan
   ├─ Realtime: papan pesanan staff, status pesanan pelanggan, kartu stamp
   └─ Storage: foto produk yang diunggah staff
Midtrans (Snap): QRIS, e-wallet, virtual account
Twilio: pengiriman OTP lewat SMS
```

Prinsip:
1. **Browser tidak pernah dipercaya untuk angka.** Browser hanya mengirim "apa" (produk, opsi, jumlah, slot, metode bayar). Harga, total, diskon, dan poin dihitung ulang di server dari database.
2. **Uang dan poin hanya berubah lewat fungsi database** (`security definer`). Fungsi ini mengecek peran pemanggil, menulis ke tabel ledger yang hanya bisa ditambah, dan memakai kunci unik supaya tidak ada yang tercatat dua kali.
3. **Row Level Security di semua tabel.** Member hanya membaca datanya sendiri. Staff membaca dan menulis data outletnya, admin membaca dan menulis semua outlet. Katalog bisa dibaca publik.
4. **Kunci rahasia hanya di server**: service role Supabase, server key Midtrans, dan token Twilio. Yang dikirim ke browser hanya kunci publik Supabase dan client key Midtrans.

## 6. Stack dan versi

| Bagian | Pilihan | Catatan |
|---|---|---|
| Framework | Next.js 16 (App Router) | Bukan 14.2.18: versi itu kena CVE-2025-29927 (pengecekan di middleware bisa dilewati). Di Next 16, `middleware.ts` bernama `proxy.ts`. |
| UI | React 19 | |
| Bahasa | TypeScript, mode `strict` | Versi terbaru yang didukung Next 16; dicek saat setup karena TypeScript 7 memakai compiler baru. |
| Styling | CSS prototipe sebagai global CSS untuk halaman pelanggan; Tailwind CSS 4 untuk halaman staff | Preflight Tailwind tidak boleh mengubah tampilan halaman pelanggan. **[Usulan]** |
| Database dan auth | Supabase: `@supabase/supabase-js` 2.x, `@supabase/ssr` | Paket Pro, region Singapura. |
| Validasi | Zod 4 | Semua input ke Route Handler, Server Action, dan webhook. |
| Test | Vitest 5 untuk logika dan fungsi server; tes database dijalankan pada Supabase lokal (CLI) | |
| Pembayaran | Midtrans Snap **[Usulan]** | Kecuali E+E sudah punya akun Xendit. |
| OTP | SMS lewat Twilio, memakai Supabase Phone Auth **[Usulan]** | Ada biaya per OTP. WhatsApp tidak dipakai di peluncuran ini. |
| Hosting | Vercel, paket Pro (paket Hobby tidak untuk pemakaian komersial), region Singapura **[Usulan]** | |
| QR | Membuat QR: library npm; scan QR di meja stamp: `jsqr` atau `BarcodeDetector` bila tersedia | |

## 7. Login dan peran

**Member** **[Usulan, belum dikoreksi E+E]**
- Daftar dan masuk dengan nomor HP, lalu memasukkan kode OTP yang dikirim lewat SMS.
- Saat daftar pertama kali, member mengisi nama, email (opsional), dan tanggal lahir, mengikuti formulir prototipe.
- Sesi tersimpan di cookie (`@supabase/ssr`), jadi member tetap masuk di HP-nya.
- Kode member (yang tercetak di pass dan QR) dibuat server, unik, dan tidak bisa ditebak.

**Staff**
- Akun email + password dibuat oleh admin dari panel staff. Tidak ada pendaftaran staff publik.
- Peran: `admin` (semua outlet, pengaturan, aturan poin, akun staff) dan `staff` (satu atau beberapa outlet tertentu: papan pesanan, meja stamp, stok).
- PIN demo (1234, 1111, 2222) dihapus.
- Halaman staff (`/staff/...`) dijaga di server: sesi dicek di `proxy.ts`, lalu peran dicek lagi di setiap Server Component dan Route Handler. Pengecekan di `proxy.ts` saja tidak cukup.

## 8. Model data

Semua tabel di skema `public`, dengan Row Level Security aktif. Uang dalam Rupiah bertipe `integer`. Waktu bertipe `timestamptz`; jam outlet dan tanggal di nomor pesanan mengikuti zona `Asia/Jakarta`. Nama kolom di bawah adalah arah, bukan kontrak final.

**Organisasi dan orang**
- `outlets`: `id` (teks: `gmp`, `tri`, `sem`, `moi`, `tng`, `feb`), `name`, `short_name`, `city`, `active`, `sort`, `open_time`, `close_time`, `slot_minutes` (default 15), `lead_minutes` (default 20).
- `members`: `user_id` (PK, ke `auth.users`), `code` (unik, format `EE-XXXX-XXXX`, dibuat server), `name`, `email`, `phone` (unik, dari Auth), `birthday`, `created_at`.
- `staff`: `user_id` (PK), `name`, `role` (`admin` | `staff`), `active`.
- `staff_outlets`: `user_id`, `outlet_id`. Admin tidak perlu baris di sini karena aksesnya ke semua outlet.

**Katalog**
- `categories`: `id`, `name`, `sort`, `hidden`. Lima kategori yang disembunyikan di prototipe (Pasta, Pizza, Burger & Sandwich, Salad, Indonesian Food) tidak ikut dibuat.
- `products`: `id`, `name`, `category_id`, `kind` (`drink` | `food` | `display`; `display` = dessert dan pastry yang hanya tampil, tidak bisa dipesan), `description`, `image_path`, `photo_checked`, `sku`, `prep_minutes`, `drink_profile` (suhu: panas/dingin/keduanya; bisa diatur gula; bisa diatur es; bisa ganti susu), `option_groups` (jsonb, divalidasi Zod: `[{name, required, choices:[{name, price}]}]`), `pair_product_id`, `archived`, `created_at`, `updated_at`.
- `outlet_products`: PK (`outlet_id`, `product_id`), `price`, `available`, `ingredient_cost` (untuk harga poin). Seed: semua outlet memakai harga GMP.
- `price_history`: `outlet_id`, `product_id`, `old_price`, `new_price`, `changed_by`, `changed_at`.

**Pesanan dan pembayaran**
- `orders`: `id` (uuid), `ref` (unik, `EE-<OUTLET>-<MMDD>-<nnn>`, nomor urut per outlet per hari), `outlet_id`, `member_id`, `pickup_name`, `pickup_phone`, `pickup_at` (null = secepatnya), `status`, `payment_method` (`gateway` | `counter`), `payment_status` (`pending` | `paid` | `failed` | `expired` | `refunded`), `subtotal`, `member_discount`, `fee`, `total`, `points_used`, `points_earned`, `created_at`, `updated_at`.
- `order_items`: `order_id`, `product_id`, `name` (salinan saat memesan), `qty`, `unit_price`, `options` (jsonb, salinan `[{group, choice, price}]`), `note` (maks. 140 karakter), `is_free`, `points_cost`.
- `order_events`: `order_id`, `status`, `by` (user id atau `system` / `midtrans`), `at`, `note`. Jejak status untuk pelanggan dan staff.
- `payments`: `id` (uuid, dipakai sebagai `order_id` Midtrans), `order_id`, `provider`, `amount`, `status`, `snap_token`, `transaction_id`, `payment_type`, `last_notification` (jsonb), `created_at`, `updated_at`.

**Loyalitas**
- `points_ledger`: `id`, `member_id`, `kind` (`welcome` | `order_earn` | `receipt_earn` | `redeem_hold` | `redeem_release` | `redeem_counter` | `earn_reverse` | `birthday` | `adjust`), `points` (positif atau negatif), `outlet_id`, `order_id`, `receipt_key`, `source_key` (**unik**, contoh `order:<id>:earn`, supaya tidak pernah tercatat dua kali), `expires_at` (untuk baris positif), `created_by`, `created_at`, `note`. Hanya bisa ditambah, tidak pernah diubah atau dihapus.
- `receipts`: PK (`outlet_id`, `receipt_no`), `member_id`, `amount`, `drinks`, `points`, `order_id` (diisi jika struk ini milik pesanan online), `created_by`, `created_at`. PK ini yang menjamin satu struk hanya dipakai sekali.
- `stamp_events`: `id`, `member_id`, `kind` (`stamp` | `redeem`), `qty`, `outlet_id`, `receipt_no`, `order_id`, `redeem_no` (unik per member untuk `redeem`), `created_by`, `created_at`.
- `counter_redemptions`: penukaran poin di kasir lewat QR. `id`, `member_id`, `outlet_id`, `product_id`, `points`, `status` (`requested` | `confirmed`), `requested_at`, `confirmed_by`, `confirmed_at`. Satu permintaan hanya bisa dikonfirmasi sekali.
- `reward_claims`: `member_id`, `kind`, `period` (contoh tahun `2027` untuk ulang tahun); unik (`member_id`, `kind`, `period`).
- `campaigns`: `id`, `name`, `type` (`member_price`), `outlet_id` (null = semua outlet), `product_id`, `value` (Rp potongan), `starts_at`, `ends_at`, `active`, `created_by`.
- `settings`: satu baris. Isinya `earn_rate` (10000), `points_divisor` (300), `points_expiry_months` (6), `welcome_points` (50), `service_fee` (0), `tiers` (Bronze 0, Silver 300, Gold 800, Platinum 1800), `birthday_points` (50), `stamp_goal` (10), `stamp_max_per_receipt` (10), `receipt_max_amount` (50000000).
- Tidak ada tabel audit terpisah. Jejaknya sudah tercatat di `created_by` / `changed_by`, `order_events`, `price_history`, dan ledger.

**View dan fungsi turunan**
- `member_balance` (view atau fungsi): saldo poin dengan kedaluwarsa FIFO, poin yang akan kedaluwarsa berikutnya, poin seumur hidup (untuk tier), dan stamp saat ini.
- Fungsi database (dipanggil hanya dari server Next.js atau oleh staff yang berhak):
  - `place_order`, `set_order_status`, `apply_payment_notification`;
  - `save_receipt`, `redeem_free_drink`;
  - `request_counter_redemption`, `confirm_counter_redemption`;
  - `claim_reward`, `adjust_points`.

## 9. Aturan bisnis

Angka di bawah adalah nilai awal di `settings`. Admin bisa mengubahnya dari panel.

**Poin: mendapatkan**
- Pesanan online: `floor((total − biaya layanan) / earn_rate)`. Dikreditkan saat pesanan `completed` dan sudah `paid`. Item gratis tidak menambah total, tapi opsi berbayar pada item gratis ikut dihitung, sama seperti prototipe. Di prototipe, poin ini hilang saat memakai database; di versi baru poin ini benar-benar masuk **[Usulan: mengikuti aturan poin E+E di prototipe]**.
  - Jika outlet juga mencetak struk kasir untuk pesanan online, staff boleh mengetik nomor struk itu saat menekan "Sudah diambil". Struk itu masuk `receipts` dengan `order_id`, sehingga tidak bisa dipakai lagi di meja stamp. Kolom ini opsional **[Usulan]**.
- Harga di menu sudah termasuk pajak, jadi tidak ada baris pajak **[Usulan]**.
- Struk di kasir (meja stamp): `floor(jumlah bayar / earn_rate)`. Setting tarifnya sama dengan pesanan online, tidak ditulis mati di kode seperti `LP_RATE`.
- Bonus selamat datang: 50 poin, sekali, saat pendaftaran berhasil diverifikasi OTP.
- Kedaluwarsa: 6 bulan kalender setelah didapat. Penukaran memakai poin paling lama lebih dulu (FIFO).
- Tier berdasarkan poin seumur hidup (semua poin positif, termasuk yang sudah kedaluwarsa), jadi tier tidak pernah turun. Bronze 0, Silver 300, Gold 800, Platinum 1800. Tier hanya label tampilan dan tidak memberi keuntungan.

**Poin: menukar**
- Poin hanya bisa ditukar dengan satu item utuh, tidak pernah dengan potongan uang.
- Harga poin = `max(1, round(ingredient_cost / points_divisor))`.
- Item bisa ditukar jika bisa dipesan, tersedia di outlet itu, dan punya `ingredient_cost` > 0. Staff mengisi biaya bahan di katalog. Tanpa biaya bahan, item tidak bisa ditukar.
- Dua cara menukar **[Usulan: keduanya ada di prototipe]**:
  1. **Di pesanan online:** item masuk bag sebagai baris gratis. Opsi berbayar (misalnya oat milk) tetap dibayar. Saat pesanan dibuat, poin ditahan (`redeem_hold`). Poin dikembalikan (`redeem_release`) jika pembayaran gagal atau kedaluwarsa, atau pesanan dibatalkan. Jika pesanan di-refund, poin tahanan dikembalikan dan poin yang didapat dari pesanan itu ditarik (`earn_reverse`).
  2. **Di kasir:** member memilih item di halaman kartu, lalu QR di HP-nya membawa permintaan itu. Staff memindai QR di meja stamp, server mengecek saldo dan harga poin di outlet tersebut, lalu staff mengonfirmasi. Satu permintaan hanya bisa dikonfirmasi sekali.
- Yang dimatikan, sama seperti prototipe: potongan uang dengan poin (30/60/90 poin), voucher REW (120/200/250 poin), dan bonus poin dari kampanye.

**Hadiah momen**
- Ulang tahun: +50 poin, sekali per tahun kalender, bisa diklaim selama bulan ulang tahun lewat tombol "Klaim". Klaim dicatat di `reward_claims` supaya tidak bisa diklaim dua kali.
- Milestone dan comeback tidak dibangun, karena tidak tercantum di aturan poin E+E **[Usulan]**.

**Kartu stamp**
- 10 stamp = 1 minuman gratis ("Beli 10 Gelas, Gratis 1 Gelas").
- Stamp diberikan staff di meja stamp per struk: 0–10 minuman per struk, dan satu struk (outlet + nomor) hanya bisa dipakai sekali. Struk yang sudah dipakai member lain ditolak.
- Stamp lebih dari 10 terbawa ke kartu berikutnya. Stamp saat ini = total stamp − 10 × jumlah penukaran.
- Minuman gratis hanya ditukar oleh staff di meja stamp, saat stamp ≥ 10.
- Pesanan online tidak memberi stamp, sama seperti prototipe **[Usulan]**.
- Stamp di kartu kertas yang sudah beredar tidak dipindahkan **[Usulan]**.
- Kartu stamp, poin, dan pass memakai satu identitas member yang sama. Di prototipe, kartu terikat ke perangkat.

**Harga khusus member**
- Kampanye bertipe `member_price` memberi potongan Rupiah untuk satu produk. Hanya berlaku untuk member yang sudah login, ditampilkan sebagai harga coret.
- Kampanye bisa untuk satu outlet atau semua outlet. Di prototipe hanya bisa untuk GMP.

**Menu dan bag**
- Satu daftar produk untuk semua outlet. Harga, ketersediaan (habis/tersedia), dan biaya bahan diatur per outlet. Awalnya semua outlet memakai harga GMP. Prototipe (v88) memaksa semua outlet identik dan menghapus edit per outlet setiap kali dimuat **[Usulan]**.
- Dessert dan pastry tetap hanya tampil di beranda, tidak bisa dipesan, sama seperti prototipe.
- Kustomisasi minuman:
  - Suhu: Hot / Iced, default Iced; hanya untuk minuman yang tersedia dua-duanya.
  - Gula: Regular / Less.
  - Es: Regular / Less / No; tidak berlaku untuk Hot.
  - Susu: Regular / Oat. Harga Oat = harga produk "Oat Milk (Additional)" di outlet itu, saat ini Rp9.000.
  - Espresso, Aqua Reflection, Oat Milk (Additional), dan semua snack tidak punya kustomisasi ini.
- Grup opsi buatan staff memakai format seperti prototipe:
  - `Grup*: A, B +9000`: `*` berarti wajib pilih satu.
  - Grup tanpa `*` adalah tambahan opsional.
  - Di database disimpan sebagai jsonb terstruktur.
- Jumlah per baris 1–20. Catatan maksimal 140 karakter.
- Bag disimpan di browser (localStorage) dan terikat ke satu outlet. Pindah outlet saat bag berisi memunculkan pertanyaan "kosongkan bag?". Bag tidak dipercaya: server menghitung ulang semuanya.
- Pengecekan ulang saat masuk checkout dan saat memesan:
  - item yang dihapus atau diarsipkan dibuang;
  - item yang habis ditandai;
  - perubahan harga diberitahukan;
  - saldo poin dicek.
  Jika ada perubahan, pelanggan melihat pemberitahuan dulu sebelum lanjut.

**Checkout dan pesanan**
- Memesan harus login sebagai member, sama seperti prototipe.
- Data ambil: nama (wajib) dan nomor HP (`^\+?\d{8,14}$` setelah spasi dan tanda hubung dibuang). Nilai awalnya diisi dari profil.
- Jam ambil:
  - "Secepatnya", atau slot setiap `slot_minutes` mulai dari sekarang + `lead_minutes`, maksimal 12 slot, di dalam jam buka (`open_time` sampai `close_time − slot`).
  - Server menolak slot di luar jam buka, dan menolak pesanan saat outlet tutup. Prototipe belum mengecek ini.
- Biaya layanan: nominal tetap per pesanan, default 0.
- Perlindungan pesanan ganda: kunci idempotensi dari browser per percobaan checkout. Pengganti "tanda tangan sama dalam 15 detik" di prototipe.
- Nomor pesanan: `EE-<OUTLET>-<MMDD>-<nnn>`, berurutan per outlet per hari.

**Status pesanan**

| Status | Arti | Aksi staff |
|---|---|---|
| `awaiting_payment` | Pesanan gateway, menunggu bayar. Tidak muncul di papan. | — (otomatis) |
| `received` | Masuk ke outlet (gateway: sudah lunas; bayar di kasir: belum lunas) | Terima, Tolak |
| `confirmed` | Diterima outlet | Mulai siapkan, Batalkan |
| `preparing` | Sedang dibuat | Siap diambil, Batalkan |
| `ready` | Siap diambil | Sudah diambil (untuk bayar di kasir: "Sudah diambil · lunas"), Batalkan |
| `completed` | Selesai; poin dikreditkan | Refund |
| `cancelled` | Dibatalkan | — |
| `refunded` | Uang dikembalikan | — |

- `awaiting_payment` berubah ke `received` hanya lewat notifikasi Midtrans yang valid, atau ke `cancelled` saat pembayaran gagal atau kedaluwarsa. Batas waktu bayar Snap 15 menit **[Usulan]**.
- Pelanggan bisa membatalkan sendiri hanya pesanan yang belum dibayar (`awaiting_payment`, atau `received` dengan bayar di kasir). Pesanan yang sudah lunas dibatalkan oleh staff, lalu ditandai "perlu refund" **[Usulan]**.
- Pesanan yang dibatalkan staff setelah lunas di-refund lewat dashboard Midtrans, lalu staff menandai `refunded`.
- `refunded` hanya bisa dari `completed`, atau dari `cancelled` yang sudah lunas.
- Setiap perubahan status tercatat di `order_events` dan langsung terlihat oleh pelanggan dan papan staff (Realtime).

**Meja stamp**
- Outlet dipilih di awal sesi. Staff hanya bisa memilih outletnya sendiri, admin bisa memilih semua.
- Mencari member dengan:
  - scan QR pakai kamera;
  - foto QR;
  - mengetik kode `EE-XXXX-XXXX`.
- Simpan struk: nomor struk (huruf besar, angka, dan `-`, maksimal 40 karakter), jumlah bayar (maksimal Rp50.000.000), dan jumlah minuman (0–10). Minimal ada satu minuman atau poin > 0. Hasilnya stamp dan poin.
- Tukar minuman gratis (dengan konfirmasi), konfirmasi penukaran poin dari QR, dan riwayat member.

**Analitik (admin)**
Satu halaman "Insights", dengan filter outlet dan rentang tanggal (7 hari, 30 hari, semua). Isinya hanya metrik yang sudah ada di prototipe (`onlineStats`, `adminOld`, `prodIntel`), digabung tanpa duplikat. Datanya diambil dari database untuk semua pelanggan dan outlet:
- penjualan online (pesanan selesai), jumlah pesanan, rata-rata nilai pesanan, persentase pembatalan, dan pesanan yang belum selesai;
- grafik pendapatan harian;
- perbandingan outlet: pendapatan dan jumlah transaksi;
- produk: unit terjual, pendapatan, bagian pendapatan, frekuensi dibeli, top produk, pendapatan per kategori, pasangan "sering dibeli bersama", dan favorit per tier;
- member: pembelian ulang dan distribusi tier;
- poin: diterbitkan dan ditukar.

Metrik placeholder di prototipe (misalnya "Needs more history") tidak dibawa.

**Rekomendasi**
"Cocok dengan ini" di halaman produk dan bag: pasangan yang diatur staff lebih dulu, lalu produk yang paling sering dibeli bersama di outlet itu (hanya yang tersedia, maksimal 3).

**Perbedaan yang disengaja dari prototipe**
- Satu identitas member untuk pass, kartu stamp, dan poin. Masuk kembali di perangkat lain lewat OTP, bukan hanya mengetik nomor HP.
- Papan pesanan dan pengkreditan poin bekerja lintas perangkat, karena semua data ada di database.
- Edit katalog per outlet tersimpan, dan kampanye bisa untuk outlet mana saja.
- Satu setting tarif poin untuk online dan kasir.
- Kotak QRIS buatan sendiri diganti Midtrans.
- Teks yang sudah usang diperbarui. Angka seperti "Rp10.000" dan "6 bulan" diambil dari `settings`, dan daftar outlet diambil dari database (tidak lagi hanya GMP dan Trisakti).
- Foto unggahan disimpan di Supabase Storage, bukan di localStorage.
- Kode mati di prototipe tidak dibawa: `checkout()` lama, voucher REW, potongan poin DSC, `forYou`, beranda v66/v74, dan picker outlet v29.

## 10. Halaman

**Pelanggan**

| Rute | Isi |
|---|---|
| `/` | Beranda. Bagian-bagiannya diterangkan di bawah tabel. |
| `/menu/[outlet]` | Menu: pencarian, navigasi kategori yang menempel di atas, kartu foto dan baris teks, tombol Tambah. Minuman membuka panel kustomisasi. |
| `/menu/[outlet]/[product]` | Halaman produk non-minuman: opsi, catatan, jumlah, "Atau tukar dengan poin", "Cocok dengan ini". |
| `/bag` | Bag: ubah dan hapus baris, jumlah, saran pasangan, subtotal, biaya layanan, total, perkiraan poin, tombol Checkout. |
| `/checkout` | Langkah: data ambil, jam ambil, ringkasan pesanan, metode bayar (Midtrans atau bayar di kasir), Pesan. |
| `/orders`, `/orders/[ref]` | Daftar pesanan, dan detail dengan jejak status realtime, instruksi ambil, total, status bayar, catatan poin, dan tombol Batalkan bila boleh. |
| `/join` | Masuk dan daftar: nomor HP, lalu OTP. Pendaftar baru mengisi nama, email (opsional), dan tanggal lahir. |
| `/me` | Pass dan dial saldo poin, item gratis berikutnya, info kedaluwarsa, pass dengan QR, jalur tier, total belanja, "Pesan yang sama lagi", kartu klaim hadiah, riwayat poin, dan riwayat pesanan. |
| `/me/perks` | Dial poin, penjelasan cara mendapat dan menukar, item yang bisa ditukar (dari yang paling murah), klaim ulang tahun, "Exclusive drops: belum ada", dan riwayat penukaran. |
| `/me/profile` | Email, HP, kode member, ubah tanggal lahir, dan keluar. |
| `/card` | Kartu stamp: kartu yang bisa dibalik, x/10, QR dan kode, blok poin dengan pemilih item untuk ditukar di kasir, riwayat, dan aturan. |

Bagian beranda `/`:
- bar sapaan member;
- slideshow hero dengan orbit dan lembar kontak;
- pita teks berjalan;
- Sweet Moments;
- daftar outlet;
- "A day at E+E";
- cuplikan kartu stamp;
- keuntungan member;
- The Index (menu bertipografi dengan foto saat di-hover);
- undangan bergabung.

Navigasi dibuat ulang seperti prototipe:
- **Header.** Member melihat Menu, Outlets, Orders, Perks, My pass, nama depan, dan Bag. Tamu melihat "Get in" sebagai ganti Orders, Perks, dan My pass.
- **Tab bar bawah di HP:** Home, Menu, Card, Bag, Me.
- **Bar bag melayang.**
- **Footer.**
- **Modal:** "Pindah outlet?" (kosongkan bag), dan pass ukuran penuh dengan QR.

Visual yang wajib dibawa:
- intro (sekali per sesi, bisa dilewati);
- orbit tiga lingkaran dengan Luwak;
- tanda Luwak di header, footer, watermark pass, dan kartu stamp;
- picker outlet bernomor dengan Luwak yang mengikuti hover, dan tirai hitam saat masuk outlet;
- kursor cincin berlabel (hanya untuk pointer halus);
- pass yang miring mengikuti mouse atau jari;
- strip koleksi yang bisa digeser.

Semua animasi mati saat `prefers-reduced-motion`.

**Staff** (`/staff/...`, Tailwind)

| Rute | Siapa | Isi |
|---|---|---|
| `/staff/login` | semua staff | Email + password. |
| `/staff/orders` | staff, admin | Papan kanban realtime (Baru, Diterima, Disiapkan, Siap) per outlet, kartu pesanan dengan tombol aksi, konfirmasi untuk batal dan refund, tabel riwayat. |
| `/staff/stamp` | staff, admin | Meja stamp (bagian 9). |
| `/staff/catalogue` | staff (outletnya), admin | Penjelasan di bawah tabel. |
| `/staff/campaigns` | admin | Daftar, buat, jeda, dan aktifkan harga khusus member. |
| `/staff/insights` | admin | Analitik (bagian 9). |
| `/staff/settings` | admin | Aturan poin dan stamp, biaya layanan, tier, bonus ulang tahun, jam buka dan slot per outlet, kategori, dan akun staff (buat, nonaktifkan, atur peran dan outlet). |

Isi `/staff/catalogue`:
- pilihan outlet dan angka ringkasan;
- pencarian nama atau SKU, filter kategori dan status (Di menu, Habis, Foto perlu dicek, Diarsipkan), dan 5 urutan;
- sakelar tersedia/habis langsung di baris;
- aksi massal: di menu, habis, arsipkan, pulihkan, pindah kategori, atur biaya bahan;
- laci produk berisi:
  - foto: unggah atau pilih dari pustaka, dan tanda "foto sudah dicek";
  - nama, kategori, harga, SKU, menit persiapan;
  - biaya bahan dengan pratinjau harga poin;
  - deskripsi, opsi, dan "Sarankan bersama";
  - riwayat harga, unit, dan pendapatan;
- import `Kategori; Nama; Harga` (pemisah `;`, tab, atau `|`; harga di bawah 1000 dikali 1000);
- kelola kategori: ganti nama, urutkan, tambah, hapus. Kategori yang masih berisi tidak bisa dihapus.

Staff biasa hanya melihat dan mengubah ketersediaan dan stok outletnya sendiri. Perubahan harga, produk, dan kategori hanya oleh admin **[Usulan]**.

## 11. Pembayaran (Midtrans)

1. Pelanggan menekan "Bayar". Server menghitung total dari database, membuat baris `orders` (status `awaiting_payment`) dan `payments` (status `pending`), lalu meminta Snap token ke Midtrans dengan `order_id` = id pembayaran dan `gross_amount` = total dari server.
2. Browser membuka Snap (QRIS, GoPay, ShopeePay, OVO/DANA bila aktif di akun, virtual account bank).
3. Midtrans memanggil `/api/payments/midtrans/notify`. Server:
   - memverifikasi `signature_key` (SHA-512 dari `order_id + status_code + gross_amount + server key`);
   - memastikan status lewat Get Status API Midtrans, bukan hanya dari isi notifikasi;
   - mencocokkan nominal dengan total pesanan;
   - memperbarui pembayaran dan pesanan dalam satu fungsi database yang idempoten, karena notifikasi yang sama bisa datang berkali-kali.
4. Pesanan `paid` muncul di papan pesanan outlet secara realtime. Status pembayaran yang kedaluwarsa atau gagal membatalkan pesanan, dan stok tidak berubah.
5. Bayar di kasir: pesanan langsung berstatus `received` dengan `payment_status = pending`. Staff menandai lunas lewat tombol "Sudah diambil · lunas".
   - Pesanan yang tidak diambil dibatalkan staff dari papan pesanan, dan poin yang ditahan ikut kembali. Tidak ada pembatalan otomatis **[Usulan]**.
   - Penukaran poin boleh juga untuk pesanan bayar di kasir, sama seperti prototipe.
6. Refund lewat dashboard Midtrans. Status `refunded` dicatat staff atau admin di panel, lalu poin dari pesanan itu dibatalkan (lihat bagian 9).
7. Mode sandbox Midtrans dipakai di lingkungan pengembangan dan staging. Kunci production hanya di Vercel production.

## 12. Keamanan

- Row Level Security aktif di semua tabel. Tidak ada tabel yang bisa ditulis langsung oleh member, kecuali profil mereka sendiri (nama, email, tanggal lahir; nomor HP berubah lewat OTP).
- Semua penulisan dari browser lewat Route Handler atau Server Action dengan validasi Zod, lalu fungsi database.
- Rate limit OTP memakai bawaan Supabase.
- Webhook pembayaran hanya menerima notifikasi dengan tanda tangan valid.
- Foto produk diunggah hanya oleh staff ke bucket Storage dengan batas tipe dan ukuran file.
- Audit: setiap perubahan harga, status pesanan, poin, dan stamp mencatat siapa, kapan, dan dari outlet mana.
- Data pribadi (UU PDP) **[Usulan]**:
  - Saat mendaftar, member mencentang persetujuan kebijakan privasi. Builder menyusun draf kebijakannya, dan E+E memeriksanya sebelum rilis.
  - Permintaan hapus akun dikirim member ke E+E, lalu admin menjalankan fungsi database `anonymize_member`. Fungsi itu menganonimkan nama, email, HP, dan tanggal lahir, lalu menghapus akun Auth. Tidak ada halaman khusus untuk ini.
  - Ledger, pesanan, dan struk tetap disimpan, supaya angka keuangan dan analitik tidak berubah.

## 13. Testing

- **Vitest, logika murni**: harga dan total (opsi, harga member, biaya layanan), perhitungan poin, kedaluwarsa poin, slot jam ambil, transisi status pesanan.
- **Vitest + Supabase lokal**: fungsi database dan Row Level Security. Contoh: member A tidak bisa membaca data member B, struk yang sama tidak bisa di-stamp dua kali, webhook yang sama dua kali tidak menambah poin dua kali.
- **Webhook**: tanda tangan salah ditolak, nominal tidak cocok ditolak, notifikasi ganda aman.
- **Tampilan**: halaman pelanggan dibandingkan berdampingan dengan prototipe (folder `prototype/`) di ukuran desktop dan HP sebelum rilis.

## 14. Struktur project dan migrasi

- `git init` di awal **[Usulan]**.
- Prototipe dipindah utuh ke `prototype/` sebagai referensi dan pembanding tampilan, lalu dihapus setelah rilis **[Usulan]**.
- Aplikasi Next.js di root folder project. `assets/` disalin ke `public/assets/`.
- Data awal (seed): outlet, kategori, produk, harga per outlet, foto, deskripsi, dan opsi kustomisasi diambil dari data di `app.js` lewat skrip satu kali, lalu disimpan sebagai file seed SQL/JSON di repo.
- Migrasi database memakai Supabase CLI (`supabase/migrations/`).

## 15. Yang perlu disiapkan E+E

- Project Supabase (paket Pro, region Singapura).
- Akun Midtrans (verifikasi bisnis; prosesnya bisa beberapa hari sampai minggu), plus server key dan client key sandbox untuk pengembangan.
- Akun Twilio untuk OTP lewat SMS.
- Akun Vercel (Pro) dan domain website.
- Daftar akun staff awal: nama, email, peran, dan outlet.

## 16. Yang dipangkas dan yang diserahkan ke builder

**Sengaja tidak dibangun** (bisa ditambah nanti jika E+E memintanya):
- Pajak sebagai baris terpisah. Harga dianggap sudah termasuk pajak.
- Pemindahan stamp dari kartu kertas.
- OTP lewat WhatsApp. Peluncuran memakai SMS.
- Hadiah milestone dan comeback.
- Stamp dari pesanan online.
- Pembatalan otomatis pesanan bayar di kasir yang tidak diambil. Staff membatalkannya sendiri.
- Sakelar per metode bayar dan sakelar "terima pesanan". Jam buka sudah menentukan kapan outlet menerima pesanan.
- Tabel audit terpisah, pencarian member lewat nomor HP di meja stamp, halaman hapus akun, dan metrik analitik baru di luar yang ada di prototipe.

**Diserahkan ke builder:**
- Nama kolom, tipe enum, dan pembagian migrasi database.
- Pembagian Server Component dan Client Component, serta cara memindahkan CSS prototipe ke Next.js (global CSS atau per halaman), selama tampilannya sama.
- Library QR untuk membuat dan memindai.
- Cara mengambil data seed dari `app.js` (skrip sekali jalan).
- Urutan pengerjaan, asalkan alur uang (pesanan, pembayaran, poin) selesai dan dites sebelum halaman visual dipoles.
