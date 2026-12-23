# Database

Isi folder ini:

- `migrations/`: semua tabel, aturan akses, dan fungsi, dalam empat file berurutan (inti, poin dan stamp, pesanan, laporan).
- `seed.sql`: 6 outlet, menu, dan 3 promo liburan. Dibuat dari `seed/catalogue.json` dengan `node scripts/build-seed.mjs`; jangan diubah langsung.

Uang, poin, stamp, dan status pesanan hanya berubah lewat fungsi database, yang memeriksa siapa pemanggilnya. Browser hanya bisa membaca, dan hanya baris miliknya.

## Menguji tanpa Docker

```powershell
npm run test:db
```

Perintah ini menyalakan Postgres 17 sementara, menjalankan semua migrasi dan seed, lalu menguji kode server yang asli di atasnya. Supabase sendiri tidak ikut jalan: login, penyimpanan foto, dan Data API diganti tiruan kecil (`tests/db/api.ts`), sedangkan Realtime tidak diuji.

Proyek Supabase lama membuka tabel baru ke browser, yang baru menutupnya. Migrasi harus benar di keduanya. Untuk menguji yang tertutup:

```powershell
$env:DB_CLOSED = '1'; npm run test:db; Remove-Item Env:DB_CLOSED
```

Setelah mengubah migrasi, buat ulang tipe TypeScript-nya:

```powershell
npm run db:types
```

## Database lokal di Laragon

Aplikasi lengkap di atas PostgreSQL milik Laragon. Datanya tetap ada setelah dimatikan. Supabase dan Midtrans diganti tiruan yang sama dengan `npm run demo`.

1. Laragon butuh PostgreSQL di `C:\laragon\bin\postgresql\postgresql-18` (folder `bin`, `lib`, dan `share` dari PostgreSQL 18 untuk Windows). Di Preferences, Services & Ports, isi port-nya 5433 kalau 5432 sudah dipakai.
2. Di Laragon: Menu, PostgreSQL, Start PostgreSQL.
3. Jalankan aplikasinya:

   ```powershell
   npm run laragon
   ```

Yang pertama kali membuat database `ee_membership` dan mengisinya dengan data contoh. Berikutnya, database itu dipakai apa adanya. Akun untuk masuk ada di awal `tests/demo/seed.ts`.

- Alamat: `http://localhost:3200` (web), `http://app.localhost:3200`, `http://staff.localhost:3200`, `http://office.localhost:3200`.
- Port lain: isi `LARAGON_PORT` untuk PostgreSQL dan `PORT` untuk aplikasi.
- Mulai lagi dari data contoh, atau setelah migrasi berubah: matikan aplikasi, hapus database `ee_membership` di HeidiSQL, lalu jalankan lagi. Semua isinya hilang.

## Memasang di Supabase

1. Buat proyek di region Singapore.
2. Hubungkan dan kirim migrasi beserta seed:

   ```powershell
   npx supabase login
   ```

   ```powershell
   npx supabase link --project-ref <ref-proyek>
   ```

   ```powershell
   npx supabase db push --include-seed
   ```

3. Isi `.env.local` memakai contoh `.env.example`. Kunci rahasia hanya untuk server.
4. Nyalakan login nomor HP di Authentication, Sign In / Providers, Phone, dengan akun SMS (Twilio).
5. Buat akun manajemen pertama. Kata sandinya ditampilkan sekali:

   ```powershell
   node --env-file=.env.local scripts/create-admin.mjs <email> <nama>
   ```

6. Domain: isi `NEXT_PUBLIC_ROOT_DOMAIN` dengan domainnya (tanpa `https://`) dan `NEXT_PUBLIC_SITE_URL` dengan `https://app.<domain>`. Di Vercel, tambahkan empat alamat ke proyek yang sama: domainnya sendiri, `app.`, `staff.`, dan `office.`.
7. Midtrans: isi Notification URL dengan `https://<domain>/api/payments/midtrans/notify`. Mulai dengan kunci sandbox.
8. Vercel: isi variabel yang sama dan `CRON_SECRET`. Tugas pembersihan tiap 10 menit (`vercel.json`) butuh paket Pro.

Coba ini di proyek asli sebelum dibuka, karena tidak bisa diuji di komputer:

- masuk dengan SMS;
- pesan dan bayar di sandbox Midtrans, lalu pastikan statusnya berubah sendiri;
- unggah satu foto menu;
- jalankan Security Advisor dan Performance Advisor di dashboard Supabase.

## Menghapus data member yang keluar

Jalankan di SQL Editor. Pesanan dan poin tetap ada untuk pembukuan, tetapi nama, HP, email, dan tanggal lahirnya hilang. Pesanan yang masih berjalan harus selesai dulu.

```sql
select anonymize_member((select user_id from members where code = 'EE-XXXX-XXXX'));
```
