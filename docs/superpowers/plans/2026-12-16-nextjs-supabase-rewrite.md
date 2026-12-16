# E+E Members Club: Rencana Implementasi Next.js + Supabase

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun ulang prototipe E+E Members Club (`prototype/`) sebagai aplikasi Next.js + Supabase yang siap dipakai pelanggan, dengan pembayaran Midtrans.

**Architecture:**
- Next.js 16 App Router punya dua root layout:
  - `(site)` untuk pelanggan, memakai CSS prototipe apa adanya;
  - `(staff)` untuk staff, memakai Tailwind.
- Harga dan total dihitung di server (`src/lib/*`, dites Vitest).
- Uang, poin, stamp, dan status pesanan hanya berubah lewat fungsi Postgres `security definer` yang hanya bisa dipanggil `service_role`. Fungsi itu mengecek peran aktor dan memakai kunci unik supaya tidak ada yang tercatat dua kali.
- Pembacaan data memakai sesi pengguna dengan RLS. Realtime dipakai untuk status pesanan dan papan staff.

**Tech Stack:** Next.js 16.5, React 19.3, TypeScript 5.9 (strict), Tailwind CSS 4.3 (staff saja), Supabase (`@supabase/supabase-js` 2.x, `@supabase/ssr` 0.12.x, CLI 3.x), Zod 4, Vitest 5, `qrcode`, `jsqr`, Midtrans Snap (lewat `fetch`, tanpa SDK).

**Spec:** `docs/superpowers/specs/2026-12-16-nextjs-supabase-rewrite-design.md`

## Global Constraints

**Versi dan dependency**
- Versi: `next@16.5.x`, `react@19.3.x`, `react-dom@19.3.x`, `typescript@5.9.x`, `tailwindcss@4.3.x`, `@supabase/supabase-js@2`, `@supabase/ssr@0.12`, `zod@4`, `vitest@5`, `supabase@3` (dev), `qrcode@1.5`, `jsqr@1.4`. Jangan menambah dependency runtime lain tanpa alasan yang ditulis di commit.
- Node 24.

**Uang dan waktu**
- Uang selalu integer Rupiah.
- Waktu disimpan sebagai `timestamptz`. Jam buka, slot ambil, tanggal di nomor pesanan, dan bulan ulang tahun memakai waktu Jakarta (UTC+7, tanpa DST), apa pun zona waktu server.

**Kunci dan izin**
- Kunci rahasia hanya ada di server: `SUPABASE_SECRET_KEY`, `MIDTRANS_SERVER_KEY`. Browser hanya boleh menerima `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, dan `NEXT_PUBLIC_SITE_URL`. File yang memakai kunci rahasia diawali `import 'server-only'`.
- Setiap fungsi SQL yang mengubah data harus:
  - `security definer` dengan `set search_path = ''`;
  - `revoke execute ... from public, anon, authenticated`;
  - `grant execute ... to service_role`.

  Pengecualian disebut di task masing-masing.
- Kesalahan dilempar dengan `raise exception '<kode>'`, misalnya `receipt_used` atau `forbidden`. TypeScript memetakannya lewat `errorMessage()` (Task 9).
- RLS aktif di semua tabel. Tidak ada policy insert, update, atau delete untuk `anon` dan `authenticated`.

**Tampilan pelanggan**
- Halaman pelanggan memakai struktur elemen dan nama class yang sama dengan template string di `prototype/js/app.js`. CSS-nya `prototype/css/base.css` dan `refinements.css` tanpa perubahan, kecuali path `url()`.
- Teks UI tetap seperti prototipe (bahasa Inggris), kecuali teks usang yang disebut di spec §9.
- Acuan tampilan adalah prototipe yang dijalankan di browser, bukan hasil membaca kodenya, karena banyak fungsi di `app.js` sudah ditimpa versi berikutnya.
- Semua animasi mati saat `prefers-reduced-motion: reduce`.

**Nilai awal `settings`**
- `earn_rate` 10000, `points_divisor` 300, `points_expiry_months` 6, `welcome_points` 50, `service_fee` 0.
- `tiers` `[["Bronze",0],["Silver",300],["Gold",800],["Platinum",1800]]`.
- `birthday_points` 50, `stamp_goal` 10, `stamp_max_per_receipt` 10, `receipt_max_amount` 50000000.

**Outlet**
- Id outlet: `gmp`, `tri`, `sem`, `moi`, `tng`, `feb`.
- Nilai awal per outlet: `slot_minutes` 15, `lead_minutes` 20. `open_time`/`close_time` null berarti selalu buka.

**Pesanan dan pembayaran**
- Nomor pesanan: `EE-<OUTLET huruf besar>-<MMDD>-<nnn>`, berurutan per outlet per hari (Jakarta).
- Snap Midtrans kedaluwarsa setelah 15 menit.

**Batas input**
- Jumlah per baris bag 1–20.
- Catatan maksimal 140 karakter.
- Nomor struk `^[A-Z0-9-]{1,40}$`.
- HP pengambil `^\+?\d{8,14}$` setelah spasi dan `-` dibuang.

**Git**
- Setiap commit diakhiri baris `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Nomor HP dalam format sehari-hari** (`0812-3456 7890`, `62812…`, `+62 812…`). Semuanya harus jadi akun yang sama, `+6281234567890`, bukan tiga akun berbeda. Tes: Task 6 `normalizePhone`.
2. **Server Vercel berjalan di UTC.** Pukul 05:50 WIB (22:50 UTC hari sebelumnya), outlet yang buka 08:00 harus dianggap tutup, dan slot dihitung dalam jam Jakarta. Tes: Task 6 `pickupSlots` / `isOpen`.
3. **Notifikasi Midtrans yang sama datang dua kali bersamaan.** Hasilnya harus tepat satu event `received`, tanpa poin atau status ganda. Tes: Task 5 `apply_payment concurrent`.
4. **Staff outlet `tri` mengirim aksi untuk pesanan `gmp`** dengan request buatan sendiri. Aksi harus ditolak dengan `forbidden` di database, bukan hanya disembunyikan di UI. Tes: Task 4 `save_receipt cross-outlet` dan Task 5 `set_order_status cross-outlet`.
5. **Pengguna sudah lolos OTP tapi menutup aplikasi sebelum mengisi profil.** Saat kembali ke `/checkout`, dia harus diarahkan ke `/join/profile`, bukan error. Tes: Task 7 `memberGate`.

---

## Struktur file

```
prototype/                      # situs lama, dipindah utuh (referensi + pembanding tampilan)
public/assets/                  # salinan prototype/assets
supabase/
  config.toml
  migrations/20261216000100_core.sql       # outlet, katalog, orang, settings, campaign, storage
  migrations/20261216000200_loyalty.sql    # ledger, saldo FIFO, struk, stamp, penukaran, ulang tahun
  migrations/20261216000300_orders.sql     # pesanan, pembayaran, status, pasangan produk, realtime
  migrations/20261216000400_insights.sql   # fungsi analitik
  seed/catalogue.json                      # hasil dump prototipe
  seed.sql                                 # dibuat oleh scripts/build-seed.mjs
scripts/build-seed.mjs  scripts/create-admin.mjs  scripts/notify-local.mjs
src/
  proxy.ts
  lib/  pricing.ts options.ts slots.ts phone.ts tiers.ts qr.ts import.ts errors.ts schemas.ts
        catalogue.ts order.ts midtrans.ts auth.ts bag.ts motion.ts image.ts
        supabase/{server.ts,browser.ts,admin.ts}
  styles/prototype/{base.css,refinements.css}   styles/staff.css
  content/home.ts
  components/site/… components/home/… components/menu/… components/checkout/…
  components/orders/… components/member/… components/staff/…
  app/(site)/layout.tsx  page.tsx  menu/[outlet]/…  bag/ checkout/ orders/ join/ me/ card/ privacy/
  app/(staff)/layout.tsx staff/{login,orders,stamp,catalogue,campaigns,insights,settings}/
  app/api/payments/midtrans/notify/route.ts
tests/unit/*.test.ts            # Vitest, environment node
tests/db/*.test.ts              # Vitest terhadap Supabase lokal (perlu Docker)
```

---

## Fase A: Fondasi

### Task 1: Setup project

**Prasyarat (dilakukan pengguna):** Docker Desktop terpasang dan berjalan, karena `supabase start` membutuhkannya.

**Files:**
- Move: `index.html`, `favicon.svg`, `assets/`, `css/`, `js/` → `prototype/`
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.gitignore`, `.env.example`, `supabase/config.toml`, `public/assets/` (salinan), `public/favicon.svg`, `src/app/(site)/layout.tsx` + `page.tsx` (placeholder sampai Task 10), `tests/db/global-setup.ts`

- [ ] **Step 1:** Jalankan `git init`, lalu commit semua file apa adanya dengan pesan "Prototype snapshot". Setelah itu `git mv` prototipe ke `prototype/` dan commit.
- [ ] **Step 2:** Scaffold Next.js:
  - Jalankan `npx create-next-app@16.5.2 scaffold-tmp --ts --app --src-dir --tailwind --eslint --import-alias "@/*" --use-npm --yes`.
  - Pindahkan hasilnya ke root, lalu hapus `scaffold-tmp`.
  - Ganti `src/app/layout.tsx` dan `page.tsx` dengan `src/app/(site)/layout.tsx` dan `page.tsx` yang berisi placeholder `<main>E+E</main>`.
  - Pin versi sesuai Global Constraints. Gunakan `typescript@5.9`.
- [ ] **Step 3:** Pasang dependency: `npm i @supabase/supabase-js @supabase/ssr zod qrcode jsqr server-only` dan `npm i -D vitest supabase @types/qrcode`. Salin `prototype/assets` ke `public/assets` dan `prototype/favicon.svg` ke `public/`.
- [ ] **Step 4:** Buat `vitest.config.ts` dengan `test.projects`:
  - `unit`: `include: ['tests/unit/**/*.test.ts']`, environment `node`, alias `@` → `src`.
  - `db`: `include: ['tests/db/**/*.test.ts']`, `fileParallelism: false`, `globalSetup: 'tests/db/global-setup.ts'`. Global setup menjalankan `npx supabase db reset` sekali.

  Script npm: `"test": "vitest run --project unit"`, `"test:db": "vitest run --project db"`, `"typecheck": "tsc --noEmit"`.
- [ ] **Step 5:** Jalankan `npx supabase init`. Di `supabase/config.toml` atur:
  - `[auth] site_url = "http://localhost:3000"`;
  - `[auth.sms] enable_signup = true`;
  - `[auth.sms.test_otp] 6281200000001 = "123456"`.
- [ ] **Step 6:** Isi `.env.example` dengan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`. Pastikan `.gitignore` mencakup `.env*.local`.
- [ ] **Step 7:** Verifikasi:
  - `npm run build` → sukses.
  - `npx supabase start` → menampilkan API URL.
  - `npx supabase status -o env` → isinya disalin ke `.env.local` dan `.env.test.local`.
