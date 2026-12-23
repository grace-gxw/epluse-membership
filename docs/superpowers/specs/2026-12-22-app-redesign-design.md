# Desain ulang aplikasi pelanggan E+E (alur bergaya Chagee)

> **Disetujui untuk dibangun (23 Desember 2026).** Acuan tampilan adalah mockup terakhir: `mockup/` (aplikasi HP), `mockup/web/` (landing page), dan `mockup/office/` (staf dan manajemen), semuanya dalam gaya **Hitam putih** (`data-gaya=hp`). Kalau dokumen ini berbeda dari mockup, ikuti mockup. Kalau berbeda dari bagian "Keputusan 23 Desember", ikuti bagian itu.

Tanda **[Usulan]** = keputusan saya yang belum dibahas dengan Anda. Coret bila tidak cocok.

## Keputusan 23 Desember 2026

- **Gaya:** hitam putih, satu huruf (Outfit) di semua bagian. Token di `src/styles/brand.css` dan `src/styles/office.css`. Ini menggantikan warna krem dan Cormorant Garamond di §4.
- **Alamat:** `/` landing page, `/home` aplikasi HP, `/staff` staf, `/office` manajemen. Dengan domain (`NEXT_PUBLIC_ROOT_DOMAIN`), tiap bagian mendapat alamat sendiri: domain, `app.`, `staff.`, `office.`. Sudah dibuat di `src/lib/hosts.ts` dan `src/proxy.ts`. Alamat halamannya tidak di-rewrite, jadi `/staff/orders` tetap `/staff/orders` di `staff.`.
- **Masuk:** staf dan manajemen punya halaman masuk masing-masing. Akun staf ditolak di `/office/login`, dan sebaliknya.
- **Aplikasi di laptop [Usulan]:** tampil selebar HP di tengah layar, tanpa tata letak desktop. Landing page di laptop hanya memberi kode QR, tidak ada tombol yang membuka aplikasi. Ini menggantikan pengalihan ke `/#app` di §4.
- **Backend sudah ada** (pesanan, promo, antrean, poin, stamp, laporan), jadi pembagian Tahap 1 dan Tahap 2 di bawah tidak berlaku lagi: semua layar dibangun lengkap.

## 1. Tujuan

Pelanggan memesan lewat HP dengan layout dan fungsi yang sama seperti aplikasi Chagee: satu layar beranda, pilih store, menu dengan kategori di samping, checkout satu layar, lacak pesanan, poin dan tier. Identitasnya tetap e+e.

**Berhasil jika**
- dari beranda ke menu cukup satu ketukan, dan checkout muat dalam satu halaman;
- semua aturan harga, poin, stamp, dan pembayaran di spec 16 Desember tetap berlaku;
- layar yang belum punya data tidak menampilkan angka karangan.

**Tidak termasuk:** delivery, voucher potongan harga, referral, kalkulator kalori, keuntungan khusus per tier, notifikasi push, halaman staff (kecuali satu label di §6).

**Harus dihindari:** memakai logo, foto, ilustrasi, warna, atau istilah milik Chagee.

## 2. Keadaan sekarang

- Beranda, menu, halaman produk, bag, dan checkout sudah ada, dalam "file mode": tanpa database, tombol pesan nonaktif.
- **Orders, Me, Rewards, dan Kartu stamp belum ada di kode.** Itu Task 14–15 di rencana 16 Desember, yang menunggu Supabase (Docker).
- Karena itu pekerjaan dibagi dua: **Tahap 1** bisa dikerjakan sekarang, **Tahap 2** setelah Task 3–5 rencana lama selesai.

## 3. Pendekatan

| Cara | Untung | Rugi |
|---|---|---|
| A. Menimpa CSS prototipe | Perubahan awal kecil | 3.586 baris CSS lama penuh `!important`; tiap layar jadi perang gaya |
| **B. Layout baru, pindah per halaman, lalu hapus yang lama** | Tiap langkah bisa dijalankan dan ditinjau; CSS lama hilang | Selama transisi, pindah antar halaman lama dan baru memuat ulang penuh |
| C. Menulis ulang seluruh frontend | Paling bersih | Membuang logika bag, harga, dan checkout yang sudah lolos 133 tes |

**Dipilih: B.** Logika di `src/lib` dipakai ulang. Yang diganti hanya tampilan.

## 4. Kerangka

**Navigasi HP:** tab bawah Home, Menu, Orders, Me. Tab hanya tampil di keempat layar itu. Layar lain memakai header dengan tombol kembali.

**Web dan aplikasi (diminta 22 Desember 2026).** Web adalah landing page promosi; pesan, bag, checkout, poin, dan akun hanya ada di aplikasi HP. Acuan web: `mockup/web/`.
- `/` menjadi landing page untuk semua browser: menu dan harga, outlet, keanggotaan, ajakan membuka aplikasi. Tidak ada tombol tambah, bag, atau login.
- Di laptop, ajakannya kode QR. Di HP, tombol "Open the app".
- **[Usulan]** Beranda aplikasi pindah ke `/home`, dan aplikasi yang dipasang di HP langsung membuka `/home`.
- **[Usulan]** Alamat aplikasi yang dibuka di laptop (misalnya `/menu/gmp`) diarahkan ke `/#app`, tempat kode QR berada. Halaman `/staff` tetap bisa dipakai di laptop.
- Tata letak desktop untuk menu dan checkout **batal**, jadi tidak perlu dibuat.
- Aplikasi belum punya manifest dan ikon, jadi belum bisa dipasang di layar utama. Keduanya masuk rencana.

**Back office (diminta 22 Desember 2026).** Acuan: `mockup/office/`. Isinya mengikuti spec 16 Desember §7, §9, dan §10 (Pesanan, Meja stamp, Katalog, Laporan, Pengaturan), ditambah **Promo**: jenis, item, tanggal, outlet, gambar banner, dan tempat tampil (aplikasi, web). Satu pesanan memakai satu promo; yang paling hemat dipilih otomatis. Harga khusus member menjadi salah satu jenis promo. Mockup sudah mencakup pindai QR dan tukar poin di kasir, tambah/ubah/arsip item dengan foto, aksi massal, kategori, dan impor menu. Belum ada di mockup: riwayat harga per item, "Sarankan bersama", serta laporan pasangan produk dan favorit per tier.

**Staf dan manajemen dipisah (diminta 22 Desember 2026).** Dua bagian dengan login masing-masing, menggantikan pembagian peran di spec 16 Desember §7 dan §10:

| Bagian | Siapa | Halaman |
|---|---|---|
| Staf | kasir, barista; terkunci di outletnya | Pesanan (papan, riwayat), Meja stamp |
| Manajemen | pemilik, manajer; semua outlet | Laporan, Pesanan (daftar semua outlet), Katalog, Promo, Pengaturan |

- Staf tidak membuka Katalog. Di halaman Pesanan ada tombol **Tandai habis** (disetujui 22 Desember 2026): daftar item dengan pencarian dan sakelar tersedia/habis, hanya untuk outletnya, tanpa harga. Item yang habis disebut di bawah judul halaman. Manajemen tetap bisa mengubahnya dari Katalog.
- Syarat di kode aplikasi: bila item "Oat Milk (Additional)" habis di sebuah outlet, pilihan Oat Milk harus hilang dari minuman di outlet itu. Sekarang `buildMaps` di `src/lib/catalogue.ts` hanya mengambil harganya dan tidak melihat `available`.
- **[Usulan]** Refund dicatat hanya oleh manajemen. Staf boleh membatalkan pesanan lunas; pesanan itu muncul di manajemen sebagai "Perlu refund".
- **[Usulan]** Papan pesanan dan meja stamp tidak ada di bagian manajemen.
- Pengecekan peran tetap di server: aksi katalog, promo, refund, laporan, dan pengaturan menolak akun staf. Satu pengecualian: mengubah tersedia/habis di outlet staf itu sendiri.

**Satu domain, empat alamat [Usulan].** Satu kode, satu deploy, satu database. `src/proxy.ts` membaca alamat (host) lalu me-rewrite ke bagian yang sesuai.

| Alamat (contoh) | Isi | Login |
|---|---|---|
| `domain.com` | Landing page | tidak ada |
| `app.domain.com` | Aplikasi HP (PWA) | member, nomor HP + OTP |
| `staff.domain.com` | Bagian staf | staf, email + kata sandi |
| `office.domain.com` | Bagian manajemen | manajemen, email + kata sandi |