- [ ] **Step 8:** Commit dengan pesan "Scaffold Next.js 16 + Supabase + Vitest".

### Task 2: Data katalog awal dari prototipe

**Files:**
- Create: `supabase/seed/catalogue.json`, `scripts/build-seed.mjs`, `supabase/seed.sql` (hasil generate), `tests/unit/seed.test.ts`

**Interfaces:**
- Produces: bentuk `catalogue.json`:

  ```json
  { "outlets": [{"id":"gmp","name":"E+E GMP","short":"Gajah Mada Plaza","city":"Jakarta","sort":1}],
    "categories": [{"name":"Coffee","sort":1,"hidden":false}],
    "products": [{"id":2001,"name":"Espresso","category":"Coffee","kind":"drink","price":20000,
                  "image":"/assets/img/6a0fb66be0d7.webp","description":"…",
                  "drink":null,"options":[],"pair":null}] }
  ```

  - `kind` bernilai `drink` | `food` | `display`.
  - `drink` bernilai `{temps:"both"|"hot"|"iced", sugar:boolean, ice:boolean, milk:boolean}` atau `null`.
- Produces: `buildSeedSql(catalogue): string`, diekspor dari `scripts/build-seed.mjs`. Bila dijalankan sebagai CLI, file itu menulis `supabase/seed.sql`.

- [ ] **Step 1: Tulis tes yang gagal** `tests/unit/seed.test.ts`:

```ts
import cat from '../../supabase/seed/catalogue.json'
import { buildSeedSql } from '../../scripts/build-seed.mjs'
const by = (n: string) => cat.products.find(p => p.name === n)!
test('catalogue matches the running prototype', () => {
  expect(cat.outlets.map(o => o.id)).toEqual(['gmp','tri','sem','moi','tng','feb'])
  expect(cat.categories.filter(c => !c.hidden).map(c => c.name))
    .toEqual(['Coffee','Signature Drinks','Matcha Series','Tea','Sparkling','Non Coffee','Snack'])
  expect(cat.products.filter(p => p.kind !== 'display')).toHaveLength(40)
  expect(by('Espresso')).toMatchObject({ price: 20000, drink: null })
  expect(by('Latte')).toMatchObject({ price: 42000, kind: 'drink' })
  expect(by('Oat Milk (Additional)').price).toBe(9000)
  expect(by('Fish & Chip')).toMatchObject({ price: 65000, kind: 'food' })
  expect(cat.products.filter(p => p.kind === 'display').map(p => p.id).sort((a,b)=>a-b)).toEqual([54,55,56,57,58,59,60])
  expect(cat.products.every(p => p.image === null || p.image.startsWith('/assets/'))).toBe(true)
})
test('seed prices every orderable product at every outlet', () => {
  const sql = buildSeedSql(cat)
  expect(sql.match(/\('(gmp|tri|sem|moi|tng|feb)', \d+, \d+, true, null\)/g)).toHaveLength(6 * 40)
})
```

- [ ] **Step 2:** Jalankan `npx vitest run tests/unit/seed.test.ts`. Expected: FAIL, karena file belum ada.
- [ ] **Step 3:** Dump data dari prototipe yang sedang berjalan:
  - Jalankan `npx --yes serve@14 prototype -l 5500`, lalu buka `http://localhost:5500` di browser pane.
  - Evaluasi sebuah ekspresi yang menyusun JSON di atas dari state akhir prototipe:
    - `OUTLETS` (sudah termasuk v84) dan `S.cats`;
    - `allP('gmp')` dan `CI('gmp',id)` untuk nama, kategori, harga, dan item yang diarsipkan (dibuang);
    - `dsc()` (L1366) untuk deskripsi;
    - `czGroups()` (L1408) untuk profil minuman;
    - `p.img` untuk gambar: URI `data:` jadi `null`, path relatif diberi awalan `/`;
    - dessert dan pastry `D.P` id 54–60 sebagai `kind: "display"`, dengan kategori `Desserts` atau `Pastries` (`hidden: true`).
  - Simpan hasilnya ke `supabase/seed/catalogue.json`.
- [ ] **Step 4:** Implementasi `buildSeedSql`:
  - insert untuk `outlets`, `categories`, dan `products`;
  - `outlet_products (outlet_id, product_id, price, available, ingredient_cost)` = `(id, product, harga GMP, true, null)` untuk setiap outlet × setiap produk yang bisa dipesan.

  Jalankan `node scripts/build-seed.mjs`.
- [ ] **Step 5:** Jalankan `npx vitest run tests/unit/seed.test.ts`. Expected: PASS.
- [ ] **Step 6:** Commit dengan pesan "Seed catalogue from prototype".

---

## Fase B: Database

### Task 3: Skema inti dan RLS

**Files:**
- Create: `supabase/migrations/20261216000100_core.sql`, `tests/db/helpers.ts`, `tests/db/core.test.ts`

**Interfaces:**
- Produces, tabel sesuai spec §8 (bagian "Organisasi dan orang" dan "Katalog"):
  - `outlets`, `members`, `staff`, `staff_outlets`;
  - `categories`, `products`, `outlet_products`, `price_history`;
  - `settings`: satu baris, `id boolean primary key default true check (id)`, nilai awal dari Global Constraints;
  - `campaigns`.

  Catatan kolom:
  - `members.user_id` adalah PK tanpa foreign key ke `auth.users`, supaya baris tetap ada setelah anonimisasi.
  - `members.phone` boleh null dan unik.
  - `members` punya kolom `consented_at timestamptz not null`.
- Produces, fungsi helper (`stable`, `security definer`, bisa dipakai `authenticated`):
  - `public.is_staff(uid uuid) returns boolean`
  - `public.is_admin(uid uuid) returns boolean`
  - `public.staff_has_outlet(uid uuid, outlet text) returns boolean`: admin → true; staff harus `active`.
- Produces, fungsi: `public.update_outlet_product(p_actor uuid, p_outlet text, p_product int, p_price int, p_available boolean, p_cost int) returns public.outlet_products`.
  - Staff outlet itu boleh mengubah `available`.
  - Mengubah `price` atau `cost` mewajibkan admin; selain admin → `forbidden`.
  - Perubahan harga menulis `price_history`.
- Produces: bucket Storage `products` (publik untuk dibaca).
- Produces: `tests/db/helpers.ts`:

```ts
export const admin: SupabaseClient          // SUPABASE_SECRET_KEY
export const anon: SupabaseClient           // publishable key
export async function newMember(o?: { birthday?: string }): Promise<{ id: string; phone: string; code: string; client: SupabaseClient }>
export async function newStaff(role: 'admin' | 'staff', outlets?: string[]): Promise<{ id: string; client: SupabaseClient }>
```

`newMember` membuat user lewat `admin.auth.admin.createUser({ phone, password, phone_confirm: true })`, insert `members` langsung, lalu login dengan password. Setiap tes memakai data unik dan tidak me-reset database per tes.

- [ ] **Step 1: Tes yang gagal** `tests/db/core.test.ts`:

```ts
test('anon reads catalogue but cannot write it', async () => {
  expect((await anon.from('outlets').select('id')).data).toHaveLength(6)
  expect((await anon.from('outlet_products').select('*').eq('outlet_id','gmp')).data).toHaveLength(40)
  expect((await anon.from('products').insert({ name: 'x' })).error).not.toBeNull()
})
test('member sees only own member row; staff sees all', async () => {
  const a = await newMember(), b = await newMember(), s = await newStaff('staff', ['gmp'])
  expect((await a.client.from('members').select('user_id').eq('user_id', b.id)).data).toEqual([])
  expect((await s.client.from('members').select('user_id').eq('user_id', b.id)).data).toHaveLength(1)
})
test('settings defaults', async () => {
  const { data } = await admin.from('settings').select('*').single()
  expect(data).toMatchObject({ earn_rate: 10000, points_divisor: 300, points_expiry_months: 6, welcome_points: 50, service_fee: 0, birthday_points: 50, stamp_goal: 10, stamp_max_per_receipt: 10, receipt_max_amount: 50000000 })
})
test('update_outlet_product: staff toggles availability, only admin changes price', async () => {
  const s = await newStaff('staff', ['gmp']), ad = await newStaff('admin')
  const espresso = 2001
  expect((await admin.rpc('update_outlet_product', { p_actor: s.id, p_outlet: 'gmp', p_product: espresso, p_price: 20000, p_available: false, p_cost: null })).error).toBeNull()
  expect((await admin.rpc('update_outlet_product', { p_actor: s.id, p_outlet: 'gmp', p_product: espresso, p_price: 21000, p_available: true, p_cost: null })).error?.message).toBe('forbidden')
  await admin.rpc('update_outlet_product', { p_actor: ad.id, p_outlet: 'gmp', p_product: espresso, p_price: 21000, p_available: true, p_cost: null })
  const h = await admin.from('price_history').select('old_price,new_price').eq('product_id', espresso).eq('outlet_id','gmp')
  expect(h.data).toContainEqual({ old_price: 20000, new_price: 21000 })
})
test('staff of tri cannot touch gmp', async () => {
  const s = await newStaff('staff', ['tri'])
  expect((await admin.rpc('update_outlet_product', { p_actor: s.id, p_outlet: 'gmp', p_product: 2001, p_price: 21000, p_available: true, p_cost: null })).error?.message).toBe('forbidden')
})
```

- [ ] **Step 2:** Jalankan `npm run test:db`. Expected: FAIL (relasi tidak ada).
- [ ] **Step 3:** Tulis migrasi. Policy `select` untuk katalog, `settings`, `campaigns`, dan `outlets` ke `anon, authenticated using (true)`. Policy `members`: `user_id = auth.uid() or public.is_staff(auth.uid())`. Policy `staff`/`staff_outlets`: baris milik sendiri.
- [ ] **Step 4:** Jalankan `npm run test:db`. Expected: PASS.
- [ ] **Step 5:** Commit dengan pesan "Core schema, RLS and catalogue updates".

### Task 4: Loyalitas: ledger, saldo FIFO, struk, stamp, penukaran

**Files:**
- Create: `supabase/migrations/20261216000200_loyalty.sql`, `tests/db/loyalty.test.ts`

**Interfaces:**
- Consumes: helper dari Task 3.
- Produces, tabel (spec §8 "Loyalitas"): `points_ledger` (`source_key` unik), `receipts` (PK `outlet_id, receipt_no`; `order_id uuid` tanpa FK sampai Task 5), `stamp_events` (unik `member_id, redeem_no`), `counter_redemptions`, `reward_claims` (unik `member_id, kind, period`).
- Produces, fungsi:

```sql
member_balance(p_member uuid, p_at timestamptz default now())
  returns table(balance int, lifetime int, next_expiry_at timestamptz, next_expiry_points int, stamps int)
  -- grant ke authenticated; tolak kecuali p_member = auth.uid() atau is_staff(auth.uid()) atau role service_role
ensure_member(p_user uuid, p_phone text, p_name text, p_email text, p_birthday date) returns public.members
save_receipt(p_actor uuid, p_member uuid, p_outlet text, p_receipt_no text, p_amount int, p_drinks int) returns public.receipts
redeem_free_drink(p_actor uuid, p_member uuid, p_outlet text) returns public.stamp_events
request_counter_redemption(p_member uuid, p_outlet text, p_product int) returns public.counter_redemptions
confirm_counter_redemption(p_actor uuid, p_request uuid) returns public.counter_redemptions
claim_birthday(p_member uuid, p_at timestamptz default now()) returns public.points_ledger
adjust_points(p_actor uuid, p_member uuid, p_points int, p_note text) returns public.points_ledger   -- admin saja
anonymize_member(p_member uuid) returns void   -- kosongkan nama/email/HP/tgl lahir, hapus dari auth.users
```

Kode error: `forbidden`, `receipt_used`, `invalid_receipt`, `invalid_amount`, `invalid_drinks`, `nothing_to_save`, `not_enough_stamps`, `insufficient_points`, `not_redeemable`, `already_confirmed`, `not_birthday_month`, `already_claimed`.

**Algoritma `member_balance`** (tidak bisa disimpulkan dari signature saja):

```
lots = []                                         -- (sisa, kedaluwarsa), urut waktu didapat
for e in ledger milik member dengan created_at <= p_at, urut created_at, id:
  if e.points > 0: lots.append(e.points, e.created_at + points_expiry_months bulan)
  else: need = -e.points
        for lot in lots where lot.kedaluwarsa > e.created_at and lot.sisa > 0 (paling lama dulu):
          ambil = min(lot.sisa, need); lot.sisa -= ambil; need -= ambil
balance            = jumlah sisa lot dengan kedaluwarsa > p_at
next_expiry_at     = kedaluwarsa paling awal di antara lot dengan sisa > 0 dan kedaluwarsa > p_at
next_expiry_points = jumlah sisa lot yang kedaluwarsanya dalam 1 hari dari next_expiry_at
lifetime           = jumlah points > 0 dengan kind in (welcome, order_earn, receipt_earn, birthday, adjust)
stamps             = jumlah qty stamp_events kind 'stamp' − stamp_goal × jumlah kind 'redeem'
```

`redeem_release` menjadi lot baru dengan masa berlaku baru. Beri komentar `-- shortcut: release starts a new 6-month lot, exact restoration only if members complain`.

- [ ] **Step 1: Tes yang gagal** `tests/db/loyalty.test.ts` (ledger di masa lalu ditulis lewat `admin` dengan `created_at` eksplisit):

```ts
test('ensure_member creates code and welcome points once', async () => {
  // user dibuat dengan admin.auth.admin.createUser, ensure_member dipanggil dua kali
  expect(m.code).toMatch(/^EE-[A-Z0-9]{4}-[A-Z0-9]{4}$/)
  expect(bal.balance).toBe(50)                      // tetap 50 setelah panggilan kedua
})
test('FIFO expiry', async () => {
  // +100 @2026-01-10, +50 @2026-05-01, -120 @2026-06-01
  expect(await balanceAt(m, '2026-07-05')).toMatchObject({ balance: 30, next_expiry_at: '2026-11-01…', next_expiry_points: 30, lifetime: 150 })
  // member lain: +100 @2026-01-10 saja
  expect(await balanceAt(m2, '2026-07-11')).toMatchObject({ balance: 0, lifetime: 100 })
})
test('save_receipt', async () => {
  // gmp staff, amount 45000, drinks 2 → points 4, stamps 2
  // nomor struk sama lagi (member mana pun) → 'receipt_used'
  // staff tri di outlet gmp → 'forbidden'
  // 'ab 1' → 'invalid_receipt'; drinks 11 → 'invalid_drinks'; amount 50000001 → 'invalid_amount'
  // amount 9000, drinks 0 → 'nothing_to_save'
})
test('redeem_free_drink', async () => { /* 9 stamp → 'not_enough_stamps'; 12 stamp → ok, sisa stamps 2 */ })
test('counter redemption', async () => {
  // ingredient_cost Latte@gmp 13500 → points 45; saldo 40 → 'insufficient_points'
  // saldo 50 → request, confirm → saldo 5; confirm lagi → 'already_confirmed'
  // ingredient_cost null → 'not_redeemable'
})
test('claim_birthday', async () => {
  // birthday 1990-12-03, p_at 2026-12-16 → +50; kedua kali → 'already_claimed'
  // birthday 1990-03-03 → 'not_birthday_month'
})
```

- [ ] **Step 2:** Jalankan `npm run test:db`. Expected: FAIL.
- [ ] **Step 3:** Tulis migrasi dan fungsinya. Aturan:
  - Kode member memakai alfabet tanpa karakter yang mirip (`0O1I`).
  - `ensure_member` mengisi `consented_at = now()` saat membuat baris baru. Fungsi ini hanya dipanggil setelah persetujuan dicentang (Task 7).
  - `source_key`:
    - welcome: `welcome:<member>`
    - struk: `receipt:<outlet>:<no>`
    - penukaran di kasir: `counter:<id>`
    - ulang tahun: `birthday:<member>:<tahun>`
  - Fungsi yang mengubah saldo mengunci baris member dengan `select … for update`.
  - Bulan ulang tahun dihitung di zona `Asia/Jakarta`.
- [ ] **Step 4:** Jalankan `npm run test:db`. Expected: PASS.
- [ ] **Step 5:** Commit dengan pesan "Loyalty ledger, stamps and redemptions".

### Task 5: Pesanan dan pembayaran

**Files:**
- Create: `supabase/migrations/20261216000300_orders.sql`, `tests/db/orders.test.ts`

**Interfaces:**
- Consumes: Task 3 dan Task 4.
- Produces, tabel: `orders` (spec §8, ditambah `idempotency_key text`, unik `(member_id, idempotency_key)`, dan `tier_at_completion text`), `order_items`, `order_events`, `payments` (ditambah `redirect_url text`), `order_counters(outlet_id, day date, n int, primary key(outlet_id, day))`. Tambahkan FK `receipts.order_id`.
- Produces, payload `create_order` (dirakit dan divalidasi di TypeScript, Task 9):

```ts
type CreateOrderPayload = {
  member_id: string; outlet_id: string; idempotency_key: string
  pickup_name: string; pickup_phone: string; pickup_at: string | null   // ISO +07:00
  payment_method: 'gateway' | 'counter'
  subtotal: number; member_discount: number; fee: number; total: number; points_used: number
  items: { product_id: number; name: string; qty: number; unit_price: number
           options: { group: string; choice: string; price: number }[]; note: string
           is_free: boolean; points_cost: number }[]
}
```

- Produces, fungsi:

```sql
create_order(p jsonb) returns public.orders
set_order_status(p_actor uuid, p_order uuid, p_to text, p_receipt_no text default null) returns public.orders
apply_payment(p_payment uuid, p_status text, p_amount int, p_transaction_id text, p_payment_type text, p_raw jsonb) returns public.orders
product_pairs(p_outlet text, p_product int) returns setof int   -- grant anon, authenticated
```

**Aturan `create_order`:**
- Kunci baris member. Jika `member_balance.balance < points_used` → `insufficient_points`.
- `idempotency_key` yang sudah ada → kembalikan pesanan lama.
- `ref` diambil dari `order_counters` dengan upsert `n = n + 1`.
- Status awal:
  - `total = 0` → `received` + `paid`, tanpa baris `payments`;
  - `counter` → `received` + `pending`;
  - `gateway` → `awaiting_payment` + `pending` + baris `payments(amount = total)`.
- `redeem_hold` sebesar −`points_used` dengan `source_key` `order:<id>:hold`.
- Event pertama dicatat dengan `by = member_id`.

**Transisi `set_order_status`:**

| Aktor | Dari → ke |
|---|---|
| staff outlet / admin | `received`→`confirmed`, `cancelled`; `confirmed`→`preparing`, `cancelled`; `preparing`→`ready`, `cancelled`; `ready`→`completed`, `cancelled`; `completed`→`refunded`; `cancelled`→`refunded` jika `payment_status = 'paid'` |
| member pemilik | →`cancelled` dari `awaiting_payment`, atau dari `received` jika `counter` + `pending` |

Selain itu → `invalid_transition`. Aktor tanpa hak → `forbidden`.

**Efek tiap status** (semua tulisan ledger memakai `on conflict (source_key) do nothing`):
- `completed`:
  - pembayaran `counter` + `pending` → `paid`;
  - `tier_at_completion` diambil dari tier sebelum poin dikreditkan;
  - `points_earned = floor((total − fee) / earn_rate)`, dicatat sebagai `order_earn`, `order:<id>:earn`;
  - jika `p_receipt_no` diisi → insert `receipts(…, amount = total, drinks = 0, points = 0, order_id)`; bila nomor itu sudah ada → `receipt_used`.
- `cancelled`: `redeem_release` `order:<id>:release`.
- `refunded`:
  - `payment_status = 'refunded'`;
  - release hold (jika belum);
  - `earn_reverse` sebesar −`points_earned`, `order:<id>:reverse`.