- Cookie login dibiarkan tanpa atribut `domain`, jadi sesi member dan staf tidak tercampur.
- Pemisahan alamat bukan pengaman. Peran staf tetap dicek di server (`requireStaff`) di setiap halaman dan aksi.
- Host yang tidak dikenal diperlakukan sebagai landing page. Di komputer pengembang: `app.localhost:3000`, `staff.localhost:3000`, dan `office.localhost:3000`.
- Kalau dipilih, `/home` di tabel rute menjadi `/` di `app.`, `/staff/...` menjadi `/...` di `staff.` atau `office.` sesuai bagiannya, dan pengalihan laptop ke `/#app` menjadi ke `domain.com/#app`.
- Cadangan bila subdomain tidak dipakai: `domain.com`, `domain.com/home`, `domain.com/staff`.

**Gaya:** token warna dari `mockup/style.css` (`--ink #2a2724`, `--ivory #f4efe7`, `--brown #845e3a`, `--tint #efe3d3`). Judul Cormorant Garamond 500, isi Inter, dari file font lokal yang sudah ada. Teks UI berbahasa Inggris seperti sekarang. Teks terkecil 13px, area ketuk minimal 44px, animasi mati saat `prefers-reduced-motion`.

**Rute**

| Rute | Layar | Tahap |
|---|---|---|
| `/` | Landing page promosi (web) | 1 |
| `/home` | Beranda aplikasi | 1 |
| `/stores` | Pilih store | 1 |
| `/menu/[outlet]` | Menu; `?item=<id>` membuka panel item | 1 |
| `/checkout` | Checkout | 1 |
| `/join`, `/join/profile` | Masuk dan lengkapi profil | 1 |
| `/orders`, `/me` | Versi tamu di Tahap 1, lengkap di Tahap 2 | 1 → 2 |
| `/orders/[ref]` | Lacak pesanan | 2 |
| `/me/rewards`, `/me/tier`, `/me/profile` | Rewards, tier, profil | 2 |
| `/card` | Aturan stamp di Tahap 1, isi kartu di Tahap 2 | 1 → 2 |

Alamat lama tetap hidup lewat redirect sementara (307): `/bag` → `/checkout`, `/menu/[outlet]/[product]` → `?item=`, `?drink=` dibaca sama seperti `?item=`. `/me/perks` pada spec lama diganti `/me/rewards`.

## 5. Layar

**Beranda.** Slide foto geser (otomatis tiap 5 detik, berhenti saat disentuh atau reduced motion). Kartu sapaan: member melihat poin, jumlah hadiah yang bisa diklaim, dan QR; tamu melihat "Log in or join". Tombol Pickup, dan Delivery bertanda "Coming soon" yang tidak bisa dipilih. Banner stamp, lalu "New this season". Bagian beranda lama (orbit, pita teks, Sweet Moments, A day at E+E, The Index, undangan), loader, dan kursor khusus dihapus; arsipnya tetap ada di `prototype/` dan git.

**Pilih store.** Enam outlet: nama, lokasi, jam buka, tanda buka/tutup, dan tombol favorit. Favorit tampil lebih dulu, disimpan di perangkat. **Jarak tidak ditampilkan** sampai koordinat outlet tersedia. Tab Menu membuka store terakhir; jika belum ada, membuka daftar store. Mengganti store saat bag berisi tetap memakai konfirmasi "Switching spots?".

**Menu.** Store dan estimasi di atas, pencarian, kategori di kiri mengikuti posisi gulir, daftar item di kanan. Bagian pertama "For you": item baru dan pasangan kopi dengan makanan. Item habis tetap tampil dengan "Sold out today". Bar bag muncul setelah ada isi.

**Panel item.** Semua item, minuman dan makanan, memakai panel yang sama: foto, pilihan, catatan (maks. 140 karakter), jumlah, harga yang berubah langsung, harga member, dan "Redeem for N points" bila bisa ditukar. Catatan belum tampak di mockup, tetapi sudah ada di aplikasi, jadi dipertahankan.

**Bag.** Panel dari bar bag: jumlah, ubah pilihan, hapus, saran pasangan, peringatan item habis atau harga berubah, total, "Check out".

**Checkout.** Urutan: store, waktu ambil, Dine in / Take away, **pengambil (nama dan HP)**, ringkasan, tukar poin, cara bayar, rincian, tombol bayar.
- Nama dan HP belum tampak di mockup, tetapi wajib untuk pesanan. Member melihatnya terisi dalam satu baris yang bisa diubah. **[Usulan]**
- Dine in / Take away wajib, awalnya Take away.
- Bag kosong menampilkan pesan dan tombol ke menu.