**Aturan `apply_payment`:**
- Kunci baris `payments`.
- `p_amount ≠ amount` → `amount_mismatch`.
- Status sama dengan yang sudah tersimpan → kembalikan pesanan tanpa perubahan.
- `paid` saat pesanan `awaiting_payment` → `received` + `paid`, event `by = 'midtrans'`.
- `failed` / `expired` saat pesanan `awaiting_payment` → `cancelled` + release hold.
- `paid` saat pesanan sudah `cancelled` → hanya `payment_status = 'paid'`, sehingga pesanan tampil "perlu refund".

**Aturan `product_pairs`:** pasangan manual (`products.pair_product_id`) didahulukan, lalu produk yang paling sering muncul bersama di pesanan `completed` outlet itu. Hanya produk yang tersedia, maksimal 3.

**Realtime:** `alter publication supabase_realtime add table public.orders, public.order_events, public.points_ledger, public.stamp_events;`

**RLS:** `orders`/`order_items`/`order_events` bisa dibaca pemilik (`member_id = auth.uid()`) atau `staff_has_outlet`. `payments` hanya bisa dibaca staff.

- [ ] **Step 1: Tes yang gagal** `tests/db/orders.test.ts`:

```ts
test('gateway order: ref sequence, payment row, idempotency', async () => {
  // dua pesanan gmp total 87000 → ref /^EE-GMP-\d{4}-001$/ lalu …-002; payments.amount 87000
  // create_order dengan idempotency_key sama → id sama
})
test('points hold, insufficient, release on cancel', async () => {
  // saldo 40, points_used 45 → 'insufficient_points'
  // saldo 50, points_used 45 → saldo 5; member membatalkan → saldo 50
})
test('zero total is received and paid without payment row', ...)
test('apply_payment paid twice concurrently → one received event', async () => {
  await Promise.all([pay(o, 'paid', 87000), pay(o, 'paid', 87000)])
  expect(events.filter(e => e.status === 'received')).toHaveLength(1)
})
test('apply_payment amount mismatch', ...)      // 86000 → 'amount_mismatch'
test('apply_payment expired cancels and releases hold', ...)
test('counter order completed earns floor((total-fee)/10000)', ...)   // total 87000 → +8 poin, payment_status 'paid'
test('completed with till receipt blocks reuse at stamp desk', ...)    // 'A-1' lalu save_receipt gmp 'A-1' → 'receipt_used'
test('refund reverses earned points', ...)       // saldo kembali seperti sebelum completed
test('member may cancel only unpaid orders', ...) // received gateway yang sudah paid → 'forbidden'
test('set_order_status cross-outlet', ...)        // staff tri pada pesanan gmp → 'forbidden'
test('RLS: member B cannot read member A orders', ...)
```

- [ ] **Step 2:** Jalankan `npm run test:db`. Expected: FAIL.
- [ ] **Step 3:** Tulis migrasinya.
- [ ] **Step 4:** Jalankan `npm run test:db`. Expected: PASS.
- [ ] **Step 5:** Commit dengan pesan "Orders, payments and status transitions".

---

## Fase C: Logika server

### Task 6: Library murni (harga, opsi, slot, nomor HP, tier, QR)

**Files:**
- Create: `src/lib/{pricing,options,slots,phone,tiers,qr}.ts`, `tests/unit/{pricing,options,slots,phone,tiers,qr}.test.ts`

**Interfaces (Produces):**

```ts
// options.ts
export type OptionGroup = { name: string; required: boolean; default?: string; choices: { name: string; price: number }[] }
export type Choice = { group: string; choice: string; price: number }
export type DrinkProfile = { temps: 'both' | 'hot' | 'iced'; sugar: boolean; ice: boolean; milk: boolean }
export function parseOptionsText(text: string): OptionGroup[]
export function drinkGroups(p: DrinkProfile, oatPrice: number): OptionGroup[]
export function validateChoices(groups: OptionGroup[], picked: Choice[]): string | null
// pricing.ts
export type CatalogueItem = { id: number; name: string; price: number; available: boolean; archived: boolean
  orderable: boolean; ingredientCost: number | null; memberDiscount: number }
export type BagLine = { key: string; productId: number; qty: number; options: Choice[]; note: string; free: boolean; seenUnitPrice: number }
export type Notice = { kind: 'removed' | 'sold_out' | 'price_changed' | 'not_redeemable'; productId: number; name: string; from?: number; to?: number }
export type PricedLine = BagLine & { name: string; unitPrice: number; pointsCost: number }
export function unitPrice(item: CatalogueItem, options: Choice[], free: boolean, isMember: boolean): number
export function pointsPrice(ingredientCost: number | null, divisor: number): number | null
export function pointsEarned(total: number, fee: number, earnRate: number): number
export function priceBag(lines: BagLine[], items: Map<number, CatalogueItem>, s: { fee: number; divisor: number; isMember: boolean }):
  { lines: PricedLine[]; subtotal: number; memberDiscount: number; fee: number; total: number; pointsUsed: number; notices: Notice[] }
// slots.ts
export type Hours = { openTime: string | null; closeTime: string | null; slotMinutes: number; leadMinutes: number }
export function isOpen(now: Date, h: Hours): boolean
export function pickupSlots(now: Date, h: Hours): { asap: boolean; slots: string[] }   // ISO '…+07:00', maks 12
// phone.ts
export function normalizePhone(input: string): string | null      // E.164, default +62
export function isPickupPhone(input: string): boolean
// tiers.ts
export function tierFor(lifetime: number, tiers: [string, number][]): { name: string; next: { name: string; at: number } | null }
// qr.ts
export function memberQr(code: string): string                    // 'EECARD1:<code>'
export function redemptionQr(code: string, requestId: string): string   // 'EECARD1:<code>|R|<requestId>'
export function parseQr(text: string): { code: string; requestId?: string } | null
```

**Aturan:**
- `priceBag`:
  - item tidak ada atau diarsipkan → `removed` dan baris dibuang;
  - `available = false` → `sold_out`, baris tetap ada;
  - `seenUnitPrice ≠ unitPrice` → `price_changed`;
  - baris gratis tanpa harga poin → `not_redeemable` dan baris dibuang;
  - `fee` hanya dikenakan jika ada baris;
  - `subtotal` = Σ `unitPrice(item, opsi, free, false)` × qty, yaitu harga sebelum diskon member;
  - `memberDiscount` = Σ diskon × qty untuk baris yang tidak gratis, bila `isMember`;
  - `total = subtotal − memberDiscount + fee`;
  - `PricedLine.unitPrice` adalah harga yang benar-benar dibayar, setelah diskon.
- `pickupSlots`:
  - slot pertama = pembulatan ke atas (`now + lead`) ke kelipatan `slot` menit, dalam jam Jakarta;
  - slot harus berada di antara `open` dan `close − slot`;
  - jika outlet tutup → `{ asap: false, slots: [] }`.

- [ ] **Step 1: Tes yang gagal** (nilai pasti):

```ts
// pricing
expect(pointsEarned(87000, 0, 10000)).toBe(8); expect(pointsEarned(52000, 2000, 10000)).toBe(5); expect(pointsEarned(9999, 0, 10000)).toBe(0)
expect(pointsPrice(13500, 300)).toBe(45); expect(pointsPrice(100, 300)).toBe(1); expect(pointsPrice(null, 300)).toBeNull(); expect(pointsPrice(0, 300)).toBeNull()
const latte = { id: 2003, name: 'Latte', price: 42000, available: true, archived: false, orderable: true, ingredientCost: 13500, memberDiscount: 5000 }
const oat = [{ group: 'Milk', choice: 'Oat Milk', price: 9000 }]
expect(unitPrice(latte, oat, false, true)).toBe(46000); expect(unitPrice(latte, oat, false, false)).toBe(51000); expect(unitPrice(latte, oat, true, true)).toBe(9000)
// priceBag: seenUnitPrice 40000 → notice {kind:'price_changed', from:40000, to:42000}; archived → 'removed'; available false → 'sold_out'
// options
expect(parseOptionsText('Milk*: Regular, Oat +8000\nExtra: Shot +5000')).toEqual([
  { name: 'Milk', required: true, choices: [{ name: 'Regular', price: 0 }, { name: 'Oat', price: 8000 }] },
  { name: 'Extra', required: false, choices: [{ name: 'Shot', price: 5000 }] }])
expect(drinkGroups({ temps: 'both', sugar: true, ice: true, milk: true }, 9000).map(g => g.name)).toEqual(['Temperature','Sweetness','Ice','Milk'])
// Temperature: Hot/Iced, default 'Iced'; Sweetness: Regular Sugar/Less Sugar; Ice: Regular Ice/Less Ice/No Ice; Milk: Regular Milk/Oat Milk(+9000)
expect(validateChoices(groups, [{ group: 'Temperature', choice: 'Hot', price: 0 }, { group: 'Ice', choice: 'Less Ice', price: 0 }])).toBe('Ice is not available for hot drinks')
// slots (Review Focus #2)
const h = { openTime: '08:00', closeTime: '22:00', slotMinutes: 15, leadMinutes: 20 }
const r = pickupSlots(new Date('2026-12-16T03:00:00Z'), h)        // 10:00 WIB
expect(r.slots[0]).toBe('2026-12-16T10:30:00+07:00'); expect(r.slots).toHaveLength(12); expect(r.slots[11]).toBe('2026-12-16T13:15:00+07:00')
expect(pickupSlots(new Date('2026-12-16T14:50:00Z'), h)).toEqual({ asap: true, slots: [] })   // 21:50 WIB
expect(isOpen(new Date('2026-12-15T22:50:00Z'), h)).toBe(false)                                // 05:50 WIB
expect(pickupSlots(new Date('2026-12-15T22:50:00Z'), h)).toEqual({ asap: false, slots: [] })
expect(pickupSlots(new Date('2026-12-16T03:00:00Z'), { ...h, openTime: null, closeTime: null }).slots).toHaveLength(12)
// phone (Review Focus #1)
for (const s of ['0812-3456 7890', '6281234567890', '+62 812 3456 7890']) expect(normalizePhone(s)).toBe('+6281234567890')
expect(normalizePhone('812345')).toBeNull(); expect(normalizePhone('+1 415 555 0100')).toBe('+14155550100')
expect(isPickupPhone('0812 3456 7890')).toBe(true); expect(isPickupPhone('12ab')).toBe(false)
// tiers
const T: [string, number][] = [['Bronze',0],['Silver',300],['Gold',800],['Platinum',1800]]
expect(tierFor(299, T)).toEqual({ name: 'Bronze', next: { name: 'Silver', at: 300 } }); expect(tierFor(1800, T)).toEqual({ name: 'Platinum', next: null })
// qr
expect(parseQr(redemptionQr('EE-AB12-CD34', 'r1'))).toEqual({ code: 'EE-AB12-CD34', requestId: 'r1' }); expect(parseQr('hello')).toBeNull()
```