**Orders.** Tab "In progress" dan "Completed", dengan "Order again". Item yang sudah tidak dijual dilewati dan disebutkan.

**Lacak pesanan.** Nomor ambil = angka terakhir referensi (`EE-GMP-1222-014` → `014`), empat tahap, item, total, dan referensi lengkap. Status berubah tanpa memuat ulang.

| Status pesanan | Tampilan |
|---|---|
| `awaiting_payment` | "Waiting for payment", tombol "Pay now", tanpa tahap |
| `received`, `confirmed` | Ordered |
| `preparing` | Preparing |
| `ready` | Collection |
| `completed` | Completed, poin yang didapat |
| `cancelled`, `refunded` | Teks penjelasan, tanpa tahap; `cancelled` yang sudah dibayar: "Refund in progress. The outlet will contact you." |

Tombol batal mengikuti aturan lama. Tombol telepon outlet baru muncul bila nomornya tersedia; sekarang datanya belum ada.

**Me.** Nama, QR, kartu tier dengan progres, Points, Rewards, banner stamp, riwayat poin, profil, keluar. Lonceng notifikasi dan FAQ di mockup tidak dibuat karena belum ada isinya. **[Usulan]**

**Rewards.** "Points store": item yang bisa ditukar dari yang termurah; ketuk untuk "Add to my bag" atau "Redeem at the counter" (QR penukaran). "My rewards": klaim poin ulang tahun dan minuman gratis dari stamp. Tanpa biaya bahan di katalog, daftar kosong dan mengatakan demikian.

**Tier.** Empat tier dan ambangnya dari pengaturan. Tertulis jelas bahwa keuntungannya sama untuk semua tier.

**Kartu stamp.** Memakai gambar kartu cetak e+e dari klien (23 Desember 2026), utuh: depan luwak, belakang sepuluh cangkir. Berkasnya `public/assets/card/` (`front`, `back`, dan `stamps` untuk cangkir yang sudah berwarna). Cangkir berwarna cokelat setelah mendapat stamp **[Usulan]**; ketuk kartu untuk membaliknya. Di bawahnya jumlah stamp sebagai teks, QR, dan aturan. Beranda menampilkan kartu yang sama; tamu melihatnya tanpa stamp dengan ajakan masuk. Gambarnya bertuliskan 10, jadi target stamp selain 10 perlu gambar baru.

## 6. Perubahan data (Tahap 2)

- **`orders.service`**: `dine_in` atau `take_away`, wajib. Validasi input dan data pesanan di kode disiapkan sejak Tahap 1. Papan pesanan staff menampilkan labelnya.
- **Estimasi tunggu [Usulan]**: `lead_minutes` outlet + 1 menit per cup minuman yang sedang antre. Antrean = pesanan `received`, `confirmed`, atau `preparing` di outlet itu, hari ini, yang diminta secepatnya. Fungsi hanya mengembalikan jumlah cup, tanpa data pelanggan. Sebelum database ada: "Ready in about 20 minutes" dari `lead_minutes`, tanpa jumlah cup.

Aturan poin, stamp, tier, pembayaran, dan keamanan tidak berubah.

## 7. Keadaan khusus

- **Tanpa database:** semua layar Tahap 1 terbuka. Tombol bayar nonaktif dengan "Ordering opens soon." Orders dan Me menampilkan versi tamu.
- **Outlet tutup:** menu tetap bisa dilihat; checkout menampilkan bahwa outlet tutup.
- **Penyimpanan browser diblokir:** aplikasi jalan, hanya store terakhir dan favorit tidak diingat.
- **Foto belum ada:** kotak ivory dengan tiga titik logo e+e.
- **Logo (keputusan pengguna, 23 Desember 2026):** hanya logo e+e, `public/assets/logo-black.png` di latar terang dan `logo-white.png` di latar gelap. Logo dan maskot luwak tidak dipakai lagi; luwak hanya ada di gambar kartu stamp.

## 8. Diserahkan ke pembuat

Nama komponen kecil, cara membagi file CSS, dan detail animasi, selama hasilnya sama dengan mockup dan §4.