- [ ] **Step 2:** Jalankan `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implementasikan keenam file. `slots.ts` menghitung jam Jakarta dengan offset tetap `+07:00`, tidak memakai zona waktu proses.
- [ ] **Step 4:** Jalankan `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit dengan pesan "Pricing, options, slots, phone, tiers and QR helpers".

### Task 7: Client Supabase, login member dan staff

**Files:**
- Create:
  - `src/lib/supabase/{server,browser,admin}.ts`, `src/proxy.ts`, `src/lib/auth.ts`, `tests/unit/auth.test.ts`
  - `src/app/(site)/join/{page.tsx,actions.ts}`, `src/app/(site)/join/profile/page.tsx`
  - `src/app/(staff)/layout.tsx` (minimal; dilengkapi di Task 16), `src/app/(staff)/staff/login/{page.tsx,actions.ts}`
  - `scripts/create-admin.mjs`

**Interfaces:**
- Consumes: `normalizePhone` (Task 6), `ensure_member` (Task 4).
- Produces:

```ts
export async function supabaseServer(): Promise<SupabaseClient>            // @supabase/ssr, cookies() getAll/setAll
export function supabaseBrowser(): SupabaseClient
export const supabaseAdmin: SupabaseClient                                 // 'server-only', secret key
export type Member = { userId: string; code: string; name: string; email: string | null; phone: string; birthday: string | null }
export type Staff = { userId: string; name: string; role: 'admin' | 'staff'; outlets: string[] }
export type Gate = { kind: 'anon' } | { kind: 'needs_profile'; userId: string; phone: string } | { kind: 'member'; member: Member }
export function memberGate(user: { id: string; phone?: string } | null, member: Member | null): Gate
export async function getMember(): Promise<Gate>
export async function requireMember(next: string): Promise<Member>          // redirect('/join?next=…') atau ('/join/profile?next=…')
export async function requireStaff(o?: { admin?: boolean; outlet?: string }): Promise<Staff>   // redirect('/staff/login'); notFound() jika tidak berhak
export function canUseOutlet(s: Staff, outlet: string): boolean
```

- [ ] **Step 1: Tes yang gagal** `tests/unit/auth.test.ts`:

```ts
expect(memberGate(null, null)).toEqual({ kind: 'anon' })
expect(memberGate({ id: 'u1', phone: '6281200000001' }, null)).toEqual({ kind: 'needs_profile', userId: 'u1', phone: '+6281200000001' })  // Review Focus #5
expect(canUseOutlet({ userId: 'a', name: 'A', role: 'admin', outlets: [] }, 'feb')).toBe(true)
expect(canUseOutlet({ userId: 's', name: 'S', role: 'staff', outlets: ['gmp'] }, 'tri')).toBe(false)
```

- [ ] **Step 2:** Jalankan `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implementasi:
  - **`proxy.ts`:** memperbarui sesi Supabase lewat cookie (pola resmi `@supabase/ssr` untuk Next 16). Request ke `/staff/*` tanpa sesi diarahkan ke `/staff/login`, kecuali halaman login itu sendiri. Peran tetap dicek lagi di halaman dengan `requireStaff`.
  - **`/join`:**
    - Formulir nomor HP memanggil `signInWithOtp({ phone })`.
    - Formulir kode 6 digit memanggil `verifyOtp({ type: 'sms' })`, lalu `getMember()` menentukan arah: `needs_profile` → `/join/profile`, selain itu → `next`.
  - **`/join/profile`:**
    - Isian: nama (≥2 karakter), email (opsional, `^\S+@\S+\.\S+$`), tanggal lahir (opsional), dan centang persetujuan yang wajib, dengan tautan ke `/privacy`.
    - Disimpan lewat server action Zod → `supabaseAdmin.rpc('ensure_member')` → `consented_at = now()`.
  - **`/staff/login`:** `signInWithPassword` → `requireStaff` → `/staff/orders`.
  - **`scripts/create-admin.mjs <email> <name>`:** membuat user (`email_confirm: true`) dengan password acak 16 karakter yang dicetak sekali, lalu baris `staff` dengan role `admin`.
- [ ] **Step 4:** Jalankan `npm test`. Expected: PASS. Uji manual dengan `npm run dev`: HP `6281200000001` dan kode `123456` → `/join/profile` → setelah disimpan, saldo 50. Login admin dari `create-admin` → `/staff/orders`.
- [ ] **Step 5:** Commit dengan pesan "Supabase clients, member OTP and staff login".

### Task 8: Library Midtrans dan webhook

**Files:**
- Create: `src/lib/midtrans.ts`, `src/app/api/payments/midtrans/notify/route.ts`, `scripts/notify-local.mjs`, `tests/unit/midtrans.test.ts`

**Interfaces:**
- Consumes: `apply_payment` (Task 5), `supabaseAdmin` (Task 7).
- Produces:

```ts
export type PayStatus = 'paid' | 'pending' | 'failed' | 'expired' | 'refunded'
export async function snapCreate(i: { paymentId: string; amount: number; name: string; phone: string; finishUrl: string }): Promise<{ token: string; redirectUrl: string }>
export function verifySignature(n: { order_id: string; status_code: string; gross_amount: string; signature_key: string }, serverKey: string): boolean
export async function getStatus(paymentId: string): Promise<{ transaction_status: string; fraud_status?: string; gross_amount: string; transaction_id: string; payment_type: string }>
export function mapStatus(s: { transaction_status: string; fraud_status?: string }): PayStatus
```

**Detail:**
- URL: sandbox `https://app.sandbox.midtrans.com/snap/v1/transactions` dan `https://api.sandbox.midtrans.com/v2/{id}/status`. Production memakai `app.midtrans.com` / `api.midtrans.com`, dipilih bila `MIDTRANS_IS_PRODUCTION === 'true'`.
- Header `Authorization: Basic base64(serverKey + ':')`.
- Body Snap: `{ transaction_details: { order_id, gross_amount }, customer_details: { first_name, phone }, expiry: { unit: 'minute', duration: 15 }, callbacks: { finish } }`, tanpa `item_details`.
- `mapStatus`:
  - `settlement` atau `capture` + `accept` → `paid`
  - `pending` → `pending`
  - `deny` / `cancel` / `failure` → `failed`
  - `expire` → `expired`
  - `refund` / `partial_refund` → `refunded`
- Alur route:
  1. Zod parse.
  2. Tanda tangan salah → 403.
  3. `getStatus(order_id)` → `apply_payment(order_id, mapStatus, Math.round(Number(gross_amount)), …)`.
  4. Respons per hasil:
     - `amount_mismatch` → `console.error` + 200, karena mengulang tidak akan membantu;
     - payment tidak ditemukan → 404;
     - error lain → 500, supaya Midtrans mengulang.
- `scripts/notify-local.mjs <paymentId> <statusCode> <grossAmount>`: mengirim notifikasi bertanda tangan ke `http://localhost:3000/api/payments/midtrans/notify`, untuk uji lokal setelah membayar di simulator sandbox.

- [ ] **Step 1: Tes yang gagal:**

```ts
const key = 'SB-Mid-server-test'
const sig = createHash('sha512').update('pay-1' + '200' + '87000.00' + key).digest('hex')
expect(verifySignature({ order_id: 'pay-1', status_code: '200', gross_amount: '87000.00', signature_key: sig }, key)).toBe(true)
expect(verifySignature({ order_id: 'pay-1', status_code: '200', gross_amount: '86000.00', signature_key: sig }, key)).toBe(false)
expect(mapStatus({ transaction_status: 'capture', fraud_status: 'accept' })).toBe('paid')
expect(mapStatus({ transaction_status: 'expire' })).toBe('expired')
// route (vi.mock '@/lib/supabase/admin' dan global fetch): tanda tangan salah → 403, rpc tidak dipanggil
// settlement valid → rpc('apply_payment', expect.objectContaining({ p_payment: 'pay-1', p_status: 'paid', p_amount: 87000 })), respons 200
```

- [ ] **Step 2:** Jalankan `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implementasikan.
- [ ] **Step 4:** Jalankan `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit dengan pesan "Midtrans Snap client and webhook".

### Task 9: Membuat pesanan di server

**Files:**
- Create: `src/lib/schemas.ts`, `src/lib/catalogue.ts`, `src/lib/order.ts`, `src/lib/errors.ts`, `src/app/(site)/checkout/actions.ts`, `tests/unit/order.test.ts`, `tests/unit/errors.test.ts`

**Interfaces:**
- Consumes: Task 5 (`create_order`), Task 6, Task 7, Task 8.
- Produces:

```ts
// schemas.ts
export const OutletId = z.enum(['gmp','tri','sem','moi','tng','feb'])
export const BagLineSchema: z.ZodType<BagLine>   // qty 1–20, note ≤140, options ≤10
export const PlaceOrderSchema = z.object({ outlet: OutletId, lines: z.array(BagLineSchema).min(1).max(50),
  pickupName: z.string().trim().min(1).max(60), pickupPhone: z.string(), pickupAt: z.string().nullable(),
  payment: z.enum(['gateway','counter']), idempotencyKey: z.uuid() })
// catalogue.ts
export type Settings = { earnRate: number; pointsDivisor: number; serviceFee: number; tiers: [string, number][]; stampGoal: number /* … */ }
export type OutletCatalogue = { outlet: { id: string; name: string } & Hours; items: Map<number, CatalogueItem>; groups: Map<number, OptionGroup[]>; settings: Settings }
export async function loadOutletCatalogue(outlet: string, isMember: boolean): Promise<OutletCatalogue>
// order.ts
export function prepareOrder(input: z.infer<typeof PlaceOrderSchema>, cat: OutletCatalogue, member: Member, balance: number, now: Date):
  { ok: true; payload: CreateOrderPayload } | { ok: false; error: 'closed' | 'bad_slot' | 'bad_phone' | 'bad_options' | 'insufficient_points' | 'changed'; notices?: Notice[] }
// checkout/actions.ts  ('use server')
export async function priceBagAction(i: { outlet: string; lines: BagLine[] }): Promise<ReturnType<typeof priceBag> & { pointsEarned: number }>
export async function placeOrder(input: unknown): Promise<{ ok: true; ref: string; redirectUrl?: string } | { ok: false; error: string; notices?: Notice[] }>
// errors.ts — satu tabel pesan untuk semua kode error SQL di Task 4 dan 5, dipakai semua halaman
export function errorMessage(code: string): string
```

**Aturan:**
- `loadOutletCatalogue`:
  - `groups` = `drinkGroups(profile, harga Oat Milk (Additional) di outlet itu)` ditambah `option_groups` produk. Grup staff yang namanya sama dengan grup minuman dibuang.
  - `memberDiscount` = diskon terbesar dari campaign `member_price` aktif untuk produk itu di outlet itu atau semua outlet. Nilainya 0 jika `isMember = false`.
- `placeOrder`:
  1. `getMember()` → bila bukan member, `{ ok: false, error: 'login' }`.
  2. Zod parse → `loadOutletCatalogue` → `member_balance`.
  3. `prepareOrder` → `supabaseAdmin.rpc('create_order')`.
  4. Untuk `gateway` dengan `total > 0`: `snapCreate({ finishUrl: SITE + '/orders/' + ref })` → simpan `snap_token` dan `redirect_url` di `payments` → kembalikan `redirectUrl`.

- [ ] **Step 1: Tes yang gagal** `tests/unit/order.test.ts`, dengan katalog buatan dan `now` tetap:

```ts
expect(prepareOrder(input, cat, member, 0, new Date('2026-12-15T22:50:00Z'))).toEqual({ ok: false, error: 'closed' })
expect(prepareOrder({ ...input, pickupAt: '2026-12-16T10:20:00+07:00' }, cat, member, 0, tenAM).error).toBe('bad_slot')
expect(prepareOrder({ ...input, pickupPhone: '12ab' }, cat, member, 0, tenAM).error).toBe('bad_phone')
expect(prepareOrder(withoutRequiredMilk, cat, member, 0, tenAM).error).toBe('bad_options')
expect(prepareOrder(withStalePrice, cat, member, 0, tenAM)).toMatchObject({ ok: false, error: 'changed', notices: [{ kind: 'price_changed', from: 40000, to: 42000 }] })
expect(prepareOrder(freeLatte, cat, member, 40, tenAM).error).toBe('insufficient_points')   // butuh 45
const ok = prepareOrder(input, cat, member, 0, tenAM)          // 2 × Latte + Oat, member diskon 5000
expect(ok).toMatchObject({ ok: true, payload: { subtotal: 102000, member_discount: 10000, total: 92000, points_used: 0, pickup_phone: '+6281234567890' } })
```

  Catatan: `subtotal` adalah harga sebelum diskon. `total = subtotal − member_discount + fee`.

  `tests/unit/errors.test.ts`:

```ts
expect(errorMessage('receipt_used')).toBe('This receipt has already been used.')
expect(errorMessage('insufficient_points')).toBe('Not enough points for this.')
expect(errorMessage('something_else')).toBe('Something went wrong. Try again.')
```
- [ ] **Step 2:** Jalankan `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implementasikan.
- [ ] **Step 4:** Jalankan `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit dengan pesan "Server-side order preparation and placement".

---

## Fase D: Halaman pelanggan

Setiap task di fase ini diverifikasi dengan membandingkan tampilan:
- Jalankan prototipe (`npx --yes serve@14 prototype -l 5500`) dan aplikasi (`npm run dev`) berdampingan di browser pane.
- Ambil screenshot di 390×844 dan 1440×900.
- Bagian, urutan, teks, dan animasi harus sama. Setiap perbedaan diperbaiki sebelum commit.

### Task 10: Kerangka situs, sistem animasi, store bag

**Files:**
- Create: `src/styles/prototype/{base,refinements}.css` (salinan; ganti `url(../assets/` dan path `assets/img` relatif menjadi `/assets/…`), `src/app/(site)/layout.tsx`, `src/components/site/{Header,TabBar,Footer,BagBar,Cursor,Loader,OutletSwitchModal}.tsx`, `src/lib/motion.ts`, `src/lib/bag.ts`, `tests/unit/bag.test.ts`

**Interfaces:**
- Produces:

```ts
// bag.ts
export type Bag = { outlet: string | null; lines: BagLine[]; conflict?: string }
export type BagAction = { type: 'add'; outlet: string; line: Omit<BagLine, 'key'> } | { type: 'qty'; key: string; delta: number }
  | { type: 'remove'; key: string } | { type: 'clear' } | { type: 'dismissConflict' }
export function lineKey(l: Omit<BagLine, 'key'>): string      // `${id}|${opsi diurutkan "g=n" digabung "&"}|${note}` + ('|free' jika gratis)
export function bagReducer(s: Bag, a: BagAction): Bag
export function useBag(): [Bag, (a: BagAction) => void]       // localStorage 'ee_bag_v1', useSyncExternalStore
// motion.ts
export function useReveal(): void      // seperti prototipe L222–226: IntersectionObserver threshold .18 menambah 'in' pada .m-up,.m-ln,.m-stg,.m-clip,.m-wipe,.m-slide,.m-card
export function useReducedMotion(): boolean
```

- [ ] **Step 1: Tes yang gagal** `tests/unit/bag.test.ts`:

```ts
// add Latte+Oat qty 2 lalu qty 19 dengan key sama → satu baris qty 20 (maksimal)
// add dari outlet 'tri' saat bag berisi 'gmp' → state baris tidak berubah, conflict === 'tri'
// qty delta −20 → baris hilang; baris terakhir hilang → outlet null
```

- [ ] **Step 2:** Jalankan `npm test`. Expected: FAIL.
- [ ] **Step 3:**
  - Implementasi `bag.ts` dan `motion.ts`.
  - Layout `(site)`: `<html lang="en">`, impor kedua CSS, lalu Loader, Header, `<main id="app">`, Footer, TabBar (HP), BagBar (tidak tampil di `/bag`, `/checkout`), dan Cursor (pointer halus saja).
  - Header dan TabBar meniru prototipe (L75 + L810, L290 + L1225) dan membedakan tampilan tamu dengan member.
- [ ] **Step 4:** Jalankan `npm test`. Expected: PASS. Lalu bandingkan tampilan header, footer, dan tab bar.
- [ ] **Step 5:** Commit dengan pesan "Site shell, motion system and bag store".

### Task 11: Beranda

**Files:**
- Create: `src/app/(site)/page.tsx`, `src/content/home.ts`, `src/components/home/{Intro,Hero,Orbit,RunningBand,SweetMoments,OutletPicker,DayAtEE,StampTeaser,Perks,TheIndex,Invitation,MemberBar}.tsx`

**Interfaces:**
- Consumes: `outlets` dan `products` (Supabase, server component), `getMember()`, `member_balance`, `useReveal`.
- Produces: `src/content/home.ts`, berisi daftar statis yang disalin dari prototipe:
  - 7 foto hero (v82 L1683) dan lembar kontak;
  - item Sweet Moments;
  - foto "A day at E+E" (v85 L1715);
  - teks dan varian ring (v92).

- [ ] **Step 1:** Port bagian-bagian beranda sesuai yang benar-benar tampil di prototipe:
  - **Intro:** sekali per sesi lewat `sessionStorage 'ee_intro'`, bisa dilewati, sekitar 2,9 detik.
  - **Hero:** slideshow 6 detik dengan orbit dan lembar kontak.
  - **Pita teks berjalan.**
  - **Sweet Moments:** tab Coffee / Desserts / Pastries dengan pratinjau saat hover.
  - **Picker outlet bernomor:** dengan Luwak yang mengikuti hover. Klik → tirai hitam berisi nama outlet → `/menu/[outlet]`.
  - **"A day at E+E".**
  - **Cuplikan kartu stamp.**
  - **Keuntungan.**
  - **The Index.**
  - **Undangan.**
  - **MemberBar:** sapaan sesuai jam di Jakarta.

  Teks lama yang hanya menyebut GMP dan Trisakti diganti dengan daftar outlet dari database.
- [ ] **Step 2:** Bandingkan tampilan di 390 dan 1440. Lalu periksa dengan `prefers-reduced-motion`: intro, parallax, kursor, dan tirai mati.
- [ ] **Step 3:** Commit dengan pesan "Home page".

### Task 12: Menu, halaman produk, panel minuman

**Files:**
- Create: `src/app/(site)/menu/[outlet]/page.tsx`, `src/app/(site)/menu/[outlet]/[product]/page.tsx`, `src/components/menu/{MenuView,ProductTile,DrinkPanel,ProductForm,PairList}.tsx`

**Interfaces:**
- Consumes: `loadOutletCatalogue`, `product_pairs`, `unitPrice`, `pointsPrice`, `validateChoices`, `useBag`, `getMember` / `member_balance`.

- [ ] **Step 1:** Bangun halaman menu (port e2 menu L1587 + L1686):
  - pencarian, navigasi kategori yang menempel di atas, kartu foto dan baris teks;
  - harga coret untuk harga member;
  - produk yang habis ditandai.

  Untuk revalidasi, panggil `revalidatePath('/menu/' + outlet)` dari aksi staff (Task 18). Halaman memakai `export const revalidate = 60`.
- [ ] **Step 2:** DrinkPanel (L1418–1456):
  - grup dari `groups`, Ice nonaktif saat Hot;
  - qty 1–20, catatan maksimal 140 karakter;
  - total dihitung langsung saat pilihan berubah;
  - "Or redeem one for N pts" hanya untuk member dengan saldo ≥ N dan harga poin tidak null.

  Halaman produk non-minuman (L387) berisi opsi, catatan, qty, "Or with points", dan PairList.
- [ ] **Step 3:** Verifikasi manual:
  - Latte + Oat Milk masuk bag Rp51.000 untuk tamu, Rp46.000 untuk member bila ada campaign Rp5.000.
  - Espresso tidak punya grup opsi.
  - Produk dengan grup wajib tidak bisa ditambahkan sebelum memilih.
  - Menambah dari outlet lain memunculkan modal "Switching spots?".
- [ ] **Step 4:** Bandingkan tampilan, lalu commit dengan pesan "Menu, product page and drink customization".

### Task 13: Bag dan checkout

**Files:**
- Create: `src/app/(site)/bag/page.tsx`, `src/app/(site)/checkout/page.tsx`, `src/components/checkout/{BagView,CheckoutForm,SlotPicker,Notices}.tsx`

**Interfaces:**
- Consumes: `priceBagAction`, `placeOrder` (Task 9), `pickupSlots` (Task 6), `requireMember('/checkout')`, `useBag`.

- [ ] **Step 1:** Halaman Bag (L406 + L1468):
  - baris dengan harga dari `priceBagAction`;
  - ubah qty, hapus baris, saran pasangan;
  - subtotal, biaya layanan, total, perkiraan poin;
  - pemberitahuan (`Notices`) setiap kali ada perubahan.
- [ ] **Step 2:** Checkout (L420 + L1016 + L1764):
  - urutan langkah: data ambil (diisi awal dari profil) → slot → ringkasan → metode bayar (`QRIS, e-wallet, transfer bank` lewat Midtrans, atau `Pay at pickup`) → Place order;
  - `idempotencyKey` = `crypto.randomUUID()`, dibuat ulang hanya bila bag berubah atau setelah berhasil;
  - `gateway` → `window.location.assign(redirectUrl)`;
  - `counter` → kosongkan bag, lalu `router.push('/orders/' + ref)`;
  - `error: 'changed'` → tampilkan notices dan muat ulang harga.
- [ ] **Step 2b:** Bila sesi habis di tengah jalan (`error: 'login'`), arahkan ke `/join?next=/checkout` dengan bag tetap utuh.
- [ ] **Step 3:** Verifikasi E2E di sandbox Midtrans:
  - Pesan → bayar QRIS di simulator sandbox → jalankan `node scripts/notify-local.mjs <paymentId> 200 <total>.00` → pesanan menjadi `received`.
  - Bayar di kasir → pesanan langsung `received`.
- [ ] **Step 4:** Bandingkan tampilan, lalu commit dengan pesan "Bag and checkout with Midtrans".

### Task 14: Pesanan saya

**Files:**
- Create: `src/app/(site)/orders/page.tsx`, `src/app/(site)/orders/[ref]/page.tsx`, `src/app/(site)/orders/actions.ts`, `src/components/orders/{OrderTrail,CancelButton,LiveRefresh}.tsx`

**Interfaces:**
- Consumes: `set_order_status` (aktor = member), `supabaseBrowser` (Realtime).
- Produces: `cancelOrder(ref: string): Promise<{ ok: boolean; error?: string }>`.

- [ ] **Step 1:**
  - **Daftar (L455) dan detail (L460):** jejak status, instruksi ambil, total, status bayar, dan catatan poin.
  - **Tombol Batalkan:** hanya tampil bila aturan Task 5 membolehkan.
  - **Pesanan `awaiting_payment`:** tombol "Pay now" ke `redirect_url`.
  - **Pesanan `cancelled` + `paid`:** teks "Refund in progress. The outlet will contact you."
  - **`LiveRefresh`:** berlangganan `postgres_changes` untuk `orders` (`id=eq.<id>`) dan `order_events` (`order_id=eq.<id>`), lalu memanggil `router.refresh()`.
  - Kotak QRIS buatan sendiri dari prototipe tidak dibawa.
- [ ] **Step 2:** Verifikasi: perubahan status dari staff (sementara lewat `admin.rpc` di Node REPL) tampil dalam ≤2 detik tanpa reload.
- [ ] **Step 3:** Commit dengan pesan "Customer orders with live status".

### Task 15: Halaman member dan kartu stamp

**Files:**
- Create: `src/app/(site)/me/{page.tsx,actions.ts}`, `src/app/(site)/me/perks/page.tsx`, `src/app/(site)/me/profile/page.tsx`, `src/app/(site)/card/page.tsx`, `src/components/member/{Pass,BalanceDial,TierTrack,StampCard,MemberQR,RedeemPicker,Ledger,Reorder}.tsx`

**Interfaces:**
- Consumes: `member_balance`, `claim_birthday`, `request_counter_redemption`, `tierFor`, `memberQr` / `redemptionQr`, `pointsPrice`, `useBag`.
- Produces (server actions): `claimBirthday()`, `updateProfile({ name, email, birthday })`, `signOut()`, `requestRedemption(outlet, productId): Promise<{ requestId: string; points: number } | { error: string }>`.

- [ ] **Step 1:**
  - **`/me` (L953):** dial saldo, item gratis berikutnya, info kedaluwarsa, Pass (miring mengikuti mouse/jari, QR `memberQr(code)`), TierTrack, total belanja, Reorder, kartu klaim ulang tahun, Ledger, dan tabel pesanan.
    - Reorder: baris dari pesanan `completed` terakhir yang masih tersedia masuk ke bag.
  - **`/me/perks` (L740):** dial, penjelasan cara mendapat dan menukar poin, item yang bisa ditukar (dari yang termurah) yang menambah baris gratis ke bag, klaim ulang tahun, "Exclusive drops: none live yet", dan riwayat penukaran.
  - **`/me/profile`:** email, HP, kode member, ubah tanggal lahir, dan keluar.
  - **`/card` (L1132):** kartu yang bisa dibalik dengan gambar cangkir `LC_ART`, x/10, QR + kode, RedeemPicker, riwayat, dan aturan.
    - RedeemPicker: pilih outlet dan item → QR berubah menjadi `redemptionQr`.
    - Angka aturan diambil dari `settings`.
- [ ] **Step 2:** Verifikasi: angka sama dengan `member_balance`, dan klaim ulang tahun hanya bisa sekali. Bandingkan tampilan.
- [ ] **Step 3:** Commit dengan pesan "Member pages and stamp card".

---

## Fase E: Halaman staff (Tailwind)

### Task 16: Kerangka staff dan papan pesanan

**Files:**
- Modify: `src/app/(staff)/layout.tsx` (`<html>` sendiri dan `styles/staff.css` berisi `@import "tailwindcss";`)
- Create: `src/app/(staff)/staff/page.tsx` (redirect ke `/staff/orders`), `src/app/(staff)/staff/orders/{page.tsx,actions.ts}`, `src/components/staff/{StaffNav,OutletSelect,OrderBoard,OrderCard}.tsx`

**Interfaces:**
- Consumes: `requireStaff`, `set_order_status`, Realtime.
- Produces:
  - `setStatus(orderId: string, to: string, receiptNo?: string): Promise<{ ok: boolean; error?: string }>`;
  - `StaffNav`: menu sesuai peran. Staff melihat Orders, Stamp desk, Catalogue. Admin juga melihat Campaigns, Insights, Settings.

- [ ] **Step 1:** Papan kanban:
  - kolom Baru (`received`), Diterima, Disiapkan, Siap;
  - kartu berisi nama, HP, kode member, item dan opsi, catatan, jam ambil, dan status bayar;
  - tombol sesuai tabel transisi Task 5;
  - "Sudah diambil · lunas" untuk pesanan `counter`, dengan isian nomor struk kasir (opsional);
  - konfirmasi sebelum Batalkan dan Refund;
  - lencana "Perlu refund" untuk `cancelled` + `paid`;
  - tabel riwayat 7 hari terakhir dengan tombol Refund;
  - admin bisa memilih outlet;
  - langganan Realtime `orders` (`outlet_id=eq.<outlet>`) → `router.refresh()`.
- [ ] **Step 2:** Verifikasi:
  - Pesanan bayar di kasir dari browser lain muncul dalam ≤2 detik.
  - Staff `tri` tidak melihat pesanan `gmp`.
  - Menyelesaikan pesanan menambah poin member.
- [ ] **Step 3:** Commit dengan pesan "Staff shell and live order board".

### Task 17: Meja stamp

**Files:**
- Create: `src/app/(staff)/staff/stamp/{page.tsx,actions.ts}`, `src/components/staff/{QrScanner,MemberPanel,ReceiptForm}.tsx`

**Interfaces:**
- Consumes: `parseQr`, `errorMessage` (Task 9), `save_receipt`, `redeem_free_drink`, `confirm_counter_redemption`, `member_balance`.
- Produces: aksi `findMember(code)`, `saveReceipt({ outlet, memberId, receiptNo, amount, drinks })`, `redeemFreeDrink(memberId, outlet)`, `confirmRedemption(requestId)`.

- [ ] **Step 1:** Halaman (L1147–1219):
  - pilihan outlet disimpan di `localStorage 'ee_stamp_outlet'`, dan hanya menampilkan outlet staff tersebut;
  - QrScanner: `getUserMedia` + `jsqr` dengan frame diperkecil hingga ≤900 px, cadangan unggah foto QR, dan ketik kode;
  - MemberPanel: cangkir, x/10, saldo dan kedaluwarsa poin;
  - ReceiptForm: nomor struk di-uppercase dan dibersihkan, jumlah bayar, minuman 0–10;
  - Tukar minuman gratis (dengan konfirmasi);
  - QR penukaran (`requestId`) → tampilkan item dan poin → Konfirmasi;
  - riwayat.
- [ ] **Step 2:** Verifikasi E2E: scan QR member dari HP → simpan struk → stamp dan poin bertambah di `/card` milik member secara realtime. QR penukaran dari `/card` → dikonfirmasi → saldo turun.
- [ ] **Step 3:** Commit dengan pesan "Stamp desk".

### Task 18: Kelola katalog

**Files:**
- Create: `src/app/(staff)/staff/catalogue/{page.tsx,actions.ts}`, `src/components/staff/catalogue/{CatalogueTable,ProductDrawer,ImportDialog,CategoriesDrawer}.tsx`, `src/lib/import.ts`, `src/lib/image.ts`, `tests/unit/import.test.ts`

**Interfaces:**
- Consumes: `update_outlet_product`, Storage `products`, `requireStaff`.
- Produces:
  - `parseImport(text: string): { rows: { category: string; name: string; price: number }[]; errors: { line: number }[] }`;
  - `resizeToWebp(file: File): Promise<Blob>`: ≤900 px, WebP kualitas 0.82, di browser;
  - aksi:
    - untuk staff outletnya: `setAvailability(outlet, ids, available)`;
    - khusus admin:
      - produk: `saveProduct(p)`, `setPrice(outlet, id, price)`, `setCost(outlet, ids, cost)`, `archive(ids, archived)`, `moveCategory(ids, categoryId)`;
      - foto dan import: `uploadPhoto(productId, FormData)`, `importProducts(text)`;
      - kategori: `renameCategory`, `moveCategory`, `addCategory`, `deleteCategory`.

**Aturan:**
- `uploadPhoto`: hanya `image/webp|png|jpeg`, maksimal 2 MB.
- `deleteCategory`: ditolak jika kategori masih berisi produk.
- Import berlaku untuk semua outlet:
  - nama yang sudah ada (tidak peka huruf besar/kecil) → harga, kategori, dan status tidak diarsipkan diperbarui;
  - nama baru → produk baru di semua outlet;
  - kategori baru dibuat otomatis.
- Setiap aksi memanggil `revalidatePath('/menu/' + outlet)`.

- [ ] **Step 1: Tes yang gagal:**

```ts
expect(parseImport('Coffee; Latte; 42\nTea|Earl Grey|39000\nMatcha Series\tUbe Matcha\t48\nbad line')).toEqual({
  rows: [{ category: 'Coffee', name: 'Latte', price: 42000 }, { category: 'Tea', name: 'Earl Grey', price: 39000 },
         { category: 'Matcha Series', name: 'Ube Matcha', price: 48000 }],
  errors: [{ line: 4 }] })
```

- [ ] **Step 2:** Jalankan `npm test` (FAIL), implementasikan `import.ts`, lalu jalankan lagi (PASS).
- [ ] **Step 3:** Halaman (L549–605):
  - pilihan outlet dan angka ringkasan;
  - pencarian nama/SKU, filter kategori dan status (All / On the menu / Sold out / Photos to check / Archived), dan 5 urutan;
  - sakelar tersedia langsung di baris, aksi massal;
  - laci produk:
    - foto: unggah, pilih dari pustaka (gambar di `public/assets/img` yang dipakai seed dan unggahan Storage), dan "photo checked";
    - nama, kategori, harga, SKU (otomatis `OUTLET-CAB-id`), menit persiapan;
    - biaya bahan dengan pratinjau harga poin;
    - deskripsi, opsi (teks `parseOptionsText`, disimpan sebagai jsonb), dan "Suggest with it";
    - riwayat harga, unit, dan pendapatan;
  - dialog import dan laci kategori.

  Staff biasa hanya melihat sakelar ketersediaan.
- [ ] **Step 4:** Verifikasi:
  - Admin mengubah harga Latte di GMP → menu GMP menampilkan harga baru, dan baris `price_history` bertambah.
  - Staff menandai Latte habis → menu menandainya.
- [ ] **Step 5:** Commit dengan pesan "Catalogue control center".

### Task 19: Campaign, pengaturan, akun staff

**Files:**
- Create: `src/app/(staff)/staff/campaigns/{page.tsx,actions.ts}`, `src/app/(staff)/staff/settings/{page.tsx,actions.ts}`, `tests/unit/settings.test.ts`
- Modify: `src/lib/schemas.ts`

**Interfaces:**
- Produces (di `schemas.ts`):

```ts
export const SettingsSchema   // earn_rate ≥1, service_fee ≥0, points_divisor ≥1, points_expiry_months ≥1, birthday_points ≥0,
                              // stamp_goal ≥1, stamp_max_per_receipt ≥1, receipt_max_amount ≥1,
                              // tiers: nama tidak kosong, tier pertama 0, ambang naik ketat
export const HoursSchema      // openTime/closeTime 'HH:MM' (00:00–23:59) atau null keduanya, slotMinutes ≥5, leadMinutes ≥0
export const CampaignSchema   // name, productId, outletId | null, value ≥1, startsAt < endsAt
export const NewStaffSchema   // name, email, password ≥12, role, outlets (wajib ≥1 jika role 'staff')
```

- [ ] **Step 1: Tes yang gagal:**

```ts
expect(SettingsSchema.safeParse({ ...defaults, tiers: [['Bronze',0],['Silver',800],['Gold',300]] }).success).toBe(false)
expect(HoursSchema.safeParse({ openTime: '25:00', closeTime: '22:00', slotMinutes: 15, leadMinutes: 20 }).success).toBe(false)
expect(NewStaffSchema.safeParse({ name: 'A', email: 'a@b.co', password: 'x'.repeat(12), role: 'staff', outlets: [] }).success).toBe(false)
```

- [ ] **Step 2:** Jalankan `npm test` (FAIL), implementasikan skema, lalu jalankan lagi (PASS).
- [ ] **Step 3:** Halaman campaign (admin):
  - tabel campaign dengan Jeda/Mulai dan Buat. Jumlah pesanan per campaign ditampilkan di Insights (Task 20);
  - tipe hanya `member_price`, untuk satu outlet atau semua outlet.
- [ ] **Step 4:** Halaman pengaturan (admin):
  - aturan poin dan stamp, biaya layanan, tier, bonus ulang tahun;
  - jam buka, slot, dan lead time per outlet;
  - akun staff:
    - buat: `admin.auth.admin.createUser({ email, password, email_confirm: true })` + `staff` + `staff_outlets`;
    - nonaktifkan: `staff.active = false` + `updateUserById(id, { ban_duration: '876000h' })`;
    - ubah peran dan outlet.
- [ ] **Step 5:** Verifikasi: mengubah `earn_rate` ke 20000 → perkiraan poin di bag ikut berubah. Staff yang dinonaktifkan tidak bisa login.
- [ ] **Step 6:** Commit dengan pesan "Campaigns, settings and staff accounts".

### Task 20: Insights

**Files:**
- Create: `supabase/migrations/20261216000400_insights.sql`, `tests/db/insights.test.ts`, `src/app/(staff)/staff/insights/page.tsx`, `src/components/staff/insights/*`

**Interfaces:**
- Produces: `insights(p_outlet text, p_from timestamptz, p_to timestamptz) returns jsonb` (service_role saja; `p_outlet` null = semua outlet), dengan bentuk:

```ts
{ online: { sales: number; orders: number; avg: number; cancelRate: number; open: number }
  daily: { day: string; revenue: number }[]
  outlets: { outlet: string; revenue: number; transactions: number }[]
  products: { id: number; name: string; units: number; revenue: number; share: number; frequency: number }[]
  categories: { name: string; revenue: number }[]
  pairs: { a: string; b: string; count: number }[]                       // top 6
  favouritesByTier: { tier: string; products: string[] }[]                // top 3, memakai tier_at_completion
  members: { repeatRate: number; tiers: { tier: string; count: number }[] }
  points: { issued: number; redeemed: number }
  campaigns: { id: string; name: string; orders: number }[] }
```

**Definisi:**
- `sales`, `orders`, `avg`, `products`, `categories`, `pairs` dihitung dari pesanan `completed` dalam rentang.
- `cancelRate` = cancelled / (completed + cancelled).
- `open` = pesanan berstatus `received`, `confirmed`, `preparing`, atau `ready`.
- `repeatRate` = member dengan ≥2 pesanan selesai / member dengan ≥1.
- Pesanan dihitung memakai campaign bila `member_discount > 0` dan produknya cocok.

- [ ] **Step 1: Tes yang gagal:** buat pesanan selesai gmp 87000 dan tri 45000, serta satu pesanan gmp yang dibatalkan. Lalu:

```ts
expect(r.online).toMatchObject({ sales: 132000, orders: 2, avg: 66000 })
expect(r.online.cancelRate).toBeCloseTo(1 / 3)
expect(r.outlets).toContainEqual({ outlet: 'gmp', revenue: 87000, transactions: 1 })
expect((await insights('tri', from, to)).online.sales).toBe(45000)
```

- [ ] **Step 2:** Jalankan `npm run test:db` (FAIL), tulis migrasinya, lalu jalankan lagi (PASS).
- [ ] **Step 3:** Halaman:
  - filter outlet dan rentang (7 hari / 30 hari / semua);
  - kartu KPI;
  - grafik garis pendapatan harian (SVG sederhana seperti prototipe L194);
  - tabel outlet, produk, kategori, pasangan, favorit per tier, member, poin, dan campaign.
- [ ] **Step 4:** Commit dengan pesan "Insights".

---

## Fase F: Rilis

### Task 21: Privasi, sapuan keamanan, deploy

**Files:**
- Create: `src/app/(site)/privacy/page.tsx` (draf kebijakan privasi untuk diperiksa E+E: data yang disimpan, tujuannya, cara meminta hapus akun), `tests/db/rls.test.ts`

- [ ] **Step 1: Tes matriks RLS** `tests/db/rls.test.ts`. Untuk setiap tabel `members`, `staff`, `orders`, `order_items`, `order_events`, `payments`, `points_ledger`, `receipts`, `stamp_events`, `counter_redemptions`, `reward_claims`, `products`, `outlet_products`, `settings`, `campaigns`:
  - `insert` oleh member dan staff → error;
  - `update` dan `delete` oleh member dan staff → 0 baris;
  - member lain hanya membaca 0 baris di tabel milik member.

  Untuk fungsi: `rpc('create_order')`, `rpc('save_receipt')`, dan `rpc('adjust_points')` dari client member → error izin.
- [ ] **Step 2:** Jalankan `npm run test:db`. Expected: PASS (atau perbaiki policy yang bocor).
- [ ] **Step 3:** Tanyakan ke pengguna sebelum melanjutkan. Langkah-langkah ini membuat akun dan memasang layanan berbayar, jadi pengguna yang melakukannya atau menyetujui setiap langkah:
  - Supabase: project Pro di Singapura → `npx supabase link` → `npx supabase db push` → jalankan `seed.sql` → Auth SMS memakai kredensial Twilio.
  - Vercel: project Pro di region `sin1`. Isi env var production dan preview.
  - Midtrans: Notification URL `https://<domain>/api/payments/midtrans/notify`. Uji di sandbox pada preview deploy, lalu ganti ke kunci production.
  - `node scripts/create-admin.mjs` untuk admin pertama.
- [ ] **Step 4:** Sign-off tampilan: setiap halaman pelanggan dibandingkan dengan prototipe di 390 dan 1440. Perbedaan yang tersisa dicatat dan disetujui pengguna.
- [ ] **Step 5:** Commit dengan pesan "Privacy page, RLS sweep, deploy notes". Folder `prototype/` dihapus setelah rilis, dalam commit terpisah.
